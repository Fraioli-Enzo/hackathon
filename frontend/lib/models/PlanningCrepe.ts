import mongoose, { Schema } from "mongoose";

export interface IPlanningCrepe {
  // Récurent : jour de la semaine (Lundi..Vendredi)
  jour?: "Lundi" | "Mardi" | "Mercredi" | "Jeudi" | "Vendredi";
  // Ponctuel : date précise (pour un événement unique)
  date?: Date;
  heureDebut: string; // "12:00"
  heureFin: string; // "14:00"
  batiment: "Orion" | "Antares";
  annule: boolean;
  createdAt: Date;
}

const PlanningCrepeSchema = new Schema<IPlanningCrepe>({
  jour: { type: String, enum: ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"] },
  date: { type: Date },
  heureDebut: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  heureFin: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  batiment: { type: String, required: true, enum: ["Orion", "Antares"] },
  annule: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

// Un créneau a soit un jour (récurrent), soit une date (ponctuel), jamais les deux
PlanningCrepeSchema.pre("validate", function () {
  if (!this.jour && !this.date) {
    this.invalidate("jour", "Jour ou date requis.");
  }
  if (this.jour && this.date) {
    this.invalidate("date", "Choisir jour OU date, pas les deux.");
  }
});

export const PlanningCrepe =
  (mongoose.models.PlanningCrepe as mongoose.Model<IPlanningCrepe>) ||
  mongoose.model<IPlanningCrepe>("PlanningCrepe", PlanningCrepeSchema);
