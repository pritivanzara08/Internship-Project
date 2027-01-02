import { ORDER_STATUS_OPTIONS } from "@/types/admin";
import React from "react";

export const OrderStatusSelect: React.FC<{
  value: string;
  onChange: (newStatus: string) => void;
}> = ({ value, onChange }) => {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="order-status-select"
    >
      {ORDER_STATUS_OPTIONS.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
};
