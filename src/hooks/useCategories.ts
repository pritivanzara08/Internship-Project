import defaultCatalog from "@/data/catalog";
import type { CategoryDTO } from "@/lib/categories";
import { useCallback, useEffect, useState } from "react";

const INITIAL_CATEGORIES: CategoryDTO[] = defaultCatalog.map((c, index) => ({
    id: c.id,
    label: c.label,
    coverImage: c.coverImage,
    sortOrder: index,
    isActive: true,
}));

export function useCategories() {
    const [categories, setCategories] = useState<CategoryDTO[]>(INITIAL_CATEGORIES);
    const [loading, setLoading] = useState(true);

    const refresh = useCallback(async () => {
        try {
            const res = await fetch("/api/public-api/categories");
            if (!res.ok) return;
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
                setCategories(data);
            }
        } catch {
            // Keep default catalog fallback so storefront stays usable
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refresh();
    }, [refresh]);

    return { categories, loading, refresh };
}
