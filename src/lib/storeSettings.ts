import { FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";

export const STORE_SETTING_ID = "default";

export interface StoreSettingsData {
    siteName: string;
    tagline: string;
    supportEmail: string;
    supportPhone: string;
    whatsappNumber: string;
    instagramUrl: string;
    studioAddress: string;

    standardShippingFee: number;
    freeShippingThreshold: number;
    minOrderValue: number;

    upiId: string;
    upiMerchantName: string;
    upiQrUrl: string;
    upiPaymentNote: string;
    codEnabled: boolean;

    craftingLeadTime: string;
    giftWrapFee: number;
    announcementEnabled: boolean;
    announcementText: string;

    acceptingOrders: boolean;
    maintenanceMode: boolean;
    maintenanceMessage: string;
    notificationEmail: string;

    updatedAt?: string | null;
}

export const DEFAULT_STORE_SETTINGS: StoreSettingsData = {
    siteName: "Gift Article Store",
    tagline: "Handcrafted & personalized gifts made to order",
    supportEmail: "",
    supportPhone: "",
    whatsappNumber: "919054344963",
    instagramUrl: "",
    studioAddress: "",

    standardShippingFee: STANDARD_SHIPPING_FEE,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    minOrderValue: 0,

    upiId: "",
    upiMerchantName: "",
    upiQrUrl: "",
    upiPaymentNote: "Please complete prepaid UPI payment after design confirmation so we can begin crafting.",
    codEnabled: false,

    craftingLeadTime: "3-5 business days",
    giftWrapFee: 0,
    announcementEnabled: false,
    announcementText: "",

    acceptingOrders: true,
    maintenanceMode: false,
    maintenanceMessage: "",
    notificationEmail: "",

    updatedAt: null,
};

function cleanOptionalText(val: unknown, maxLen: number): string {
    if (typeof val !== "string") return "";
    return val.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
    return /^\S+@\S+\.\S+$/.test(email);
}

function isValidQrOrLink(url: string): boolean {
    return (
        url.startsWith("/uploads/") ||
        url.startsWith("/images/") ||
        url.startsWith("https://") ||
        url.startsWith("http://")
    );
}

function parseNonNegativeNumber(raw: unknown, label: string): { value?: number; error?: string } {
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0) {
        return { error: `${label} must be 0 or greater.` };
    }
    return { value: Math.round(num * 100) / 100 };
}

export async function getStoreSettings(): Promise<StoreSettingsData> {
    const row = await prisma.storeSetting.findUnique({ where: { id: STORE_SETTING_ID } });
    if (!row) return { ...DEFAULT_STORE_SETTINGS };

    return {
        siteName: row.siteName || DEFAULT_STORE_SETTINGS.siteName,
        tagline: row.tagline ?? "",
        supportEmail: row.supportEmail ?? "",
        supportPhone: row.supportPhone ?? "",
        whatsappNumber: row.whatsappNumber || DEFAULT_STORE_SETTINGS.whatsappNumber,
        instagramUrl: row.instagramUrl ?? "",
        studioAddress: row.studioAddress ?? "",

        standardShippingFee: row.standardShippingFee,
        freeShippingThreshold: row.freeShippingThreshold,
        minOrderValue: row.minOrderValue,

        upiId: row.upiId ?? "",
        upiMerchantName: row.upiMerchantName ?? "",
        upiQrUrl: row.upiQrUrl ?? "",
        upiPaymentNote: row.upiPaymentNote ?? "",
        codEnabled: row.codEnabled,

        craftingLeadTime: row.craftingLeadTime || DEFAULT_STORE_SETTINGS.craftingLeadTime,
        giftWrapFee: row.giftWrapFee,
        announcementEnabled: row.announcementEnabled,
        announcementText: row.announcementText ?? "",

        acceptingOrders: row.acceptingOrders,
        maintenanceMode: row.maintenanceMode,
        maintenanceMessage: row.maintenanceMessage ?? "",
        notificationEmail: row.notificationEmail ?? "",

        updatedAt: row.updatedAt.toISOString(),
    };
}

export type PublicStoreSettings = Omit<StoreSettingsData, "notificationEmail">;

export function toPublicStoreSettings(settings: StoreSettingsData): PublicStoreSettings {
    const { notificationEmail: _hidden, ...publicFields } = settings;
    void _hidden;
    return publicFields;
}

export async function getSafeStoreSettings(): Promise<StoreSettingsData> {
    try {
        if (!("storeSetting" in prisma) || !prisma.storeSetting) {
            return { ...DEFAULT_STORE_SETTINGS };
        }
        return await getStoreSettings();
    } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === "P2021" || code === "P2022") return { ...DEFAULT_STORE_SETTINGS };
        console.error("getSafeStoreSettings fallback:", err);
        return { ...DEFAULT_STORE_SETTINGS };
    }
}

export function validateStoreSettingsInput(body: unknown): {
    data?: Omit<StoreSettingsData, "updatedAt">;
    error?: string;
} {
    if (!body || typeof body !== "object") {
        return { error: "Invalid settings payload." };
    }

    const input = body as Record<string, unknown>;

    const siteName = cleanOptionalText(input.siteName, 120);
    if (siteName.length < 2) {
        return { error: "Store name must be at least 2 characters." };
    }

    const supportEmail = cleanOptionalText(input.supportEmail, 160).toLowerCase();
    if (supportEmail && !isValidEmail(supportEmail)) {
        return { error: "Support email is not a valid email address." };
    }

    const notificationEmail = cleanOptionalText(input.notificationEmail, 160).toLowerCase();
    if (notificationEmail && !isValidEmail(notificationEmail)) {
        return { error: "Notification email is not a valid email address." };
    }

    const whatsappDigits = cleanOptionalText(input.whatsappNumber, 20).replace(/\D/g, "");
    if (whatsappDigits && (whatsappDigits.length < 10 || whatsappDigits.length > 15)) {
        return { error: "WhatsApp number must contain 10 to 15 digits (include country code, e.g. 91...)." };
    }

    const instagramUrl = cleanOptionalText(input.instagramUrl, 255);
    if (instagramUrl && !instagramUrl.startsWith("https://") && !instagramUrl.startsWith("http://")) {
        return { error: "Instagram URL must start with https:// or http://." };
    }

    const upiQrUrl = cleanOptionalText(input.upiQrUrl, 500);
    if (upiQrUrl && !isValidQrOrLink(upiQrUrl)) {
        return { error: "UPI QR URL must be an uploaded image path or valid http(s) URL." };
    }

    const shippingFee = parseNonNegativeNumber(input.standardShippingFee ?? 0, "Standard shipping fee");
    if (shippingFee.error) return { error: shippingFee.error };

    const freeThreshold = parseNonNegativeNumber(input.freeShippingThreshold ?? 0, "Free shipping threshold");
    if (freeThreshold.error) return { error: freeThreshold.error };

    const minOrder = parseNonNegativeNumber(input.minOrderValue ?? 0, "Minimum order value");
    if (minOrder.error) return { error: minOrder.error };

    const giftWrapFee = parseNonNegativeNumber(input.giftWrapFee ?? 0, "Gift wrap fee");
    if (giftWrapFee.error) return { error: giftWrapFee.error };

    const craftingLeadTime =
        cleanOptionalText(input.craftingLeadTime, 120) || DEFAULT_STORE_SETTINGS.craftingLeadTime;

    return {
        data: {
            siteName,
            tagline: cleanOptionalText(input.tagline, 255),
            supportEmail,
            supportPhone: cleanOptionalText(input.supportPhone, 25),
            whatsappNumber: whatsappDigits || DEFAULT_STORE_SETTINGS.whatsappNumber,
            instagramUrl,
            studioAddress: cleanOptionalText(input.studioAddress, 1000),

            standardShippingFee: shippingFee.value!,
            freeShippingThreshold: freeThreshold.value!,
            minOrderValue: minOrder.value!,

            upiId: cleanOptionalText(input.upiId, 120),
            upiMerchantName: cleanOptionalText(input.upiMerchantName, 120),
            upiQrUrl,
            upiPaymentNote: cleanOptionalText(input.upiPaymentNote, 1000),
            codEnabled: Boolean(input.codEnabled),

            craftingLeadTime,
            giftWrapFee: giftWrapFee.value!,
            announcementEnabled: Boolean(input.announcementEnabled),
            announcementText: cleanOptionalText(input.announcementText, 300),

            acceptingOrders: input.acceptingOrders === undefined ? true : Boolean(input.acceptingOrders),
            maintenanceMode: Boolean(input.maintenanceMode),
            maintenanceMessage: cleanOptionalText(input.maintenanceMessage, 1000),
            notificationEmail,
        },
    };
}
