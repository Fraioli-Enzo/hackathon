import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { PlanningCrepe } from "@/lib/models/PlanningCrepe";
import { getAdminEmail } from "@/lib/auth";

const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"];
const HORAIRES = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function POST(req: NextRequest) {
  const admin = await getAdminEmail(req);
  if (!admin) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }
  try {
    const body = await req.json();
    const { jour, date, heureDebut, heureFin, batiment } = body ?? {};

    if (batiment !== "Orion" && batiment !== "Antares") {
      return NextResponse.json({ error: "Bâtiment invalide (Orion ou Antares)." }, { status: 400 });
    }
    if (!HORAIRES.test(heureDebut) || !HORAIRES.test(heureFin)) {
      return NextResponse.json({ error: "Horaires invalides (format HH:MM)." }, { status: 400 });
    }
    if (heureDebut >= heureFin) {
      return NextResponse.json({ error: "L'heure de début doit être avant l'heure de fin." }, { status: 400 });
    }

    const aJour = typeof jour === "string" && JOURS.includes(jour);
    const aDate = typeof date === "string" && !Number.isNaN(Date.parse(date));
    if (aJour === aDate) {
      // les deux vides ou les deux remplis
      return NextResponse.json({ error: "Indique soit un jour de la semaine, soit une date précise." }, { status: 400 });
    }

    await connectDB();
    const cree = await PlanningCrepe.create({
      jour: aJour ? (jour as "Lundi" | "Mardi" | "Mercredi" | "Jeudi" | "Vendredi") : undefined,
      date: aDate ? new Date(date + "T00:00:00") : undefined,
      heureDebut,
      heureFin,
      batiment,
    });
    return NextResponse.json({ creneau: cree }, { status: 201 });
  } catch (e) {
    console.error("POST /api/admin/planning", e);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
