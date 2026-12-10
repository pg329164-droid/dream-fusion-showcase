import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { auth, navigate } = vi.hoisted(() => ({
  auth: {
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    signInWithOtp: vi.fn(),
    verifyOtp: vi.fn(),
    resend: vi.fn(),
    resetPasswordForEmail: vi.fn(),
  },
  navigate: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
  useNavigate: () => navigate,
}));
vi.mock("../components/SiteHeader", () => ({ SiteHeader: () => null }));

import { AuthForm } from "../components/AuthForm";

describe("AuthForm email verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.signUp.mockResolvedValue({
      data: { user: { identities: [{ identity_id: "identity" }] }, session: null },
      error: null,
    });
    auth.verifyOtp.mockResolvedValue({ error: null });
    auth.resend.mockResolvedValue({ error: null });
    auth.resetPasswordForEmail.mockResolvedValue({ error: null });
    auth.signInWithPassword.mockResolvedValue({ error: null });
    auth.signInWithOtp.mockResolvedValue({ error: null });
  });

  it("requests a code, supports resend, and verifies the signup", async () => {
    render(<AuthForm mode="signup" />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "new@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret123" } });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByLabelText("Verification code")).toBeInTheDocument();
    expect(auth.signUp).toHaveBeenCalledWith({
      email: "new@example.com",
      password: "secret123",
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });

    fireEvent.click(screen.getByRole("button", { name: "Resend code" }));
    await waitFor(() =>
      expect(auth.resend).toHaveBeenCalledWith({ type: "signup", email: "new@example.com" }),
    );
    expect(await screen.findByText(/Supabase accepted the resend request/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Verification code"), { target: { value: "12a4567" } });
    expect(screen.getByLabelText("Verification code")).toHaveValue("124567");
    fireEvent.click(screen.getByRole("button", { name: "Verify code" }));

    await waitFor(() =>
      expect(auth.verifyOtp).toHaveBeenCalledWith({
        email: "new@example.com",
        token: "124567",
        type: "signup",
        options: { redirectTo: window.location.origin },
      }),
    );
    expect(navigate).toHaveBeenCalledWith({ to: "/" });
  });

  it("offers login when Supabase reports an existing account", async () => {
    auth.signUp.mockResolvedValue({
      data: { user: { identities: [] }, session: null },
      error: null,
    });
    render(<AuthForm mode="signup" />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "existing@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret123" } });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(
      await screen.findByText("An account with this email already exists. Log in instead."),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Verification code")).not.toBeInTheDocument();
  });

  it("sends a password recovery link to the reset route", async () => {
    render(<AuthForm mode="login" />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "admin@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(await screen.findByText(/password reset link has been sent/i)).toBeInTheDocument();
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("admin@example.com", {
      redirectTo: `${window.location.origin}/reset-password`,
    });
  });

  it("sends a magic link to the auth callback for existing accounts", async () => {
    render(<AuthForm mode="login" />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "member@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Email me a sign-in link" }));

    expect(await screen.findByText(/sign-in link has been sent/i)).toBeInTheDocument();
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: "member@example.com",
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        shouldCreateUser: false,
      },
    });
  });
});
