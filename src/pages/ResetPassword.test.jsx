import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ResetPassword from "./ResetPassword";
import { NotificationProvider } from "../context/NotificationContext";
import Toast from "../components/Toast";
import { API } from "../lib/api";

vi.mock("../lib/api", () => ({
  API: {
    post: vi.fn(),
  },
  touchAuthEpoch: vi.fn(),
}));

const renderPage = (initialEntry) =>
  render(
    <NotificationProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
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
  });

  it("shows an invalid link message when the token is missing", () => {
    renderPage("/reset-password");
    expect(screen.getByText("Invalid reset link")).toBeInTheDocument();
  });

  it("warns when the passwords do not match", async () => {
    const user = userEvent.setup();
    renderPage("/reset-password?token=reset-token");

    await user.type(screen.getByPlaceholderText("New password"), "password1");
    await user.type(
      screen.getByPlaceholderText("Confirm new password"),
      "password2",
    );
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    expect(
      await screen.findByText("Passwords do not match."),
    ).toBeInTheDocument();
    expect(API.post).not.toHaveBeenCalled();
  });

  it("resets the password, stores the signed-in user, and navigates home", async () => {
    const user = userEvent.setup();
    API.post.mockResolvedValue({
      data: {
        _id: "user-1",
        email: "customer@example.com",
        message: "Password reset successful",
      },
    });

    renderPage("/reset-password?token=reset-token");

    await user.type(screen.getByPlaceholderText("New password"), "password1");
    await user.type(
      screen.getByPlaceholderText("Confirm new password"),
      "password1",
    );
    await user.click(screen.getByRole("button", { name: "Reset password" }));

    expect(await screen.findByText("Home page")).toBeInTheDocument();
    expect(API.post).toHaveBeenCalledWith("/auth/reset-password", {
      token: "reset-token",
      password: "password1",
    });
    expect(JSON.parse(localStorage.getItem("userInfo"))).toEqual({
      _id: "user-1",
      email: "customer@example.com",
    });
  });
});
