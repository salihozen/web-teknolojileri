import mongoose from "mongoose";
import dns from "node:dns";

const dbURI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/kampus";

async function connectDB() {
  try {
    await mongoose.connect(dbURI);
  } catch (err) {
    if (err.message && (err.message.includes("querySrv") || err.message.includes("EBADRESP") || err.message.includes("ETIMEOUT"))) {
      try {
        dns.setServers(["8.8.8.8", "1.1.1.1"]);
        await mongoose.connect(dbURI);
        return;
      } catch (retryErr) {
        console.error("Mongoose bağlantı hatası:", retryErr.message);
        return;
      }
    }
    console.error("Mongoose bağlantı hatası:", err.message);
  }
}

connectDB();

// Bağlantı Olayları (Connection Events)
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
import "./user-model.js";

export default mongoose;
