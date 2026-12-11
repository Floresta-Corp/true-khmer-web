import { useId } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Form, useLocation } from "react-router";

import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  LOCALES,
  LOCALE_LABELS,
  splitLocalePath,
  type Locale,
} from "~/lib/i18n/locale";
import { cn } from "~/lib/utils";

/**
 * The current language's flag; opens a list of English and Khmer. Choosing one
 * posts to /api/locale, which remembers it and reloads the same page in that
 * language, so every text, date and the page's <html lang> change together.
 */
export function LanguageSwitcher({
  className,
  showLabel = false,
}: {
  className?: string;
  /** Show the language name next to the flag (the phone menu has room). */
  showLabel?: boolean;
}) {
  const { t } = useTranslation();
  const formId = useId();
  // React Router's location: the full path, prefix included.
  const location = useLocation();
  const { locale } = splitLocalePath(location.pathname);

  return (
    <>
      {/* The menu renders in a portal, so its buttons reach the form by id. */}
      <Form id={formId} method="post" action="/api/locale" reloadDocument>
        <input
          type="hidden"
          name="redirectTo"
          value={`${location.pathname}${location.search}${location.hash}`}
        />
      </Form>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            aria-label={t("switch_language", {
              defaultValue: "Switch language",
            })}
            className={cn("gap-1.5 px-2", className)}
          >
            <Flag locale={locale} />
            {showLabel ? (
              <span lang={locale} className="text-sm font-semibold">
                {LOCALE_LABELS[locale]}
              </span>
            ) : null}
            <ChevronDown className="size-3.5 text-gray-500" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          {LOCALES.map((option) => (
            <DropdownMenuItem key={option} asChild>
              <button
                type="submit"
                form={formId}
                name="locale"
                value={option}
                lang={option}
                aria-current={option === locale ? "true" : undefined}
                className="flex w-full cursor-pointer items-center gap-2.5"
              >
                <Flag locale={option} />
                <span className="flex-1 text-left">
                  {LOCALE_LABELS[option]}
                </span>
                {option === locale ? (
                  <Check className="size-4 text-blue-600" aria-hidden />
                ) : null}
              </button>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

function Flag({ locale }: { locale: Locale }) {
  return (
    <span className="inline-flex h-4 w-6 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10">
      {locale === "km" ? <CambodiaFlag /> : <UnitedKingdomFlag />}
    </span>
  );
}

function CambodiaFlag() {
  return (
    <svg viewBox="0 0 60 40" className="size-full" aria-hidden>
      <rect width="60" height="40" fill="#032EA1" />
      <rect y="10" width="60" height="20" fill="#E00025" />
      {/* Angkor Wat, simplified to read at flag size. */}
      <g fill="#fff">
        <rect x="17" y="25.5" width="26" height="2" />
        <rect x="19" y="21.5" width="22" height="4" />
        <path d="M20.5 21.5 22 16l1.5 5.5zM24.5 21.5 26 14.5l1.5 7zM28 21.5 30 12l2 9.5zM32.5 21.5 34 14.5l1.5 7zM36.5 21.5 38 16l1.5 5.5z" />
      </g>
    </svg>
  );
}

function UnitedKingdomFlag() {
  // useId has ":" or "«»", which url(#…) does not accept everywhere.
  const clip = `uk-flag-${useId().replace(/[^\w-]/g, "")}`;
  return (
    <svg
      viewBox="0 0 60 30"
      preserveAspectRatio="xMidYMid slice"
      className="size-full"
      aria-hidden
    >
      <clipPath id={clip}>
        <path d="M30 15h30v15zv15H0zH0V0zV0h30z" />
      </clipPath>
      <rect width="60" height="30" fill="#012169" />
      <path d="M0 0l60 30m0-30L0 30" stroke="#fff" strokeWidth="6" />
      <path
        d="M0 0l60 30m0-30L0 30"
        clipPath={`url(#${clip})`}
        stroke="#C8102E"
        strokeWidth="4"
      />
      <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" />
      <path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6" />
    </svg>
  );
}
