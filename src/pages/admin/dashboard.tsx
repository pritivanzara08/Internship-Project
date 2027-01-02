import { AdminLayout } from "@/components/layout/AdminLayout";
import { useAuth } from "@/context/AuthContext";
import { adminOnly } from "@/lib/adminPage";
import { formatINR } from "@/lib/pricing";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/types/admin";

import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

interface RecentOrder {
  id: string;
  customerName: string;
  total: number;
  status: string;
  paymentMethod?: string | null;
  createdAt: string;
}

interface RecentInquiry {
  id: string;
  fullName: string;
  occasion: string | null;
  createdAt: string;
}

interface DashboardData {
  usersCount: number;
  newOrdersToday: number;
  revenueThisMonth: number;
  pendingOrdersCount: number;
  recentInquiriesCount: number;
  totalInquiriesCount: number;
  recentOrders: RecentOrder[];
  recentInquiries: RecentInquiry[];
}

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "admin") {
      router.replace("/");
      return;
    }

    const fetchData = async () => {
      setError("");
      try {
        const res = await fetch("/api/admin/dashboard");
        if (res.status === 401 || res.status === 403) {
          router.replace("/login");
          return;
        }
        const json = await res.json();
        if (!res.ok) throw new Error(json.message ?? "Could not load dashboard metrics.");
        setData(json.data);
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
        setError((err as Error).message || "Could not load dashboard metrics.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [authLoading, router, user]);

  if (authLoading || loading) {
    return (
      <AdminLayout title="Dashboard">
        <p>Loading dashboard...</p>
      </AdminLayout>
    );
  }

  if (!user || user.role !== "admin") return null;

  return (
    <AdminLayout title="Dashboard" userRole={user.role}>
      <h2 className="beautiful-title">Dashboard</h2>

      {error && (
        <p className="admin-alert" role="alert">
          {error}
        </p>
      )}

      {!data ? (
        <p className="admin-empty">No data available.</p>
      ) : (
        <>
          <div className="stat-cards">
            <div className="stat-card">
              <span>Revenue This Month</span>
              <strong>{formatINR(data.revenueThisMonth)}</strong>
              <small className="stat-hint">Excludes cancelled orders</small>
            </div>
            <div className="stat-card">
              <span>Pending Orders</span>
              <strong>{data.pendingOrdersCount}</strong>
              <small className="stat-hint">
                <Link href="/admin/orders">Manage orders →</Link>
              </small>
            </div>
            <div className="stat-card">
              <span>New Orders Today</span>
              <strong>{data.newOrdersToday}</strong>
            </div>
            <div className="stat-card">
              <span>Recent Inquiries (7d)</span>
              <strong>{data.recentInquiriesCount}</strong>
              <small className="stat-hint">
                <Link href="/admin/inquiries">{data.totalInquiriesCount} total →</Link>
              </small>
            </div>
            <div className="stat-card">
              <span>Users</span>
              <strong>{data.usersCount}</strong>
              <small className="stat-hint">
                <Link href="/admin/customers">View customers →</Link>
              </small>
            </div>
          </div>

          <div className="dashboard-recent-grid">
            <section className="dashboard-panel">
              <div className="dashboard-panel__head">
                <h3>Recent Orders</h3>
                <Link href="/admin/orders">View all</Link>
              </div>
              {data.recentOrders.length === 0 ? (
                <p className="order-muted">No orders yet.</p>
              ) : (
                <ul className="dashboard-list">
                  {data.recentOrders.map((order) => (
                    <li key={order.id} className="dashboard-list__item">
                      <div>
                        <div className="order-customer-name">{order.customerName}</div>
                        <div className="order-customer-phone">
                          #{order.id.slice(-6).toUpperCase()} ·{" "}
                          {new Date(order.createdAt).toLocaleDateString("en-IN")}
                        </div>
                      </div>
                      <div className="dashboard-list__right">
                        <strong>{formatINR(order.total)}</strong>
                        <span className={`admin-badge admin-badge--status-${order.status}`}>
                          {ORDER_STATUS_LABELS[order.status as OrderStatus] ?? order.status}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="dashboard-panel">
              <div className="dashboard-panel__head">
                <h3>Recent Inquiries</h3>
                <Link href="/admin/inquiries">View all</Link>
              </div>
              {data.recentInquiries.length === 0 ? (
                <p className="order-muted">No inquiries yet.</p>
              ) : (
                <ul className="dashboard-list">
                  {data.recentInquiries.map((inquiry) => (
                    <li key={inquiry.id} className="dashboard-list__item">
                      <div>
                        <div className="order-customer-name">{inquiry.fullName}</div>
                        <div className="order-customer-phone">
                          {inquiry.occasion || "General inquiry"}
                        </div>
                      </div>
                      <div className="order-customer-phone">
                        {new Date(inquiry.createdAt).toLocaleDateString("en-IN")}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </AdminLayout>
  );
}

export const getServerSideProps = adminOnly;