import { supabase } from "@/integrations/supabase/client";

type EmailOtpType = "signup" | "invite" | "magiclink" | "recovery" | "email_change";

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return (
    value === "signup" ||
    value === "invite" ||
    value === "magiclink" ||
    value === "recovery" ||
    value === "email_change"
  );
}

async function hasStoredSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return Boolean(data.session);
}

export async function establishAuthSessionFromUrl(expectedType?: "recovery") {
  const url = new URL(window.location.href);
  const hashParams = new URLSearchParams(url.hash.slice(1));
  const linkType = url.searchParams.get("type") ?? hashParams.get("type");

  if (expectedType && linkType && linkType !== expectedType) {
    throw new Error("This email link cannot be used for a password reset.");
  }

  let hasSession = false;
  const code = url.searchParams.get("code");
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      hasSession = await hasStoredSession();
      if (!hasSession) throw error;
    } else {
      hasSession = Boolean(data.session);
    }
  }

  const tokenHash = url.searchParams.get("token_hash");
  if (!hasSession && tokenHash && isEmailOtpType(linkType)) {
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: linkType,
    });
    if (error) {
      hasSession = await hasStoredSession();
      if (!hasSession) throw error;
    } else {
      hasSession = Boolean(data.session);
    }
  }

  if (!hasSession) hasSession = await hasStoredSession();

  const accessToken = hashParams.get("access_token") ?? url.searchParams.get("access_token");
  const refreshToken = hashParams.get("refresh_token") ?? url.searchParams.get("refresh_token");
  if (!hasSession && accessToken && refreshToken && (!expectedType || linkType === expectedType)) {
    const { data, error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (error) throw error;
    hasSession = Boolean(data.session);
  }

  if (!hasSession) {
    throw new Error(
      expectedType === "recovery"
        ? "The reset session is missing or expired. Request a new reset link and open it in this browser."
        : "This sign-in link is invalid, expired, or already used.",
    );
  }

  const authParams = [
    "token_hash",
    "type",
    "code",
    "access_token",
    "refresh_token",
    "expires_in",
    "token_type",
    "error",
    "error_code",
    "error_description",
    "error_uri",
  ];
  if (
    authParams.some((key) => url.searchParams.has(key)) ||
    authParams.some((key) => hashParams.has(key))
  ) {
    for (const key of authParams) url.searchParams.delete(key);
    url.hash = "";
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}`);
  }
}
