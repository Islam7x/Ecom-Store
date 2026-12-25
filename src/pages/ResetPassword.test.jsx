import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ResetPassword from "./ResetPassword";
import { NotificationProvider } from "../context/NotificationContext";
import Toast from "../components/Toast";
import { exchangeSupabaseSession } from "../lib/auth";

const { supabaseAuth } = vi.hoisted(() => ({
  supabaseAuth: { getSession: vi.fn(), updateUser: vi.fn() },
}));

vi.mock("../lib/supabase", () => ({
  getSupabaseClient: () => ({ auth: supabaseAuth }),
}));

vi.mock("../lib/auth", () => ({
  exchangeSupabaseSession: vi.fn(),
}));

const renderPage = () =>
  render(
    <NotificationProvider>
      <MemoryRouter initialEntries={["/reset-password"]}>
        <Routes>
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/forgot-password" element={<div>Forgot page</div>} />
          <Route path="/" element={<div>Home page</div>} />
        </Routes>
        <Toast />
      </MemoryRouter>
    </NotificationProvider>,
  );

describe("ResetPassword", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    supabaseAuth.getSession.mockResolvedValue({
      data: { session: { access_token: "recovery-token" } },
      error: null,
    });
    supabaseAuth.updateUser.mockResolvedValue({ error: null });
    exchangeSupabaseSession.mockImplementation(async () => {
      localStorage.setItem(
        "userInfo",
        JSON.stringify({
          _id: "user-1",
          email: "customer@example.com",
        }),
      );
      return {
        _id: "user-1",
        email: "customer@example.com",
      };
    });
  });

  it("shows an invalid link message when Supabase has no recovery session", async () => {
    supabaseAuth.getSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    renderPage();
    expect(await screen.findByText("Invalid reset link")).toBeInTheDocument();
  });

  it("warns when the passwords do not match", async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole("button", { name: "Reset password" });
    await user.type(screen.getByPlaceholderText("New password"), "password1");
    await user.type(
      screen.getByPlaceholderText("Confirm new password"),
      "password2",
    );
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    expect(
      await screen.findByText("Passwords do not match."),
    ).toBeInTheDocument();
    expect(supabaseAuth.updateUser).not.toHaveBeenCalled();
  });

  it("updates the password through Supabase and rotates app sessions", async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole("button", { name: "Reset password" });
    await user.type(screen.getByPlaceholderText("New password"), "password1");
    await user.type(
      screen.getByPlaceholderText("Confirm new password"),
      "password1",
    );
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    expect(await screen.findByText("Home page")).toBeInTheDocument();
    expect(supabaseAuth.updateUser).toHaveBeenCalledWith({
      password: "password1",
    });
    expect(exchangeSupabaseSession).toHaveBeenCalledWith(
      { access_token: "recovery-token" },
      { invalidateExistingSessions: true },
    );
    expect(JSON.parse(localStorage.getItem("userInfo"))).toEqual({
      _id: "user-1",
      email: "customer@example.com",
    });
  });
});
