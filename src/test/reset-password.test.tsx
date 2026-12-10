import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { auth } = vi.hoisted(() => ({
  auth: {
    getSession: vi.fn(),
    verifyOtp: vi.fn(),
    exchangeCodeForSession: vi.fn(),
    setSession: vi.fn(),
    updateUser: vi.fn(),
  },
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth },
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
  createFileRoute: () => (options: { component: () => ReactNode }) => options,
}));
vi.mock("../components/SiteHeader", () => ({ SiteHeader: () => null }));

import { ResetPasswordForm } from "../routes/reset-password";

describe("ResetPasswordForm", () => {
  const session = { user: { id: "user-id" } };

  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, "", "/reset-password");
    auth.getSession.mockResolvedValue({ data: { session }, error: null });
    auth.verifyOtp.mockResolvedValue({ data: { session }, error: null });
    auth.exchangeCodeForSession.mockResolvedValue({ data: { session }, error: null });
    auth.setSession.mockResolvedValue({ data: { session }, error: null });
    auth.updateUser.mockResolvedValue({ error: null });
  });

  it("verifies recovery token hashes from email links before showing the form", async () => {
    window.history.replaceState({}, "", "/reset-password?type=recovery&token_hash=one-time-token");

    render(<ResetPasswordForm />);

    expect(await screen.findByLabelText("New password")).toBeInTheDocument();
    expect(auth.verifyOtp).toHaveBeenCalledWith({
      token_hash: "one-time-token",
      type: "recovery",
    });
    expect(window.location.search).toBe("");
  });

  it("establishes a session from recovery tokens in the URL fragment", async () => {
    auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    window.history.replaceState(
      {},
      "",
      "/reset-password#access_token=access-token&refresh_token=refresh-token&type=recovery",
    );

    render(<ResetPasswordForm />);

    expect(await screen.findByLabelText("New password")).toBeInTheDocument();
    expect(auth.setSession).toHaveBeenCalledWith({
      access_token: "access-token",
      refresh_token: "refresh-token",
    });
    expect(window.location.hash).toBe("");
  });

  it("exchanges PKCE codes from recovery links before showing the form", async () => {
    auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    window.history.replaceState({}, "", "/reset-password?code=one-time-code");

    render(<ResetPasswordForm />);

    expect(await screen.findByLabelText("New password")).toBeInTheDocument();
    expect(auth.exchangeCodeForSession).toHaveBeenCalledWith("one-time-code");
    expect(window.location.search).toBe("");
  });

  it("asks the user to request a fresh link when no auth session exists", async () => {
    auth.getSession.mockResolvedValue({ data: { session: null }, error: null });

    render(<ResetPasswordForm />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The reset session is missing or expired.",
    );
    expect(screen.queryByLabelText("New password")).not.toBeInTheDocument();
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("requires matching passwords before updating the account", async () => {
    render(<ResetPasswordForm />);
    await screen.findByLabelText("New password");

    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "new-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirm new password"), {
      target: { value: "different-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update password" }));

    expect(await screen.findByText("Passwords do not match.")).toBeInTheDocument();
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("updates the password and provides a continue link", async () => {
    render(<ResetPasswordForm />);
    await screen.findByLabelText("New password");

    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "new-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirm new password"), {
      target: { value: "new-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update password" }));

    await waitFor(() => expect(auth.updateUser).toHaveBeenCalledWith({ password: "new-password" }));
    expect(
      await screen.findByText("Your password has been updated. You are now signed in."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continue to Dream Fusion" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("explains how to recover when Supabase reports a missing session during update", async () => {
    auth.updateUser.mockResolvedValue({ error: new Error("Auth session missing!") });
    render(<ResetPasswordForm />);
    await screen.findByLabelText("New password");

    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "new-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirm new password"), {
      target: { value: "new-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update password" }));

    expect(await screen.findByText(/reset session is missing or expired/i)).toBeInTheDocument();
  });
});
