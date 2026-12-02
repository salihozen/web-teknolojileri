import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import dns from "node:dns";
import { events } from "../data/seed-events.js";
import Event from "../models/event-model.js";
import User from "../models/user-model.js";

const targetURI = process.argv[2] || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/kampus";

async function seed() {
  console.log(`Veritabanına bağlanılıyor: ${targetURI}`);
  try {
    await mongoose.connect(targetURI);
  } catch (err) {
    if (err.message && (err.message.includes("querySrv") || err.message.includes("EBADRESP") || err.message.includes("ETIMEOUT"))) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
      await mongoose.connect(targetURI);
    } else {
      throw err;
    }
  }
  console.log("Bağlantı başarılı!");

  await Event.deleteMany({});
  await User.deleteMany({});
  console.log("Mevcut etkinlikler ve kullanıcılar temizlendi.");

  try {
    await Event.collection.dropIndex("id_1");
    console.log("Eski id_1 indeksi temizlendi.");
  } catch (e) {}

  const randomPass = crypto.randomBytes(16).toString("hex");
  const passwordHash = await bcrypt.hash(randomPass, 10);
  const seedUser = await User.create({
    name: "Kampüs Admin",
    email: "admin@kampus.edu.tr",
    passwordHash
  });
  console.log(`Seed kullanıcısı oluşturuldu: ${seedUser.email}`);

  const seededEvents = events.map((ev) => ({
    ...ev,
    owner: seedUser._id
  }));

  await Event.insertMany(seededEvents);
  console.log(`${seededEvents.length} etkinlik eklendi`);

  const count = await Event.countDocuments();
  console.log(`Koleksiyondaki toplam kayıt: ${count}`);

  await mongoose.connection.close();
  console.log("Bağlantı kapatıldı.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed hatası:", err.message || err);
    process.exit(1);
  });
