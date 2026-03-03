// src/types/index.ts

export type UserRole = "owner" | "manager" | "cashier";
export type TxStatus = "completed" | "voided" | "pending";
export type PaymentMethod = "cash" | "qris" | "debit" | "kredit";
export type SessionStatus = "open" | "closed";

export interface Tenant {
  id: string;
  name: string;
  businessType: string;
  currency: string;
  taxActive: boolean;
  taxRate: number;
  priceIncludesTax: boolean;
  invoicePrefix: string;
  cashierDiscLimit: number;
  managerDiscLimit: number;
  minStockAlert: number;
  allowNegStock: boolean;
}

export interface User {
  id: string;
  tenantId: string;
  name: string;
  username: string;
  role: UserRole;
  status: string;
}

export interface Category {
  id: string;
  name: string;
  status: string;
}

export interface Product {
  id: string;
  categoryId: string;
  category?: Category;
  name: string;
  sellPrice: number;
  costPrice: number;
  unit: string;
  status: string;
  barcode?: string;
  stock?: number; // computed: stockOpening + stockIn - stockOut
}

export interface Session {
  id: string;
  cashierId: string;
  cashierName?: string;
  openTime: string;
  closeTime?: string | null;
  openingCash: number;
  status: SessionStatus;
}

export interface Transaction {
  id: string;
  sessionId: string;
  cashierId: string;
  cashierName?: string;
  date: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paymentMethod: PaymentMethod;
  status: TxStatus;
  createdAt: string;
  items?: TransactionItem[];
}

export interface TransactionItem {
  id: number;
  transactionId: string;
  productId: string;
  nameSnapshot: string;
  qty: number;
  unitPrice: number;
  discount: number;
  subtotal: number;
}

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  qty: number;
  discount: number;
  subtotal: number;
}

export interface DailySummary {
  date: string;
  totalRevenue: number;
  totalDiscount: number;
  totalTax: number;
  txCount: number;
  voidCount: number;
  avgTxValue: number;
  netRevenue: number;
}

// ─── PERMISSION MATRIX (dari sheet 👥 _USERS) ─────────────────────────────────
const PERMISSIONS: Record<string, UserRole[]> = {
  "pos:transaction.create":   ["owner", "manager", "cashier"],
  "pos:transaction.void":     ["owner", "manager"],
  "pos:discount.apply":       ["owner", "manager", "cashier"],
  "pos:session.open":         ["owner", "manager", "cashier"],
  "pos:session.close":        ["owner", "manager", "cashier"],
  "inventory:stock.adjust":   ["owner", "manager"],
  "sales:report.view":        ["owner", "manager"],
  "tenant:user.manage":       ["owner"],
};

export function hasPermission(role: UserRole, permission: string): boolean {
  return PERMISSIONS[permission]?.includes(role) ?? false;
}

export function maxDiscount(role: UserRole, tenant: Pick<Tenant, "cashierDiscLimit" | "managerDiscLimit">): number {
  if (role === "owner") return 100;
  if (role === "manager") return tenant.managerDiscLimit;
  return tenant.cashierDiscLimit;
}
