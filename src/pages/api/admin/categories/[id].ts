import { validateCategoryInput } from "@/lib/categories";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/requireAuth";
import type { NextApiRequest, NextApiResponse } from "next";

export default requireAdmin(async function handler(req: NextApiRequest, res: NextApiResponse) {
    const { id } = req.query;
    if (typeof id !== "string" || !id.trim()) {
        return res.status(400).json({ message: "Invalid category ID." });
    }

    try {
        if (!("category" in prisma) || !prisma.category) {
            return res.status(500).json({
                message: "Prisma client is out of date. Run 'npx prisma generate' and restart your dev server.",
            });
        }

        if (req.method === "PUT" || req.method === "PATCH") {
            const { data, error } = validateCategoryInput(req.body, false);
            if (error || !data) {
                return res.status(400).json({ message: error ?? "Invalid category data." });
            }

            const updated = await prisma.category.update({
                where: { id },
                data: {
                    ...(data.label !== undefined ? { label: data.label } : {}),
                    ...(data.coverImage !== undefined ? { coverImage: data.coverImage } : {}),
                    ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
                    ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
                },
            });

            return res.status(200).json(updated);
        }

        if (req.method === "DELETE") {
            const usedCount = await prisma.product.count({ where: { category: id } });
            if (usedCount > 0) {
                return res.status(409).json({
                    message: `${usedCount} product${usedCount === 1 ? " uses" : "s use"} this category. Reassign them or hide this category instead.`,
                });
            }

            await prisma.category.delete({ where: { id } });
            return res.status(200).json({ success: true });
        }

        res.setHeader("Allow", ["PUT", "PATCH", "DELETE"]);
        return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
    } catch (error) {
        const code = (error as { code?: string })?.code;
        if (code === "P2025") {
            return res.status(404).json({ message: "Category not found." });
        }
        if (code === "P2021" || code === "P2022") {
            return res.status(500).json({
                message:
                    "The Category database table is missing. Run 'npx prisma migrate deploy' (or 'npx prisma db push') and restart your dev server.",
            });
        }
        console.error("Admin category API error:", error);
        return res.status(500).json({ message: "Failed to process category request." });
    }
});
