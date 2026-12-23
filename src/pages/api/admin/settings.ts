import { AuthenticatedReq, requireAdmin } from "@/lib/requireAuth";
import type { NextApiResponse } from "next";

const handler = async (req: AuthenticatedReq, res: NextApiResponse) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ message: "Forbidden" });
  }

  const data = {
    siteName: "Gift Article Store",
    maintenanceMode: false,
  };

  res.status(200).json({ ok: true, data, user: req.user });
};

export default requireAdmin(handler);
