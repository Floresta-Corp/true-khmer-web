import { useEffect, useRef, useState, type ReactNode } from "react";
import { preconnect, preload } from "react-dom";
import { useSubmit } from "react-router";
import { useNavigation } from "~/lib/i18n/navigation";
import { cn } from "~/lib/utils";
import { GoogleButton } from "./google-button";

type GoogleCredentialResponse = {
  credential?: string;
};

type GoogleAccountsId = {
  initialize: (config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      shape?: "rectangular" | "pill" | "circle" | "square";
      width?: number;
    },
  ) => void;
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

type GoogleAuthButtonProps = {
  children?: ReactNode;
  className?: string;
  disabled?: boolean;
  redirectTo?: string;
  rememberMe?: boolean;
  waitlistId?: string;
  onError?: (message: string) => void;
};

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as
  | string
  | undefined;

const GSI_WIDTH = 400;
const GSI_HEIGHT = 40;

const clientId = googleClientId?.trim();
const isConfigured = Boolean(clientId);

let googleScriptPromise: Promise<void> | null = null;

function loadGoogleIdentityScript() {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.google?.accounts?.id) return Promise.resolve();
  if (googleScriptPromise) return googleScriptPromise;

  googleScriptPromise = new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(), { once: true });
      existingScript.addEventListener(
        "error",
        () => reject(new Error("Unable to load Google sign-in.")),
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error("Unable to load Google sign-in."));
    };
    document.head.appendChild(script);
  }).catch((error) => {
    // Drop the failed attempt so the next mount can retry.
    googleScriptPromise = null;
    throw error;
  });

  return googleScriptPromise;
}

// Resolves once the iframe from renderButton has loaded (or after a timeout),
// so the invisible overlay can actually receive the click.
function waitForGoogleIframe(container: HTMLElement, timeoutMs = 5000) {
  return new Promise<void>((resolve) => {
    const timeout = window.setTimeout(finish, timeoutMs);
    const observer = new MutationObserver(() => {
      const iframe = container.querySelector("iframe");
      if (!iframe) return;
      observer.disconnect();
      iframe.addEventListener("load", finish, { once: true });
    });
    observer.observe(container, { childList: true, subtree: true });

    function finish() {
      observer.disconnect();
      window.clearTimeout(timeout);
      resolve();
    }
  });
}

export function GoogleAuthButton({
  children = "Continue with Google",
  className,
  disabled,
  redirectTo = "/",
  rememberMe = true,
  waitlistId,
  onError,
}: GoogleAuthButtonProps) {
  // Hint the browser during SSR so the GSI script downloads with the page,
  // not after hydration. React dedupes these, so remounts are free.
  if (isConfigured) {
    preconnect("https://accounts.google.com");
    preload("https://accounts.google.com/gsi/client", { as: "script" });
  }

  const submit = useSubmit();
  const navigation = useNavigation();
  const [isReady, setIsReady] = useState(false);
  const isSubmitting = navigation.state === "submitting";
  const isGoogleSubmitting =
    isSubmitting && navigation.formData?.get("intent") === "google";
  const googleButtonRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const onErrorRef = useRef(onError);
  const callbackRef = useRef<
    ((response: GoogleCredentialResponse) => void) | null
  >(null);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  callbackRef.current = (response) => {
    const idToken = response.credential?.trim();
    if (!idToken) {
      onErrorRef.current?.("Google sign-in did not return a credential.");
      return;
    }

    const formData = new FormData();
    formData.set("intent", "google");
    formData.set("idToken", idToken);
    formData.set("redirectTo", redirectTo);
    formData.set("rememberMe", rememberMe ? "true" : "false");
    if (waitlistId) {
      formData.set("waitlistId", waitlistId);
    }

    submit(formData, { method: "post" });
  };

  useEffect(() => {
    let cancelled = false;

    async function initializeGoogle() {
      if (!googleClientId?.trim()) {
        onErrorRef.current?.("Google sign-in is not configured.");
        return;
      }

      try {
        await loadGoogleIdentityScript();
        if (cancelled) return;

        window.google?.accounts?.id?.initialize({
          client_id: googleClientId,
          callback: (response) => callbackRef.current?.(response),
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        const container = googleButtonRef.current;
        if (!container) return;

        container.replaceChildren();
        const iframeLoaded = waitForGoogleIframe(container);
        window.google?.accounts?.id?.renderButton(container, {
          shape: "rectangular",
          size: "large",
          text: "continue_with",
          theme: "outline",
          width: GSI_WIDTH,
        });

        await iframeLoaded;
        if (cancelled) return;

        setIsReady(true);
      } catch (error) {
        if (cancelled) return;
        onErrorRef.current?.(
          error instanceof Error
            ? error.message
            : "Unable to load Google sign-in.",
        );
      }
    }

    void initializeGoogle();

    return () => {
      cancelled = true;
    };
  }, []);
  const isInteractive = !(
    disabled ||
    isSubmitting ||
    (isConfigured && !isReady)
  );

  return (
    <div ref={containerRef} className="group/google relative w-full">
      <GoogleButton
        className={cn(
          !disabled &&
            !isSubmitting &&
            "group-hover/google:bg-[#F1F5F9] group-hover/google:text-[#364153]",
          className,
        )}
        disabled={!isInteractive}
        tabIndex={isConfigured ? -1 : undefined}
        aria-hidden={isConfigured ? "true" : undefined}
        onClick={
          isConfigured
            ? undefined
            : () =>
                onErrorRef.current?.(
                  "Google sign-in is unavailable right now. Please use email instead.",
                )
        }
      >
        {isGoogleSubmitting ? "Signing in..." : children}
      </GoogleButton>
      {isConfigured && (
        <div
          className="absolute inset-0 overflow-hidden opacity-0"
          style={{ pointerEvents: isInteractive ? "auto" : "none" }}
        >
          <div
            ref={googleButtonRef}
            aria-label="Continue with Google"
            style={{
              width: GSI_WIDTH,
              height: GSI_HEIGHT,
              transformOrigin: "top left",
              transform: `scale(${(size.width || GSI_WIDTH) / GSI_WIDTH}, ${
                (size.height || GSI_HEIGHT) / GSI_HEIGHT
              })`,
            }}
          />
        </div>
      )}
    </div>
  );
}
