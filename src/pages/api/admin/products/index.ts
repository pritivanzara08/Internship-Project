import { Prisma } from "@/generated/prisma/client";
import { normalizeCustomizationOptions } from "@/lib/customization";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/requireAuth";
import type { NextApiRequest, NextApiResponse } from "next";

export default requireAdmin(async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  try {
    if (req.method === "GET") {
      const products = await prisma.product.findMany({
        orderBy: {
          createdAt: "desc",
        },
      });

      return res.status(200).json(products);
    }

    if (req.method === "POST") {
      const {
        name,
        description,
        price,
        imageUrl,
        category,
        inStock,
        customizationOptions,
      } = req.body;

      if (!name || !(Number(price) > 0)) {
        return res.status(400).json({
          message: "Name and a price above 0 are required",
        });
      }

      const normalizedOptions =
        customizationOptions === undefined
          ? []
          : normalizeCustomizationOptions(customizationOptions);

      const product = await prisma.product.create({
        data: {
          name,
          description,
          price: Number(price),
          imageUrl,
          category,
          inStock: inStock ?? true,
          customizationOptions: normalizedOptions as unknown as Prisma.InputJsonValue,
        },
      });

      return res.status(201).json(product);
    }

    res.setHeader("Allow", ["GET", "POST"]);

    return res.status(405).json({
      message: `Method ${req.method} Not Allowed`,
    });
  } catch (error) {
    console.error("Admin products API error:", error);

    return res.status(500).json({
      message: "Failed to process product request",
    });
  }
});