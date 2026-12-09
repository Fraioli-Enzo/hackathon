import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { PlanningCrepe } from "@/lib/models/PlanningCrepe";

const JOURS_ICAL: Record<string, string> = {
  Lundi: "MO",
  Mardi: "TU",
  Mercredi: "WE",
  Jeudi: "TH",
  Vendredi: "FR",
};

function pad(n: number) {
  return String(n).padStart(2, "0");
}

// Format iCal local : YYYYMMDDTHHMMSS
function formatICal(d: Date) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
}

// Prochaine occurrence d'un jour de semaine (aujourd'hui si c'est ce jour)
function prochaineOccurrence(jour: string, heure: string): Date {
  const cible = Object.entries(JOURS_ICAL).find(([, v]) => v === JOURS_ICAL[jour])?.[0];
  const mapIdx: Record<string, number> = { Lundi: 1, Mardi: 2, Mercredi: 3, Jeudi: 4, Vendredi: 5 };
  const now = new Date();
  const delta = (mapIdx[jour] - now.getDay() + 7) % 7;
  const d = new Date(now);
  d.setDate(d.getDate() + delta);
  const [hh, mm] = heure.split(":").map(Number);
  d.setHours(hh, mm, 0, 0);
  return d;
}

function echapper(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export async function GET(req: NextRequest) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Paramètre id requis." }, { status: 400 });
  }
  try {
    await connectDB();
    const c = await PlanningCrepe.findById(id).lean();
    if (!c) {
      return NextResponse.json({ error: "Créneau introuvable." }, { status: 404 });
    }

    const titre = `Vente de crêpes - ${c.batiment}`;
    const lieu = `Bâtiment ${c.batiment}, CESI`;
    const stamp = formatICal(new Date());
    const lignes: string[] = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Cafet CESI//Planning Crepes//FR",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${String(c._id)}@cafet-cesi`,
      `DTSTAMP:${stamp}`,
    ];

    if (c.jour) {
      // Récurrent côté app, mais un seul événement dans le .ics (prochaine occurrence)
      const debut = prochaineOccurrence(c.jour, c.heureDebut);
      const fin = prochaineOccurrence(c.jour, c.heureFin);
      lignes.push(`DTSTART;TZID=Europe/Paris:${formatICal(debut)}`);
      lignes.push(`DTEND;TZID=Europe/Paris:${formatICal(fin)}`);
    } else if (c.date) {
      // Ponctuel : date précise
      const d = new Date(c.date);
      const [hd, md] = c.heureDebut.split(":").map(Number);
      const [hf, mf] = c.heureFin.split(":").map(Number);
      const debut = new Date(d);
      debut.setHours(hd, md, 0, 0);
      const fin = new Date(d);
      fin.setHours(hf, mf, 0, 0);
      lignes.push(`DTSTART;TZID=Europe/Paris:${formatICal(debut)}`);
      lignes.push(`DTEND;TZID=Europe/Paris:${formatICal(fin)}`);
    }

    lignes.push(`SUMMARY:${echapper(titre)}`);
    lignes.push(`LOCATION:${echapper(lieu)}`);
    if (c.annule) lignes.push("STATUS:CANCELLED");
    lignes.push("END:VEVENT", "END:VCALENDAR");

    const ics = lignes.join("\r\n");
    return new NextResponse(ics, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="crepes-${c.batiment.toLowerCase()}.ics"`,
      },
    });
  } catch (e) {
    console.error("GET /api/planning/ics", e);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
