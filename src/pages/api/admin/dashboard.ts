import { prisma } from "@/lib/prisma";
import { AuthenticatedReq, requireAdmin } from "@/lib/requireAuth";
import type { NextApiResponse } from "next";

const handler = async (req: AuthenticatedReq, res: NextApiResponse) => {
    if (req.method !== "GET") {
        res.setHeader("Allow", ["GET"]);
        return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
    }

    try {
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        const [
            usersCount,
            newOrdersToday,
            revenueAgg,
            pendingOrdersCount,
            recentInquiriesCount,
            totalInquiriesCount,
            recentOrders,
            recentInquiries,
        ] = await Promise.all([
            prisma.user.count(),
            prisma.order.count({
                where: { createdAt: { gte: startOfToday } },
            }),
            prisma.order.aggregate({
                _sum: { total: true },
                where: {
                    createdAt: { gte: startOfMonth },
                    status: { not: "cancelled" },
                },
            }),
            prisma.order.count({
                where: { status: "pending" },
            }),
            prisma.inquiry.count({
                where: { createdAt: { gte: sevenDaysAgo } },
            }),
            prisma.inquiry.count(),
            prisma.order.findMany({
                take: 5,
                orderBy: { createdAt: "desc" },
                select: {
                    id: true,
                    customerName: true,
                    total: true,
                    status: true,
                    paymentMethod: true,
                    createdAt: true,
                },
            }),
            prisma.inquiry.findMany({
                take: 5,
                orderBy: { createdAt: "desc" },
                select: {
                    id: true,
                    fullName: true,
                    occasion: true,
                    createdAt: true,
                },
            }),
        ]);

        const data = {
            usersCount,
            newOrdersToday,
            revenueThisMonth: revenueAgg._sum.total ?? 0,
            pendingOrdersCount,
            recentInquiriesCount,
            totalInquiriesCount,
            recentOrders,
            recentInquiries,
        };

        return res.status(200).json({ ok: true, data, user: req.user });
    } catch (error) {
        console.error("Admin dashboard API error:", error);
        return res.status(500).json({ ok: false, message: "Failed to load dashboard metrics." });
    }
};

export default requireAdmin(handler);