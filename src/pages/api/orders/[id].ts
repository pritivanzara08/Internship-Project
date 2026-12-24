import { OrderStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/requireAuth";

export default requireAdmin(async (req, res) => {
  const id = String(req.query.id);

  try {
    if (req.method === "PATCH") {
      const { status } = req.body;
      if (!Object.values(OrderStatus).includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      const order = await prisma.order.update({ where: { id }, data: { status } });
      return res.status(200).json(order);
    }

    if (req.method === "DELETE") {
      await prisma.order.delete({ where: { id } });
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ message: "Method not allowed" });
  } catch (error) {
    if ((error as { code?: string }).code === "P2025") {
      return res.status(404).json({ message: "Order not found" });
    }
    console.error("Order API error:", error);
    return res.status(500).json({ message: "Server error" });
  }
});