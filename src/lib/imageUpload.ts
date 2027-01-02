import { createHash, randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export type DetectedImageFormat = {
    ext: "jpg" | "png" | "webp";
    mime: "image/jpeg" | "image/png" | "image/webp";
};

/**
 * Validates image format using file magic bytes rather than filename or MIME header.
 */
export function detectImageFormat(file: Buffer): DetectedImageFormat | null {
    if (file.length >= 3 && file.subarray(0, 3).toString("hex") === "ffd8ff") {
        return { ext: "jpg", mime: "image/jpeg" };
    }
    if (
        file.length >= 8 &&
        file.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
    ) {
        return { ext: "png", mime: "image/png" };
    }
    if (
        file.length >= 12 &&
        file.toString("ascii", 0, 4) === "RIFF" &&
        file.toString("ascii", 8, 12) === "WEBP"
    ) {
        return { ext: "webp", mime: "image/webp" };
    }
    return null;
}

export function isCloudinaryConfigured(): boolean {
    return Boolean(
        process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
        process.env.CLOUDINARY_API_KEY?.trim() &&
        process.env.CLOUDINARY_API_SECRET?.trim(),
    );
}

async function uploadToCloudinary(
    file: Buffer,
    mime: string,
    subFolder: string,
): Promise<{ url: string; provider: "cloudinary" }> {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY!.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET!.trim();
    const rootFolder = (process.env.CLOUDINARY_FOLDER ?? "gift-article").trim().replace(/^\/+|\/+$/g, "");
    const folder = rootFolder ? `${rootFolder}/${subFolder}` : subFolder;
    const timestamp = String(Math.floor(Date.now() / 1000));

    // Cloudinary signature: SHA-1 of alphabetically sorted params + api_secret
    const toSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = createHash("sha1").update(toSign).digest("hex");

    const body = new FormData();
    body.append("file", `data:${mime};base64,${file.toString("base64")}`);
    body.append("api_key", apiKey);
    body.append("timestamp", timestamp);
    body.append("folder", folder);
    body.append("signature", signature);

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
        { method: "POST", body },
    );

    const json = (await response.json().catch(() => ({}))) as {
        secure_url?: string;
        error?: { message?: string };
    };

    if (!response.ok || !json.secure_url) {
        throw new Error(json.error?.message || "Cloudinary upload failed.");
    }

    return { url: json.secure_url, provider: "cloudinary" };
}

async function uploadToLocal(
    file: Buffer,
    ext: string,
    localSubDir: string,
): Promise<{ url: string; provider: "local" }> {
    const name = `${randomUUID()}.${ext}`;
    const segments = localSubDir ? ["public", "uploads", localSubDir] : ["public", "uploads"];
    const folder = path.join(process.cwd(), ...segments);
    await mkdir(folder, { recursive: true });
    await writeFile(path.join(folder, name), file);
    const urlPath = localSubDir ? `/uploads/${localSubDir}/${name}` : `/uploads/${name}`;
    return { url: urlPath, provider: "local" };
}

export function decodeBase64DataUrl(raw: unknown): Buffer | null {
    if (typeof raw !== "string") return null;
    const commaIdx = raw.indexOf(",");
    if (commaIdx === -1) return null;
    const base64Part = raw.slice(commaIdx + 1).trim();
    if (!base64Part) return null;
    return Buffer.from(base64Part, "base64");
}

export async function uploadValidatedImage(
    rawDataUrl: unknown,
    options: { cloudinaryFolder: string; localSubDir: string },
): Promise<{ url: string; provider: "cloudinary" | "local" }> {
    const file = decodeBase64DataUrl(rawDataUrl);
    if (!file) {
        const err = new Error("Please select a valid image file.");
        (err as Error & { statusCode?: number }).statusCode = 400;
        throw err;
    }

    const format = detectImageFormat(file);
    if (!format || file.length === 0 || file.length > MAX_IMAGE_BYTES) {
        const err = new Error("Choose a JPG, PNG or WEBP image up to 2 MB.");
        (err as Error & { statusCode?: number }).statusCode = 400;
        throw err;
    }

    if (isCloudinaryConfigured()) {
        return uploadToCloudinary(file, format.mime, options.cloudinaryFolder);
    }

    if (process.env.NODE_ENV === "production") {
        throw new Error(
            "Cloud image storage is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
        );
    }

    return uploadToLocal(file, format.ext, options.localSubDir);
}
