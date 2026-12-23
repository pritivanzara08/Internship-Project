import type { NextApiRequest, NextApiResponse } from "next";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";
import { getSecret, COOKIE_NAME } from "@/lib/session";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const payload = jwt.verify(req.cookies[COOKIE_NAME] ?? "", getSecret()) as { userId: string };
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, role: true, name: true },
    });
    if (!user) return res.status(401).json({ message: "Not authenticated" });
    return res.status(200).json({ user });
  } catch {
    return res.status(401).json({ message: "Not authenticated" });
  }
}
