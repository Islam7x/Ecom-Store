import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { API } from "../lib/api";
import { productId } from "../lib/format";
import { getCurrentUser } from "../lib/user";

const STORAGE_KEY = "luxe-cart";
const OWNER_KEY = "luxe-cart-owner";
const CartContext = createContext(null);

const stockLimit = (product) => {
  const stock = Number(product?.stock);
  return Number.isFinite(stock) && stock >= 0 ? stock : Infinity;
};

const readStoredCart = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const readOwner = () => {
  try {
    return localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
};

const toServerItems = (items) =>
  items
    .map((item) => ({
      id: productId(item),
      quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
    }))
    .filter((item) => /^[a-f\d]{24}$/i.test(String(item.id || "")));

const normalizeServerItems = (items) =>
  (Array.isArray(items) ? items : [])
    .filter((item) => item && (item._id || item.id))
    .map((item) => ({
      ...item,
      _id: item._id ?? item.id,
      quantity: Math.max(1, Number(item.quantity) || 1),
    }));

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(readStoredCart);
  const [userId, setUserId] = useState(() => getCurrentUser()?._id ?? null);
  const hydratedForRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Storage may be unavailable (private mode/quota).
    }
  }, [cart]);

  useEffect(() => {
    const handleAuthChange = () => {
      const nextUserId = getCurrentUser()?._id ?? null;
      setUserId((current) => {
        if (current && !nextUserId) {
          // Logged out: keep the local bag empty so another account cannot
          // inherit it. The user's server cart stays persisted for next login.
          hydratedForRef.current = null;
          try {
            localStorage.removeItem(OWNER_KEY);
          } catch {
            // ignore
          }
          setCart([]);
        }
        return nextUserId;
      });
    };

    window.addEventListener("auth:changed", handleAuthChange);
    return () => window.removeEventListener("auth:changed", handleAuthChange);
  }, []);

  // Load/merge the persisted server cart whenever a user signs in.
  useEffect(() => {
    if (!userId) return;
    if (hydratedForRef.current === userId) return;
    hydratedForRef.current = userId;
    let cancelled = false;

    const sync = async () => {
      const localItems = toServerItems(readStoredCart());
      const owner = readOwner();
      const sameOwner = owner === userId;

      try {
        let data;
        if (sameOwner) {
          // Server state is authoritative once this browser has synced
          // (e.g. the webhook may have cleared the cart after payment).
          const response = await API.get("/cart");
          data = response.data;
        } else {
          // Guest (or previous user) cart: merge into the server cart.
          const response = await API.post("/cart/merge", {
            items: localItems,
          });
          data = response.data;
        }
        if (cancelled) return;
        try {
          localStorage.setItem(OWNER_KEY, userId);
        } catch {
          // ignore
        }
        setCart(normalizeServerItems(data?.items));
      } catch {
        // Offline or API unavailable: keep local cart and try again next load.
        if (!cancelled) hydratedForRef.current = null;
      }
    };

    sync();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Persist cart mutations to the server for signed-in users (debounced).
  useEffect(() => {
    const currentUserId = userId;
    if (!currentUserId || hydratedForRef.current !== currentUserId) return;
    if (readOwner() !== currentUserId) return;

    const timer = window.setTimeout(() => {
      API.put("/cart", { items: toServerItems(cart) }).catch(() => {
        // Local storage remains authoritative until the server is reachable.
      });
    }, 400);

    return () => window.clearTimeout(timer);
  }, [cart, userId]);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const addToCart = useCallback((product, quantity = 1) => {
    const id = productId(product);
    const qty = Math.max(1, Number(quantity) || 1);
    if (!id) return { added: 0, atMax: true };

    let added = 0;
    let atMax = false;

    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => productId(item) === id);
      const maxStock = stockLimit(product);
      const currentQty = existingItem?.quantity ?? 0;
      const nextQty = Math.min(currentQty + qty, maxStock);
      added = nextQty - currentQty;
      atMax = nextQty >= maxStock;

      if (added <= 0) {
        return prevCart;
      }

      if (existingItem) {
        return prevCart.map((item) =>
          productId(item) === id
            ? { ...item, ...product, quantity: nextQty }
            : item,
        );
      }

      return [...prevCart, { ...product, quantity: nextQty }];
    });

    return { added, atMax };
  }, []);

  const removeFromCart = useCallback((id) => {
    setCart((prevCart) =>
      prevCart
        .map((item) =>
          productId(item) === id
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const deleteFromCart = useCallback((id) => {
    setCart((prevCart) => prevCart.filter((item) => productId(item) !== id));
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((total, item) => total + item.quantity, 0),
    [cart],
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        deleteFromCart,
        cartCount,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
