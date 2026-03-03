// src/db/schema/index.ts
// Drizzle ORM schema — memetakan SaaS_POS_MVP.xlsx ke PostgreSQL

import {
  pgTable, pgEnum, text, varchar, integer, boolean,
  decimal, timestamp, date, unique, serial,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ─── ENUMS ────────────────────────────────────────────────────────────────────
export const userRoleEnum = pgEnum("user_role", ["owner", "manager", "cashier"]);
export const sessionStatusEnum = pgEnum("session_status", ["open", "closed"]);
export const txStatusEnum = pgEnum("tx_status", ["completed", "voided", "pending"]);
export const paymentMethodEnum = pgEnum("payment_method", ["cash", "qris", "debit", "kredit"]);

// ─── TENANTS ─────────────────────────────────────────────────────────────────
// Corresponds to: ⚙️ _CONFIG sheet
export const tenants = pgTable("tenants", {
  id:               varchar("id", { length: 50 }).primaryKey(),
  name:             varchar("name", { length: 200 }).notNull(),
  businessType:     varchar("business_type", { length: 50 }).notNull().default("retail_grocery"),
  address:          text("address"),
  phone:            varchar("phone", { length: 30 }),
  email:            varchar("email", { length: 100 }),
  currency:         varchar("currency", { length: 5 }).notNull().default("IDR"),
  taxActive:        boolean("tax_active").notNull().default(true),
  taxRate:          decimal("tax_rate", { precision: 5, scale: 4 }).notNull().default("0.1100"),
  priceIncludesTax: boolean("price_includes_tax").notNull().default(false),
  invoicePrefix:    varchar("invoice_prefix", { length: 10 }).notNull().default("INV"),
  cashierDiscLimit: integer("cashier_disc_limit").notNull().default(10),
  managerDiscLimit: integer("manager_disc_limit").notNull().default(50),
  minStockAlert:    integer("min_stock_alert").notNull().default(5),
  allowNegStock:    boolean("allow_neg_stock").notNull().default(false),
  moduleInventory:  boolean("module_inventory").notNull().default(true),
  moduleDailyReport:boolean("module_daily_report").notNull().default(true),
  moduleCustomer:   boolean("module_customer").notNull().default(false),
  moduleLoyalty:    boolean("module_loyalty").notNull().default(false),
  createdAt:        timestamp("created_at").notNull().defaultNow(),
  updatedAt:        timestamp("updated_at").notNull().defaultNow(),
});

// ─── USERS ────────────────────────────────────────────────────────────────────
// Corresponds to: 👥 _USERS sheet
export const users = pgTable("users", {
  id:        varchar("id", { length: 50 }).primaryKey(),
  tenantId:  varchar("tenant_id", { length: 50 }).notNull().references(() => tenants.id),
  name:      varchar("name", { length: 200 }).notNull(),
  username:  varchar("username", { length: 100 }).notNull(),
  role:      userRoleEnum("role").notNull(),
  pin:       varchar("pin", { length: 100 }).notNull(), // bcrypt hashed
  status:    varchar("status", { length: 20 }).notNull().default("aktif"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [unique("users_tenant_username").on(t.tenantId, t.username)]);

// ─── CATEGORIES ───────────────────────────────────────────────────────────────
// Corresponds to: 🗂️ categories sheet
export const categories = pgTable("categories", {
  id:        varchar("id", { length: 50 }).primaryKey(),
  tenantId:  varchar("tenant_id", { length: 50 }).notNull().references(() => tenants.id),
  name:      varchar("name", { length: 200 }).notNull(),
  status:    varchar("status", { length: 20 }).notNull().default("aktif"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// ─── PRODUCTS ─────────────────────────────────────────────────────────────────
// Corresponds to: 📦 products sheet
export const products = pgTable("products", {
  id:         varchar("id", { length: 50 }).primaryKey(),
  tenantId:   varchar("tenant_id", { length: 50 }).notNull().references(() => tenants.id),
  categoryId: varchar("category_id", { length: 50 }).notNull().references(() => categories.id),
  name:       varchar("name", { length: 300 }).notNull(),
  sellPrice:  decimal("sell_price", { precision: 12, scale: 2 }).notNull(),
  costPrice:  decimal("cost_price", { precision: 12, scale: 2 }).notNull(),
  unit:       varchar("unit", { length: 20 }).notNull().default("pcs"),
  status:     varchar("status", { length: 20 }).notNull().default("aktif"),
  barcode:    varchar("barcode", { length: 50 }),
  createdAt:  timestamp("created_at").notNull().defaultNow(),
  updatedAt:  timestamp("updated_at").notNull().defaultNow(),
});

// ─── STOCK LEVELS ─────────────────────────────────────────────────────────────
// Corresponds to: 📊 stock_levels sheet
// stockCurrent = stockOpening + stockIn - stockOut  (dihitung di app layer)
export const stockLevels = pgTable("stock_levels", {
  id:           serial("id").primaryKey(),
  productId:    varchar("product_id", { length: 50 }).notNull().unique().references(() => products.id),
  stockOpening: integer("stock_opening").notNull().default(0),
  stockIn:      integer("stock_in").notNull().default(0),
  stockOut:     integer("stock_out").notNull().default(0),
  updatedAt:    timestamp("updated_at").notNull().defaultNow(),
});

// ─── SESSIONS ─────────────────────────────────────────────────────────────────
// Corresponds to: 📋 sessions sheet
export const sessions = pgTable("sessions", {
  id:          varchar("id", { length: 50 }).primaryKey(),
  tenantId:    varchar("tenant_id", { length: 50 }).notNull().references(() => tenants.id),
  cashierId:   varchar("cashier_id", { length: 50 }).notNull().references(() => users.id),
  openTime:    timestamp("open_time").notNull().defaultNow(),
  closeTime:   timestamp("close_time"),
  openingCash: decimal("opening_cash", { precision: 12, scale: 2 }).notNull().default("500000"),
  status:      sessionStatusEnum("status").notNull().default("open"),
  notes:       text("notes"),
});

// ─── TRANSACTIONS ─────────────────────────────────────────────────────────────
// Corresponds to: 💰 transactions sheet — JANGAN HAPUS BARIS
export const transactions = pgTable("transactions", {
  id:            varchar("id", { length: 50 }).primaryKey(),
  tenantId:      varchar("tenant_id", { length: 50 }).notNull().references(() => tenants.id),
  sessionId:     varchar("session_id", { length: 50 }).notNull().references(() => sessions.id),
  cashierId:     varchar("cashier_id", { length: 50 }).notNull().references(() => users.id),
  date:          date("date").notNull(),
  subtotal:      decimal("subtotal", { precision: 12, scale: 2 }).notNull(),
  discount:      decimal("discount", { precision: 12, scale: 2 }).notNull().default("0"),
  tax:           decimal("tax", { precision: 12, scale: 2 }).notNull().default("0"),
  total:         decimal("total", { precision: 12, scale: 2 }).notNull(),
  paymentMethod: paymentMethodEnum("payment_method").notNull().default("cash"),
  status:        txStatusEnum("status").notNull().default("completed"),
  createdAt:     timestamp("created_at").notNull().defaultNow(),
});

// ─── TRANSACTION ITEMS ────────────────────────────────────────────────────────
// Corresponds to: 📝 tx_items sheet — JANGAN HAPUS BARIS
export const transactionItems = pgTable("transaction_items", {
  id:            serial("id").primaryKey(),
  transactionId: varchar("transaction_id", { length: 50 }).notNull().references(() => transactions.id),
  productId:     varchar("product_id", { length: 50 }).notNull().references(() => products.id),
  nameSnapshot:  varchar("name_snapshot", { length: 300 }).notNull(),
  qty:           integer("qty").notNull(),
  unitPrice:     decimal("unit_price", { precision: 12, scale: 2 }).notNull(),
  discount:      decimal("discount", { precision: 12, scale: 2 }).notNull().default("0"),
  subtotal:      decimal("subtotal", { precision: 12, scale: 2 }).notNull(),
});

// ─── DAILY SUMMARIES ──────────────────────────────────────────────────────────
// Corresponds to: 📈 daily_summary sheet — dihitung otomatis
export const dailySummaries = pgTable("daily_summaries", {
  id:            serial("id").primaryKey(),
  tenantId:      varchar("tenant_id", { length: 50 }).notNull().references(() => tenants.id),
  date:          date("date").notNull(),
  totalRevenue:  decimal("total_revenue", { precision: 12, scale: 2 }).notNull().default("0"),
  totalDiscount: decimal("total_discount", { precision: 12, scale: 2 }).notNull().default("0"),
  totalTax:      decimal("total_tax", { precision: 12, scale: 2 }).notNull().default("0"),
  txCount:       integer("tx_count").notNull().default(0),
  voidCount:     integer("void_count").notNull().default(0),
  avgTxValue:    decimal("avg_tx_value", { precision: 12, scale: 2 }).notNull().default("0"),
  netRevenue:    decimal("net_revenue", { precision: 12, scale: 2 }).notNull().default("0"),
  updatedAt:     timestamp("updated_at").notNull().defaultNow(),
}, (t) => [unique("daily_summary_tenant_date").on(t.tenantId, t.date)]);

// ─── AUDIT EVENTS ─────────────────────────────────────────────────────────────
// Corresponds to: 🔍 audit_log sheet — APPEND ONLY, jangan hapus/edit
export const auditEvents = pgTable("audit_events", {
  id:          serial("id").primaryKey(),
  tenantId:    varchar("tenant_id", { length: 50 }).notNull().references(() => tenants.id),
  userId:      varchar("user_id", { length: 50 }).notNull().references(() => users.id),
  timestamp:   timestamp("timestamp").notNull().defaultNow(),
  action:      varchar("action", { length: 100 }).notNull(),
  entityType:  varchar("entity_type", { length: 50 }).notNull(),
  description: text("description").notNull(),
  change:      text("change"),
});

// ─── RELATIONS ────────────────────────────────────────────────────────────────
export const tenantsRelations = relations(tenants, ({ many }) => ({
  users: many(users),
  categories: many(categories),
  products: many(products),
  sessions: many(sessions),
  transactions: many(transactions),
  dailySummaries: many(dailySummaries),
  auditEvents: many(auditEvents),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  tenant: one(tenants, { fields: [users.tenantId], references: [tenants.id] }),
  sessions: many(sessions),
  transactions: many(transactions),
  auditEvents: many(auditEvents),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  tenant: one(tenants, { fields: [categories.tenantId], references: [tenants.id] }),
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  tenant: one(tenants, { fields: [products.tenantId], references: [tenants.id] }),
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  stockLevel: one(stockLevels, { fields: [products.id], references: [stockLevels.productId] }),
  transactionItems: many(transactionItems),
}));

export const stockLevelsRelations = relations(stockLevels, ({ one }) => ({
  product: one(products, { fields: [stockLevels.productId], references: [products.id] }),
}));

export const sessionsRelations = relations(sessions, ({ one, many }) => ({
  tenant: one(tenants, { fields: [sessions.tenantId], references: [tenants.id] }),
  cashier: one(users, { fields: [sessions.cashierId], references: [users.id] }),
  transactions: many(transactions),
}));

export const transactionsRelations = relations(transactions, ({ one, many }) => ({
  tenant: one(tenants, { fields: [transactions.tenantId], references: [tenants.id] }),
  session: one(sessions, { fields: [transactions.sessionId], references: [sessions.id] }),
  cashier: one(users, { fields: [transactions.cashierId], references: [users.id] }),
  items: many(transactionItems),
}));

export const transactionItemsRelations = relations(transactionItems, ({ one }) => ({
  transaction: one(transactions, { fields: [transactionItems.transactionId], references: [transactions.id] }),
  product: one(products, { fields: [transactionItems.productId], references: [products.id] }),
}));

export const dailySummariesRelations = relations(dailySummaries, ({ one }) => ({
  tenant: one(tenants, { fields: [dailySummaries.tenantId], references: [tenants.id] }),
}));

export const auditEventsRelations = relations(auditEvents, ({ one }) => ({
  tenant: one(tenants, { fields: [auditEvents.tenantId], references: [tenants.id] }),
  user: one(users, { fields: [auditEvents.userId], references: [users.id] }),
}));
