import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import type { NextApiRequest, NextApiResponse } from "next";
import path from "path";

export const config = { api: { bodyParser: { sizeLimit: "3mb" } } };

// Check the file's magic bytes, not just its extension or MIME header
function detectExtension(file: Buffer): string | null {
  if (file.subarray(0, 3).toString("hex") === "ffd8ff") return "jpg";
  if (file.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "png";
  if (
    file.length >= 12 &&
    file.toString("ascii", 0, 4) === "RIFF" &&
    file.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({ message: "Method not allowed" });
  }

  try {
    const rawData = typeof req.body?.data === "string" ? req.body.data : "";
    const base64Part = rawData.includes(",") ? rawData.split(",")[1] ?? "" : "";
    if (!base64Part) {
      return res.status(400).json({ message: "Please select a valid image file." });
    }

    const file = Buffer.from(base64Part, "base64");
    const ext = detectExtension(file);
    if (!ext || file.length === 0 || file.length > 2 * 1024 * 1024) {
      return res
        .status(400)
        .json({ message: "Please upload a JPG, PNG, or WEBP image up to 2 MB." });
    }

    const name = `${randomUUID()}.${ext}`;
    const folder = path.join(process.cwd(), "public", "uploads", "customizations");
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, name), file);

    return res.status(201).json({ url: `/uploads/customizations/${name}` });
  } catch (error) {
    console.error("Customization image upload error:", error);
    return res.status(500).json({ message: "Failed to upload image. Please try again." });
  }
}
