import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "./SiteHeader";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [forgotPassword, setForgotPassword] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();
  const [busy, setBusy] = useState<"submit" | "verify" | "resend" | "reset" | "magic" | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy("submit");
    setMsg(undefined);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) {
          setMsg({ ok: false, text: error.message });
        } else if (data.user?.identities?.length === 0) {
          setMsg({ ok: false, text: "An account with this email already exists. Log in instead." });
        } else if (data.session) {
          await nav({ to: "/" });
        } else {
          setAwaitingCode(true);
          setMsg({
            ok: true,
            text: `Check ${email.trim()} for a 6-digit code. If the email contains a confirmation link instead, open it to finish signing up.`,
          });
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) {
          setMsg({ ok: false, text: error.message });
        } else {
          await nav({ to: "/" });
        }
      }
    } catch (error) {
      setMsg({
        ok: false,
        text: error instanceof Error ? error.message : "Something went wrong. Please try again.",
      });
    } finally {
      setBusy(null);
    }
  }

  async function verifyCode(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy("verify");
    setMsg(undefined);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code,
        type: "signup",
        options: { redirectTo: window.location.origin },
      });
      if (error) {
        setMsg({ ok: false, text: error.message });
      } else {
        await nav({ to: "/" });
      }
    } catch (error) {
      setMsg({
        ok: false,
        text: error instanceof Error ? error.message : "Something went wrong. Please try again.",
      });
    } finally {
      setBusy(null);
    }
  }

  async function resendCode() {
    setBusy("resend");
    setMsg(undefined);
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email: email.trim() });
      if (error) {
        setMsg({ ok: false, text: error.message });
      } else {
        setMsg({
          ok: true,
          text: `Supabase accepted the resend request. Check ${email.trim()} and its spam folder for a code or confirmation link.`,
        });
      }
    } catch (error) {
      setMsg({
        ok: false,
        text: error instanceof Error ? error.message : "Something went wrong. Please try again.",
      });
    } finally {
      setBusy(null);
    }
  }

  async function sendPasswordReset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy("reset");
    setMsg(undefined);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) {
        setMsg({ ok: false, text: error.message });
      } else {
        setMsg({
          ok: true,
          text: "If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.",
        });
      }
    } catch (error) {
      setMsg({
        ok: false,
        text: error instanceof Error ? error.message : "Something went wrong. Please try again.",
      });
    } finally {
      setBusy(null);
    }
  }

  async function sendMagicLink() {
    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setMsg({ ok: false, text: "Enter your email address first." });
      return;
    }

    setBusy("magic");
    setMsg(undefined);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          shouldCreateUser: false,
        },
      });
      if (error) {
        setMsg({
          ok: false,
          text: "We couldn't send a sign-in link. Check the email address and try again.",
        });
      } else {
        setMsg({
          ok: true,
          text: "If an account exists for that email, a sign-in link has been sent. Check your inbox and spam folder.",
        });
      }
    } catch (error) {
      setMsg({
        ok: false,
        text:
          error instanceof Error
            ? `We couldn't send a sign-in link: ${error.message}`
            : "We couldn't send a sign-in link. Check the email address and try again.",
      });
    } finally {
      setBusy(null);
    }
  }

  const input = "w-full border bg-background px-4 py-3 text-sm outline-hidden focus:border-primary";
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <form
        onSubmit={awaitingCode ? verifyCode : forgotPassword ? sendPasswordReset : submit}
        className="mx-auto mt-16 max-w-sm space-y-4 px-4"
      >
        <h1 className="font-display text-5xl uppercase">
          {forgotPassword ? "Reset password" : mode === "login" ? "Log in" : "Sign up"}
        </h1>
        {forgotPassword ? (
          <>
            <p className="text-sm text-muted-foreground">
              Enter your account email and we’ll send you a password reset link.
            </p>
            <label className="block text-xs font-bold uppercase">
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`${input} mt-1`}
              />
            </label>
            <button
              disabled={busy !== null}
              className="w-full bg-primary py-4 text-sm font-bold uppercase text-primary-foreground hover:bg-brand hover:text-accent-foreground disabled:opacity-50"
            >
              {busy === "reset" ? "Sending…" : "Send reset link"}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => {
                setForgotPassword(false);
                setMsg(undefined);
              }}
              className="w-full text-sm font-bold uppercase underline disabled:opacity-50"
            >
              Back to log in
            </button>
          </>
        ) : awaitingCode ? (
          <>
            <p className="text-sm text-muted-foreground">
              Enter the 6-digit verification code from{" "}
              <span className="font-bold text-foreground">{email.trim()}</span>. If you received a
              confirmation link instead, open it to finish signing up.
            </p>
            <label className="block text-xs font-bold uppercase">
              Verification code
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className={`${input} mt-1`}
                placeholder="000000"
              />
            </label>
            <button
              disabled={busy !== null}
              className="w-full bg-primary py-4 text-sm font-bold uppercase text-primary-foreground hover:bg-brand hover:text-accent-foreground disabled:opacity-50"
            >
              {busy === "verify" ? "Verifying…" : "Verify code"}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={resendCode}
              className="w-full border py-3 text-sm font-bold uppercase disabled:opacity-50"
            >
              {busy === "resend" ? "Sending…" : "Resend code"}
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => {
                setAwaitingCode(false);
                setCode("");
                setMsg(undefined);
              }}
              className="w-full text-sm font-bold uppercase underline disabled:opacity-50"
            >
              Change email or password
            </button>
          </>
        ) : (
          <>
            <label className="block text-xs font-bold uppercase">
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`${input} mt-1`}
              />
            </label>
            {mode === "login" && (
              <button
                type="button"
                onClick={() => {
                  setForgotPassword(true);
                  setMsg(undefined);
                }}
                className="text-sm font-bold text-foreground underline"
              >
                Forgot password?
              </button>
            )}
            <label className="block text-xs font-bold uppercase">
              Password
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${input} mt-1`}
              />
            </label>
            <button
              disabled={busy !== null}
              className="w-full bg-primary py-4 text-sm font-bold uppercase text-primary-foreground hover:bg-brand hover:text-accent-foreground disabled:opacity-50"
            >
              {busy === "submit" ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
            </button>
            {mode === "login" && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={sendMagicLink}
                className="w-full border py-3 text-sm font-bold uppercase disabled:opacity-50"
              >
                {busy === "magic" ? "Sending sign-in link…" : "Email me a sign-in link"}
              </button>
            )}
          </>
        )}
        {msg && (
          <p className={`text-sm ${msg.ok ? "text-muted-foreground" : "text-destructive"}`}>
            {msg.text}
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          {mode === "login" ? (
            <>
              New here?{" "}
              <Link to="/signup" className="font-bold text-foreground underline">
                Create an account
              </Link>
            </>
          ) : (
            <>
              Have an account?{" "}
              <Link to="/login" className="font-bold text-foreground underline">
                Log in
              </Link>
            </>
          )}
        </p>
      </form>
    </div>
  );
}
