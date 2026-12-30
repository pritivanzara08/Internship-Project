import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(_req: NextApiRequest, res: NextApiResponse) {
    return res.status(501).json({
        message: "Online card checkout is not configured yet. Please use /api/orders/customer with COD or UPI.",
    });
}
