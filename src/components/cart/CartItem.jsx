import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { formatMoney, productId } from "../../lib/format";

const CartItem = ({ item, onAdd, onRemove, onDelete }) => {
  const itemId = productId(item);
  const maxStock = Number.isFinite(Number(item.stock))
    ? Number(item.stock)
    : Infinity;
  const atMax = item.quantity >= maxStock;

  return (
    <article className="ambient-card flex flex-col gap-6 rounded-2xl border border-[#f0ecf4] bg-white p-5 transition-all sm:flex-row">
      <Link
        to={`/product/${itemId}`}
        className="h-44 w-full overflow-hidden rounded-xl bg-[#f0ecf4] sm:w-44"
      >
        <img
          src={item.image}
          alt={item.name}
          className="h-full w-full object-cover"
        />
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <Link
              to={`/product/${itemId}`}
              className="brand-heading text-2xl font-semibold text-[#1b1b21] hover:underline"
            >
              {item.name}
            </Link>
            <p className="mt-2 text-[#474651]">
              {item.category || "Marketplace"} · {formatMoney(item.price)} each
            </p>
          </div>
          <button
            type="button"
            onClick={() => onDelete(itemId)}
            aria-label={`Remove ${item.name}`}
            title="Remove"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-red-600 transition hover:bg-red-50 hover:text-red-700"
          >
            <Trash2 className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 rounded-full border border-[#c8c5d3] bg-[#f6f2fa] px-4 py-2">
            <button
              type="button"
              onClick={() => onRemove(itemId)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-xl font-bold text-[#474651] transition hover:bg-white hover:text-[#ba1a1a]"
              aria-label={`Remove one ${item.name}`}
            >
              -
            </button>
            <span className="w-8 text-center text-sm font-bold text-[#1b1b21]">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onAdd(item)}
              disabled={atMax}
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xl font-bold transition ${
                atMax
                  ? "cursor-not-allowed text-[#c8c5d3]"
                  : "cursor-pointer text-[#474651] hover:bg-white hover:text-[#1a146b]"
              }`}
              aria-label={`Add one ${item.name}`}
            >
              +
            </button>
          </div>
          <span className="brand-heading text-2xl font-semibold text-[#1a146b]">
            {formatMoney(Number(item.price) * item.quantity)}
          </span>
        </div>
      </div>
    </article>
  );
};

export default CartItem;
