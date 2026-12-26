import { useState } from "react";
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useDeliveryLocation } from "../context/LocationContext";
import AddressFormModal from "../components/AddressFormModal";
import CartEmptyState from "../components/cart/CartEmptyState";
import CartItem from "../components/cart/CartItem";
import CartOrderSummary from "../components/cart/CartOrderSummary";
import { useCartCheckout } from "../hooks/useCartCheckout";
import { productId } from "../lib/format";

const Cart = () => {
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const { cart, cartCount, addToCart, removeFromCart, deleteFromCart } =
    useCart();
  const { location, selectedAddress, calculateShipping } =
    useDeliveryLocation();
  const checkout = useCartCheckout({
    cart,
    location,
    selectedAddress,
    calculateShipping,
  });
  const {
    appliedCouponCode,
    applyCoupon,
    availableCoupons,
    couponInput,
    couponMessage,
    handleStripeCheckout,
    loading,
    quote,
    quoteLoading,
    removeCoupon,
    setCouponInput,
    shippingCost,
    shippingLabel,
    summary,
  } = checkout;
  if (cartCount === 0) return <CartEmptyState />;

  return (
    <main className="w-full px-2 pt-5 pb-10 sm:px-3 lg:px-4">
      <div className="mb-5">
        <h1 className="brand-heading text-5xl font-bold text-[#1a146b]">
          Your Bag
        </h1>
        <p className="mt-1 text-lg text-[#474651]">
          Review and manage the exquisite items in your selection.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-8">
          {cart.map((item) => (
            <CartItem
              key={productId(item)}
              item={item}
              onAdd={addToCart}
              onRemove={removeFromCart}
              onDelete={deleteFromCart}
            />
          ))}

          <Link
            to="/"
            className="inline-flex font-semibold text-[#1a146b] transition hover:-translate-x-1"
          >
            Back to shopping
          </Link>
        </section>

        <CartOrderSummary
          appliedCouponCode={appliedCouponCode}
          applyCoupon={applyCoupon}
          availableCoupons={availableCoupons}
          couponInput={couponInput}
          couponMessage={couponMessage}
          handleCheckout={handleStripeCheckout}
          loading={loading}
          location={location}
          onAddAddress={() => setAddressModalOpen(true)}
          quote={quote}
          quoteLoading={quoteLoading}
          removeCoupon={removeCoupon}
          selectedAddress={selectedAddress}
          setCouponInput={setCouponInput}
          shippingCost={shippingCost}
          shippingLabel={shippingLabel}
          summary={summary}
        />
      </div>

      <AddressFormModal
        open={addressModalOpen}
        onClose={() => setAddressModalOpen(false)}
      />
    </main>
  );
};

export default Cart;
