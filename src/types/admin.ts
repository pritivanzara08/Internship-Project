import type { CustomizationData, CustomizationOption } from "@/types/customization";

export type UserRole = "admin" | "customer";

export type OrderStatus =
  | "pending"
  | "design_proof"
  | "crafting"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  design_proof: "Design Proof",
  crafting: "Crafting",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const ORDER_STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "design_proof", label: "Design Proof" },
  { value: "crafting", label: "Crafting" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export type Product = {
  id: string;
  name: string;
  title: string;
  description: string;
  imageUrl: string;
  categoryId: string;
  price?: number;
  stock?: number;
  inStock?: boolean;
  customizationOptions?: CustomizationOption[];
  updatedAt?: string;
};

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  total: number;
  subtotal?: number | null;
  shippingFee?: number | null;
  phone?: string | null;
  shippingAddress?: string | null;
  landmark?: string | null;
  city?: string | null;
  state?: string | null;
  pinCode?: string | null;
  paymentMethod?: string | null;
  giftMessage?: string | null;
  items: OrderItem[];
  status: OrderStatus;
  createdAt: string;
}

export type Customer = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  joinedAt: string;
  totalSpend?: number;
};

export interface OrderItem {
  id?: string;
  productId: string;
  name: string;
  qty: number;
  price: number;
  customizationData?: CustomizationData | null;
  product?: {
    id: string;
    imageUrl?: string | null;
    customizationOptions?: CustomizationOption[] | null;
  } | null;
}

export type AdminProduct = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string | null;
  imageUrl: string | null;
  inStock: boolean;
  customizationOptions?: CustomizationOption[] | null;
};
