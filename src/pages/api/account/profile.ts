import type { NextApiResponse } from "next";
import { prisma } from "@/lib/prisma";
import { AuthenticatedReq, requireUser } from "@/lib/requireAuth";

const SAFE_PROFILE_SELECT = {
  id: true,
  name: true,
  firstName: true,
  lastName: true,
  email: true,
  contactNo: true,
  address: true,
  landmark: true,
  city: true,
  state: true,
  pinCode: true,
  country: true,
  isVerified: true,
  role: true,
  createdAt: true,
};

export default requireUser(async (req: AuthenticatedReq, res: NextApiResponse) => {
  const userId = req.user!.id;

  if (req.method === "GET") {
    try {
      const profile = await prisma.user.findUnique({
        where: { id: userId },
        select: SAFE_PROFILE_SELECT,
      });
      if (!profile) return res.status(404).json({ message: "User not found" });
      return res.status(200).json({ profile });
    } catch (error) {
      console.error("Get profile error:", error);
      return res.status(500).json({ message: "Could not load profile." });
    }
  }

  if (req.method === "PUT" || req.method === "PATCH") {
    try {
      const {
        firstName,
        lastName,
        name,
        address,
        landmark,
        city,
        state,
        pinCode,
        country,
      } = req.body ?? {};

      const cleanFirst = typeof firstName === "string" ? firstName.trim() : undefined;
      const cleanLast = typeof lastName === "string" ? lastName.trim() : undefined;
      const cleanPin =
        typeof pinCode === "string" ? pinCode.replace(/\D/g, "") : undefined;

      if (cleanPin && !/^\d{6}$/.test(cleanPin)) {
        return res.status(400).json({ message: "Enter a valid 6-digit Indian PIN code." });
      }

      const computedName =
        cleanFirst || cleanLast
          ? [cleanFirst, cleanLast].filter(Boolean).join(" ")
          : typeof name === "string" && name.trim()
            ? name.trim()
            : undefined;

      const updated = await prisma.user.update({
        where: { id: userId },
        data: {
          firstName: cleanFirst !== undefined ? cleanFirst || null : undefined,
          lastName: cleanLast !== undefined ? cleanLast || null : undefined,
          name: computedName,
          address: typeof address === "string" ? address.trim() || null : undefined,
          landmark: typeof landmark === "string" ? landmark.trim() || null : undefined,
          city: typeof city === "string" ? city.trim() || null : undefined,
          state: typeof state === "string" ? state.trim() || null : undefined,
          pinCode: cleanPin !== undefined ? cleanPin || null : undefined,
          country:
            typeof country === "string"
              ? country.trim() || "India"
              : undefined,
        },
        select: SAFE_PROFILE_SELECT,
      });

      return res.status(200).json({ profile: updated, message: "Profile saved." });
    } catch (error) {
      console.error("Update profile error:", error);
      return res.status(500).json({ message: "Could not save profile changes." });
    }
  }

  res.setHeader("Allow", ["GET", "PUT", "PATCH"]);
  return res.status(405).json({ message: "Method not allowed" });
});
