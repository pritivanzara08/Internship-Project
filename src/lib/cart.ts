import Swal from "sweetalert2";
import {
  getCustomizationKey,
  normalizeCustomizationData,
} from "@/lib/customization";
import type { CustomizationData } from "@/types/customization";

export type CartLine = {
  lineKey: string;
  id: string;
  quantity: number;
  customizationData?: CustomizationData;
};

const CART_STORAGE_KEY = "cart";
export const CART_UPDATED_EVENT = "cart-updated";

function notifyCartUpdated(cart: CartLine[]) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(CART_UPDATED_EVENT, { detail: cart }));
}

function normalizeCartLines(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];

  const merged = new Map<string, CartLine>();
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const id = typeof obj.id === "string" ? obj.id.trim() : "";
    if (!id) continue;

    const quantityRaw = Number(obj.quantity);
    const quantity = Number.isFinite(quantityRaw) && quantityRaw > 0 ? Math.floor(quantityRaw) : 1;
    const customizationData = normalizeCustomizationData(obj.customizationData);
    const hasData = Object.keys(customizationData).length > 0;
    const lineKey = getCustomizationKey(id, customizationData);

    const existing = merged.get(lineKey);
    if (existing) {
      existing.quantity += quantity;
    } else {
      merged.set(lineKey, {
        lineKey,
        id,
        quantity,
        ...(hasData ? { customizationData } : {}),
      });
    }
  }

  return Array.from(merged.values());
}

export function getCart(): CartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
    return normalizeCartLines(parsed);
  } catch {
    return [];
  }
}

export function saveCart(cart: CartLine[]) {
  const normalized = normalizeCartLines(cart);
  if (typeof window !== "undefined") {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(normalized));
    notifyCartUpdated(normalized);
  }
}

export function getCartCount(cart?: CartLine[]): number {
  const list = cart ?? getCart();
  return list.reduce((sum, line) => sum + (line.quantity || 1), 0);
}

export function addToCart(
  product: { id: string; name: string },
  options?: {
    quantity?: number;
    customizationData?: CustomizationData;
    silent?: boolean;
  },
): CartLine {
  const cart = getCart();
  const qty = Math.max(1, Math.floor(options?.quantity ?? 1));
  const cleanData = normalizeCustomizationData(options?.customizationData);
  const hasData = Object.keys(cleanData).length > 0;
  const lineKey = getCustomizationKey(product.id, cleanData);

  const existing = cart.find((item) => item.lineKey === lineKey);
  let savedLine: CartLine;
  if (existing) {
    existing.quantity += qty;
    savedLine = existing;
  } else {
    savedLine = {
      lineKey,
      id: product.id,
      quantity: qty,
      ...(hasData ? { customizationData: cleanData } : {}),
    };
    cart.push(savedLine);
  }

  saveCart(cart);

  if (!options?.silent) {
    Swal.fire({
      toast: true,
      position: "bottom-end",
      icon: "success",
      title: `${product.name} added to cart`,
      showConfirmButton: false,
      timer: 2000,
    });
  }

  return savedLine;
}

export function updateCartLineQuantity(lineKey: string, quantity: number): CartLine[] {
  const nextQty = Math.max(1, Math.floor(quantity));
  const next = getCart().map((line) =>
    line.lineKey === lineKey ? { ...line, quantity: nextQty } : line,
  );
  saveCart(next);
  return next;
}

export function removeCartLine(lineKey: string): CartLine[] {
  const next = getCart().filter((line) => line.lineKey !== lineKey);
  saveCart(next);
  return next;
}

export function clearCart() {
  saveCart([]);
}
