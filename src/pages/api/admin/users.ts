import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/requireAuth";

export default requireAdmin(async (req, res) => {
  if (req.method !== "GET") return res.status(405).json({ message: "Method not allowed" });

  // Select only what the page shows: never send passwords or OTPs
  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      contactNo: true,
      city: true,
      role: true,
      isVerified: true,
      createdAt: true,
      orders: { select: { total: true, status: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return res.status(200).json(
    users.map(({ orders, ...user }) => {
      const placed = orders.filter((o) => o.status !== "cancelled");
      return { ...user, orderCount: placed.length, totalSpent: placed.reduce((sum, o) => sum + o.total, 0) };
    }),
  );
});
