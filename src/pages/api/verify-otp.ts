import type { NextApiRequest, NextApiResponse } from "next";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@/generated/prisma";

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
    const { email, contactNo, otp, password, name } = req.body;

    if (!otp || (!email && !contactNo)) {
      return res.status(400).json({
        message: "Provide otp and email or contactNo",
      });
    }

    // Find user using email or phone number
    const user = email
      ? await prisma.user.findUnique({
          where: {
            email: String(email).toLowerCase().trim(),
          },
        })
      : await prisma.user.findUnique({
          where: {
            contactNo: String(contactNo).trim(),
          },
        });

    if (!user) {
      return res.status(404).json({
        message: "No pending verification found",
      });
    }

    // Check OTP
    if (!user.otp || user.otp !== String(otp)) {
      return res.status(400).json({
        message: "Invalid OTP",
      });
    }

    // Check OTP expiry
    if (user.otpExpiry && user.otpExpiry < new Date()) {
      return res.status(400).json({
        message: "OTP expired",
      });
    }

    let passwordHash: string | undefined;

    if (password) {
      passwordHash = await bcrypt.hash(String(password), 10);
    }

    let firstName: string | undefined;
    let lastName: string | undefined;

    if (name) {
      const parts = String(name).trim().split(/\s+/);

      firstName = parts.shift() || "";
      lastName = parts.join(" ");
    }

    // Mark phone/email as verified
    const updatedUser = await prisma.user.update({
      where: {
        id: user.id,
      },

      data: {
        isVerified: true,
        otp: null,
        otpExpiry: null,

        ...(passwordHash && {
          password: passwordHash,
        }),

        ...(name && {
          name: String(name),
          firstName,
          lastName,
        }),
      },

      select: {
        id: true,
        email: true,
        contactNo: true,
        isVerified: true,
      },
    });

    return res.status(200).json({
      message: "OTP verified",
      user: updatedUser,
    });
  } catch (err: any) {
    console.error("verify-otp error:", err);

    return res.status(500).json({
      message: "Server error",
      error: err.message,
    });
  }
}