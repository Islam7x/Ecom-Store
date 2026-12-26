import "./index.css";
import Navbar from "./components/Navbar";
import CategoryBar from "./components/CategoryBar";
import Footer from "./components/Footer";
import Toast from "./components/Toast";
import NotificationRouteWatcher from "./components/NotificationRouteWatcher";
import { NotificationProvider } from "./context/NotificationContext";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { lazy, Suspense, useEffect, useState } from "react";
import Home from "./pages/Home";
import Cart from "./pages/Cart";
import CheckoutSuccess from "./pages/CheckoutSuccess";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import AuthCallback from "./pages/AuthCallback";
import Account from "./pages/Account";
import Orders from "./pages/Orders";
import ProductDetails from "./pages/ProductDetails";
import Wishlist from "./pages/Wishlist";
import CategoryPage from "./pages/CategoryPage";
import Help from "./pages/Help";
import NotFound from "./pages/NotFound";
import Forbidden from "./pages/Forbidden";
import { API } from "./lib/api";
import { AuthProvider } from "./context/AuthContext";

const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminProducts = lazy(() => import("./pages/AdminProducts"));
const AdminOrders = lazy(() => import("./pages/AdminOrders"));
const AdminUsers = lazy(() => import("./pages/AdminUsers"));
const AdminSettings = lazy(() => import("./pages/AdminSettings"));

function AdminRoute({ children }) {
  const location = useLocation();
  const [access, setAccess] = useState("checking");

  useEffect(() => {
    let active = true;

    API.get("/auth/me")
      .then((response) => {
        if (!active) return;
        setAccess(response.data?.isAdmin ? "admin" : "forbidden");
      })
      .catch((error) => {
        if (!active) return;
        setAccess(error.status === 401 ? "unauthenticated" : "forbidden");
      });

    return () => {
      active = false;
    };
  }, []);

  if (access === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center text-[#474651]">
        Checking admin access...
      </div>
    );
  }

  if (access === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (access === "forbidden") {
    return <Forbidden />;
  }

  return children;
}

function AppContent() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");

  return (
    <div className="min-h-screen flex flex-col bg-[#fcf8ff] text-[#1b1b21]">
      <NotificationRouteWatcher />
      <Toast />
      {!isAdminRoute && (
        <>
          <Navbar />
          <CategoryBar />
        </>
      )}
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="flex min-h-screen items-center justify-center text-[#474651]">
              Loading...
            </div>
          }
        >
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/account" element={<Account />} />
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<Home />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/success" element={<CheckoutSuccess />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/product/:id" element={<ProductDetails />} />
            <Route path="/category/:id" element={<CategoryPage />} />
            <Route path="/help/:slug" element={<Help />} />
            <Route path="/help" element={<Navigate to="/help/faq" replace />} />

            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/products"
              element={
                <AdminRoute>
                  <AdminProducts />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/orders"
              element={
                <AdminRoute>
                  <AdminOrders />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <AdminRoute>
                  <AdminUsers />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <AdminRoute>
                  <AdminSettings />
                </AdminRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      {!isAdminRoute && <Footer />}
    </div>
  );
}

function App() {
  return (
    <NotificationProvider>
      <AuthProvider>
        <Router>
          <AppContent />
        </Router>
      </AuthProvider>
    </NotificationProvider>
  );
}

export default App;
