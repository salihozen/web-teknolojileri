import "dotenv/config";
import http from "node:http";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import app from "./src/app.js";
import User from "./src/models/user-model.js";
import Event from "./src/models/event-model.js";

const PORT = 3005;

async function runTests() {
  console.log("=== SPRINT 10 AUTH & JWT TESTLERİ BAŞLIYOR ===");

  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET tanımlı değil!");
  }

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`Test sunucusu port ${PORT}'de dinliyor.`);

  while (mongoose.connection.readyState !== 1) {
    await new Promise((r) => setTimeout(r, 100));
  }
  console.log("MongoDB Atlas bağlantısı hazır.");

  let total = 0;
  let passed = 0;
  let failed = 0;

  function assert(cond, msg) {
    total++;
    if (cond) {
      passed++;
      console.log(`  ✓ PASS: ${msg}`);
    } else {
      failed++;
      console.error(`  ✗ FAIL: ${msg}`);
    }
  }

  async function req(path, options = {}) {
    const headers = { "Content-Type": "application/json", ...options.headers };
    const res = await fetch(`http://localhost:${PORT}${path}`, {
      ...options,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined
    });
    const text = await res.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
    return { status: res.status, data };
  }

  const emailA = `usera_${Date.now()}@ornek.com`;
  const emailB = `userb_${Date.now()}@ornek.com`;

  // 1. Register kontrolleri
  console.log("\n1. Register Testleri");
  const rMissing = await req("/auth/register", { method: "POST", body: { name: "Eksik" } });
  assert(rMissing.status === 400, "Eksik alan 400 dönmeli");

  const rShortPass = await req("/auth/register", {
    method: "POST",
    body: { name: "Kısa", email: emailA, password: "123" }
  });
  assert(rShortPass.status === 400, "6 karakterden kısa parola 400 dönmeli");

  const rRegA = await req("/auth/register", {
    method: "POST",
    body: { name: "Kullanıcı A", email: emailA, password: "gizli123" }
  });
  assert(rRegA.status === 201, "Yeni kullanıcı kaydı 201 dönmeli");
  assert(rRegA.data?._id && rRegA.data?.email === emailA, "Kullanıcı _id ve email dönmeli");
  assert(!("passwordHash" in (rRegA.data || {})), "Register yanıtında passwordHash olmamalı");

  const rDup = await req("/auth/register", {
    method: "POST",
    body: { name: "Tekrar A", email: emailA.toUpperCase(), password: "gizli123" }
  });
  assert(rDup.status === 409, "Aynı e-posta (büyük/küçük harf duyarsız) 409 dönmeli");

  const rRegB = await req("/auth/register", {
    method: "POST",
    body: { name: "Kullanıcı B", email: emailB, password: "gizli123" }
  });
  assert(rRegB.status === 201, "Kullanıcı B kaydı 201 dönmeli");

  // DB'de passwordHash kontrolü
  const dbUserA = await User.findById(rRegA.data._id);
  assert(Boolean(dbUserA?.passwordHash) && dbUserA.passwordHash.startsWith("$2") && dbUserA.passwordHash !== "gizli123", "Veritabanında parola bcrypt hash olarak saklanmalı");

  // 2. Login kontrolleri
  console.log("\n2. Login Testleri");
  const rWrongEmail = await req("/auth/login", {
    method: "POST",
    body: { email: "yok@ornek.com", password: "gizli123" }
  });
  const rWrongPass = await req("/auth/login", {
    method: "POST",
    body: { email: emailA, password: "yanlis" }
  });
  assert(rWrongEmail.status === 401 && rWrongPass.status === 401, "Yanlış parola ve kayıtsız e-posta 401 dönmeli");
  assert(rWrongEmail.data?.error?.message === rWrongPass.data?.error?.message, "Yanlış parola ve kayıtsız e-posta aynı hata mesajını dönmeli");

  const rLoginA = await req("/auth/login", {
    method: "POST",
    body: { email: emailA, password: "gizli123" }
  });
  assert(rLoginA.status === 200, "Doğru giriş 200 dönmeli");
  assert(Boolean(rLoginA.data?.token) && Boolean(rLoginA.data?.user), "Login yanıtı token ve user alanlarını içermeli");
  assert(!("passwordHash" in (rLoginA.data?.user || {})), "Login yanıtındaki user içinde passwordHash olmamalı");

  const tokenA = rLoginA.data.token;
  const userAId = rLoginA.data.user._id;

  const rLoginB = await req("/auth/login", {
    method: "POST",
    body: { email: emailB, password: "gizli123" }
  });
  const tokenB = rLoginB.data.token;
  const userBId = rLoginB.data.user._id;

  // 3. /auth/me ve Middleware kontrolleri
  console.log("\n3. /auth/me ve Middleware Testleri");
  const rMeNoToken = await req("/auth/me");
  assert(rMeNoToken.status === 401, "Token olmadan /auth/me 401 dönmeli");

  const rMeNoBearer = await req("/auth/me", { headers: { Authorization: tokenA } });
  assert(rMeNoBearer.status === 401, "Bearer öneki olmadan /auth/me 401 dönmeli");

  const rMeBadToken = await req("/auth/me", { headers: { Authorization: `Bearer ${tokenA}x` } });
  assert(rMeBadToken.status === 401, "Bozuk token ile /auth/me 401 dönmeli");

  const wrongSecretToken = jwt.sign({ sub: userAId }, "yanlis-secret", { expiresIn: "1h" });
  const rMeWrongSecret = await req("/auth/me", { headers: { Authorization: `Bearer ${wrongSecretToken}` } });
  assert(rMeWrongSecret.status === 401, "Başka secret ile imzalanmış token 401 dönmeli");

  const expiredToken = jwt.sign({ sub: userAId }, process.env.JWT_SECRET, { expiresIn: "-1s" });
  const rMeExpired = await req("/auth/me", { headers: { Authorization: `Bearer ${expiredToken}` } });
  assert(rMeExpired.status === 401, "Süresi dolmuş token 401 dönmeli");

  const rMeOk = await req("/auth/me", { headers: { Authorization: `Bearer ${tokenA}` } });
  assert(rMeOk.status === 200 && rMeOk.data?._id === userAId, "Geçerli token ile /auth/me 200 ve doğru kullanıcıyı dönmeli");
  assert(!("passwordHash" in (rMeOk.data || {})), "/auth/me yanıtında passwordHash olmamalı");

  // 4. GET istekleri serbest
  console.log("\n4. Okuma Serbest (GET) Testleri");
  const rGetEvents = await req("/events");
  assert(rGetEvents.status === 200 && Array.isArray(rGetEvents.data) && rGetEvents.data.length >= 6, "GET /events token olmadan 200 dönmeli");
  const rGetUpcoming = await req("/events/upcoming");
  assert(rGetUpcoming.status === 200 && Array.isArray(rGetUpcoming.data), "GET /events/upcoming token olmadan 200 dönmeli");

  // 5. Etkinlik Oluşturma ve Sahiplik (owner)
  console.log("\n5. Etkinlik Oluşturma (POST) ve Sahte Owner Engelleme");
  const newEventBody = {
    title: "Sprint 10 JWT Etkinliği",
    description: "Auth ve sahiplik testi.",
    date: "22-12-2026",
    time: "14:00",
    location: "C Blok",
    category: "Seminer",
    capacity: 60,
    owner: userBId // Sahte owner! Token A kullanıldığı için dikkate alınmamalı
  };
  const rPostNoAuth = await req("/events", { method: "POST", body: newEventBody });
  assert(rPostNoAuth.status === 401, "Token olmadan etkinlik oluşturulamamalı (401)");

  const rPostA = await req("/events", {
    method: "POST",
    headers: { Authorization: `Bearer ${tokenA}` },
    body: newEventBody
  });
  assert(rPostA.status === 201, "Token ile etkinlik oluşturma 201 dönmeli");
  assert(rPostA.data?.owner === userAId, "Etkinliğin owner'ı token'dan gelmeli, body'deki sahte owner yok sayılmalı");
  const eventId = rPostA.data?._id;

  // 6. Sahiplik Kontrolü (PATCH & DELETE)
  console.log("\n6. Sahiplik Kontrolü (PATCH & DELETE)");
  const rPatchB = await req(`/events/${eventId}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${tokenB}` },
    body: { capacity: 99 }
  });
  assert(rPatchB.status === 403, "Başkasının etkinliğini değiştirmek 403 dönmeli");

  const rDeleteB = await req(`/events/${eventId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${tokenB}` }
  });
  assert(rDeleteB.status === 403, "Başkasının etkinliğini silmek 403 dönmeli");

  const rPatchOwnerA = await req(`/events/${eventId}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${tokenA}` },
    body: { owner: userBId }
  });
  assert(rPatchOwnerA.status === 400, "PATCH ile owner değiştirmeye çalışmak 400 dönmeli");

  const rPatchA = await req(`/events/${eventId}`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${tokenA}` },
    body: { capacity: 85 }
  });
  assert(rPatchA.status === 200 && rPatchA.data?.capacity === 85, "Kendi etkinliğimi güncelleyebilmeliyim (200)");

  const rDeleteA = await req(`/events/${eventId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${tokenA}` }
  });
  assert(rDeleteA.status === 204, "Kendi etkinliğimi silebilmeliyim (204)");

  // Temizlik: Test kullanıcılarını sil
  await User.deleteMany({ _id: { $in: [userAId, userBId] } });

  console.log("\n=================================");
  console.log(`TOPLAM TEST: ${total}`);
  console.log(`BAŞARILI:    ${passed}`);
  console.log(`BAŞARISIZ:   ${failed}`);
  console.log("=================================");

  await server.close();
  await mongoose.connection.close();

  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error("Test hatası:", err);
  process.exit(1);
});
