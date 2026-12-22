import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import ForgotPassword from "./ForgotPassword";
import { NotificationProvider } from "../context/NotificationContext";
import Toast from "../components/Toast";
import { API } from "../lib/api";

vi.mock("../lib/api", () => ({
  API: {
    post: vi.fn(),
  },
}));

const renderPage = () =>
  render(
    <NotificationProvider>
      <MemoryRouter>
        <ForgotPassword />
        <Toast />
      </MemoryRouter>
    </NotificationProvider>,
  );

describe("ForgotPassword", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("submits the email and shows the confirmation state", async () => {
    const user = userEvent.setup();
    API.post.mockResolvedValue({
      data: {
        message: "If that email is registered, a reset link has been sent.",
      },
    });

    renderPage();

    await user.type(
      screen.getByPlaceholderText("Email address"),
      "customer@example.com",
    );
    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(API.post).toHaveBeenCalledWith("/auth/forgot-password", {
      email: "customer@example.com",
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "If that email is registered",
    );
    expect(
      await screen.findByText(
        "Check your inbox for password reset instructions.",
      ),
    ).toBeInTheDocument();
  });

  it("shows API errors as notifications", async () => {
    const user = userEvent.setup();
    API.post.mockRejectedValue(new Error("Too many requests"));

    renderPage();

    await user.type(
      screen.getByPlaceholderText("Email address"),
      "customer@example.com",
    );
    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(await screen.findByText("Too many requests")).toBeInTheDocument();
  });
});
