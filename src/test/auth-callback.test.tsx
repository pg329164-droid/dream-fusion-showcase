import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { auth, navigate } = vi.hoisted(() => ({
  auth: {
    exchangeCodeForSession: vi.fn(),
    getSession: vi.fn(),
    setSession: vi.fn(),
    signInWithOtp: vi.fn(),
    verifyOtp: vi.fn(),
  },
  navigate: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
  useNavigate: () => navigate,
  createFileRoute: () => (options: { component: () => ReactNode }) => options,
}));
vi.mock("../components/SiteHeader", () => ({ SiteHeader: () => null }));

import { AuthCallbackPage } from "../components/AuthCallbackPage";

describe("AuthCallbackPage", () => {
  const session = { user: { id: "user-id" } };

  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, "", "/auth/callback");
    auth.exchangeCodeForSession.mockResolvedValue({ data: { session }, error: null });
    auth.getSession.mockResolvedValue({ data: { session }, error: null });
    auth.setSession.mockResolvedValue({ data: { session }, error: null });
    auth.signInWithOtp.mockResolvedValue({ error: null });
    auth.verifyOtp.mockResolvedValue({ data: { session }, error: null });
  });

  it("exchanges PKCE codes and redirects to the store", async () => {
    window.history.replaceState({}, "", "/auth/callback?code=one-time-code");

    render(<AuthCallbackPage />);

    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: "/" }));
    expect(auth.exchangeCodeForSession).toHaveBeenCalledWith("one-time-code");
    expect(window.location.search).toBe("");
  });

  it("redirects an existing session without requiring a code", async () => {
    render(<AuthCallbackPage />);

    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: "/" }));
    expect(auth.exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("accepts hash tokens when there is no query code", async () => {
    auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    window.history.replaceState(
      {},
      "",
      "/auth/callback#access_token=access-token&refresh_token=refresh-token&type=magiclink",
    );

    render(<AuthCallbackPage />);

    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: "/" }));
    expect(auth.setSession).toHaveBeenCalledWith({
      access_token: "access-token",
      refresh_token: "refresh-token",
    });
    expect(window.location.hash).toBe("");
  });

  it("verifies magic-link token hashes and redirects", async () => {
    window.history.replaceState({}, "", "/auth/callback?type=magiclink&token_hash=one-time-token");

    render(<AuthCallbackPage />);

    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: "/" }));
    expect(auth.verifyOtp).toHaveBeenCalledWith({
      token_hash: "one-time-token",
      type: "magiclink",
    });
  });

  it("shows a friendly error and allows requesting a fresh sign-in link", async () => {
    auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    render(<AuthCallbackPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This sign-in link is invalid, expired, or already used.",
    );
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "member@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Resend Sign-In Link" }));

    expect(await screen.findByText(/new sign-in link has been sent/i)).toBeInTheDocument();
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: "member@example.com",
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        shouldCreateUser: false,
      },
    });
    expect(screen.getByRole("link", { name: "Back to Sign In" })).toHaveAttribute("href", "/login");
  });
});
