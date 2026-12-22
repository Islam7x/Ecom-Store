// src/pages/AdminOrders.jsx
import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import AdminTable from "../components/admin/AdminTable";
import ConfirmDialog from "../components/admin/ConfirmDialog";
import { API } from "../lib/api";
import { useNotification } from "../hooks/useNotification";
import { formatMoney } from "../lib/format";

const STATUS_TRANSITIONS = {
  pending: [],
  paid: ["shipped"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};

export default function AdminOrders() {
  const {
    success: notifySuccess,
    warning: notifyWarning,
    error: notifyError,
  } = useNotification();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [newStatus, setNewStatus] = useState("");
  const [detailLoading, setDetailLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(null);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const response = await API.get("/admin/orders", {
        params: {
          page: currentPage,
          limit: 20,
          status: statusFilter || undefined,
        },
      });
      setOrders(response.data.orders || []);
      setTotalPages(response.data.pages || 1);
    } catch (error) {
      notifyError(error.message || "Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  }, [currentPage, statusFilter, notifyError]);

  useEffect(() => {
    const timeoutId = setTimeout(fetchOrders, 0);
    return () => clearTimeout(timeoutId);
  }, [fetchOrders]);

  const handleViewDetails = async (order) => {
    setDetailLoading(true);
    setShowDetails(true);
    try {
      const response = await API.get(`/admin/orders/${order._id}`);
      setSelectedOrder(response.data);
      setNewStatus(response.data.status);
    } catch (error) {
      setShowDetails(false);
      notifyError(error.message || "Failed to fetch order details");
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetails = () => {
    setShowDetails(false);
    setSelectedOrder(null);
    setNewStatus("");
  };

  const handleStatusUpdate = async () => {
    if (!selectedOrder || newStatus === selectedOrder.status) {
      notifyWarning("Please select a different status");
      return;
    }

    setUpdating(true);
    try {
      await API.put(`/admin/orders/${selectedOrder._id}/status`, {
        status: newStatus,
      });
      notifySuccess(`Order marked as ${newStatus}`);
      closeDetails();
      fetchOrders();
    } catch (error) {
      notifyError(error.message || "Failed to update order status");
    } finally {
      setUpdating(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!confirmCancel) return;
    setUpdating(true);
    try {
      await API.delete(`/admin/orders/${confirmCancel._id}`);
      notifySuccess("Checkout reservation cancelled and stock released");
      setConfirmCancel(null);
      closeDetails();
      fetchOrders();
    } catch (error) {
      notifyError(error.message || "Failed to cancel order");
    } finally {
      setUpdating(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: "bg-gray-100 text-gray-800",
      paid: "bg-purple-100 text-purple-800",
      shipped: "bg-blue-100 text-blue-800",
      delivered: "bg-green-100 text-green-800",
      cancelled: "bg-red-100 text-red-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  const getValidTransitions = (status) => STATUS_TRANSITIONS[status] || [];

  return (
    <AdminLayout>
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Orders</h1>
          <p className="mt-1 text-gray-600">Manage and track customer orders</p>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-6 flex gap-4">
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Orders</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Orders Table */}
      <AdminTable
        columns={[
          {
            key: "_id",
            label: "Order ID",
            render: (v) => v.toString().slice(-8).toUpperCase(),
          },
          { key: "user", label: "Customer", render: (v) => v?.name || "N/A" },
          {
            key: "total",
            label: "Total",
            render: (v) => formatMoney(v),
          },
          {
            key: "status",
            label: "Status",
            render: (v) => (
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusColor(v)}`}
              >
                {v}
              </span>
            ),
          },
          {
            key: "createdAt",
            label: "Date",
            render: (v) => new Date(v).toLocaleDateString(),
          },
        ]}
        data={orders}
        loading={loading}
        onEdit={handleViewDetails}
      />

      {/* Pagination */}
      <div className="mt-6 flex justify-center gap-2">
        <button
          onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="rounded-lg bg-white px-4 py-2 text-gray-900 disabled:opacity-50"
        >
          Previous
        </button>
        <span className="px-4 py-2 text-gray-900">
          Page {currentPage} of {totalPages}
        </span>
        <button
          onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className="rounded-lg bg-white px-4 py-2 text-gray-900 disabled:opacity-50"
        >
          Next
        </button>
      </div>

      {/* Details Modal */}
      {showDetails && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Order details"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6 shadow-lg">
            {detailLoading || !selectedOrder ? (
              <div className="py-16 text-center text-gray-500">
                Loading order details...
              </div>
            ) : (
              <>
                <div className="mb-4 flex items-start justify-between">
                  <h2 className="text-2xl font-bold text-gray-900">
                    Order #
                    {selectedOrder._id.toString().slice(-8).toUpperCase()}
                  </h2>
                  <button
                    type="button"
                    onClick={closeDetails}
                    aria-label="Close order details"
                    className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Order Info */}
                <div className="mb-6 rounded-lg bg-gray-50 p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Customer</p>
                      <p className="font-semibold text-gray-900">
                        {selectedOrder.user?.name}
                      </p>
                      <p className="text-sm text-gray-600">
                        {selectedOrder.user?.email}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Total</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {formatMoney(selectedOrder.total)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Date</p>
                      <p className="font-semibold text-gray-900">
                        {new Date(selectedOrder.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Current Status</p>
                      <p
                        className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${getStatusColor(selectedOrder.status)}`}
                      >
                        {selectedOrder.status}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Items */}
                <div className="mb-6">
                  <h3 className="mb-3 text-lg font-semibold text-gray-900">
                    Items
                  </h3>
                  <div className="space-y-2">
                    {(selectedOrder.items || []).map((item, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between rounded bg-gray-50 p-3"
                      >
                        <div>
                          <p className="font-medium text-gray-900">
                            {item.name}
                          </p>
                          <p className="text-sm text-gray-600">
                            {item.quantity} × {formatMoney(item.price)}
                          </p>
                        </div>
                        <p className="font-semibold text-gray-900">
                          {formatMoney(item.price * item.quantity)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Totals */}
                <div className="mb-6 rounded-lg bg-gray-50 p-4 text-sm">
                  <div className="flex justify-between py-1 text-gray-600">
                    <span>Subtotal</span>
                    <span>{formatMoney(selectedOrder.subtotal)}</span>
                  </div>
                  {selectedOrder.discount > 0 && (
                    <div className="flex justify-between py-1 font-medium text-green-700">
                      <span>
                        Discount
                        {selectedOrder.couponCode
                          ? ` (${selectedOrder.couponCode})`
                          : ""}
                      </span>
                      <span>-{formatMoney(selectedOrder.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-1 text-gray-600">
                    <span>Shipping</span>
                    <span>{formatMoney(selectedOrder.shippingCost)}</span>
                  </div>
                  <div className="flex justify-between py-1 text-gray-600">
                    <span>Tax</span>
                    <span>{formatMoney(selectedOrder.tax)}</span>
                  </div>
                  <div className="mt-1 flex justify-between border-t border-gray-200 pt-2 text-base font-bold text-gray-900">
                    <span>Total</span>
                    <span>{formatMoney(selectedOrder.total)}</span>
                  </div>
                </div>

                {/* Shipping Address */}
                {selectedOrder.shippingAddress && (
                  <div className="mb-6">
                    <h3 className="mb-3 text-lg font-semibold text-gray-900">
                      Shipping Address
                    </h3>
                    <div className="rounded bg-gray-50 p-4 text-sm text-gray-900">
                      <p className="font-semibold">
                        {selectedOrder.shippingAddress.fullName}
                      </p>
                      <p>
                        {selectedOrder.shippingAddress.street}
                        {selectedOrder.shippingAddress.building
                          ? `, Building ${selectedOrder.shippingAddress.building}`
                          : ""}
                      </p>
                      <p>
                        {[
                          selectedOrder.shippingAddress.cityArea,
                          selectedOrder.shippingAddress.district,
                          selectedOrder.shippingAddress.governorate,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                      {selectedOrder.shippingAddress.landmark && (
                        <p className="text-gray-600">
                          Landmark: {selectedOrder.shippingAddress.landmark}
                        </p>
                      )}
                      <p className="mt-1">
                        {selectedOrder.shippingAddress.mobile}
                      </p>
                      {selectedOrder.shippingAddress.addressType && (
                        <p className="mt-1 capitalize text-gray-600">
                          {selectedOrder.shippingAddress.addressType}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Status Update */}
                {getValidTransitions(selectedOrder.status).length > 0 && (
                  <div className="mb-6">
                    <label
                      htmlFor="order-status"
                      className="mb-2 block text-sm font-medium text-gray-700"
                    >
                      Update Status
                    </label>
                    <select
                      id="order-status"
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value={selectedOrder.status}>
                        {selectedOrder.status}
                      </option>
                      {getValidTransitions(selectedOrder.status).map(
                        (status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 border-t pt-4">
                  <button
                    onClick={closeDetails}
                    disabled={updating}
                    className="flex-1 rounded-lg bg-gray-200 px-4 py-2 text-gray-900 hover:bg-gray-300 disabled:opacity-60"
                  >
                    Close
                  </button>
                  {newStatus !== selectedOrder.status && (
                    <button
                      onClick={handleStatusUpdate}
                      disabled={updating}
                      className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {updating ? "Updating..." : "Update Status"}
                    </button>
                  )}
                  {selectedOrder.status === "pending" && (
                    <button
                      onClick={() => setConfirmCancel(selectedOrder)}
                      disabled={updating}
                      className="flex-1 rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      Cancel Reservation
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmCancel)}
        title="Cancel checkout reservation?"
        message="This releases the reserved stock and marks the pending order as cancelled. This cannot be undone."
        confirmLabel="Cancel reservation"
        busy={updating}
        onConfirm={handleCancelOrder}
        onCancel={() => setConfirmCancel(null)}
      />
    </AdminLayout>
  );
}
