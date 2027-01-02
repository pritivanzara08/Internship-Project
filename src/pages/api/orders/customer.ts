import type { NextApiResponse } from "next";
import { Prisma } from "@/generated/prisma/client";
import {
  normalizeCustomizationData,
  normalizeCustomizationOptions,
  validateCustomization,
} from "@/lib/customization";
import { calculateShipping } from "@/lib/pricing";
import { prisma } from "@/lib/prisma";
import { AuthenticatedReq, requireUser } from "@/lib/requireAuth";
import { getSafeStoreSettings } from "@/lib/storeSettings";

type IncomingItem = {
  id?: string;
  productId?: string;
  quantity?: number;
  customizationData?: Record<string, string>;
};

const VALID_PAYMENTS = new Set(["upi"]);

export default requireUser(async (req: AuthenticatedReq, res: NextApiResponse) => {
  const userId = req.user!.id;

  if (req.method === "GET") {
    try {
      const orders = await prisma.order.findMany({
        where: { userId },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  imageUrl: true,
                  customizationOptions: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      return res.status(200).json(orders);
    } catch (error) {
      console.error("Fetch customer orders error:", error);
      return res.status(500).json({ message: "Could not load your orders." });
    }
  }

  if (req.method === "POST") {
    try {
      const settings = await getSafeStoreSettings();
      if (settings.maintenanceMode || !settings.acceptingOrders) {
        return res.status(503).json({
          message:
            settings.maintenanceMessage ||
            "We are temporarily paused and not accepting new orders right now. Please try again later.",
        });
      }

      const {
        items,
        customerName,
        phone,
        shippingAddress,
        landmark,
        city,
        state,
        pinCode,
        paymentMethod,
        giftMessage,
      } = req.body ?? {};

      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ message: "Your cart is empty." });
      }

      const cleanName = typeof customerName === "string" ? customerName.trim() : "";
      const cleanPhone = typeof phone === "string" ? phone.replace(/\D/g, "") : "";
      const cleanAddress = typeof shippingAddress === "string" ? shippingAddress.trim() : "";
      const cleanLandmark = typeof landmark === "string" ? landmark.trim() : "";
      const cleanCity = typeof city === "string" ? city.trim() : "";
      const cleanState = typeof state === "string" ? state.trim() : "";
      const cleanPin = typeof pinCode === "string" ? pinCode.replace(/\D/g, "") : "";
      const requestedPayment =
        typeof paymentMethod === "string" ? paymentMethod.trim().toLowerCase() : "";
      const allowedPayments = settings.codEnabled ? new Set(["upi", "cod"]) : VALID_PAYMENTS;
      if (requestedPayment && !allowedPayments.has(requestedPayment)) {
        return res.status(400).json({
          message:
            requestedPayment === "cod"
              ? "Cash on Delivery (COD) is not available for customized orders. Please pay via UPI."
              : "Unsupported payment method. Only UPI is currently accepted.",
        });
      }
      const cleanPayment = requestedPayment && allowedPayments.has(requestedPayment)
        ? requestedPayment
        : "upi";
      const cleanGiftMessage = typeof giftMessage === "string" ? giftMessage.trim().slice(0, 500) : "";

      if (!cleanName) {
        return res.status(400).json({ message: "Please enter the recipient's full name." });
      }
      if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
        return res.status(400).json({ message: "Enter a valid 10-digit Indian mobile number." });
      }
      if (cleanAddress.length < 8) {
        return res.status(400).json({ message: "Please enter your full delivery address." });
      }
      if (!cleanCity || !cleanState) {
        return res.status(400).json({ message: "City and State are required." });
      }
      if (!/^\d{6}$/.test(cleanPin)) {
        return res.status(400).json({ message: "Enter a valid 6-digit Indian PIN code." });
      }

      const parsedItems = (items as IncomingItem[]).map((line) => ({
        productId: String(line.productId || line.id || "").trim(),
        qty: Math.max(1, Math.min(99, Math.floor(Number(line.quantity) || 1))),
        customizationData: normalizeCustomizationData(line.customizationData),
      }));

      if (parsedItems.some((i) => !i.productId)) {
        return res.status(400).json({ message: "One or more cart items are invalid." });
      }

      const productIds = Array.from(new Set(parsedItems.map((i) => i.productId)));
      const dbProducts = await prisma.product.findMany({
        where: { id: { in: productIds } },
      });
      const productMap = new Map(dbProducts.map((p) => [p.id, p]));

      let subtotal = 0;
      const orderItemsData: Array<{
        productId: string;
        name: string;
        qty: number;
        price: number;
        customizationData?: Prisma.InputJsonValue;
      }> = [];

      for (const line of parsedItems) {
        const product = productMap.get(line.productId);
        if (!product) {
          return res.status(400).json({ message: "A product in your cart is no longer available." });
        }
        if (!product.inStock) {
          return res
            .status(400)
            .json({ message: `"${product.name}" is currently out of stock.` });
        }

        const options = normalizeCustomizationOptions(product.customizationOptions);
        const validationErrors = validateCustomization(options, line.customizationData);
        const firstError = Object.values(validationErrors)[0];
        if (firstError) {
          return res.status(400).json({ message: `${product.name}: ${firstError}` });
        }

        const hasData = Object.keys(line.customizationData).length > 0;
        subtotal += product.price * line.qty;

        orderItemsData.push({
          productId: product.id,
          name: product.name,
          qty: line.qty,
          price: product.price,
          ...(hasData ? { customizationData: line.customizationData } : {}),
        });
      }

      if (settings.minOrderValue > 0 && subtotal < settings.minOrderValue) {
        return res.status(400).json({
          message: `Minimum order value is ₹${settings.minOrderValue}. Please add more items to continue.`,
        });
      }

      const shippingFee = calculateShipping(
        subtotal,
        settings.standardShippingFee,
        settings.freeShippingThreshold,
      );
      const total = subtotal + shippingFee;

      const order = await prisma.order.create({
        data: {
          userId,
          customerName: cleanName,
          phone: cleanPhone,
          shippingAddress: cleanAddress,
          landmark: cleanLandmark || null,
          city: cleanCity,
          state: cleanState,
          pinCode: cleanPin,
          paymentMethod: cleanPayment,
          giftMessage: cleanGiftMessage || null,
          subtotal,
          shippingFee,
          total,
          status: "pending",
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  imageUrl: true,
                  customizationOptions: true,
                },
              },
            },
          },
        },
      });

      return res.status(201).json(order);
    } catch (error) {
      console.error("Create customer order error:", error);
      return res.status(500).json({ message: "Could not place your order. Please try again." });
    }
  }

  res.setHeader("Allow", ["GET", "POST"]);
  return res.status(405).json({ message: "Method not allowed" });
});
