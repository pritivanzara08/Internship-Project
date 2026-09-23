import type { NextApiRequest, NextApiResponse } from "next";
import bcrypt from "bcryptjs";
import { PrismaClient, UserRole } from "@/generated/prisma/client";

const prisma = new PrismaClient();

const ALLOWED_ROLES = ["admin", "customer"];

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Signup must use POST
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const {
      firstName,
      lastName,
      email: rawEmail,
      password,
      address,
      landmark,
      city,
      state,
      pinCode,
      country,
      contactNo,
      referral,
      role,
      adminKey,
    } = req.body;

    // Required fields
    if (!firstName || !lastName || !password || !contactNo) {
      return res.status(400).json({
        message: "Missing required fields",
      });
    }

    const email = rawEmail
      ? String(rawEmail).trim().toLowerCase()
      : null;

    const contact = String(contactNo).trim();

    // Validate mobile number
    if (!/^\d{10}$/.test(contact)) {
      return res.status(400).json({
        message: "Invalid contact number",
      });
    }

    // Default role
    let roleToSet: UserRole = UserRole.customer;

    if (role && ALLOWED_ROLES.includes(role)) {
      if (role === "admin") {
        const serverKey = process.env.ADMIN_CREATION_KEY || "";

        if (adminKey && adminKey === serverKey) {
          roleToSet = UserRole.admin;
        }
      } else {
        roleToSet = UserRole.customer;
      }
    }

    // Find the user created during OTP verification
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { contactNo: contact },
          ...(email ? [{ email }] : []),
        ],
      },
    });

    if (!user) {
      return res.status(400).json({
        message:
          "No verified user found. Please verify your phone first via OTP.",
      });
    }

    if (!user.isVerified) {
      return res.status(400).json({
        message:
          "Phone not verified. Please complete OTP verification.",
      });
    }

    if (user.password) {
      return res.status(409).json({
        message: "Account already exists for this number/email",
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(
      String(password),
      10
    );

    // Update verified OTP user with signup information
    const updatedUser = await prisma.user.update({
      where: {
        id: user.id,
      },

      data: {
        firstName,
        lastName,
        name: `${firstName} ${lastName}`,
        email,
        password: passwordHash,
        address: address || null,
        landmark: landmark || null,
        city: city || null,
        state: state || null,
        pinCode: pinCode || null,
        country: country || null,
        contactNo: contact,
        referral: referral || null,
        role: roleToSet,
      },

      select: {
        id: true,
        firstName: true,
        lastName: true,
        name: true,
        email: true,
        contactNo: true,
        role: true,
        isVerified: true,
        createdAt: true,
      },
    });

    return res.status(201).json({
      message: "Signup successful",
      user: updatedUser,
    });
  } catch (err: any) {
    console.error("Signup error:", err);

    // Prisma unique constraint error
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