import { uploadValidatedImage } from "@/lib/imageUpload";
import type { NextApiRequest, NextApiResponse } from "next";

export const config = { api: { bodyParser: { sizeLimit: "3mb" } } };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const result = await uploadValidatedImage(req.body?.data, {
      cloudinaryFolder: "customizations",
      localSubDir: "customizations",
    });
    return res.status(201).json(result);
  } catch (error) {
    const statusCode = (error as { statusCode?: number }).statusCode ?? 500;
    if (statusCode === 500) console.error("Customization image upload error:", error);
    return res
      .status(statusCode)
      .json({ message: (error as Error).message || "Failed to upload image. Please try again." });
  }
}
