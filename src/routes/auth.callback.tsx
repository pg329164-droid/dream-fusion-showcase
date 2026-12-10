import { createFileRoute } from "@tanstack/react-router";
import { AuthCallbackPage } from "../components/AuthCallbackPage";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({
    meta: [
      { title: "Complete sign in — Dream Fusion" },
      { name: "description", content: "Complete your Dream Fusion sign-in." },
      { property: "og:title", content: "Complete sign in — Dream Fusion" },
      { property: "og:description", content: "Complete your Dream Fusion sign-in." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthCallbackPage,
});
