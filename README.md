# SaaS POS — Next.js + Drizzle ORM

**Stack**: Next.js 15 · PostgreSQL · Drizzle ORM · Zustand · Tailwind CSS · TypeScript  
**Data sumber**: `SaaS_POS_MVP.xlsx`

---

## 🚀 Cara Setup & Jalankan

### 1. Install dependencies

```bash
npm install
```

### 2. Setup database

Pastikan PostgreSQL sudah berjalan di lokal, lalu buat database:

```bash
createdb saas_pos
```

### 3. Konfigurasi environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:
```
DATABASE_URL="postgresql://postgres:password@localhost:5432/saas_pos"
JWT_SECRET="ganti-dengan-string-panjang-dan-acak"
```

### 4. Push schema & seed data

```bash
npm run db:push      # Buat semua tabel dari schema Drizzle
npm run db:seed      # Isi data awal dari SaaS_POS_MVP.xlsx
```

### 5. Jalankan

```bash
npm run dev
```

Buka **http://localhost:3000**

---

## 🔑 Login (PIN)

| User  | Role    | PIN  |
|-------|---------|------|
| budi  | owner   | 1234 |
| siti  | manager | 5678 |
| anton | cashier | 9012 |
| dewi  | cashier | 3456 |

---

## 📁 Struktur Proyek

```
saas-pos/
├── drizzle.config.ts            # Konfigurasi Drizzle Kit
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/login/      # POST: login PIN → JWT cookie
│   │   │   ├── auth/logout/     # POST: hapus cookie
│   │   │   ├── products/        # GET: list produk + stok
│   │   │   ├── sessions/        # POST: buka shift | GET: list shift
│   │   │   ├── sessions/[id]/   # PATCH: tutup shift
│   │   │   ├── transactions/    # POST: buat transaksi | GET: list
│   │   │   ├── transactions/[id]/ # GET: detail + items
│   │   │   ├── transactions/[id]/void/ # POST: void transaksi
│   │   │   ├── dashboard/       # GET: KPI, top produk, stok rendah
│   │   │   └── audit/           # GET: audit log
│   │   ├── login/               # Halaman login (PIN pad)
│   │   ├── pos/                 # Halaman kasir
│   │   ├── products/            # Halaman daftar produk
│   │   ├── transactions/        # Halaman riwayat transaksi
│   │   ├── dashboard/           # Halaman laporan & KPI
│   │   ├── sessions/            # Halaman riwayat shift
│   │   └── audit/               # Halaman audit log
│   ├── components/
│   │   └── AppShell.tsx         # Sidebar + layout wrapper
│   ├── db/
│   │   ├── schema/index.ts      # Drizzle schema (semua tabel)
│   │   ├── index.ts             # Drizzle client
│   │   └── seed.ts              # Seed dari SaaS_POS_MVP.xlsx
│   ├── hooks/
│   │   └── useStore.ts          # Zustand state (cart, session, user)
│   ├── lib/
│   │   ├── auth.ts              # JWT sign/verify (jose)
│   │   └── utils.ts             # formatIDR, formatDate, calcStock
│   └── types/
│       └── index.ts             # Types + PERMISSIONS matrix
```

---

## 🗄️ Mapping Excel → Database

| Sheet Excel            | Tabel PostgreSQL     |
|------------------------|----------------------|
| ⚙️ _CONFIG             | `tenants`            |
| 👥 _USERS              | `users`              |
| 🗂️ categories          | `categories`         |
| 📦 products            | `products`           |
| 📊 stock_levels        | `stock_levels`       |
| 📋 sessions            | `sessions`           |
| 💰 transactions        | `transactions`       |
| 📝 tx_items            | `transaction_items`  |
| 📈 daily_summary       | `daily_summaries`    |
| 🔍 audit_log           | `audit_events`       |

---

## ⚙️ Aturan Bisnis

| Aturan | Detail |
|--------|--------|
| Stok | Transaksi ditolak jika stok = 0 (kecuali `allow_neg_stock = true`) |
| Void | Update status → `voided`, stok dikembalikan, daily summary dikurangi |
| Audit | Append-only — tidak pernah dihapus atau diubah |
| Diskon | Cashier max 10% / Manager max 50% / Owner bebas |
| Pajak | PPN 11% dari (subtotal − diskon) |
| Session | 1 user = 1 sesi aktif per saat |

---

## 🔧 Drizzle Commands

```bash
npm run db:push      # Sync schema ke database (development)
npm run db:generate  # Generate migration files
npm run db:migrate   # Jalankan migrasi (production)
npm run db:studio    # Buka Drizzle Studio (GUI database)
npm run db:seed      # Seed data awal
```
# mvp
