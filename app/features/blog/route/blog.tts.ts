import { blogTtsAction } from "../services/blog-tts.action";

export const loader = () =>
  new Response("Method Not Allowed", {
    status: 405,
    headers: { Allow: "POST" },
  });

export const action = blogTtsAction;
