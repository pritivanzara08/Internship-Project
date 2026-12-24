import { AdminLayout } from "@/components/layout/AdminLayout";
import { adminOnly } from "@/lib/adminPage";
import React, { useEffect, useState } from "react";

type Customer = {
  id: string;
  name: string | null;
  email: string | null;
  contactNo: string | null;
  city: string | null;
  role: "admin" | "customer";
  isVerified: boolean;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
};

export default function CustomersPage() {
  const [users, setUsers] = useState<Customer[]>([]);
  const [status, setStatus] = useState("Loading...");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");

  useEffect(() => {
    fetch("/api/admin/users")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error())))
      .then((data: Customer[]) => {
        setUsers(data);
        setStatus("");
      })
      .catch(() => setStatus("Could not load users."));
  }, []);

  const text = search.trim().toLowerCase();
  const shown = users.filter(
    (u) =>
      (!role || u.role === role) &&
      [u.name, u.email, u.contactNo, u.city].some((v) => (v ?? "").toLowerCase().includes(text)),
  );
  const customers = users.filter((u) => u.role === "customer");
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const cards = [
    { label: "Customers", value: customers.length },
    { label: "New this month", value: customers.filter((u) => new Date(u.createdAt) >= monthStart).length },
    { label: "Have ordered", value: customers.filter((u) => u.orderCount > 0).length },
  ];

  return (
    <AdminLayout title="Customers">
      <div className="stat-cards">
        {cards.map((c) => (
          <div key={c.label} className="stat-card">
            <span>{c.label}</span>
            <strong>{c.value}</strong>
          </div>
        ))}
      </div>

      <div className="table-tools">
        <input aria-label="Search users" placeholder="Search name, email, phone or city" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Filter by role" value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All roles</option>
          <option value="customer">Customers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {status || shown.length === 0 ? (
        <p>{status || "No users found."}</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Contact</th>
                <th>City</th>
                <th>Role</th>
                <th>Verified</th>
                <th>Joined</th>
                <th>Orders</th>
                <th>Total spent</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((u) => (
                <tr key={u.id}>
                  <td>{u.name || "—"}</td>
                  <td>
                    {u.email && <div>{u.email}</div>}
                    {u.contactNo && <div>{u.contactNo}</div>}
                  </td>
                  <td>{u.city || "—"}</td>
                  <td>{u.role}</td>
                  <td>{u.isVerified ? "Yes" : "No"}</td>
                  <td>{new Date(u.createdAt).toLocaleDateString("en-IN")}</td>
                  <td>{u.orderCount}</td>
                  <td>₹{u.totalSpent}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}

export const getServerSideProps = adminOnly;
