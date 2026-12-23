import { NextApiRequest, NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { sendSms } from "@/utils/sendSms";
import { sendEmail } from "@/utils/sendEmail";
import { otpEmailTemplate } from "@/utils/emailTemplates";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    if (req.method !== "POST") {
      return res.status(405).json({ message: "Method Not Allowed" });
    }

    const { email, contactNo } = req.body;

    if (!email && !contactNo) {
      return res.status(400).json({ message: "Provide email or contactNo" });
    }

    // If contactNo provided validate 10-digit mobile
    if (contactNo && !/^\d{10}$/.test(String(contactNo))) {
      return res.status(400).json({ message: "Invalid contact number" });
    }

    // If email provided validate basic email format
    if (email && !/^\S+@\S+\.\S+$/.test(String(email))) {
      return res.status(400).json({ message: "Invalid email" });
    }

    // generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 5 * 60 * 1000); // 5 min expiry

    // Find user by email OR contactNo
    let user;
    if (email) {
      user = await prisma.user.findUnique({ where: { email: String(email).toLowerCase().trim() } });
    } else {
      user = await prisma.user.findUnique({ where: { contactNo: String(contactNo) } });
    }

    if (user) {
      if (user.password) {
        return res.status(400).json({ message: "User already registered with this identifier" });
      }

      // update OTP and expiry
      await prisma.user.update({ where: { id: user.id }, data: { otp, otpExpiry: expiry } });
    } else {
      // create new temporary user with OTP (email or phone)
      await prisma.user.create({
        data: {
          otp,
          otpExpiry: expiry,
          email: email ? String(email).toLowerCase().trim() : undefined,
          contactNo: contactNo ? String(contactNo) : undefined,
        },
      });
    }

    // Send OTP: email or SMS
    if (email) {
      const emailSent = await sendEmail(
        String(email),
        "Your Gift Article OTP Code",
        `Your OTP code is: ${otp}. It expires in 5 minutes.`,
        // otpEmailTemplate(otp, user.name)
      );
      console.log(`Sending OTP ${otp} to email: ${email}`);
      if (!emailSent) {
        return res.status(500).json({ message: "Failed to send OTP email" });
      }
      return res.status(200).json({ message: "OTP sent successfully (email)" });
    } else {
      // without Twilio settings, sendSms only prints the message in the terminal
      const sent = await sendSms(String(contactNo), `Your OTP code is: ${otp}. It expires in 5 minutes.`);
      if (!sent) return res.status(500).json({ message: "Failed to send OTP via SMS" });
      return res.status(200).json({ message: "OTP sent successfully (sms)" });
    }
  } catch (err: any) {
    console.error("Send OTP error:", err);
    return res.status(500).json({ message: "Server error" });
  }
}