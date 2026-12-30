import type {
    CustomizationData,
    CustomizationOption,
    CustomizationOptionType,
} from "@/types/customization";

const VALID_TYPES = new Set<CustomizationOptionType>([
    "text",
    "textarea",
    "image",
    "select",
]);

/**
 * Safely parses Product.customizationOptions JSON from the database/API.
 */
export function normalizeCustomizationOptions(
    raw: unknown,
): CustomizationOption[] {
    if (!Array.isArray(raw)) return [];

    const result: CustomizationOption[] = [];
    const seen = new Set<string>();

    for (const item of raw) {
        if (!item || typeof item !== "object") continue;
        const obj = item as Record<string, unknown>;

        const id = typeof obj.id === "string" ? obj.id.trim() : "";
        const label = typeof obj.label === "string" ? obj.label.trim() : "";
        const type = typeof obj.type === "string" ? obj.type.trim() : "";

        if (!id || !label || !VALID_TYPES.has(type as CustomizationOptionType)) {
            continue;
        }
        if (seen.has(id)) continue;
        seen.add(id);

        const options =
            type === "select" && Array.isArray(obj.options)
                ? obj.options
                    .map((o) => (typeof o === "string" ? o.trim() : String(o ?? "").trim()))
                    .filter(Boolean)
                : undefined;

        if (type === "select" && (!options || options.length === 0)) {
            continue;
        }

        result.push({
            id,
            label,
            type: type as CustomizationOptionType,
            required: Boolean(obj.required),
            ...(options ? { options } : {}),
        });
    }

    return result;
}

/**
 * Cleans OrderItem.customizationData into a flat { [optionId]: string } map.
 */
export function normalizeCustomizationData(raw: unknown): CustomizationData {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};

    const out: CustomizationData = {};
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
        const k = key.trim();
        if (!k) continue;
        if (typeof value !== "string") continue;
        const v = value.trim();
        if (!v) continue;
        out[k] = v;
    }
    return out;
}

export function hasCustomization(data?: CustomizationData | null): boolean {
    if (!data) return false;
    return Object.values(data).some((v) => typeof v === "string" && v.trim().length > 0);
}

/**
 * Checks if a string looks like an image URL or path (relative upload or https/http).
 */
export function isImageValue(value: string): boolean {
    const v = value.trim();
    return (
        v.startsWith("/uploads/") ||
        v.startsWith("/images/") ||
        v.startsWith("https://") ||
        v.startsWith("http://") ||
        v.startsWith("data:image/")
    );
}

/**
 * Validates customer customization values against a product's schema.
 * Returns a map of optionId -> human-readable error message.
 */
export function validateCustomization(
    options: CustomizationOption[],
    rawData?: CustomizationData | null,
): Record<string, string> {
    const data = normalizeCustomizationData(rawData);
    const errors: Record<string, string> = {};

    for (const opt of options) {
        const value = data[opt.id] ?? "";
        if (opt.required && !value) {
            errors[opt.id] =
                opt.type === "image"
                    ? `Please upload a photo for "${opt.label}".`
                    : `Please enter "${opt.label}".`;
            continue;
        }

        if (value && opt.type === "select" && opt.options && !opt.options.includes(value)) {
            errors[opt.id] = `Please choose a valid option for "${opt.label}".`;
        }

        if (value && opt.type === "image" && !isImageValue(value)) {
            errors[opt.id] = `Please provide a valid image for "${opt.label}".`;
        }

        if (value && opt.type === "text" && value.length > 200) {
            errors[opt.id] = `"${opt.label}" must be 200 characters or fewer.`;
        }

        if (value && opt.type === "textarea" && value.length > 1000) {
            errors[opt.id] = `"${opt.label}" must be 1000 characters or fewer.`;
        }
    }

    return errors;
}

/**
 * Builds a deterministic cart line key from productId + canonical customization JSON.
 */
export function getCustomizationKey(
    productId: string,
    rawData?: CustomizationData | null,
): string {
    const clean = normalizeCustomizationData(rawData);
    const sortedKeys = Object.keys(clean).sort();
    if (sortedKeys.length === 0) return productId;

    const canonical: Record<string, string> = {};
    for (const key of sortedKeys) {
        canonical[key] = clean[key];
    }
    return `${productId}::${JSON.stringify(canonical)}`;
}

export function getCustomizationLabelMap(
    options?: CustomizationOption[] | null,
): Record<string, CustomizationOption> {
    const map: Record<string, CustomizationOption> = {};
    for (const opt of options ?? []) {
        map[opt.id] = opt;
    }
    return map;
}
