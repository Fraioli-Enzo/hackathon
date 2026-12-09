import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { PlanningCrepe } from "@/lib/models/PlanningCrepe";
import { getAdminEmail } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminEmail(req);
  if (!admin) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }
  try {
    const { id } = await params;
    const body = await req.json();
    if (typeof body?.annule !== "boolean") {
      return NextResponse.json({ error: "Champ 'annule' (booléen) requis." }, { status: 400 });
    }
    await connectDB();
    const maj = await PlanningCrepe.findByIdAndUpdate(id, { annule: body.annule }, { new: true });
    if (!maj) {
      return NextResponse.json({ error: "Créneau introuvable." }, { status: 404 });
    }
    return NextResponse.json({ creneau: maj });
  } catch (e) {
    console.error("PATCH /api/admin/planning/[id]", e);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getAdminEmail(req);
  if (!admin) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }
  try {
    const { id } = await params;
    await connectDB();
    const supprime = await PlanningCrepe.findByIdAndDelete(id);
    if (!supprime) {
      return NextResponse.json({ error: "Créneau introuvable." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("DELETE /api/admin/planning/[id]", e);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
