import type { NextApiRequest, NextApiResponse } from "next";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";
import { cookie, getSecret, VERIFY_COOKIE } from "@/lib/session";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });

  try {
    const { firstName, lastName, email: rawEmail, password, address, landmark, city, state, pinCode, country, contactNo, referral } = req.body;

    if (!firstName || !lastName || !password || !contactNo) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const contact = String(contactNo).trim();
    if (!/^\d{10}$/.test(contact)) return res.status(400).json({ message: "Invalid contact number" });
    const email = rawEmail ? String(rawEmail).trim().toLowerCase() : undefined;

    const user = await prisma.user.findUnique({ where: { contactNo: contact } });

    let verifiedUserId: string | undefined;
    try {
      const token = req.cookies[VERIFY_COOKIE] ?? "";
      verifiedUserId = (jwt.verify(token, getSecret()) as { verifiedUserId?: string }).verifiedUserId;
    } catch {
      // missing or expired: handled below
    }

    if (!user || !user.isVerified || verifiedUserId !== user.id) {
      return res.status(400).json({ message: "Please verify your phone via OTP first." });
    }
    if (user.password) return res.status(409).json({ message: "Account already exists for this number" });

    await prisma.user.update({
      where: { id: user.id },
      data: {
        firstName, lastName, name: `${firstName} ${lastName}`, email,
        password: await bcrypt.hash(String(password), 10),
        address, landmark, city, state, pinCode, country, referral,
      },
    });

    res.setHeader("Set-Cookie", cookie(VERIFY_COOKIE, "", 0));
    return res.status(201).json({ message: "Signup successful" });
  } catch (err: any) {
    console.error("signup error:", err);
    if (err?.code === "P2002") return res.status(409).json({ message: "Email or phone already in use" });
    return res.status(500).json({ message: "Server error" });
  }
}
