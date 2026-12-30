import type { NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { AuthenticatedReq, requireUser } from "@/lib/requireAuth";

export default requireUser(async (req: AuthenticatedReq, res: NextApiResponse) => {
  const userId = req.user!.id;
  const id = typeof req.query.id === "string" ? req.query.id.trim() : "";

  if (!id) return res.status(400).json({ message: "Order ID is required" });

  try {
    const order = await prisma.order.findFirst({
      where: { id, userId },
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
    });

    if (!order) return res.status(404).json({ message: "Order not found" });

    if (req.method === "GET") {
      return res.status(200).json(order);
    }

    if (req.method === "PATCH") {
      const { action } = req.body ?? {};
      if (action !== "cancel") {
        return res.status(400).json({ message: "Unsupported action" });
      }
      if (order.status !== "pending") {
        return res
          .status(400)
          .json({ message: "Only pending orders can be cancelled." });
      }

      const updated = await prisma.order.update({
        where: { id: order.id },
        data: { status: "cancelled" },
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
      });
      return res.status(200).json(updated);
    }

    res.setHeader("Allow", ["GET", "PATCH"]);
    return res.status(405).json({ message: "Method not allowed" });
  } catch (error) {
    console.error("Customer order detail API error:", error);
    return res.status(500).json({ message: "Server error" });
  }
});
