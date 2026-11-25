import mongoose from "mongoose";

const dbURI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/kampus";

async function connectDB() {
  try {
    await mongoose.connect(dbURI);
  } catch (err) {
    console.error("Mongoose bağlantı hatası:", err.message);
  }
}

connectDB();

// Bağlantı Olayları (Connection Events) - Web-8 Slayt 96-105 & Sprint 9 Slayt 3
mongoose.connection.on("connected", () => {
  const isAtlas = (mongoose.connection.host || dbURI).includes("mongodb.net") || dbURI.includes("mongodb+srv");
  if (isAtlas) {
    console.log("MongoDB bağlandı (Atlas)");
  } else {
    console.log(`MongoDB bağlandı: ${mongoose.connection.host || dbURI}`);
  }
});

mongoose.connection.on("error", (err) => {
  console.error(`Mongoose bağlantı hatası: ${err.message || err}`);
});

mongoose.connection.on("disconnected", () => {
  console.log("Mongoose bağlantısı kesildi");
});

// Uygulama kapandığında veritabanı bağlantısının düzgün kapatılması
const gracefulShutdown = async (msg, callback) => {
  try {
    await mongoose.connection.close();
    console.log(`Mongoose bağlantısı kapatıldı: ${msg}`);
  } catch (err) {
    console.error("Mongoose kapatılırken hata:", err);
  } finally {
    if (callback) callback();
  }
};

process.once("SIGUSR2", () => {
  gracefulShutdown("nodemon yeniden başlatma", () => {
    process.kill(process.pid, "SIGUSR2");
  });
});

process.on("SIGINT", () => {
  gracefulShutdown("uygulama sonlandırıldı (SIGINT)", () => {
    process.exit(0);
  });
});

process.on("SIGTERM", () => {
  gracefulShutdown("uygulama sonlandırıldı (SIGTERM)", () => {
    process.exit(0);
  });
});

import "./event-model.js";

export default mongoose;
