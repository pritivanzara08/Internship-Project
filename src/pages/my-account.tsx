import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

export default function MyAccount() {
  const { user, loading } = useAuth();
  if (loading) return <p>Loading...</p>;
  if (!user) return <p>Please <Link href="/login">log in</Link>.</p>;
  return (
    <div>
      <h1>My Account</h1>
      <p>{user.name}</p>
      <p>{user.email}</p>
    </div>
  );
}