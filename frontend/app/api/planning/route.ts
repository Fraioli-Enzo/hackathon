import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { PlanningCrepe } from "@/lib/models/PlanningCrepe";

export async function GET() {
  try {
    await connectDB();
    const crepeaux = await PlanningCrepe.find({}).sort({ batiment: 1, jour: 1, date: 1, heureDebut: 1 }).lean();
    return NextResponse.json({ crepeaux });
  } catch (e) {
    console.error("GET /api/planning", e);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
