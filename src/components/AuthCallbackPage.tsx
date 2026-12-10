import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { establishAuthSessionFromUrl } from "@/lib/auth-session";
import { SiteHeader } from "./SiteHeader";

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const callbackPromise = useRef<Promise<void> | null>(null);
  const [status, setStatus] = useState<"checking" | "invalid">("checking");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string }>();

  useEffect(() => {
    let cancelled = false;
    const initialization = callbackPromise.current ?? establishAuthSessionFromUrl();
    callbackPromise.current = initialization;

    void initialization
      .then(() => {
        if (!cancelled) void navigate({ to: "/" });
      })
      .catch(() => {
        if (!cancelled) setStatus("invalid");
      });

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  async function resendSignInLink(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setNotice(undefined);

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          shouldCreateUser: false,
        },
      });
      if (error) {
        setNotice({
          ok: false,
          text: "We couldn't send a sign-in link. Check the email address and try again.",
        });
      } else {
        setNotice({
          ok: true,
          text: "If an account exists for that email, a new sign-in link has been sent.",
        });
      }
    } catch (error) {
      setNotice({
        ok: false,
        text:
          error instanceof Error
            ? `We couldn't send a sign-in link: ${error.message}`
            : "We couldn't send a sign-in link. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  const input = "w-full border bg-background px-4 py-3 text-sm outline-hidden focus:border-primary";

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto mt-16 max-w-sm space-y-4 px-4">
        <h1 className="font-display text-5xl uppercase">Sign in</h1>
        {status === "checking" ? (
          <p role="status" className="text-sm text-muted-foreground">
            Verifying your email link…
          </p>
        ) : (
          <>
            <p role="alert" className="text-sm text-destructive">
              This sign-in link is invalid, expired, or already used. Request a new link below.
            </p>
            <form onSubmit={resendSignInLink} className="space-y-4">
              <label className="block text-xs font-bold uppercase">
                Email
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`${input} mt-1`}
                />
              </label>
              <button
                disabled={busy}
                className="w-full bg-primary py-4 text-sm font-bold uppercase text-primary-foreground hover:bg-brand hover:text-accent-foreground disabled:opacity-50"
              >
                {busy ? "Sending…" : "Resend Sign-In Link"}
              </button>
            </form>
            {notice && (
              <p className={`text-sm ${notice.ok ? "text-muted-foreground" : "text-destructive"}`}>
                {notice.text}
              </p>
            )}
            <p className="text-sm text-muted-foreground">
              <Link to="/login" className="font-bold text-foreground underline">
                Back to Sign In
              </Link>
            </p>
          </>
        )}
      </main>
    </div>
  );
}
