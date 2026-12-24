import { requireAdmin } from "@/lib/requireAuth";
import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

export const config = { api: { bodyParser: { sizeLimit: "3mb" } } };

// Check the file's first bytes, not just its name
function extension(file: Buffer) {
  if (file.subarray(0, 3).toString("hex") === "ffd8ff") return "jpg";
  if (file.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "png";
  if (file.toString("ascii", 0, 4) === "RIFF" && file.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export default requireAdmin(async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ message: "Method not allowed" });

  const file = Buffer.from(String(req.body?.data ?? "").split(",")[1] ?? "", "base64");
  const ext = extension(file);
  if (!ext || file.length > 2 * 1024 * 1024) {
    return res.status(400).json({ message: "Choose a JPG, PNG or WEBP image up to 2 MB" });
  }

  const name = `${randomUUID()}.${ext}`;
  const folder = path.join(process.cwd(), "public", "uploads");
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, name), file);
  return res.status(201).json({ url: `/uploads/${name}` });
});
