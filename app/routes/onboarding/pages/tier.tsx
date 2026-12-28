import { Form, useActionData } from "react-router";
import { useFeatures } from "~/hooks/use-features";
import { OnboardingBackContinueActions } from "~/routes/onboarding/components/onboarding-back-continue-actions";
import { OnboardingCurrentTierCard } from "~/routes/onboarding/components/onboarding-current-tier-card";
import { OnboardingFormError } from "~/routes/onboarding/components/onboarding-form-error";
import { OnboardingPageShell } from "~/routes/onboarding/components/onboarding-page-shell";
import { OnboardingRomdoulCorners } from "~/routes/onboarding/components/onboarding-romdoul-corners";
import { OnboardingStepIntro } from "~/routes/onboarding/components/onboarding-step-intro";
import { OnboardingTierPathCard } from "~/routes/onboarding/components/onboarding-tier-path-card";
import type { Route } from "./+types/tier";
import { saveStep4Complete } from "~/services/onboarding.server";
import {
  withAuthData,
  withAuthRedirect,
} from "~/lib/server/auth-response.server";
import { requireOnboarding } from "~/lib/server/route-guards.server";
import { handleOnboardingActionError } from "~/routes/onboarding/domain/shared/onboarding-action-error.server";
import { useOnboardingTierProgress } from "~/routes/onboarding/domain/tier/use-onboarding-tier-progress";

export async function action({ request }: Route.ActionArgs) {
  const auth = await requireOnboarding(request);
  const authWithCookie = (setCookie?: string) => ({
    setCookie: [auth.setCookie, setCookie].flatMap((cookie) =>
      Array.isArray(cookie) ? cookie : cookie ? [cookie] : [],
    ),
  });

  try {
    const result = await saveStep4Complete(request);
    return withAuthRedirect(
      authWithCookie(result.setCookie),
      "/onboarding/completed",
    );
  } catch (error) {
    const handled = await handleOnboardingActionError({
      error,
      request,
      fallbackMessage: "Unable to complete onboarding. Please try again.",
    });

    if (handled instanceof Response) return handled;
    return withAuthData(authWithCookie(), handled);
  }
}

export function meta() {
  return [{ title: "Finish Onboarding | True Khmer" }];
}

export default function OnboardingTierPage() {
  const actionData = useActionData<typeof action>();
  // With points switched off this stays as the finish step, without the tiers.
  const { points: pointsVisible } = useFeatures();
  const { tierName, tier, nextTierName, totalPoints } =
    useOnboardingTierProgress();

  return (
    <OnboardingPageShell
      headerTitle={pointsVisible ? "Your Tier" : "All Set"}
      headerTitlePosition="right"
      mainClassName="items-center justify-center px-4 py-6 sm:px-6 sm:py-8 lg:px-20"
    >
      <OnboardingRomdoulCorners />

      <Form
        method="post"
        className="relative z-10 flex w-full max-w-lg flex-col gap-5 sm:gap-6 lg:gap-8"
      >
        <OnboardingStepIntro
          currentStep={4}
          totalSteps={4}
          stepLabel={pointsVisible ? "Your Starting Rank" : "You're All Set"}
          stepBadgeClassName="rounded-full border border-black/10 px-3 py-1.5 sm:px-3.75 sm:py-2"
          stepTextClassName="text-[10px] uppercase tracking-[0.12em] text-[#2F6FE4] sm:text-xs sm:tracking-widest"
          titleClassName="text-[22px] font-semibold leading-7 tracking-[-0.55px] text-[#1D283A] sm:text-[26.25px] sm:leading-[31.5px] sm:tracking-[-0.6563px]"
          descriptionClassName="text-[13px] font-normal leading-5 text-[#99A1AF] sm:text-[14px] sm:leading-5.25"
          title={
            <>
              Your <span className="text-[#2894FA]">journey begins</span> here
            </>
          }
          description={
            pointsVisible ? (
              <>
                Every True Khmer member starts at the{" "}
                <span className="font-bold">
                  {tierName} ({tier.khmerName})
                </span>{" "}
                tier, &ldquo;{tier.meaning.toLowerCase()}&rdquo; in Khmer, but
                there are greater tiers to earn. Your actions shape how fast you
                rise.
              </>
            ) : (
              "Your profile is ready. Finish up to start exploring True Khmer."
            )
          }
        />

        {pointsVisible ? (
          <>
            <div className="tk-fade-up-1">
              <OnboardingCurrentTierCard
                tierName={tierName}
                tier={tier}
                nextTierName={nextTierName}
                totalPoints={totalPoints}
              />
            </div>
            <div className="tk-fade-up-2">
              <OnboardingTierPathCard />
            </div>
          </>
        ) : null}

        {actionData?.errors?.form ? (
          <div className="tk-fade-up-2">
            <OnboardingFormError message={actionData.errors.form} />
          </div>
        ) : null}

        <OnboardingBackContinueActions
          backTo="/onboarding/contribution"
          continueLabel="Complete your setup"
          showContinueIcon={false}
          containerClassName="tk-fade-up-3 flex w-full flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-start sm:justify-between"
          backButtonClassName="justify-center sm:justify-start"
          continueButtonClassName="justify-center"
        />
      </Form>
    </OnboardingPageShell>
  );
}
