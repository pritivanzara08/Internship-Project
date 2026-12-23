import type { NextApiRequest, NextApiResponse } from "next";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";
import { cookie, getSecret, VERIFY_COOKIE } from "@/lib/session";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ message: "Method Not Allowed" });

  try {
    const { email, contactNo, otp } = req.body;
    if (!otp || (!email && !contactNo)) {
      return res.status(400).json({ message: "Provide otp and email or contactNo" });
    }

    const user = await prisma.user.findUnique({
      where: email
        ? { email: String(email).toLowerCase().trim() }
        : { contactNo: String(contactNo) },
    });
    if (!user) return res.status(404).json({ message: "No pending verification found" });
    if (!user.otp || user.otp !== String(otp)) return res.status(400).json({ message: "Invalid OTP" });
    if (!user.otpExpiry || user.otpExpiry < new Date()) return res.status(400).json({ message: "OTP expired" });

    await prisma.user.update({
      where: { id: user.id },
      data: { isVerified: true, otp: null, otpExpiry: null },
    });

    // proof that THIS browser verified the number; signup checks it
    const token = jwt.sign({ verifiedUserId: user.id }, getSecret(), { expiresIn: "15m" });
    res.setHeader("Set-Cookie", cookie(VERIFY_COOKIE, token, 15 * 60));

    return res.status(200).json({ message: "OTP verified" });
  } catch (err) {
    console.error("verify-otp error:", err);
    return res.status(500).json({ message: "Server error" });
  }
}
