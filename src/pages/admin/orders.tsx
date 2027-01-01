import { OrderTable } from "@/components/admin/orders/OrderTable";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { useAuth } from "@/context/AuthContext";
import { adminOnly } from "@/lib/adminPage";
import type { Order, OrderStatus } from "@/types/admin";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";

const AdminOrdersPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const router = useRouter();

  // Wait for auth check to complete before redirecting
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
    } else if (user.role !== "admin") {
      router.replace("/");
    }
  }, [authLoading, user, router]);

  // Fetch all orders once admin auth is confirmed
  useEffect(() => {
    if (authLoading || !user || user.role !== "admin") return;

    const fetchOrders = async () => {
      setError("");
      try {
        const res = await fetch("/api/orders");
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.message ?? "Could not load orders.");
        }
        const data = await res.json();
        setOrders(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Error fetching orders:", err);
        setError((err as Error).message || "Could not load orders.");
      } finally {
        setFetching(false);
      }
    };

    fetchOrders();
  }, [authLoading, user]);

  // Handle status update with rollback on error
  const handleStatusChange = async (id: string, status: OrderStatus) => {
    setError("");
    const previous = orders;
    setOrders((prev) =>
      prev.map((order) => (order.id === id ? { ...order, status } : order)),
    );

    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message ?? "Could not update order status.");
      }
    } catch (err) {
      setOrders(previous);
      setError((err as Error).message || "Could not update order status.");
    }
  };

  // Handle order deletion with rollback on error
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this order?")) return;
    setError("");
    const previous = orders;
    setOrders((prev) => prev.filter((order) => order.id !== id));

    try {
      const res = await fetch(`/api/orders/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message ?? "Could not delete order.");
      }
    } catch (err) {
      setOrders(previous);
      setError((err as Error).message || "Could not delete order.");
    }
  };

  if (authLoading || (user?.role === "admin" && fetching)) {
    return (
      <AdminLayout title="Orders">
        <p>Loading orders...</p>
      </AdminLayout>
    );
  }

  if (!user || user.role !== "admin") return null;

  const query = search.trim().toLowerCase();
  const filteredOrders = orders.filter((order) => {
    if (statusFilter && order.status !== statusFilter) return false;
    if (!query) return true;
    return [order.id, order.customerName, order.phone, order.city, order.paymentMethod].some(
      (field) => (field ?? "").toLowerCase().includes(query),
    );
  });

  return (
    <AdminLayout title="Orders" userRole={user.role}>
      <div className="admin-header">
        <h2 className="beautiful-title">All Orders</h2>
        <span className="admin-count-label">
          {filteredOrders.length} of {orders.length} orders
        </span>
      </div>

      {error && (
        <p className="admin-alert" role="alert">
          {error}
        </p>
      )}

      <div className="table-tools">
        <input
          aria-label="Search orders"
          placeholder="Search order ID, customer, phone, city or payment"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {filteredOrders.length === 0 ? (
        <p className="admin-empty">No orders found.</p>
      ) : (
        <OrderTable
          orders={filteredOrders}
          onStatusChange={handleStatusChange}
          onDelete={handleDelete}
        />
      )}
    </AdminLayout>
  );
};

export default AdminOrdersPage;

export const getServerSideProps = adminOnly;
