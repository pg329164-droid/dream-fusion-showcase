import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "../components/AuthForm";
export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Sign up — Dream Fusion" }, { name: "description", content: "Create your Dream Fusion account." }, { property: "og:title", content: "Sign up — Dream Fusion" }, { property: "og:description", content: "Create your Dream Fusion account." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <AuthForm mode="signup" />,
});
