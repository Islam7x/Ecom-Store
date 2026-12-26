import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { API } from "../lib/api";
import { useCart } from "../context/CartContext";
import { formatMoney } from "../lib/format";

const MAX_POLLS = 8;
const POLL_INTERVAL_MS = 2000;

const CheckoutSuccess = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const { clearCart } = useCart();
  const [status, setStatus] = useState(sessionId ? "verifying" : "missing");
  const [order, setOrder] = useState(null);

  useEffect(() => {
    if (!sessionId) return undefined;

    let cancelled = false;
    let timer;
    let attempts = 0;

    const verify = async () => {
      attempts += 1;
      try {
        const { data } = await API.get(
          `/checkout/session/${encodeURIComponent(sessionId)}`,
        );
        if (cancelled) return;
        setOrder(data);
        if (data.paid) {
          clearCart();
          setStatus("paid");
          return;
        }
        if (attempts >= MAX_POLLS) {
          setStatus("pending");
          return;
        }
      } catch (error) {
        if (cancelled) return;
        if (error.status === 404 || error.status === 400) {
          setStatus("invalid");
          return;
        }
        if (attempts >= MAX_POLLS) {
          setStatus("error");
          return;
        }
      }
      timer = window.setTimeout(verify, POLL_INTERVAL_MS);
    };

    verify();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [sessionId, clearCart]);

  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-4 text-center">
      {status === "verifying" && (
        <>
          <div className="mb-6 h-16 w-16 animate-spin rounded-full border-4 border-[#1a146b] border-t-transparent" />
          <h1 className="mb-3 text-3xl font-bold text-[#1a146b]">
            Confirming your payment…
          </h1>
          <p className="text-[#474651]">
            Please wait while we verify your order with Stripe.
          </p>
        </>
      )}

      {status === "paid" && (
        <>
          <div className="mb-6 flex h-24 w-24 animate-bounce items-center justify-center rounded-full bg-green-100 text-5xl text-green-600 dark:bg-green-950 dark:text-green-400">
            ✓
          </div>
          <h1 className="mb-4 text-5xl font-black text-gray-900 dark:text-gray-50">
            Payment Received!
          </h1>
          <p className="max-w-md text-xl text-gray-600 dark:text-gray-400">
            Your order has been placed successfully. A confirmation email is on
            its way{order?.total ? ` — total ${formatMoney(order.total)}` : ""}.
          </p>
        </>
      )}

      {status === "pending" && (
        <>
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-yellow-100 text-4xl text-yellow-700">
            ⏳
          </div>
          <h1 className="mb-3 text-3xl font-bold text-gray-900 dark:text-gray-50">
            Payment processing
          </h1>
          <p className="max-w-md text-gray-600 dark:text-gray-400">
            Stripe is still confirming this payment. Your order will update
            automatically — you can track its status under Your Orders.
          </p>
        </>
      )}

      {status === "missing" && (
        <>
          <h1 className="mb-3 text-3xl font-bold text-gray-900 dark:text-gray-50">
            No checkout session found
          </h1>
          <p className="max-w-md text-gray-600 dark:text-gray-400">
            This page only confirms payments that came from Stripe checkout.
            Check your orders to review recent purchases.
          </p>
        </>
      )}

      {(status === "invalid" || status === "error") && (
        <>
          <h1 className="mb-3 text-3xl font-bold text-gray-900 dark:text-gray-50">
            We couldn&apos;t verify that payment
          </h1>
          <p className="max-w-md text-gray-600 dark:text-gray-400">
            If you were charged, your order will still appear in Your Orders.
            Contact support if you need help.
          </p>
        </>
      )}

      {status !== "verifying" && (
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            to="/orders"
            className="rounded-2xl bg-[#1a146b] px-10 py-4 font-bold text-white shadow-xl transition-all hover:bg-[#13104f]"
          >
            View orders
          </Link>
          <Link
            to="/"
            className="rounded-2xl border border-[#1a146b] px-10 py-4 font-bold text-[#1a146b] transition-all hover:bg-[#f6f2fa]"
          >
            Continue shopping
          </Link>
        </div>
      )}
    </div>
  );
};

export default CheckoutSuccess;
