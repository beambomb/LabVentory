# Progress Tracker — Frontend (React + TypeScript SPA)

Target arsitektur: **Separation of Concerns (SoC)** untuk antarmuka Asisten Laboratorium Hardware / IoT.

## Checklist Implementasi

- [x] **Setup**: Struktur folder `frontend/src/`, `package.json`, `package-lock.json`
- [x] **Scaffold**: `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `.env.example`
- [x] **Types** (`src/types/component.ts`): TypeScript interfaces (`ComponentItem`, `Category`, `Condition`, `CreateComponentPayload`, `UpdateComponentPayload`)
- [x] **API Client** (`src/api/client.ts`): Fetch client untuk `POST /items`, `GET /items`, `GET /items/{id}`, `PUT /items/{id}`, `DELETE /items/{id}`, & `POST /items/{id}/upload-url`
- [x] **Utils** (`src/utils/inventory.ts`): Helper `isLowStock(stock_qty <= min_stock)`, formatter ISO 8601, filter, & statistik
- [x] **Hooks** (`src/hooks/useInventory.ts`): State management, filtering, loading/error handling, CRUD + upload S3
- [x] **Styling** (`src/index.css`): Desain dashboard ala Mekari dengan radius tegas `4px/6px` & responsif
- [x] **Components** (`src/components/`):
  - [x] `StatsBar.tsx` (KPI ringkasan stok & peringatan)
  - [x] `FilterBar.tsx` (Pencarian, filter kategori, & filter stok menipis)
  - [x] `InventoryTable.tsx` (Tabel komponen + thumbnail S3 + indikator stok menipis)
  - [x] `ComponentFormDialog.tsx` (Modal tambah & edit komponen + upload foto S3)
  - [x] `DeleteConfirmDialog.tsx` (Modal konfirmasi hapus)
- [x] **Composition** (`src/App.tsx`): Integrasi halaman utama
- [x] **Verifikasi**: `npm run build` (`tsc -b && vite build`) lulus tanpa error
