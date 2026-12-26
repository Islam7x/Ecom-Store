import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import CheckoutSuccess from "./CheckoutSuccess";
import { API } from "../lib/api";

const clearCart = vi.fn();

vi.mock("../context/CartContext", () => ({
  useCart: () => ({ clearCart }),
}));

vi.mock("../lib/api", () => ({
  API: {
    get: vi.fn(),
  },
}));

const renderPage = (url) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <CheckoutSuccess />
    </MemoryRouter>,
  );

describe("Checkout success page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows a missing-session state without calling the API", () => {
    renderPage("/success");
    expect(screen.getByText("No checkout session found")).toBeInTheDocument();
    expect(API.get).not.toHaveBeenCalled();
    expect(clearCart).not.toHaveBeenCalled();
  });

  it("clears the cart once a paid session is verified", async () => {
    API.get.mockResolvedValue({
      data: { paid: true, status: "paid", total: 42 },
    });

    renderPage("/success?session_id=cs_test_123");

    expect(await screen.findByText("Payment Received!")).toBeInTheDocument();
    expect(API.get).toHaveBeenCalledWith("/checkout/session/cs_test_123");
    await waitFor(() => expect(clearCart).toHaveBeenCalledTimes(1));
  });

  it("handles invalid sessions without clearing the cart", async () => {
    API.get.mockRejectedValue(
      Object.assign(new Error("Not found"), { status: 404 }),
    );

    renderPage("/success?session_id=cs_missing");

    expect(
      await screen.findByText("We couldn't verify that payment"),
    ).toBeInTheDocument();
    expect(clearCart).not.toHaveBeenCalled();
  });
});
