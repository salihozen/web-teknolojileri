import "dotenv/config";
import mongoose from "mongoose";
import { events } from "../data/seed-events.js";
import Event from "../models/event-model.js";

const targetURI = process.argv[2] || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/kampus";

async function seed() {
  console.log(`Veritabanına bağlanılıyor: ${targetURI}`);
  await mongoose.connect(targetURI);
  console.log("Bağlantı başarılı!");

  await Event.deleteMany({});
  console.log("Mevcut etkinlikler temizlendi.");

  try {
    await Event.collection.dropIndex("id_1");
    console.log("Eski id_1 indeksi temizlendi.");
  } catch (e) {}

  await Event.insertMany(events);
  console.log(`${events.length} etkinlik eklendi`);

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
