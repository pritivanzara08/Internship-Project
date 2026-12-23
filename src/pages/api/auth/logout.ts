import type { NextApiRequest, NextApiResponse } from "next";
import { cookie, COOKIE_NAME } from "@/lib/session";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });
  res.setHeader("Set-Cookie", cookie(COOKIE_NAME, "", 0));
  return res.status(200).json({ message: "Logged out" });
}
