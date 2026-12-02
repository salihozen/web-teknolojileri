import mongoose from "mongoose";
import { formatDate, parseDate } from "../utils/date.js";

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "title alanı zorunludur"],
      trim: true,
      minlength: [3, "title en az 3 karakter olmalıdır"]
    },
    description: {
      type: String,
      required: [true, "description alanı zorunludur"],
      trim: true
    },
    date: {
      type: Date,
      required: [true, "date alanı zorunludur"],
      set: parseDate,
      get: formatDate
    },
    time: {
      type: String,
      required: [true, "time alanı zorunludur"],
      trim: true
    },
    location: {
      type: String,
      required: [true, "location alanı zorunludur"],
      trim: true
    },
    category: {
      type: String,
      required: [true, "category alanı zorunludur"],
      trim: true,
      enum: {
        values: ["Seminer", "Atölye", "Söyleşi", "Yarışma"],
        message: "{VALUE} geçerli bir kategori değil"
      }
    },
    capacity: {
      type: Number,
      required: [true, "capacity alanı zorunludur"],
      min: [0, "capacity negatif olamaz"],
      max: [10000, "capacity 10000'den büyük olamaz"]
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "owner alanı zorunludur"]
    }
  },
  {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true },
    id: false
  }
);

export const Event = mongoose.models.Event || mongoose.model("Event", eventSchema, "events");
export default Event;
