import { prisma } from "@/lib/prisma";
import { COOKIE_NAME, getSecret } from "@/lib/session";
import jwt from "jsonwebtoken";
import type { NextApiRequest, NextApiResponse } from "next";

export interface AuthenticatedReq extends NextApiRequest {
    user?: { id: string; email: string | null; role: string };
}

export function requireAdmin(handler: (req: AuthenticatedReq, res: NextApiResponse) => unknown) {
    return async (req: AuthenticatedReq, res: NextApiResponse) => {
        let userId: string;
        try {
            userId = (jwt.verify(req.cookies[COOKIE_NAME] ?? "", getSecret()) as { userId: string }).userId;
        } catch {
            return res.status(401).json({ message: "Not authenticated" });
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, email: true, role: true },
        });
        if (user?.role !== "admin") return res.status(403).json({ message: "Admins only" });

        req.user = user;
        return handler(req, res);
    };
}