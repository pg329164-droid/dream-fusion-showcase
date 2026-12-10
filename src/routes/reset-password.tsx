import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { establishAuthSessionFromUrl } from "@/lib/auth-session";
import { SiteHeader } from "../components/SiteHeader";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password — Dream Fusion" },
      { name: "description", content: "Set a new password for your Dream Fusion account." },
      { property: "og:title", content: "Reset password — Dream Fusion" },
      {
        property: "og:description",
        content: "Set a new password for your Dream Fusion account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordForm,
});

export function ResetPasswordForm() {
  const recoverySessionPromise = useRef<Promise<void> | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [complete, setComplete] = useState(false);
  const [recoveryStatus, setRecoveryStatus] = useState<"checking" | "ready" | "missing">(
    "checking",
  );
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();

  useEffect(() => {
    let cancelled = false;

    const initialization =
      recoverySessionPromise.current ?? establishAuthSessionFromUrl("recovery");
    recoverySessionPromise.current = initialization;
    void initialization
      .then(() => {
        if (!cancelled) setRecoveryStatus("ready");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setRecoveryStatus("missing");
        setMsg({
          ok: false,
          text:
            error instanceof Error
              ? error.message
              : "Could not verify the reset link. Request a new one and try again.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg(undefined);
    if (recoveryStatus !== "ready") {
      setMsg({
        ok: false,
        text: "The reset session is missing or expired. Request a new reset link and try again.",
      });
      return;
    }
    if (password !== confirmPassword) {
      setMsg({ ok: false, text: "Passwords do not match." });
      return;
    }

    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setMsg({
          ok: false,
          text:
            error.message === "Auth session missing!"
              ? "The reset session is missing or expired. Request a new reset link and try again."
              : error.message,
        });
      } else {
        setComplete(true);
        setMsg({ ok: true, text: "Your password has been updated. You are now signed in." });
      }
    } catch (error) {
      setMsg({
        ok: false,
        text: error instanceof Error ? error.message : "Something went wrong. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  const input = "w-full border bg-background px-4 py-3 text-sm outline-hidden focus:border-primary";

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <section className="mx-auto mt-16 max-w-sm space-y-4 px-4">
        <h1 className="font-display text-5xl uppercase">Reset password</h1>
        {recoveryStatus === "checking" ? (
          <p role="status" className="text-sm text-muted-foreground">
            Checking your reset link…
          </p>
        ) : recoveryStatus === "missing" ? (
          <>
            <p role="alert" className="text-sm text-destructive">
              {msg?.text ?? "The reset session is missing or expired. Request a new reset link."}
            </p>
            <p className="text-sm text-muted-foreground">
              <Link to="/login" className="font-bold text-foreground underline">
                Return to log in and request a new link
              </Link>
            </p>
          </>
        ) : complete ? (
          <>
            {msg && (
              <p className={`text-sm ${msg.ok ? "text-muted-foreground" : "text-destructive"}`}>
                {msg.text}
              </p>
            )}
            <Link
              to="/"
              className="block w-full bg-primary py-4 text-center text-sm font-bold uppercase text-primary-foreground hover:bg-brand hover:text-accent-foreground"
            >
              Continue to Dream Fusion
            </Link>
          </>
        ) : (
          <>
            <form onSubmit={submit} className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Choose a new password for your account.
              </p>
              <label className="block text-xs font-bold uppercase">
                New password
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${input} mt-1`}
                />
              </label>
              <label className="block text-xs font-bold uppercase">
                Confirm new password
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`${input} mt-1`}
                />
              </label>
              <button
                disabled={busy}
                className="w-full bg-primary py-4 text-sm font-bold uppercase text-primary-foreground hover:bg-brand hover:text-accent-foreground disabled:opacity-50"
              >
                {busy ? "Updating…" : "Update password"}
              </button>
            </form>
            {msg && (
              <p className={`text-sm ${msg.ok ? "text-muted-foreground" : "text-destructive"}`}>
                {msg.text}
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              <Link to="/login" className="font-bold text-foreground underline">
                Back to log in
              </Link>
            </p>
          </>
        )}
      </section>
    </div>
  );
}
