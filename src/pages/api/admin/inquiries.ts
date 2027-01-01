import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/requireAuth";

export default requireAdmin(async (req, res) => {
    try {
        if (req.method === "GET") {
            const inquiries = await prisma.inquiry.findMany({
                orderBy: { createdAt: "desc" },
            });
            return res.status(200).json(inquiries);
        }

        if (req.method === "DELETE") {
            const rawId = req.query.id ?? req.body?.id;
            const id = typeof rawId === "string" ? rawId.trim() : "";
            if (!id) {
                return res.status(400).json({ message: "Inquiry ID is required." });
            }

            await prisma.inquiry.delete({ where: { id } });
            return res.status(200).json({ success: true });
        }

        res.setHeader("Allow", ["GET", "DELETE"]);
        return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
    } catch (error) {
        if ((error as { code?: string }).code === "P2025") {
            return res.status(404).json({ message: "Inquiry not found." });
        }
        console.error("Admin inquiries API error:", error);
        return res.status(500).json({ message: "Server error" });
    }
});
