// src/db/seed.ts
// Seeds data dari SaaS_POS_MVP.xlsx ke PostgreSQL via Drizzle

import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import bcrypt from "bcryptjs";
import * as schema from "./schema";

const conn = postgres(process.env.DATABASE_URL!);
const db = drizzle(conn, { schema });

async function main() {
  console.log("🌱 Seeding database...\n");

  // ── TENANT ────────────────────────────────────────────────────────────────
  await db.insert(schema.tenants).values({
    id: "tenant-demo",
    name: "Toko Sumber Rejeki",
    businessType: "retail_grocery",
    address: "Jl. Merdeka No. 1, Jakarta",
    phone: "021-12345678",
    email: "toko@email.com",
    currency: "IDR",
    taxActive: true,
    taxRate: "0.1100",
    priceIncludesTax: false,
    invoicePrefix: "INV",
    cashierDiscLimit: 10,
    managerDiscLimit: 50,
    minStockAlert: 5,
    allowNegStock: false,
    moduleInventory: true,
    moduleDailyReport: true,
    moduleCustomer: false,
    moduleLoyalty: false,
  }).onConflictDoNothing();
  console.log("✅ Tenant: Toko Sumber Rejeki");

  // ── USERS ─────────────────────────────────────────────────────────────────
  const usersData = [
    { id: "USR-001", name: "Budi Santoso",  username: "budi",  role: "owner"   as const, pin: "1234" },
    { id: "USR-002", name: "Siti Rahayu",   username: "siti",  role: "manager" as const, pin: "5678" },
    { id: "USR-003", name: "Anton Wijaya",  username: "anton", role: "cashier" as const, pin: "9012" },
    { id: "USR-004", name: "Dewi Lestari",  username: "dewi",  role: "cashier" as const, pin: "3456" },
  ];
  for (const u of usersData) {
    const hashed = await bcrypt.hash(u.pin, 10);
    await db.insert(schema.users).values({
      ...u, pin: hashed, tenantId: "tenant-demo", status: "aktif",
    }).onConflictDoNothing();
  }
  console.log("✅ Users: 4 users (budi/siti/anton/dewi)");

  // ── CATEGORIES ────────────────────────────────────────────────────────────
  const cats = [
    { id: "CAT-001", name: "Makanan & Minuman" },
    { id: "CAT-002", name: "Sembako" },
    { id: "CAT-003", name: "Kebersihan & Perawatan" },
    { id: "CAT-004", name: "Snack & Jajanan" },
    { id: "CAT-005", name: "Rokok & Tembakau" },
    { id: "CAT-006", name: "Peralatan Rumah" },
  ];
  await db.insert(schema.categories)
    .values(cats.map(c => ({ ...c, tenantId: "tenant-demo", status: "aktif" })))
    .onConflictDoNothing();
  console.log("✅ Categories: 6 kategori");

  // ── PRODUCTS + STOCK ──────────────────────────────────────────────────────
  const prods = [
    { id:"PRD-001", name:"Beras Premium 5kg",       catId:"CAT-002", sell:72000,  cost:62000,  unit:"pcs",     barcode:"8991234001", stock:116 },
    { id:"PRD-002", name:"Minyak Goreng 1L",         catId:"CAT-002", sell:18500,  cost:15000,  unit:"botol",   barcode:"8991234002", stock:45  },
    { id:"PRD-003", name:"Gula Pasir 1kg",            catId:"CAT-002", sell:15500,  cost:13000,  unit:"kg",      barcode:"8991234003", stock:58  },
    { id:"PRD-004", name:"Indomie Goreng",            catId:"CAT-001", sell:3500,   cost:2800,   unit:"pcs",     barcode:"8991234004", stock:181 },
    { id:"PRD-005", name:"Aqua 600ml",                catId:"CAT-001", sell:4000,   cost:3000,   unit:"botol",   barcode:"8991234005", stock:145 },
    { id:"PRD-006", name:"Sabun Mandi Lifebuoy",      catId:"CAT-003", sell:6500,   cost:5000,   unit:"pcs",     barcode:"8991234006", stock:75  },
    { id:"PRD-007", name:"Deterjen Rinso 800g",       catId:"CAT-003", sell:22000,  cost:18000,  unit:"pcs",     barcode:"8991234007", stock:35  },
    { id:"PRD-008", name:"Chitato 68g",               catId:"CAT-004", sell:12500,  cost:9500,   unit:"pcs",     barcode:"8991234008", stock:93  },
    { id:"PRD-009", name:"Teh Botol Sosro 330ml",     catId:"CAT-001", sell:5500,   cost:4200,   unit:"botol",   barcode:"8991234009", stock:116 },
    { id:"PRD-010", name:"Susu Ultra 200ml",          catId:"CAT-001", sell:5000,   cost:3800,   unit:"pcs",     barcode:"8991234010", stock:67  },
    { id:"PRD-011", name:"Santan Kara 200ml",         catId:"CAT-001", sell:8500,   cost:6500,   unit:"pcs",     barcode:"8991234011", stock:52  },
    { id:"PRD-012", name:"Kecap Bango 135ml",         catId:"CAT-001", sell:9500,   cost:7500,   unit:"botol",   barcode:"8991234012", stock:41  },
    { id:"PRD-013", name:"Tepung Segitiga 1kg",       catId:"CAT-001", sell:12000,  cost:9500,   unit:"kg",      barcode:"8991234013", stock:38  },
    { id:"PRD-014", name:"Rokok Gudang Garam",        catId:"CAT-005", sell:26000,  cost:22500,  unit:"bungkus", barcode:"8991234014", stock:59  },
    { id:"PRD-015", name:"Korek Api Gas",             catId:"CAT-006", sell:5000,   cost:3500,   unit:"pcs",     barcode:"8991234015", stock:100 },
  ];

  for (const p of prods) {
    await db.insert(schema.products).values({
      id: p.id, tenantId: "tenant-demo", categoryId: p.catId,
      name: p.name, sellPrice: p.sell.toString(), costPrice: p.cost.toString(),
      unit: p.unit, barcode: p.barcode, status: "aktif",
    }).onConflictDoNothing();

    await db.insert(schema.stockLevels).values({
      productId: p.id, stockOpening: p.stock, stockIn: 0, stockOut: 0,
    }).onConflictDoNothing();
  }
  console.log("✅ Products: 15 produk dengan stok");

  console.log(`
🎉 Seeding selesai!

Login PIN:
  budi  (owner)    → 1234
  siti  (manager)  → 5678
  anton (cashier)  → 9012
  dewi  (cashier)  → 3456
`);

  await conn.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
