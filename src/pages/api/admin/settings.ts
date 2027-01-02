import { prisma } from "@/lib/prisma";
import { AuthenticatedReq, requireAdmin } from "@/lib/requireAuth";
import {
  getStoreSettings,
  STORE_SETTING_ID,
  validateStoreSettingsInput,
} from "@/lib/storeSettings";
import type { NextApiResponse } from "next";

const handler = async (req: AuthenticatedReq, res: NextApiResponse) => {
  try {
    if (req.method === "GET") {
      const data = await getStoreSettings();
      return res.status(200).json({ ok: true, data, user: req.user });
    }

    if (req.method === "PUT" || req.method === "PATCH") {
      const { data, error } = validateStoreSettingsInput(req.body);
      if (error || !data) {
        return res.status(400).json({ ok: false, message: error ?? "Invalid settings." });
      }

      const dbValues = {
        siteName: data.siteName,
        tagline: data.tagline || null,
        supportEmail: data.supportEmail || null,
        supportPhone: data.supportPhone || null,
        whatsappNumber: data.whatsappNumber,
        instagramUrl: data.instagramUrl || null,
        studioAddress: data.studioAddress || null,

        standardShippingFee: data.standardShippingFee,
        freeShippingThreshold: data.freeShippingThreshold,
        minOrderValue: data.minOrderValue,

        upiId: data.upiId || null,
        upiMerchantName: data.upiMerchantName || null,
        upiQrUrl: data.upiQrUrl || null,
        upiPaymentNote: data.upiPaymentNote || null,
        codEnabled: data.codEnabled,

        craftingLeadTime: data.craftingLeadTime,
        giftWrapFee: data.giftWrapFee,
        announcementEnabled: data.announcementEnabled,
        announcementText: data.announcementText || null,

        acceptingOrders: data.acceptingOrders,
        maintenanceMode: data.maintenanceMode,
        maintenanceMessage: data.maintenanceMessage || null,
        notificationEmail: data.notificationEmail || null,
      };

      const saved = await prisma.storeSetting.upsert({
        where: { id: STORE_SETTING_ID },
        create: { id: STORE_SETTING_ID, ...dbValues },
        update: dbValues,
      });

      return res.status(200).json({
        ok: true,
        message: "Settings saved.",
        data: {
          ...data,
          updatedAt: saved.updatedAt.toISOString(),
        },
      });
    }

    res.setHeader("Allow", ["GET", "PUT", "PATCH"]);
    return res.status(405).json({ ok: false, message: `Method ${req.method} Not Allowed` });
  } catch (error) {
    console.error("Admin settings API error:", error);
    const err = error as { code?: string; message?: string };

    if (!("storeSetting" in prisma) || !prisma.storeSetting) {
      return res.status(500).json({
        ok: false,
        message:
          "Prisma client is out of date. Run 'npx prisma generate' and restart your dev server.",
      });
    }

    if (err?.code === "P2021" || err?.code === "P2022") {
      return res.status(500).json({
        ok: false,
        message:
          "The StoreSetting database table is missing or out of date. Run 'npx prisma migrate deploy' (or 'npx prisma db push') and restart your dev server.",
      });
    }

    return res.status(500).json({
      ok: false,
      message: "Failed to process settings request.",
    });
  }
};

export default requireAdmin(handler);
