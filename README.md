# LabComponentInventory — Serverless Laboratory Sparepart Management System

**Track:** Track C — Serverless Architecture  
**User Persona:** Asisten Laboratorium Hardware / IoT  

Sistem manajemen inventaris komponen elektronika berbasis cloud *serverless* untuk memantau stok aktual mikrokontroler, sensor, kabel, dan komponen pasif, lokasi laci penyimpanan, foto komponen, serta peringatan stok menipis `stock_qty <= min_stock` secara *real-time*.

---

## Arsitektur Akhir — As-Built

```mermaid
flowchart LR
    S3Web["Amazon S3<br/>Static Website Hosting<br/>React + TypeScript SPA"] -.->|"Serves SPA"| User
    User["Asisten Lab<br/>Browser"] <-->|"1. HTTPS JSON + CORS"| APIGW["Amazon API Gateway<br/>HTTP API v2<br/>POST/GET/PUT/DELETE /items<br/>POST /items/{id}/upload-url"]
    User <-->|"4. Upload / View Foto via Pre-signed URL"| S3[("Amazon S3<br/>Private Bucket<br/>Component Photos")]

    subgraph AWS["AWS Cloud — ap-southeast-2 Default Managed Network"]
        direction LR
        APIGW <-->|"2. Proxy Event v2.0"| Lambda["AWS Lambda<br/>Go provided.al2023<br/>CRUD, Validation & Pre-sign"]
        IAM["IAM Execution Role<br/>Least Privilege<br/>- AWSLambdaBasicExecutionRole<br/>- DynamoDB CRUD Policy<br/>- S3 Media Policy"] -.->|"Assume Role"| Lambda
        Lambda <-->|"3. CRUD Ops"| DDB[("Amazon DynamoDB<br/>Table: LabComponentInventory<br/>PK: item_id<br/>Mode: On-Demand")]
        Lambda -.->|"Pre-sign / Delete"| S3
        Lambda -.->|"Write Logs"| CW["Amazon CloudWatch<br/>Execution Logs"]
    end
```

### Daftar Layanan AWS yang Digunakan
- **Amazon API Gateway (HTTP API v2):** Pintu masuk RESTful API publik berbasis HTTPS, menangani routing eksplisit serta konfigurasi CORS `Access-Control-Allow-Origin: *`.
- **AWS Lambda (Go Runtime `provided.al2023`):** Compute serverless berbasis binary Linux `bootstrap` menggunakan Go dan AWS SDK for Go v2 dengan arsitektur *Separation of Concerns*.
- **Amazon DynamoDB:** Database NoSQL serverless dengan satu tabel tunggal `LabComponentInventory` menggunakan mode kapasitas **On-Demand** `PAY_PER_REQUEST`.
- **Amazon S3:** Bucket privat terkonfigurasi `BlockPublicAcls: true` dan CORS untuk menyimpan foto komponen elektronika, diakses secara aman melalui S3 Pre-signed URL berbatas waktu.
- **IAM Execution Role:** Role dengan prinsip *least privilege* pada `template.yaml` untuk `PutItem`, `GetItem`, `Scan`, `UpdateItem`, `DeleteItem`, akses objek S3 pada bucket terkait, serta pengiriman log ke CloudWatch.
- **Amazon CloudWatch Logs:** Menyimpan log eksekusi, latensi, serta pelacakan error dari AWS Lambda.
- **AWS CloudFormation:** Mengelola seluruh provisioning dan cleanup infrastruktur secara otomatis dan *reproducible*.
- **Frontend Client — React SPA:** Vite, React, dan TypeScript dengan arsitektur *Separation of Concerns* (`types`, `api`, `utils`, `hooks`, `components`) yang di-host statis di **Amazon S3 Static Website Hosting** dan terhubung ke endpoint HTTPS API Gateway.

---

## Evolusi Arsitektur (Before vs. After) & Trade-offs

Bagian ini merangkum perubahan dari **Tahap 1 (Design & Initial Connectivity di AWS Academy Sandbox)** ke **Tahap 2 (Final As-Built Deployment di AWS Free Plan `ap-southeast-2`)**:

| Komponen | Before (Tahap 1 — Sandbox) | After (Tahap 2 — Final As-Built) | Alasan & Trade-off |
| :--- | :--- | :--- | :--- |
| **HTTPS Entrypoint** | AWS Lambda Function URL (`EndpointMode=FunctionUrl`) | **Amazon API Gateway (HTTP API v2)** | Di Sandbox, `apigateway:POST` dibatasi IAM sehingga Function URL dipakai sebagai *workaround*. Setelah batas hilang, API Gateway dipilih karena menangani routing eksplisit dan CORS *preflight* (`OPTIONS`) langsung di gateway sebelum memicu Lambda, serta menyediakan metrik HTTP (`4xx`/`5xx`) terpisah. Trade-off-nya konfigurasi template IaC lebih panjang dibanding Function URL tunggal. |
| **IAM Execution Role** | Pre-configured `LabRole` | **Dedicated Least-Privilege Role** (`lab-component-inventory-lambda-role`) | `LabRole` di Sandbox memiliki izin luas karena `iam:CreateRole` dibatasi. Di implementasi akhir dibuat role khusus dengan izin minimal: hanya 5 aksi DynamoDB pada ARN tabel terkait, 3 aksi S3 pada ARN bucket foto, dan CloudWatch Logs. |
| **Frontend Client** | Belum tersedia UI (uji via PowerShell `verify.ps1`) | **React + TypeScript SPA di Amazon S3 Static Website Hosting** | Memungkinkan Asisten Lab mengelola stok, filter barang menipis, dan upload foto langsung dari browser tanpa menjalankan server lokal. Trade-off-nya endpoint S3 Website memakai HTTP (untuk HTTPS custom domain dapat ditambahkan CloudFront di depan S3). |

### Trade-off Desain Utama
- **Amazon DynamoDB On-Demand vs. RDS SQL:** Dipilih DynamoDB karena model data hanya 1 tabel tanpa relasi `JOIN`, bebas biaya *idle* (*pay-per-request*), dan Lambda tidak perlu masuk ke dalam VPC/NAT Gateway sehingga *cold-start* dan latensi tetap rendah.
- **AWS Lambda Go (`provided.al2023`) vs. Runtime Managed (Node.js/Python):** Binary Go terkompilasi (`bootstrap`) menghasilkan *init duration* cepat dan pemakaian memori rendah (~35–36 MB) dalam 1 fungsi modular (*Lambdalith* dengan *Separation of Concerns*).
- **Amazon S3 Privat + Pre-signed URL vs. Public S3 / Blob di Database:** Foto komponen disimpan di bucket S3 privat (`BlockPublicAcls: true`) sehingga akses langsung tanpa tanda tangan ditolak (`403 Forbidden`). Upload dan preview berjalan langsung dari browser ke S3 lewat Pre-signed URL berbatas waktu 15 menit, menjaga payload Lambda tetap ringan.

---

## Development Checklist

### 1. Repository & Documentation
- [x] Inisialisasi repositori Git & struktur folder *Separation of Concerns*
- [x] Progress tracker: [docs/progress_backend.md](docs/progress_backend.md) & [docs/progress_frontend.md](docs/progress_frontend.md)
- [x] Dokumentasi README, arsitektur akhir, kontrak API, langkah deployment, & cleanup

### 2. Backend Core — Go, AWS Lambda, DynamoDB, & S3
- [x] Environment configuration loader di `internal/config/`
- [x] Standardized domain & API errors di `internal/apperror/`
- [x] Entity model `Component`, enums, `image_key`, `UploadURL` & input validation di `internal/model/` + unit tests
- [x] Repository interface, In-Memory seed store, & DynamoDB AWS SDK v2 di `internal/repository/`
- [x] MediaStorage interface & S3 Pre-signed URL adapter di `internal/storage/`
- [x] Business logic service, ISO 8601 timestamping, & pre-signed URL orchestration di `internal/service/` + unit tests
- [x] CORS, CloudWatch logging, & panic recovery middlewares di `internal/middleware/`
- [x] CRUD + upload-url handlers & JSON response helpers di `internal/handler/`
- [x] API Gateway v2 route dispatcher di `internal/route/` + unit tests
- [x] Entrypoints AWS Lambda `provided.al2023` di `cmd/lambda/` & local demo server di `cmd/local/`
- [x] Verifikasi `go test -v ./...` & cross-compile `GOOS=linux GOARCH=amd64` untuk `bootstrap`

### 3. Infrastructure & AWS Testing
- [x] CloudFormation template `infra/template.yaml` untuk DynamoDB, S3 bucket privat, IAM least-privilege, Lambda, & API Gateway HTTP API
- [x] Skrip build binary Lambda (`infra/build.ps1`), deploy (`infra/deploy.ps1`), & cleanup (`infra/cleanup.ps1`)
- [x] Skrip uji CRUD (`infra/verify.ps1`) & uji Persistensi, Keamanan, dan Failure/Recovery (`infra/test-security-recovery.ps1`)
- [x] Verifikasi deploy & konektivitas API Gateway live di AWS (`ap-southeast-2`) + CloudWatch Logs

### 4. Frontend Client — React + TypeScript SPA
- [x] Scaffold Vite + React + TypeScript: `vite.config.ts`, `tsconfig.json`, `index.html`, `src/vite-env.d.ts`
- [x] TypeScript contracts & API client di `src/types/` dan `src/api/`
- [x] Pure helpers & custom hook `useInventory` di `src/utils/` dan `src/hooks/`
- [x] Dashboard UI: `StatsBar`, `FilterBar`, `InventoryTable` dengan `stock_qty <= min_stock`, & modal CRUD (`ComponentFormDialog`, `DeleteConfirmDialog`) di `src/components/`
- [x] Verifikasi build produksi `npm run build` (`tsc -b && vite build`)

---

## Spesifikasi Data Entity — `LabComponentInventory`

- **Nama Tabel:** `LabComponentInventory`
- **Partition Key:** `item_id` — bertipe `String`, contoh `CMP-001`

| Nama Atribut | Tipe Data | Keterangan | Contoh Nilai |
| :--- | :--- | :--- | :--- |
| `item_id` | String — PK | Kode unik komponen laboratorium | `"CMP-001"` |
| `name` | String | Nama komponen atau modul | `"STM32F401 Blackpill"` |
| `category` | String | `MICROCONTROLLER`, `SENSOR`, `CABLE`, `PASSIVE` | `"MICROCONTROLLER"` |
| `stock_qty` | Number | Jumlah stok fisik yang tersedia saat ini | `15` |
| `min_stock` | Number | Batas ambang minimum stok untuk peringatan restock | `5` |
| `drawer_location` | String | Kode rak atau laci penyimpanan | `"RAK-A2"` |
| `condition` | String | Status kondisi fisik: `NEW`, `GOOD`, `DEFECTIVE` | `"GOOD"` |
| `image_key` | String | Object key foto komponen di Amazon S3 | `"items/CMP-001/stm32.png"` |
| `updated_at` | String | Timestamp pembaruan terakhir format ISO 8601 | `"2026-12-10T06:00:00Z"` |

---

## Kontrak API Endpoints — RESTful CRUD & Media

Seluruh respons mengembalikan format JSON dengan header CORS `Access-Control-Allow-Origin: *`.

| Method | Route | Fungsi | Status Sukses |
| :--- | :--- | :--- | :--- |
| `POST` | `/items` | Menambahkan komponen baru ke DynamoDB | `201 Created` |
| `GET` | `/items` | Mengambil seluruh daftar komponen | `200 OK` |
| `GET` | `/items/{id}` | Mengambil detail satu komponen beserta `image_url` | `200 OK` / `404 Not Found` |
| `PUT` | `/items/{id}` | Memperbarui `stock_qty`, `drawer_location`, `condition`, atau `image_key` | `200 OK` |
| `DELETE` | `/items/{id}` | Menghapus data komponen dan objek gambar terkait | `200 OK` |
| `POST` | `/items/{id}/upload-url` | Membuat S3 Pre-signed PUT URL untuk mengunggah foto komponen | `200 OK` |

---

## Cara Menjalankan, Pengujian, Deployment, & Cleanup

### 1. Uji Lokal — Tanpa AWS
```powershell
# Backend unit tests & local demo server
cd backend
go test -v ./...
go run ./cmd/local

# Frontend development server (terminal baru)
cd frontend
npm install
npm run dev
```

### 2. Deploy ke AWS (`ap-southeast-2`)
```powershell
# Deploy API Gateway HTTP API + IAM Least-Privilege + Lambda + DynamoDB + S3
.\infra\deploy.ps1 -Region ap-southeast-2 -EndpointMode ApiGateway

# Build & Deploy Frontend React SPA ke Amazon S3 Static Website Hosting
.\infra\deploy-frontend.ps1 -Region ap-southeast-2
```

### 3. Uji Konektivitas, Persistensi, Keamanan, & Failure/Recovery
```powershell
# Uji endpoint CRUD dasar
.\infra\verify.ps1 -ApiUrl "https://<api-id>.execute-api.ap-southeast-2.amazonaws.com"

# Uji persistensi DynamoDB+S3, blokir akses publik S3 (403), validasi input (400), & recovery (404 -> 200)
.\infra\test-security-recovery.ps1 -ApiUrl "https://<api-id>.execute-api.ap-southeast-2.amazonaws.com"
```

### 4. Cleanup Resource AWS
Setelah selesai pengambilan bukti pengujian dan rekaman video demo, hapus seluruh resource AWS agar tidak menimbulkan biaya:
```powershell
.\infra\cleanup.ps1 -Region ap-southeast-2
```
Atau secara manual melalui AWS CLI:
```powershell
aws s3 rm s3://lab-component-inventory-images-<account-id>-ap-southeast-2 --recursive --region ap-southeast-2
aws cloudformation delete-stack --stack-name lab-component-inventory --region ap-southeast-2
aws s3 rb s3://labventroy-artifacts-<account-id>-ap-southeast-2 --force --region ap-southeast-2
```
