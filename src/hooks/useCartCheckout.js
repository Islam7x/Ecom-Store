import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useNotification } from "./useNotification";
import { API } from "../lib/api";
import { formatMoney, productId } from "../lib/format";
import { getCurrentUser } from "../lib/user";

export const useCartCheckout = ({
  cart,
  location,
  selectedAddress,
  calculateShipping,
}) => {
  const [loading, setLoading] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState("");
  const [couponMessage, setCouponMessage] = useState("");
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteVersion, setQuoteVersion] = useState(0);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const checkoutKeyRef = useRef(null);
  const notify = useNotification();
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    API.get("/coupons")
      .then(({ data }) => {
        if (!cancelled) setAvailableCoupons(data?.coupons || []);
      })
      .catch(() => {
        // Coupons are optional; the cart works without the public list.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const items = cart
      .map((item) => ({
        id: productId(item),
        quantity: item.quantity,
      }))
      .filter((item) => /^[a-f\d]{24}$/i.test(String(item.id || "")));

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      if (items.length === 0) {
        if (!cancelled) {
          setQuote(null);
          setQuoteLoading(false);
        }
        return;
      }

      if (!cancelled) setQuoteLoading(true);
      try {
        const payload = {
          items,
          location: {
            id: location.id,
            name: location.name,
            governorate: location.governorate,
          },
        };
        if (appliedCouponCode) payload.couponCode = appliedCouponCode;
        const { data } = await API.post("/checkout/quote", payload);
        if (!cancelled) setQuote(data);
      } catch (error) {
        if (cancelled) return;
        if (appliedCouponCode) {
          setCouponMessage(error.message || "Coupon could not be applied.");
          setAppliedCouponCode("");
        }
      } finally {
        if (!cancelled) setQuoteLoading(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    cart,
    location.id,
    location.name,
    location.governorate,
    appliedCouponCode,
    quoteVersion,
  ]);

  const applyCoupon = (rawCode) => {
    const code = String(rawCode || "")
      .trim()
      .toUpperCase();
    if (!code) {
      notify.warning("Enter a coupon code.");
      return;
    }
    setCouponInput(code);
    setCouponMessage("");
    setAppliedCouponCode(code);
    setQuoteVersion((version) => version + 1);
  };

  const removeCoupon = () => {
    setAppliedCouponCode("");
    setCouponInput("");
    setCouponMessage("");
  };

  const handleStripeCheckout = async () => {
    if (!getCurrentUser()) {
      notify.warning("Sign in to complete checkout.");
      navigate("/login", { state: { from: "/cart" } });
      return;
    }

    setLoading(true);
    try {
      if (!checkoutKeyRef.current) {
        checkoutKeyRef.current =
          globalThis.crypto?.randomUUID?.() ||
          `checkout-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      }

      const { data } = await API.post(
        "/checkout/session",
        {
          items: cart.map((item) => ({
            id: productId(item),
            quantity: item.quantity,
          })),
          location: {
            id: location.id,
            name: location.name,
            governorate: location.governorate,
          },
          ...(appliedCouponCode ? { couponCode: appliedCouponCode } : {}),
          address: selectedAddress
            ? {
                fullName: selectedAddress.fullName,
                mobile: selectedAddress.mobile,
                street: selectedAddress.street,
                building: selectedAddress.building,
                cityArea: selectedAddress.cityArea,
                district: selectedAddress.district,
                governorate: selectedAddress.governorate,
                landmark: selectedAddress.landmark,
                addressType: selectedAddress.addressType,
              }
            : undefined,
        },
        { headers: { "Idempotency-Key": checkoutKeyRef.current } },
      );

      if (data?.url) {
        window.location.href = data.url;
        return;
      }

      notify.error("Checkout did not return a payment URL.");
    } catch (error) {
      checkoutKeyRef.current = null;
      if (error.status === 401) {
        notify.warning("Sign in to complete checkout.");
        navigate("/login", { state: { from: "/cart" } });
      } else {
        notify.error(error.message || "Checkout failed");
      }
    } finally {
      setLoading(false);
    }
  };

  const itemSubtotal = cart.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0,
  );
  const fallbackShipping = calculateShipping(itemSubtotal);
  const summary = quote || {
    subtotal: itemSubtotal,
    discount: 0,
    shippingCost: fallbackShipping,
    tax: null,
    total: itemSubtotal + fallbackShipping,
  };
  const shippingCost = summary.shippingCost;
  const shippingLabel = shippingCost === 0 ? "Free" : formatMoney(shippingCost);

  return {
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
  };
};
