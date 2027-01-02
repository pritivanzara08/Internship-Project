import { Prisma } from "@/generated/prisma/client";
import { normalizeCustomizationOptions } from "@/lib/customization";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/requireAuth";
import type { NextApiRequest, NextApiResponse } from "next";

export default requireAdmin(async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;
  if (typeof id !== "string") return res.status(400).json({ error: "Invalid ID" });

  try {
    if (req.method === "GET") {
      const product = await prisma.product.findUnique({ where: { id } });
      if (!product) return res.status(404).json({ error: "Product not found" });
      return res.status(200).json(product);
    }

    if (req.method === "PUT") {
      const { name, description, price, imageUrl, category, inStock, customizationOptions } = req.body;
      const normalizedOptions =
        customizationOptions === undefined
          ? undefined
          : (normalizeCustomizationOptions(customizationOptions) as unknown as Prisma.InputJsonValue);
      const product = await prisma.product.update({
        where: { id },
        data: {
          name,
          description,
          price: price === undefined ? undefined : Number(price),
          imageUrl,
          category,
          inStock,
          customizationOptions: normalizedOptions,
        },
      });
      return res.status(200).json({ message: "Product updated", product });
    }

    if (req.method === "DELETE") {
      await prisma.product.delete({ where: { id } });
      return res.status(200).json({ message: "Product deleted" });
    }

    res.setHeader("Allow", ["GET", "PUT", "DELETE"]);
    return res.status(405).json({ error: "Method not allowed" });
  } catch (error: any) {
    if (error.code === "P2003") {
      return res.status(409).json({ error: "This product is in an order. Mark it out of stock instead." });
    }
    if (error.code === "P2025") return res.status(404).json({ error: "Not found" });
    console.error("Product API error:", error);
    return res.status(500).json({ error: "Server error" });
  }
});