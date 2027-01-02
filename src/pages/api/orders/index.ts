import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/requireAuth";

export default requireAdmin(async (req, res) => {
  if (req.method !== "GET") return res.status(405).json({ message: "Method not allowed" });

  const orders = await prisma.order.findMany({
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              imageUrl: true,
              customizationOptions: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  return res.status(200).json(orders);
});