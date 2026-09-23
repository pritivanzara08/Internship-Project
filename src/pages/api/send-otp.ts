import type { NextApiRequest, NextApiResponse } from "next";
import { PrismaClient } from "@/generated/prisma/client";
import { sendEmail } from "@/utils/sendEmail";

const prisma = new PrismaClient();

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method Not Allowed",
    });
  }

  try {
    const { email, contactNo } = req.body;

    if (!email && !contactNo) {
      return res.status(400).json({
        message: "Provide email or contactNo",
      });
    }

    // Validate phone number
    if (contactNo && !/^\d{10}$/.test(String(contactNo))) {
      return res.status(400).json({
        message: "Invalid contact number",
      });
    }

    // Validate email
    if (email && !/^\S+@\S+\.\S+$/.test(String(email))) {
      return res.status(400).json({
        message: "Invalid email",
      });
    }

    const normalizedEmail = email
      ? String(email).toLowerCase().trim()
      : null;

    const normalizedContact = contactNo
      ? String(contactNo).trim()
      : null;

    // Generate 6-digit OTP
    const otp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    // OTP expires after 5 minutes
    const expiry = new Date(Date.now() + 5 * 60 * 1000);

    // Find existing user
    let user;

    if (normalizedEmail) {
      user = await prisma.user.findUnique({
        where: {
          email: normalizedEmail,
        },
      });
    } else {
      user = await prisma.user.findUnique({
        where: {
          contactNo: normalizedContact!,
        },
      });
    }

    // Existing user
    if (user) {
      if (user.isVerified && user.password) {
        return res.status(400).json({
          message: "User already registered with this identifier",
        });
      }

      user = await prisma.user.update({
        where: {
          id: user.id,
        },
        data: {
          otp,
          otpExpiry: expiry,
        },
      });
    }

    // New temporary user
    else {
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          contactNo: normalizedContact,
          otp,
          otpExpiry: expiry,
          isVerified: false,
          role: "customer",
        },
      });
    }

    // EMAIL OTP
    if (normalizedEmail) {
      const emailSent = await sendEmail(
        normalizedEmail,
        "Your Gift Article OTP Code",
        `Your OTP code is: ${otp}. It expires in 5 minutes.`
      );

      if (!emailSent) {
        return res.status(500).json({
          message: "Failed to send OTP email",
        });
      }

      return res.status(200).json({
        message: "OTP sent successfully (email)",
      });
    }

    // PHONE OTP
    try {
      const smsModule = await import("@/utils/sendSms");

      if (typeof smsModule.sendSms !== "function") {
        return res.status(500).json({
          message: "SMS provider is not configured",
        });
      }

      const smsResult = await smsModule.sendSms(
        normalizedContact!,
        `Your OTP code is: ${otp}. It expires in 5 minutes.`
      );

      if (!smsResult) {
        return res.status(500).json({
          message:
            "Failed to send OTP via SMS. Check SMS provider configuration.",
        });
      }

      return res.status(200).json({
        message: "OTP sent successfully (sms)",
      });
    } catch (smsError: any) {
      console.error("SMS provider error:", smsError);

      return res.status(500).json({
        message: `SMS provider error: ${
          smsError?.message || "Unknown error"
        }`,
      });
    }
  } catch (err: any) {
    console.error("Send OTP error:", err);

    if (err?.code === "P2002") {
      return res.status(409).json({
        message: "User already exists",
      });
    }

    return res.status(500).json({
      message: "Server error",
      error: err.message,
    });
  }
}