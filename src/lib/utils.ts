// src/lib/utils.ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";
import { id } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", minimumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return format(new Date(date), "dd MMM yyyy", { locale: id });
}

export function formatDateTime(date: string | Date): string {
  return format(new Date(date), "dd MMM yyyy HH:mm", { locale: id });
}

export function formatTime(date: string | Date): string {
  return format(new Date(date), "HH:mm");
}

export function generateTxId(prefix: string, date: Date, seq: number): string {
  const d = format(date, "yyyyMMdd");
  return `${prefix}-${d}-${String(seq).padStart(3, "0")}`;
}

export function calcStock(s: { stockOpening: number; stockIn: number; stockOut: number }): number {
  return s.stockOpening + s.stockIn - s.stockOut;
}
