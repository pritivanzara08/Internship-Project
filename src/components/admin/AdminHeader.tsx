import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { useRouter } from "next/router";
import React from "react";

export const AdminHeader: React.FC<{ title?: string }> = ({ title }) => {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <header className="admin-header admin-bar">
      <h1 className="admin-header__title">{title ?? "Admin"}</h1>
      <div className="admin-bar__actions">
        <Link href="/">View shop ↗</Link>
        <span>{user?.name || user?.email}</span>
        <button onClick={handleLogout}>Logout</button>
      </div>
    </header>
  );
};
