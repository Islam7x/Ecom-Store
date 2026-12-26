import DeliveryAddressCard from "../DeliveryAddressCard";
import { formatMoney } from "../../lib/format";

const CartOrderSummary = ({
  appliedCouponCode,
  applyCoupon,
  availableCoupons,
  couponInput,
  couponMessage,
  handleCheckout,
  loading,
  location,
  onAddAddress,
  quote,
  quoteLoading,
  removeCoupon,
  selectedAddress,
  setCouponInput,
  shippingCost,
  shippingLabel,
  summary,
}) => (
  <aside className="lg:sticky lg:top-28 lg:col-span-4">
    <div className="rounded-2xl border border-[#c8c5d3] bg-[#eae7ef] p-8 shadow-md">
      <h2 className="brand-heading text-2xl font-semibold text-[#1b1b21]">
        Order Summary
      </h2>

      <div className="mt-5">
        <DeliveryAddressCard onAddAddress={onAddAddress} />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          applyCoupon(couponInput);
        }}
        className="mt-6"
      >
        <label
          htmlFor="coupon-code"
          className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#777682]"
        >
          Promo code
        </label>
        {appliedCouponCode ? (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[#1a146b]/30 bg-[#1a146b]/5 px-3 py-2.5">
            <span className="text-sm font-bold text-[#1a146b]">
              {appliedCouponCode} applied
            </span>
            <button
              type="button"
              onClick={removeCoupon}
              className="cursor-pointer text-xs font-semibold text-[#ba1a1a] hover:underline"
            >
              Remove
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              id="coupon-code"
              type="text"
              value={couponInput}
              onChange={(event) =>
                setCouponInput(event.target.value.toUpperCase())
              }
              placeholder="Enter code"
              className="min-w-0 flex-1 rounded-lg border border-[#c8c5d3] bg-white px-3 py-2.5 text-sm uppercase outline-none focus:border-[#312e81] focus:ring-2 focus:ring-[#312e81]/10"
            />
            <button
              type="submit"
              disabled={quoteLoading}
              className="cursor-pointer rounded-lg bg-[#312e81] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#1a146b] disabled:opacity-60"
            >
              Apply
            </button>
          </div>
        )}
        {couponMessage && (
          <p role="alert" className="mt-2 text-sm text-[#ba1a1a]">
            {couponMessage}
          </p>
        )}
        {!appliedCouponCode && availableCoupons.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {availableCoupons.slice(0, 4).map((coupon) => (
              <button
                key={coupon.code}
                type="button"
                onClick={() => applyCoupon(coupon.code)}
                title={coupon.description || coupon.code}
                className="cursor-pointer rounded-full border border-dashed border-[#8b86b8] px-3 py-1 text-xs font-semibold text-[#1a146b] transition hover:bg-white"
              >
                {coupon.code}
              </button>
            ))}
          </div>
        )}
      </form>

      <div className="mt-6 space-y-4 text-[#474651]">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatMoney(summary.subtotal)}</span>
        </div>
        {summary.discount > 0 && (
          <div className="flex justify-between font-semibold text-[#1a146b]">
            <span>
              Discount
              {quote?.couponCode || appliedCouponCode
                ? ` (${quote?.couponCode || appliedCouponCode})`
                : ""}
            </span>
            <span>-{formatMoney(summary.discount)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span>
            Shipping to{" "}
            {selectedAddress ? selectedAddress.cityArea : location.name}
          </span>
          <span className="font-medium text-[#006f64]">{shippingLabel}</span>
        </div>
        {shippingCost > 0 && summary.subtotal < location.freeShippingMin && (
          <p className="text-sm text-[#1a146b]">
            Add {formatMoney(location.freeShippingMin - summary.subtotal)} more
            for free shipping to {location.name}.
          </p>
        )}
        <p className="text-sm text-[#777682]">
          Estimated delivery: {location.deliveryDays} business days
        </p>
        <div className="flex justify-between">
          <span>Estimated Tax</span>
          <span>{summary.tax === null ? "—" : formatMoney(summary.tax)}</span>
        </div>
        <div className="h-px bg-[#c8c5d3]" />
        <div className="brand-heading flex justify-between text-2xl font-semibold text-[#1a146b]">
          <span>Total</span>
          <span>{formatMoney(summary.total)}</span>
        </div>
        {quoteLoading && (
          <p className="text-right text-xs text-[#777682]">Updating totals…</p>
        )}
      </div>

      <button
        onClick={handleCheckout}
        disabled={loading || quoteLoading}
        className="mt-8 flex w-full items-center justify-center gap-3 rounded-lg bg-[#1a146b] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#312e81] active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
      >
        {loading ? (
          <>
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            Processing...
          </>
        ) : (
          "Pay with Stripe"
        )}
      </button>

      <p className="mt-4 text-sm text-[#777682]">
        Secure checkout powered by Stripe. Sign in is required.
      </p>
    </div>
  </aside>
);

export default CartOrderSummary;
