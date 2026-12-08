import {
  createContext,
  createRequestHandler,
  RouterContextProvider,
} from "react-router";

/**
 * The Worker's bindings for any loader that needs them:
 * `context.get(cloudflareContext)`. With route middleware enabled
 * (`future.v8_middleware`), React Router takes a `RouterContextProvider`
 * instead of a plain load-context object.
 */
export const cloudflareContext = createContext<{
  env: Env;
  ctx: ExecutionContext;
}>();

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  fetch(request, env, ctx) {
    const context = new RouterContextProvider();
    context.set(cloudflareContext, { env, ctx });
    return requestHandler(request, context);
  },
} satisfies ExportedHandler<Env>;
