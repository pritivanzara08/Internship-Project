import { getSafeStoreSettings, toPublicStoreSettings } from "@/lib/storeSettings";
import type { NextApiRequest, NextApiResponse } from "next";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== "GET") {
        res.setHeader("Allow", ["GET"]);
        return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
    }

    const settings = await getSafeStoreSettings();
    return res.status(200).json(toPublicStoreSettings(settings));
}
