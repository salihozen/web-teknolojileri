# Kampüs Etkinlikleri — Express REST API (Sprint 9 · Tam CRUD)

Bu proje, Kampüs Etkinlikleri sistemi için geliştirilmiş Express ve MongoDB/Mongoose tabanlı REST API servisidir. Sprint 9 kapsamında `PATCH`, `DELETE`, `?search`, `?category` ve `/events/upcoming` uç noktaları eksiksiz uygulanmıştır.

- **Öğrenci:** Ömer Salih Özen
- **Öğrenci No:** `2416501011`
- **Port:** `3000`
- **Veritabanı:** MongoDB Atlas (Cloud)

---

## 🚀 Kurulum ve Çalıştırma

### 1. Bağımlılıkları Yükleme
```bash
cd backend
npm install
```

### 2. Ortam Değişkenleri (.env)
Proje kökünde `.env.example` şablonu bulunmaktadır:
```env
PORT=3000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/kampus
```
> **Güvenlik Notu:** `.env` ve `node_modules` dosyaları `.gitignore`'dadır ve GitHub'a commit edilmez.

### 3. Veritabanını Tohumlama (Seed)
Veritabanına 2'si geçmiş, 4'ü gelecek tarihli 6 adet başlangıç etkinliğini yüklemek için:
```bash
npm run seed
```
*(Bu komut arka arkaya kaç kez çalıştırılırsa çalıştırılsın tam olarak 6 kayıt ekler).*

### 4. Sunucuyu Başlatma
```bash
npm run dev
```

---

## 📜 REST Sözleşmesi Tablosu

| Method | Endpoint | Başarılı | Hata | Durum |
| :--- | :--- | :--- | :--- | :--- |
| **GET** | `/health` | `200` | — | çalışıyor |
| **GET** | `/events?search=&category=` | `200` | — | çalışıyor |
| **GET** | `/events/upcoming` | `200` (tarihe göre sıralı) | — | çalışıyor |
| **GET** | `/events/:id` | `200` | `404` | çalışıyor |
| **POST** | `/events` | `201` | `400` | çalışıyor |
| **PATCH** | `/events/:id` | `200` (güncel kayıt) | `400`, `404` | çalışıyor |
| **DELETE** | `/events/:id` | `204` (gövde yok) | `404` | çalışıyor |

- **Hata Formatı:** `{ "error": { "message": "…" } }`
- **ID Kuralı:** Geçersiz ya da olmayan id her yerde `404`.
- **Tarih Formatı:** Tarih her yerde `"GG-AA-YYYY"` (örn. `"15-10-2026"`).

---

## 🧪 Postman & Newman ile Otomatik Test

### Derste Masada Kontrol (Newman)
Backend çalışırken terminalde:
```bash
newman run https://webdersi.vercel.app/test.json
```
*(Beklenen Çıktı: 18 istek, 45 test, 0 hata)*

### Postman Runner ile Çalıştırma
1. Postman › **Import** → `https://webdersi.vercel.app/test.json` (veya `backend/requests/kampus-api.json`)
2. Koleksiyona sağ tık › **Run collection** › **Run**
3. Runner çıktısı: `backend/requests/run-results.json`
