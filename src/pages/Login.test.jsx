import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Login from "./Login";
import { NotificationProvider } from "../context/NotificationContext";
import Toast from "../components/Toast";

const { supabaseAuth, appAuth } = vi.hoisted(() => ({
  supabaseAuth: {
    signUp: vi.fn(),
    signInWithPassword: vi.fn(),
    signInWithOAuth: vi.fn(),
    resend: vi.fn(),
  },
  appAuth: {
    exchangeSupabaseSession: vi.fn(),
    getAuthCallbackUrl: vi.fn(() => "http://localhost/auth/callback"),
    safeReturnTo: vi.fn((value) => value || "/"),
  },
}));

vi.mock("../lib/supabase", () => ({
  getSupabaseClient: () => ({ auth: supabaseAuth }),
  isSupabaseConfigured: true,
}));

vi.mock("../lib/auth", () => ({
  AUTH_RETURN_TO_KEY: "auth:returnTo",
  ...appAuth,
}));

const renderPage = (path) =>
  render(
    <NotificationProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Login />} />
          <Route path="/" element={<div>Store home</div>} />
        </Routes>
        <Toast />
      </MemoryRouter>
    </NotificationProvider>,
  );

describe("Supabase signup and login", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    supabaseAuth.signUp.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    supabaseAuth.signInWithPassword.mockResolvedValue({
      data: { session: { access_token: "confirmed-token" } },
      error: null,
    });
    supabaseAuth.resend.mockResolvedValue({ error: null });
    appAuth.exchangeSupabaseSession.mockResolvedValue({
      _id: "user-1",
      email: "customer@example.com",
    });
  });

  it("shows a pending state and allows resending the confirmation email", async () => {
    const user = userEvent.setup();
    renderPage("/signup");

    await user.type(screen.getByPlaceholderText("Full name"), "Customer Name");
    await user.type(
      screen.getByPlaceholderText("Email address"),
      "customer@example.com",
    );
    await user.type(
      screen.getByPlaceholderText("Password (8+ characters)"),
      "password123",
    );
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "verify your email",
    );
    expect(supabaseAuth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "customer@example.com",
        options: expect.objectContaining({
          emailRedirectTo: "http://localhost/auth/callback",
          data: { name: "Customer Name" },
        }),
      }),
    );

    await user.click(
      screen.getByRole("button", { name: "Resend verification email" }),
    );
    expect(supabaseAuth.resend).toHaveBeenCalledWith({
      type: "signup",
      email: "customer@example.com",
      options: { emailRedirectTo: "http://localhost/auth/callback" },
    });
  });

  it("exchanges a confirmed login for the app session", async () => {
    const user = userEvent.setup();
    renderPage("/login");

    await user.type(
      screen.getByPlaceholderText("Email address"),
      "customer@example.com",
    );
    await user.type(screen.getByPlaceholderText("Password"), "password123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText("Store home")).toBeInTheDocument();
    expect(appAuth.exchangeSupabaseSession).toHaveBeenCalledWith({
      access_token: "confirmed-token",
    });
  });
});
