import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { StrictMode } from "react";
import { CartProvider } from "./context/CartContext";
import { LocationProvider } from "./context/LocationContext";
import { WishlistProvider } from "./context/WishlistContext";

const app = (
  <CartProvider>
    <WishlistProvider>
      <LocationProvider>
        <App />
      </LocationProvider>
    </WishlistProvider>
  </CartProvider>
);

createRoot(document.getElementById("root")).render(
  <StrictMode>{app}</StrictMode>,
);
