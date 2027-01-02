import defaultCatalog from "@/data/catalog";
import { prisma } from "@/lib/prisma";

export interface CategoryDTO {
    id: string;
    label: string;
    coverImage: string;
    sortOrder: number;
    isActive: boolean;
    productCount?: number;
}

export const DEFAULT_CATEGORIES: CategoryDTO[] = defaultCatalog.map((c, index) => ({
    id: c.id,
    label: c.label,
    coverImage: c.coverImage,
    sortOrder: index,
    isActive: true,
}));

export function slugifyCategoryId(label: string): string {
    return label
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "")
        .slice(0, 64);
}

export function isValidCategoryImage(url: string): boolean {
    return (
        url.startsWith("/images/") ||
        url.startsWith("/uploads/") ||
        url.startsWith("https://") ||
        url.startsWith("http://")
    );
}

export function validateCategoryInput(
    body: unknown,
    requireId: boolean,
): {
    data?: { id?: string; label?: string; coverImage?: string; sortOrder?: number; isActive?: boolean };
    error?: string;
} {
    if (!body || typeof body !== "object") return { error: "Invalid category payload." };
    const input = body as Record<string, unknown>;

    const result: {
        id?: string;
        label?: string;
        coverImage?: string;
        sortOrder?: number;
        isActive?: boolean;
    } = {};

    if (requireId || input.label !== undefined) {
        const label = typeof input.label === "string" ? input.label.trim() : "";
        if (label.length < 2 || label.length > 80) {
            return { error: "Category name must be between 2 and 80 characters." };
        }
        result.label = label;
    }

    if (requireId) {
        const rawId = typeof input.id === "string" ? input.id.trim().toLowerCase() : "";
        const id = (rawId || slugifyCategoryId(result.label ?? "")).replace(/[^a-z0-9_-]/g, "");
        if (!id || id.length < 2) {
            return { error: "Category slug ID must contain at least 2 letters or numbers." };
        }
        result.id = id.slice(0, 64);
    }

    if (requireId || input.coverImage !== undefined) {
        const coverImage = typeof input.coverImage === "string" ? input.coverImage.trim() : "";
        if (!coverImage || !isValidCategoryImage(coverImage)) {
            return {
                error: "Cover image is required (upload an image or provide a valid /images/... or https:// URL).",
            };
        }
        result.coverImage = coverImage;
    }

    if (input.sortOrder !== undefined) {
        const num = Number(input.sortOrder);
        if (!Number.isFinite(num) || num < 0) {
            return { error: "Sort order must be 0 or greater." };
        }
        result.sortOrder = Math.floor(num);
    }

    if (input.isActive !== undefined) {
        result.isActive = Boolean(input.isActive);
    }

    return { data: result };
}

export async function getPublicCategories(): Promise<CategoryDTO[]> {
    try {
        if (!("category" in prisma) || !prisma.category) {
            return DEFAULT_CATEGORIES;
        }
        const rows = await prisma.category.findMany({
            where: { isActive: true },
            orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
        });
        if (rows.length === 0) {
            const total = await prisma.category.count();
            if (total === 0) return DEFAULT_CATEGORIES;
        }
        return rows.map((r) => ({
            id: r.id,
            label: r.label,
            coverImage: r.coverImage,
            sortOrder: r.sortOrder,
            isActive: r.isActive,
        }));
    } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === "P2021" || code === "P2022") return DEFAULT_CATEGORIES;
        console.error("getPublicCategories fallback:", err);
        return DEFAULT_CATEGORIES;
    }
}
