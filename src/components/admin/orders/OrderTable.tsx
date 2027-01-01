import { Order, OrderStatus } from "@/types/admin";
import React from "react";
import { OrderRow } from "./OrderRow";

interface Props {
  orders: Order[];
  onStatusChange: (id: string, status: OrderStatus) => void;
  onDelete: (id: string) => void;
}

export const OrderTable: React.FC<Props> = ({ orders, onStatusChange, onDelete }) => {
  return (
    <div className="admin-table-wrap">
      <table className="admin-table admin-orders-table">
        <thead>
          <tr>
            <th>Order</th>
            <th>Customer &amp; Phone</th>
            <th>Payment</th>
            <th>Items</th>
            <th>Total</th>
            <th>Date</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <OrderRow
              key={o.id}
              order={o}
              onStatusChange={onStatusChange}
              onDelete={onDelete}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};
