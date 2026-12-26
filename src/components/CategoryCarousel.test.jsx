import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CategoryCarousel from "./CategoryCarousel";

const slides = [
  { id: "first", bg: "bg-white", content: <h2>First slide</h2> },
  { id: "second", bg: "bg-gray-100", content: <h2>Second slide</h2> },
];

describe("CategoryCarousel", () => {
  it("moves between slides and wraps around", () => {
    render(<CategoryCarousel slides={slides} />);

    const firstDot = screen.getByRole("button", { name: "Go to slide 1" });
    const secondDot = screen.getByRole("button", { name: "Go to slide 2" });
    expect(firstDot).toHaveAttribute("aria-current", "true");

    fireEvent.click(screen.getByRole("button", { name: "Previous slide" }));
    expect(secondDot).toHaveAttribute("aria-current", "true");

    fireEvent.click(screen.getByRole("button", { name: "Next slide" }));
    expect(firstDot).toHaveAttribute("aria-current", "true");
  });
});
