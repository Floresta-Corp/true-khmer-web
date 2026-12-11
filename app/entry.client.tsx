import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { HydratedRouter } from "react-router/dom";

import { createI18n } from "~/lib/i18n/config";
import { splitLocalePath } from "~/lib/i18n/locale";

async function hydrate() {
  // The language the server rendered. Common text is loaded before hydrating;
  // a feature's text loads when its page first renders.
  const { locale } = splitLocalePath(window.location.pathname);
  const i18n = await createI18n(locale);

  startTransition(() => {
    hydrateRoot(
      document,
      <I18nextProvider i18n={i18n}>
        <StrictMode>
          <HydratedRouter />
        </StrictMode>
      </I18nextProvider>,
    );
  });
}

void hydrate();
