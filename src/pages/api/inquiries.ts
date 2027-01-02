import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/utils/sendEmail";
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const { fullName, email, mobile, occasion, message } = req.body ?? {};

    const cleanName = typeof fullName === "string" ? fullName.trim() : "";
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const cleanMobile = typeof mobile === "string" ? mobile.replace(/\D/g, "") : "";
    const cleanOccasion = typeof occasion === "string" ? occasion.trim() : "";
    const cleanMessage = typeof message === "string" ? message.trim() : "";

    if (cleanName.length < 2) {
      return res.status(400).json({ message: "Please enter your full name." });
    }
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      return res.status(400).json({ message: "Enter a valid 10-digit Indian mobile number." });
    }
    if (cleanEmail && !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      return res.status(400).json({ message: "Please enter a valid email address." });
    }
    if (cleanMessage.length < 5) {
      return res.status(400).json({ message: "Please share a few details about your gift inquiry." });
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        fullName: cleanName,
        email: cleanEmail || null,
        mobile: cleanMobile,
        occasion: cleanOccasion || null,
        message: cleanMessage,
      },
    });

    // Optional SMTP notification when configured; never block customer success on mail failure
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      const { getSafeStoreSettings } = await import("@/lib/storeSettings");
      const settings = await getSafeStoreSettings();
      const recipient = settings.notificationEmail || process.env.EMAIL_USER;
      sendEmail(
        recipient,
        `New Gift Inquiry from ${cleanName}${cleanOccasion ? ` (${cleanOccasion})` : ""}`,
        `Name: ${cleanName}\nMobile: +91 ${cleanMobile}\nEmail: ${cleanEmail || "N/A"}\nOccasion: ${cleanOccasion || "N/A"}\n\nMessage:\n${cleanMessage}`,
      ).catch((err) => console.error("Inquiry email notification failed:", err));
    }

    return res.status(201).json({
      id: inquiry.id,
      message: "Thank you! We received your inquiry and will get back to you soon.",
    });
  } catch (error) {
    console.error("Create inquiry error:", error);
    return res.status(500).json({ message: "Could not submit your inquiry. Please try again." });
  }
}
