# Kampüs Etkinlikleri — Express REST API (Sprint 10 · Kimlik, JWT ve Yetki)

Bu proje, Kampüs Etkinlikleri sistemi için geliştirilmiş Express ve MongoDB/Mongoose tabanlı REST API servisidir. Sprint 10 kapsamında `bcryptjs` parola hashleme, `jsonwebtoken` (JWT) kimlik doğrulama ve etkinlik sahipliği (`owner`) yetkilendirmesi eklenmiştir.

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
JWT_SECRET=uzun-rastgele-bir-gizli-anahtar-yazin
JWT_EXPIRES_IN=1h
```
> **Güvenlik Notu:** `.env` ve `node_modules` dosyaları `.gitignore`'dadır ve GitHub'a commit edilmez. Kodda yedek secret yoktur.

### 3. Veritabanını Tohumlama (Seed)
Veritabanına bir seed kullanıcısı (`admin@kampus.edu.tr`) ve ona bağlı 6 adet başlangıç etkinliği yüklemek için:
```bash
npm run seed
```

### 4. Sunucuyu Başlatma
```bash
npm run dev
```

---

## 📜 REST Sözleşmesi Tablosu

| Method | Endpoint | Yetki | Başarılı | Hata | Durum |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **POST** | `/auth/register` | Herkes | `201` (hash yok) | `400`, `409` | çalışıyor |
| **POST** | `/auth/login` | Herkes | `200` (`{ token, user }`) | `401` | çalışıyor |
| **GET** | `/auth/me` | Bearer JWT | `200` | `401` | çalışıyor |
| **GET** | `/health` | Herkes | `200` | — | çalışıyor |
| **GET** | `/events?search=&category=` | Herkes | `200` | — | çalışıyor |
| **GET** | `/events/upcoming` | Herkes | `200` | — | çalışıyor |
| **GET** | `/events/:id` | Herkes | `200` | `404` | çalışıyor |
| **POST** | `/events` | Bearer JWT | `201` (`owner` token'dan) | `400`, `401` | çalışıyor |
| **PATCH** | `/events/:id` | Sadece `owner` | `200` | `400`, `401`, `403`, `404` | çalışıyor |
| **DELETE** | `/events/:id` | Sadece `owner` | `204` (gövde yok) | `401`, `403`, `404` | çalışıyor |

---

## 🧪 Testler
```bash
cd backend
npm test
```
*(30/30 test yeşil)*
