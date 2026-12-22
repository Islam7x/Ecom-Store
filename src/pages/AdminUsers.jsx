// src/pages/AdminUsers.jsx
import { useCallback, useEffect, useState } from "react";
import { Search, Shield, ShieldOff } from "lucide-react";
import AdminLayout from "../components/admin/AdminLayout";
import AdminTable from "../components/admin/AdminTable";
import ConfirmDialog from "../components/admin/ConfirmDialog";
import { API } from "../lib/api";
import { useNotification } from "../hooks/useNotification";
import { formatMoney } from "../lib/format";

export default function AdminUsers() {
  const { success: notifySuccess, error: notifyError } = useNotification();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const response = await API.get("/admin/users", {
        params: {
          page: currentPage,
          limit: 20,
          search: search || undefined,
          isAdmin: roleFilter ? roleFilter === "admin" : undefined,
        },
      });
      setUsers(response.data.users || []);
      setTotalPages(response.data.pages || 1);
    } catch (error) {
      notifyError(error.message || "Failed to fetch users");
    } finally {
      setLoading(false);
    }
  }, [currentPage, roleFilter, search, notifyError]);

  useEffect(() => {
    const timeoutId = setTimeout(fetchUsers, 0);
    return () => clearTimeout(timeoutId);
  }, [fetchUsers]);

  const handleViewDetails = async (user) => {
    try {
      const response = await API.get(`/admin/users/${user._id}`);
      const { user: details, stats } = response.data;
      setSelectedUser({
        ...details,
        orders: stats?.totalOrders ?? 0,
        totalSpent: stats?.totalSpent ?? 0,
        avgOrderValue: stats?.avgOrderValue ?? 0,
      });
      setShowDetails(true);
    } catch (error) {
      notifyError(error.message || "Failed to fetch user details");
    }
  };

  const handleToggleAdmin = async (userId, currentIsAdmin) => {
    setUpdating(true);
    try {
      const { data } = await API.put(`/admin/users/${userId}/role`, {
        isAdmin: !currentIsAdmin,
      });
      notifySuccess(data?.message || "User role updated");
      setSelectedUser((current) =>
        current && current._id === userId
          ? { ...current, isAdmin: !currentIsAdmin }
          : current,
      );
      fetchUsers();
    } catch (error) {
      notifyError(error.message || "Failed to update user role");
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!confirmDelete) return;
    setUpdating(true);
    try {
      await API.delete(`/admin/users/${confirmDelete._id}`);
      notifySuccess("User account deactivated");
      setConfirmDelete(null);
      setShowDetails(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (error) {
      notifyError(error.message || "Failed to delete user");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <AdminLayout>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Customers</h1>
        <p className="text-gray-600 mt-1">
          Manage customer accounts and permissions
        </p>
      </div>

      {/* Filters */}
      <div className="mb-6 flex gap-4">
        <div className="flex-1 flex items-center gap-2 bg-white rounded-lg shadow px-4 py-2">
          <Search className="w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            className="flex-1 outline-none text-gray-900"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setCurrentPage(1);
          }}
          className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All Users</option>
          <option value="admin">Admin Users</option>
          <option value="customer">Customers</option>
        </select>
      </div>

      {/* Users Table */}
      <AdminTable
        columns={[
          { key: "name", label: "Name" },
          { key: "email", label: "Email" },
          {
            key: "isAdmin",
            label: "Role",
            render: (v) => (
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  v
                    ? "bg-purple-100 text-purple-800"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                {v ? "Admin" : "Customer"}
              </span>
            ),
          },
          { key: "orders", label: "Orders" },
          {
            key: "totalSpent",
            label: "Total Spent",
            render: (v) => formatMoney(v),
          },
          {
            key: "createdAt",
            label: "Joined",
            render: (v) => new Date(v).toLocaleDateString(),
          },
        ]}
        data={users}
        loading={loading}
        onEdit={handleViewDetails}
      />

      {/* Pagination */}
      <div className="mt-6 flex justify-center gap-2">
        <button
          onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          className="px-4 py-2 rounded-lg bg-white text-gray-900 disabled:opacity-50"
        >
          Previous
        </button>
        <span className="px-4 py-2 text-gray-900">
          Page {currentPage} of {totalPages}
        </span>
        <button
          onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          className="px-4 py-2 rounded-lg bg-white text-gray-900 disabled:opacity-50"
        >
          Next
        </button>
      </div>

      {/* Details Modal */}
      {showDetails && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-2xl">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              {selectedUser.name}
            </h2>

            {/* User Info */}
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Email</p>
                  <p className="font-semibold text-gray-900">
                    {selectedUser.email}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Role</p>
                  <p
                    className={`font-semibold px-3 py-1 rounded-full text-sm inline-block ${
                      selectedUser.isAdmin
                        ? "bg-purple-100 text-purple-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {selectedUser.isAdmin ? "Admin" : "Customer"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Joined</p>
                  <p className="font-semibold text-gray-900">
                    {new Date(selectedUser.createdAt).toLocaleDateString()}
                  </p>
                </div>
                {selectedUser.picture && (
                  <div>
                    <p className="text-sm text-gray-600">Profile</p>
                    <img
                      src={selectedUser.picture}
                      alt="Profile"
                      className="h-10 w-10 rounded-full"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Statistics */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">
                Customer Statistics
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600">Total Orders</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {selectedUser.orders || 0}
                  </p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600">Total Spent</p>
                  <p className="text-2xl font-bold text-green-600">
                    {formatMoney(selectedUser.totalSpent)}
                  </p>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600">Avg Order Value</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {formatMoney(selectedUser.avgOrderValue)}
                  </p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4 border-t">
              <button
                onClick={() => setShowDetails(false)}
                className="flex-1 px-4 py-2 rounded-lg bg-gray-200 text-gray-900 hover:bg-gray-300"
              >
                Close
              </button>
              <button
                onClick={() =>
                  handleToggleAdmin(selectedUser._id, selectedUser.isAdmin)
                }
                disabled={updating}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-white disabled:opacity-60 ${
                  selectedUser.isAdmin
                    ? "bg-orange-600 hover:bg-orange-700"
                    : "bg-purple-600 hover:bg-purple-700"
                }`}
              >
                {selectedUser.isAdmin ? (
                  <>
                    <ShieldOff className="w-4 h-4" />
                    Remove Admin
                  </>
                ) : (
                  <>
                    <Shield className="w-4 h-4" />
                    Make Admin
                  </>
                )}
              </button>
              <button
                onClick={() => setConfirmDelete(selectedUser)}
                disabled={updating}
                className="flex-1 px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
              >
                Deactivate Account
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Deactivate this account?"
        message={
          confirmDelete
            ? `${confirmDelete.name || confirmDelete.email} will no longer be able to sign in, and all active sessions will be revoked.`
            : ""
        }
        confirmLabel="Deactivate account"
        busy={updating}
        onConfirm={handleDeleteUser}
        onCancel={() => setConfirmDelete(null)}
      />
    </AdminLayout>
  );
}
