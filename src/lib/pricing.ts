export const FREE_SHIPPING_THRESHOLD = 999;
export const STANDARD_SHIPPING_FEE = 60;

export function calculateShipping(subtotal: number): number {
    if (subtotal <= 0 || subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
    return STANDARD_SHIPPING_FEE;
}

export function formatINR(amount: number): string {
    const safe = Number.isFinite(amount) ? amount : 0;
    const hasDecimals = Math.abs(safe % 1) > 0.001;
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: hasDecimals ? 2 : 0,
        maximumFractionDigits: hasDecimals ? 2 : 0,
    }).format(safe);
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
    cod: "Cash on Delivery (COD)",
    upi: "UPI (Pay on Confirmation)",
};
