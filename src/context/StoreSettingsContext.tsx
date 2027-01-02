import type { PublicStoreSettings } from "@/lib/storeSettings";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

const FALLBACK_PUBLIC_SETTINGS: PublicStoreSettings = {
    siteName: "Gift Article Store",
    tagline: "Handcrafted & personalized gifts made to order",
    supportEmail: "giftarticle00@gmail.com",
    supportPhone: "+91 90543 44963",
    whatsappNumber: "919054344963",
    instagramUrl: "https://www.instagram.com/_gift_article/",
    studioAddress: "",

    standardShippingFee: 60,
    freeShippingThreshold: 999,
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
    updatedAt: null,
};

interface StoreSettingsContextValue {
    settings: PublicStoreSettings;
    loaded: boolean;
    refresh: () => Promise<void>;
}

const StoreSettingsContext = createContext<StoreSettingsContextValue>({
    settings: FALLBACK_PUBLIC_SETTINGS,
    loaded: false,
    refresh: async () => { },
});

export const StoreSettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [settings, setSettings] = useState<PublicStoreSettings>(FALLBACK_PUBLIC_SETTINGS);
    const [loaded, setLoaded] = useState(false);

    const refresh = useCallback(async () => {
        try {
            const res = await fetch("/api/public-api/settings");
            if (!res.ok) return;
            const data = await res.json();
            if (data && typeof data === "object" && typeof data.siteName === "string") {
                setSettings((prev) => ({ ...prev, ...data }));
            }
        } catch {
            // Keep fallback defaults silently so storefront stays usable
        } finally {
            setLoaded(true);
        }
    }, []);

    useEffect(() => {
        refresh();
    }, [refresh]);

    return (
        <StoreSettingsContext.Provider value={{ settings, loaded, refresh }}>
            {children}
        </StoreSettingsContext.Provider>
    );
};

export function useStoreSettings() {
    return useContext(StoreSettingsContext);
}
