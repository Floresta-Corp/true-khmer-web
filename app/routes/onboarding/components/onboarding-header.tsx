import { Link } from "~/lib/i18n/navigation";
import LogoSvg from "~/components/icons/logoSvg";

type OnboardingHeaderProps = {
  title: string;
  rightText?: string;
  rightTo?: string;
  titlePosition?: "center" | "right";
};

export function OnboardingHeader({
  title,
  rightText,
  rightTo,
  titlePosition = "center",
}: OnboardingHeaderProps) {
  const renderRight = () => {
    if (titlePosition === "right") {
      return (
        <span className="font-['Inter'] text-[18px] leading-6.75 font-medium text-[#777777]">
          {title}
        </span>
      );
    }

    if (rightText) {
      if (rightTo) {
        return (
          <Link
            to={rightTo}
            className="font-['Inter'] text-base leading-6 font-normal text-[#9EACC0]"
          >
            {rightText}
          </Link>
        );
      }

      return (
        <span className="font-['Inter'] text-base leading-6 font-normal text-[#9EACC0]">
          {rightText}
        </span>
      );
    }

    return <span className="w-28" aria-hidden="true" />;
  };

  return (
    <header className="w-full border-b border-[#DDE3ED] bg-white">
      <div className="relative mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 lg:px-0">
        <LogoSvg
          width={82}
          height={32}
          className="h-7 w-auto object-contain sm:h-8"
          aria-label="True Khmer"
        />

        {titlePosition === "center" ? (
          <p className="absolute left-1/2 -translate-x-1/2 font-['Inter'] text-[18px] leading-6.75 font-medium text-[#777777]">
            {title}
          </p>
        ) : (
          <span className="w-28" aria-hidden="true" />
        )}

        {renderRight()}
      </div>
    </header>
  );
}
