import { validateCategoryInput } from "@/lib/categories";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/requireAuth";
import type { NextApiRequest, NextApiResponse } from "next";

export default requireAdmin(async function handler(req: NextApiRequest, res: NextApiResponse) {
    try {
        if (!("category" in prisma) || !prisma.category) {
            return res.status(500).json({
                message: "Prisma client is out of date. Run 'npx prisma generate' and restart your dev server.",
            });
        }

        if (req.method === "GET") {
            const [categories, productCounts] = await Promise.all([
                prisma.category.findMany({
                    orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
                }),
                prisma.product.groupBy({
                    by: ["category"],
                    _count: { _all: true },
                }),
            ]);

            const countMap = new Map<string, number>();
            for (const row of productCounts) {
                if (row.category) countMap.set(row.category, row._count._all);
            }

            return res.status(200).json(
                categories.map((cat) => ({
                    id: cat.id,
                    label: cat.label,
                    coverImage: cat.coverImage,
                    sortOrder: cat.sortOrder,
                    isActive: cat.isActive,
                    productCount: countMap.get(cat.id) ?? 0,
                })),
            );
        }

        if (req.method === "POST") {
            const { data, error } = validateCategoryInput(req.body, true);
            if (error || !data?.id || !data.label || !data.coverImage) {
                return res.status(400).json({ message: error ?? "Invalid category data." });
            }

            const existing = await prisma.category.findUnique({ where: { id: data.id } });
            if (existing) {
                return res.status(409).json({
                    message: `A category with ID "${data.id}" already exists.`,
                });
            }

            const created = await prisma.category.create({
                data: {
                    id: data.id,
                    label: data.label,
                    coverImage: data.coverImage,
                    sortOrder: data.sortOrder ?? 0,
                    isActive: data.isActive ?? true,
                },
            });

            return res.status(201).json({ ...created, productCount: 0 });
        }

        res.setHeader("Allow", ["GET", "POST"]);
        return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
    } catch (error) {
        console.error("Admin categories API error:", error);
        const code = (error as { code?: string })?.code;
        if (code === "P2021" || code === "P2022") {
            return res.status(500).json({
                message:
                    "The Category database table is missing. Run 'npx prisma migrate deploy' (or 'npx prisma db push') and restart your dev server.",
            });
        }
        return res.status(500).json({ message: "Failed to process category request." });
    }
});
