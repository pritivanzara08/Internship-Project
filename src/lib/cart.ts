import Swal from "sweetalert2";

export type CartLine = { id: string; quantity: number };

export function getCart(): CartLine[] {
  try {
    return JSON.parse(localStorage.getItem("cart") || "[]");
  } catch {
    return [];
  }
}

export function saveCart(cart: CartLine[]) {
  localStorage.setItem("cart", JSON.stringify(cart));
}

export function addToCart(product: { id: string; name: string }) {
  const cart = getCart();
  const line = cart.find((item) => item.id === product.id);
  if (line) line.quantity = (line.quantity || 1) + 1;
  else cart.push({ id: product.id, quantity: 1 });
  saveCart(cart);
  Swal.fire({
    toast: true,
    position: "bottom-end",
    icon: "success",
    title: `${product.name} added to cart`,
    showConfirmButton: false,
    timer: 2000,
  });
}
