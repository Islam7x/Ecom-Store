import { Link, useNavigate } from "react-router-dom";
import { Heart } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import {
  formatMoney,
  isRecentlyAdded,
  PLACEHOLDER_IMAGE,
  productId,
} from "../lib/format";

const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const { addToCart, removeFromCart, cart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const id = productId(product);
  const currentStock = Number.isFinite(Number(product.stock))
    ? Number(product.stock)
    : 0;
  const cartItem = cart.find((item) => productId(item) === id);
  const quantityInCart = cartItem ? cartItem.quantity : 0;
  const isSoldOut = currentStock <= 0;
  const isAtMaxStock = quantityInCart >= currentStock;
  const saved = isInWishlist(product);
  const showNew = isRecentlyAdded(product);

  return (
    <article
      className={`ambient-card group flex flex-col overflow-hidden rounded-2xl bg-white transition-all duration-300 cursor-pointer ${
        isSoldOut ? "opacity-70" : ""
      }`}
      onClick={() => navigate(`/product/${id}`)}
    >
      <div className="relative aspect-4/3 overflow-hidden bg-[#f0ecf4]">
        <img
          src={product.image || PLACEHOLDER_IMAGE}
          alt={product.name}
          className={`h-full w-full object-cover transition-transform duration-500 ${
            !isSoldOut ? "group-hover:scale-110" : ""
          }`}
          onError={(event) => {
            event.currentTarget.src = PLACEHOLDER_IMAGE;
          }}
        />
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {showNew && (
            <div className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#1a146b] shadow-sm">
              New
            </div>
          )}
          {!isSoldOut && currentStock <= 5 && (
            <div className="rounded-full bg-[#ffdad6] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#ba1a1a] shadow-sm">
              Low stock
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            toggleWishlist(product);
          }}
          className="absolute right-3 top-3 rounded-full bg-white/95 p-1.5 shadow-sm transition hover:scale-105"
          aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
        >
          <Heart
            size={16}
            className={
              saved ? "fill-[#ba1a1a] text-[#ba1a1a]" : "text-[#474651]"
            }
          />
        </button>
        {isSoldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#1a146b]/45 backdrop-blur-[2px]">
            <span className="rounded-full bg-white px-4 py-2 text-xs font-black uppercase tracking-wider text-[#1b1b21] shadow-xl">
              Sold Out
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-[#777682]">
          {product.category || "Marketplace"}
        </p>
        <h3 className="brand-heading line-clamp-2 text-base font-semibold leading-snug text-[#1b1b21]">
          {product.name}
        </h3>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="brand-heading text-xl font-semibold text-[#1a146b]">
            {formatMoney(product.price)}
          </span>

          {quantityInCart === 0 ? (
            <button
              disabled={isSoldOut}
              onClick={(e) => {
                e.stopPropagation();
                addToCart(product);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold text-white transition-all active:scale-95 ${
                isSoldOut
                  ? "cursor-not-allowed bg-[#777682]"
                  : "cursor-pointer bg-[#1a146b] hover:bg-[#13104f]"
              }`}
            >
              Add to Cart
            </button>
          ) : (
            <div
              className="flex items-center gap-1.5 rounded-full border border-[#c8c5d3] bg-[#f6f2fa] px-1.5 py-0.5"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => removeFromCart(id)}
                className="flex cursor-pointer h-7 w-7 items-center justify-center rounded-full text-base font-bold text-[#474651] transition hover:bg-white hover:text-[#ba1a1a]"
                aria-label={`Remove one ${product.name}`}
              >
                -
              </button>
              <span className="w-5 text-center text-xs font-bold text-[#1b1b21]">
                {quantityInCart}
              </span>
              <button
                disabled={isAtMaxStock}
                onClick={() => addToCart(product)}
                className={`flex h-7 w-7 items-center justify-center rounded-full text-base font-bold transition ${
                  isAtMaxStock
                    ? "cursor-not-allowed text-[#c8c5d3]"
                    : "cursor-pointer text-[#474651] hover:bg-white hover:text-[#1a146b]"
                }`}
                aria-label={`Add one ${product.name}`}
              >
                +
              </button>
            </div>
          )}
        </div>
        <Link
          to={`/product/${id}`}
          className="mt-2 text-xs font-semibold text-[#1a146b] hover:underline"
          onClick={(event) => event.stopPropagation()}
        >
          View details
        </Link>
      </div>
    </article>
  );
};

export default ProductCard;
