import { describe, expect, it } from "vitest";
import { formatMoney, isRecentlyAdded, productId } from "./format";

describe("format helpers", () => {
  it("formats currency and falls back to zero for invalid values", () => {
    expect(formatMoney(12.5)).toBe("$12.50");
    expect(formatMoney("7.25")).toBe("$7.25");
    expect(formatMoney(null)).toBe("$0.00");
    expect(formatMoney("not-a-number")).toBe("$0.00");
  });

  it("resolves a product id from either _id or id", () => {
    expect(productId({ _id: "abc" })).toBe("abc");
    expect(productId({ id: "xyz" })).toBe("xyz");
    expect(productId(null)).toBeUndefined();
  });

  it("detects recently added products", () => {
    expect(isRecentlyAdded({ createdAt: new Date().toISOString() }, 21)).toBe(
      true,
    );
    expect(
      isRecentlyAdded(
        { createdAt: new Date(Date.now() - 40 * 86400000).toISOString() },
        21,
      ),
    ).toBe(false);
    expect(isRecentlyAdded({})).toBe(false);
  });
});
