import { createFileRoute } from "@tanstack/react-router";
import { AuthForm } from "../components/AuthForm";
export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Log in — Dream Fusion" }, { name: "description", content: "Log in to your Dream Fusion account." }, { property: "og:title", content: "Log in — Dream Fusion" }, { property: "og:description", content: "Log in to your Dream Fusion account." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => <AuthForm mode="login" />,
});
