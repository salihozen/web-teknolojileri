process.env.USE_LOCAL = "true";
import "dotenv/config";
import http from "node:http";
import app from "./src/app.js";
import Event from "./src/models/event-model.js";
import { events as seedEvents } from "./src/data/seed-events.js";
import mongoose from "mongoose";

const PORT = 3000;

async function runTests() {
  console.log("=== SPRINT 9 TESTLERİ BAŞLIYOR ===");

  // Sunucuyu başlat
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`Test sunucusu port ${PORT}'de dinliyor.`);

  // Veritabanı bağlantısını bekle
  while (mongoose.connection.readyState !== 1) {
    await new Promise((r) => setTimeout(r, 100));
  }
  console.log("Veritabanı bağlantısı hazır.");

  // Veritabanını seed et
  await Event.deleteMany({});
  await Event.insertMany(seedEvents);
  console.log("Seed verileri yüklendi (6 adet).");

  let totalTests = 0;
  let passedTests = 0;
  let failedTests = 0;

  function assert(condition, testName) {
    totalTests++;
    if (condition) {
      passedTests++;
      console.log(`  ✓ PASS: ${testName}`);
    } else {
      failedTests++;
      console.error(`  ✗ FAIL: ${testName}`);
    }
  }

  async function req(path, options = {}) {
    const url = `http://localhost:${PORT}${path}`;
    const headers = { "Content-Type": "application/json", ...options.headers };
    const res = await fetch(url, {
      ...options,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    let data = null;
    const text = await res.text();
    try {
      data = JSON.parse(text);
    } catch (e) {
      data = text;
    }
    return { status: res.status, data };
  }

  let firstId = null;
  let createdId = null;

  // 01 Health (3 test)
  console.log("\n01 Health");
  const r1 = await req("/health");
  assert(r1.status === 200, "01 - Durum kodu 200 dönmeli");
  assert(r1.data?.status === "ok", "01 - status: 'ok' olmalı");
  assert(Boolean(r1.data?.time), "01 - time damgası bulunmalı");

  // 02 Etkinlik listesi (4 test)
  console.log("\n02 Etkinlik listesi");
  const r2 = await req("/events");
  assert(r2.status === 200, "02 - Durum kodu 200 dönmeli");
  assert(Array.isArray(r2.data) && r2.data.length === 6, "02 - 6 etkinlik listelenmeli");
  assert(Boolean(r2.data[0]?._id), "02 - İlk kaydın _id'si bulunmalı");
  firstId = r2.data[0]?._id;
  assert(typeof r2.data[0]?.date === "string" && /^\d{2}-\d{2}-\d{4}$/.test(r2.data[0]?.date), "02 - Tarih GG-AA-YYYY biçiminde olmalı");

  // 03 Tek etkinlik (2 test)
  console.log("\n03 Tek etkinlik");
  const r3 = await req(`/events/${firstId}`);
  assert(r3.status === 200, "03 - Durum kodu 200 dönmeli");
  assert(r3.data?._id === firstId, "03 - İstenen kaydın bilgileri dönmeli");

  // 04 Olmayan etkinlik (404) (2 test)
  console.log("\n04 Olmayan etkinlik (404)");
  const r4 = await req("/events/507f1f77bcf86cd799439011");
  assert(r4.status === 404, "04 - Olmayan id 404 dönmeli");
  assert(r4.data?.error?.message === "Event not found", "04 - 'Event not found' hata mesajı dönmeli");

  // 05 Etkinlik oluştur (201) (3 test)
  console.log("\n05 Etkinlik oluştur (201)");
  const newEvent = {
    title: "Postman Test Hackathonu",
    description: "Newman ve Postman ile otomatik test geliştirme.",
    date: "20-12-2026",
    time: "10:00",
    location: "Online",
    category: "Yarışma",
    capacity: 75
  };
  const r5 = await req("/events", { method: "POST", body: newEvent });
  assert(r5.status === 201, "05 - Durum kodu 201 dönmeli");
  assert(Boolean(r5.data?._id), "05 - Yeni oluşan kaydın _id'si bulunmalı");
  createdId = r5.data?._id;
  assert(r5.data?.title === newEvent.title && r5.data?.date === newEvent.date, "05 - Gönderilen veriler doğru kaydedilmeli");

  // 06 Eksik veri (400) (2 test)
  console.log("\n06 Eksik veri (400)");
  const r6 = await req("/events", { method: "POST", body: { title: "Eksik Etkinlik" } });
  assert(r6.status === 400, "06 - Eksik veride durum kodu 400 dönmeli");
  assert(Boolean(r6.data?.error?.message), "06 - Hata mesajı dönmeli");

  // 07 Yanlış tarih biçimi (400) (2 test)
  console.log("\n07 Yanlış tarih biçimi (400)");
  const r7 = await req("/events", {
    method: "POST",
    body: {
      title: "Geçersiz Tarih",
      description: "Deneme",
      date: "2026-12-20", // YYYY-MM-DD yanlış biçim
      time: "12:00",
      location: "Amfi",
      category: "Seminer",
      capacity: 50
    }
  });
  assert(r7.status === 400, "07 - Yanlış tarih biçiminde 400 dönmeli");
  assert(Boolean(r7.data?.error?.message), "07 - Hata nesnesi dönmeli");

  // 08 Güncelle (200) (3 test)
  console.log("\n08 Güncelle (200)");
  const r8 = await req(`/events/${createdId}`, {
    method: "PATCH",
    body: { capacity: 55, title: " Yeni Başlık " }
  });
  assert(r8.status === 200, "08 - Durum kodu 200 dönmeli");
  assert(r8.data?.capacity === 55, "08 - capacity 55 olarak güncellenmeli");
  assert(r8.data?.title === "Yeni Başlık", "08 - title trim edilmeli");

  // 09 Tarih güncelle (200) (2 test)
  console.log("\n09 Tarih güncelle (200)");
  const r9 = await req(`/events/${createdId}`, {
    method: "PATCH",
    body: { date: "25-12-2026" }
  });
  assert(r9.status === 200, "09 - Durum kodu 200 dönmeli");
  assert(r9.data?.date === "25-12-2026", "09 - Güncel tarih GG-AA-YYYY formatında dönmeli");

  // 10 Boş body (400) (2 test)
  console.log("\n10 Boş body (400)");
  const r10 = await req(`/events/${createdId}`, { method: "PATCH", body: {} });
  assert(r10.status === 400, "10 - Boş body 400 dönmeli");
  assert(r10.data?.error?.message === "Body is empty", "10 - 'Body is empty' mesajı dönmeli");

  // 11 Geçersiz kategori (400) (2 test)
  console.log("\n11 Geçersiz kategori (400)");
  const r11 = await req(`/events/${createdId}`, {
    method: "PATCH",
    body: { category: "Parti" }
  });
  assert(r11.status === 400, "11 - Geçersiz kategori 400 dönmeli");
  assert(Boolean(r11.data?.error?.message), "11 - Validasyon hatası dönmeli");

  // 12 _id değiştirme (400) (2 test)
  console.log("\n12 _id değiştirme (400)");
  const r12 = await req(`/events/${createdId}`, {
    method: "PATCH",
    body: { _id: "507f1f77bcf86cd799439099" }
  });
  assert(r12.status === 400, "12 - _id değiştirilmek istendiğinde 400 dönmeli");
  assert(r12.data?.error?.message === "_id cannot be changed", "12 - '_id cannot be changed' mesajı dönmeli");

  // 13 Olmayan id güncelle (404) (2 test)
  console.log("\n13 Olmayan id güncelle (404)");
  const r13 = await req("/events/507f1f77bcf86cd799439011", {
    method: "PATCH",
    body: { capacity: 60 }
  });
  assert(r13.status === 404, "13 - Olmayan id güncellenirken 404 dönmeli");
  assert(r13.data?.error?.message === "Event not found", "13 - 'Event not found' mesajı dönmeli");

  // 14 Arama (3 test)
  console.log("\n14 Arama");
  const r14 = await req("/events?search=atölye");
  assert(r14.status === 200, "14 - Durum kodu 200 dönmeli");
  assert(Array.isArray(r14.data) && r14.data.length >= 2, "14 - 'atölye' araması en az 2 etkinlik bulmalı");
  assert(r14.data.every((e) => /atölye/i.test(e.title)), "14 - Bulunan tüm etkinliklerin başlığında 'atölye' geçmeli");

  // 15 Arama + kategori (3 test)
  console.log("\n15 Arama + kategori");
  const r15 = await req("/events?search=robotik&category=Atölye");
  assert(r15.status === 200, "15 - Durum kodu 200 dönmeli");
  assert(Array.isArray(r15.data) && r15.data.length === 1, "15 - Filtreye uygun 1 kayıt dönmeli");
  assert(r15.data[0]?.title.includes("Robotik") && r15.data[0]?.category === "Atölye", "15 - Başlık Robotik ve kategori Atölye olmalı");

  // 16 Yaklaşan etkinlikler (4 test)
  console.log("\n16 Yaklaşan etkinlikler");
  const r16 = await req("/events/upcoming");
  assert(r16.status === 200, "16 - Durum kodu 200 dönmeli");
  assert(Array.isArray(r16.data), "16 - Dizi dönmeli");
  // Seed'de 2 geçmiş vardı (15-10-2026, 05-11-2026). Toplam 6 seed + 1 created = 7. Yaklaşanlar = 5 adet olmalı!
  assert(r16.data.length === 5, `16 - 2 geçmiş etkinlik filtrelenmeli, 5 yaklaşan olmalı (Bulunan: ${r16.data.length})`);
  assert(!r16.data.some((e) => e.date === "15-10-2026" || e.date === "05-11-2026"), "16 - Geçmiş tarihler listede bulunmamalı");

  // 17 Sil (204) (2 test)
  console.log("\n17 Sil (204)");
  const r17 = await req(`/events/${createdId}`, { method: "DELETE" });
  assert(r17.status === 204, "17 - Silme işlemi 204 No Content dönmeli");
  assert(!r17.data || r17.data === "", "17 - 204 yanıtının gövdesi boş olmalı");

  // 18 Tekrar sil (404) (2 test)
  console.log("\n18 Tekrar sil (404)");
  const r18 = await req(`/events/${createdId}`, { method: "DELETE" });
  assert(r18.status === 404, "18 - Silinen kayıt tekrar silinmek istendiğinde 404 dönmeli");
  assert(r18.data?.error?.message === "Event not found", "18 - 'Event not found' mesajı dönmeli");

  console.log("\n=================================");
  console.log(`TOPLAM TEST: ${totalTests}`);
  console.log(`BAŞARILI:    ${passedTests}`);
  console.log(`BAŞARISIZ:   ${failedTests}`);
  console.log("=================================");

  await server.close();
  await mongoose.connection.close();

  if (failedTests > 0) {
    process.exit(1);
  } else {
    console.log("TÜM SPRINT 9 TESTLERİ %100 BAŞARIYLA GEÇTİ!");
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error("Test çalıştırma hatası:", err);
  process.exit(1);
});
