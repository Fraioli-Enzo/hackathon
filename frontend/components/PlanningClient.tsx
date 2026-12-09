"use client";

import { useMemo, useState } from "react";
import type { CreneauCrepe } from "@/lib/types";

const ORDRE_JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"] as const;
const BATIMENTS = ["Orion", "Antares"] as const;

// Plage horaire affichée sur le calendrier desktop
const HEURE_MIN = 8;
const HEURE_MAX = 18;
const HAUTEUR_PX = 640;

function minutesDepuisMinuit(h: string) {
  const [hh, mm] = h.split(":").map(Number);
  return hh * 60 + mm;
}

function positionBloc(heureDebut: string, heureFin: string) {
  const debut = minutesDepuisMinuit(heureDebut);
  const fin = minutesDepuisMinuit(heureFin);
  const plage = (HEURE_MAX - HEURE_MIN) * 60;
  const top = Math.max(0, ((debut - HEURE_MIN * 60) / plage) * 100);
  const height = Math.min(100 - top, ((fin - debut) / plage) * 100);
  return { top: `${top}%`, height: `${height}%` };
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

function LienIcs({ id }: { id: string }) {
  return (
    <a
      href={`/api/planning/ics?id=${id}`}
      download
      className="inline-block mt-1 text-[10px] font-bold text-muted hover:text-cesi-jaune underline"
      title="Ajouter à mon calendrier (.ics)"
    >
      + calendrier
    </a>
  );
}

function CarteCreneau({ c }: { c: CreneauCrepe }) {
  return (
    <li
      className={`flex items-center justify-between gap-2 text-sm border-b border-line pb-2 last:border-0 last:pb-0 ${
        c.annule ? "opacity-50" : ""
      }`}
    >
      <span className="font-bold">
        <span className={c.annule ? "line-through" : ""}>{c.heureDebut} - {c.heureFin}</span>
        {c.annule && (
          <span className="ml-2 text-xs font-bold px-2 py-0.5 rounded-full bg-red-500/15 text-red-500">
            Annulé
          </span>
        )}
        <br />
        <LienIcs id={c._id} />
      </span>
      <span className="px-2.5 py-1 rounded-full bg-cesi-jaune/15 text-yellow-700 font-bold text-xs shrink-0">
        {c.batiment}
      </span>
    </li>
  );
}

export default function PlanningClient({ creneaux }: { creneaux: CreneauCrepe[] }) {
  const [filtre, setFiltre] = useState<string>("");

  const visibles = useMemo(
    () => (filtre ? creneaux.filter((c) => c.batiment === filtre) : creneaux),
    [creneaux, filtre],
  );

  const recurrents = visibles.filter((c) => c.jour);
  const ponctuels = useMemo(
    () =>
      visibles
        .filter((c) => c.date)
        .sort((a, b) => new Date(a.date!).getTime() - new Date(b.date!).getTime()),
    [visibles],
  );

  const parJour = useMemo(() => {
    const map = new Map<string, CreneauCrepe[]>();
    for (const jour of ORDRE_JOURS) map.set(jour, []);
    for (const c of recurrents) map.get(c.jour!)!.push(c);
    for (const liste of map.values()) liste.sort((a, b) => a.heureDebut.localeCompare(b.heureDebut));
    return map;
  }, [recurrents]);

  const parDate = useMemo(() => {
    const map = new Map<string, CreneauCrepe[]>();
    for (const c of ponctuels) {
      const k = new Date(c.date!).toISOString().slice(0, 10);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(c);
    }
    for (const liste of map.values()) liste.sort((a, b) => a.heureDebut.localeCompare(b.heureDebut));
    return map;
  }, [ponctuels]);

  const heures = useMemo(
    () => Array.from({ length: HEURE_MAX - HEURE_MIN + 1 }, (_, i) => HEURE_MIN + i),
    [],
  );

  // Jour actuel (1=lundi..5=vendredi -> index 0..4), -1 si week-end
  const aujourdhuiIdx = new Date().getDay() - 1;

  const filtres: { label: string; valeur: string }[] = [
    { label: "Tous", valeur: "" },
    ...BATIMENTS.map((b) => ({ label: b, valeur: b })),
  ];

  return (
    <div className="space-y-10">
      <section className="text-center space-y-4 pt-6 pb-0">
        <h1 className="text-4xl sm:text-5xl font-black">
          Planning des <span className="text-cesi-jaune">crêpes</span>
        </h1>
        {/* Filtre par bâtiment */}
        <div className="flex justify-center gap-2 pt-1">
          {filtres.map((f) => (
            <button
              key={f.label}
              type="button"
              onClick={() => setFiltre(f.valeur)}
              className={`px-4 py-2 rounded-lg font-bold text-sm transition-colors ${
                filtre === f.valeur
                  ? "bg-cesi-jaune text-black"
                  : "border border-line bg-card hover:border-cesi-jaune"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* Calendrier visuel desktop */}
      <section className="space-y-4 hidden lg:block">
        <h2 className="text-2xl font-bold">Chaque semaine</h2>
        <div className="border border-line rounded-xl bg-card overflow-hidden">
          {/* Ligne d'en-tête des jours */}
          <div className="grid" style={{ gridTemplateColumns: `56px repeat(5, 1fr)` }}>
            <div className="border-b border-r border-line" />
            {ORDRE_JOURS.map((jour, i) => (
              <div
                key={jour}
                className={`border-b border-r border-line last:border-r-0 px-3 py-2 text-center font-black text-sm ${
                  i === aujourdhuiIdx ? "bg-cesi-jaune/15 text-cesi-jaune" : ""
                }`}
              >
                {jour}
                {i === aujourdhuiIdx && (
                  <span className="ml-2 text-[10px] font-bold px-1.5 py-px rounded-full bg-cesi-jaune text-black">
                    Aujourd'hui
                  </span>
                )}
              </div>
            ))}
          </div>
          {/* Grille avec lignes horaires et blocs */}
          <div className="grid" style={{ gridTemplateColumns: `56px repeat(5, 1fr)` }}>
            {/* Colonne des heures */}
            <div className="relative border-r border-line" style={{ height: HAUTEUR_PX }}>
              {heures.map((h) => (
                <div
                  key={h}
                  className={`absolute right-1 text-[10px] text-muted ${h === HEURE_MIN ? "" : h === HEURE_MAX ? "translate-y-0" : "-translate-y-1/2"}`}
                  style={{ top: `${(((h - HEURE_MIN) * 60) / ((HEURE_MAX - HEURE_MIN) * 60)) * 100}%` }}
                >
                  {String(h).padStart(2, "0")}:00
                </div>
              ))}
            </div>
            {/* Colonnes des jours */}
            {ORDRE_JOURS.map((jour, i) => {
              const liste = parJour.get(jour)!;
              return (
                <div
                  key={jour}
                  className={`relative border-r border-line last:border-r-0 ${
                    i === aujourdhuiIdx ? "bg-cesi-jaune/5" : ""
                  }`}
                  style={{ height: HAUTEUR_PX }}
                >
                  {heures.map((h) => (
                    <div
                      key={h}
                      className="absolute left-0 right-0 border-t border-line/50"
                      style={{ top: `${(((h - HEURE_MIN) * 60) / ((HEURE_MAX - HEURE_MIN) * 60)) * 100}%` }}
                    />
                  ))}
                  {liste.map((c) => {
                    const pos = positionBloc(c.heureDebut, c.heureFin);
                    return (
                      <div
                        key={c._id}
                        className="absolute left-1 right-1"
                        style={{ top: pos.top }}
                        title={`${c.heureDebut} - ${c.heureFin} - ${c.batiment}${c.annule ? " (annulé)" : ""}`}
                      >
                        {/* bloc visuel à la hauteur du créneau */}
                        <div
                          className={`rounded-lg px-2 py-1 text-xs overflow-hidden ${
                            c.annule ? "bg-neutral-200/60 opacity-60" : "bg-cesi-jaune/25"
                          }`}
                          style={{ height: pos.height, minHeight: 28 }}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <p className={`font-black leading-tight ${c.annule ? "line-through" : ""}`}>
                              {c.heureDebut} - {c.heureFin}
                            </p>
                            {c.annule && (
                              <span className="shrink-0 text-[10px] font-bold px-1.5 py-px rounded-full bg-red-500/15 text-red-500">
                                Annulé
                              </span>
                            )}
                          </div>
                          <p className="text-muted leading-tight">{c.batiment}</p>
                        </div>
                        {/* lien en dessous du bloc : jamais coupé même si le créneau est court */}
                        <LienIcs id={c._id} />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Vue mobile : cartes par jour */}
      <section className="space-y-4 lg:hidden">
        <h2 className="text-2xl font-bold">Chaque semaine</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {ORDRE_JOURS.map((jour, i) => {
            const liste = parJour.get(jour)!;
            return (
              <div
                key={jour}
                className={`border rounded-xl bg-card p-4 space-y-3 ${
                  i === aujourdhuiIdx ? "border-cesi-jaune bg-cesi-jaune/5" : "border-line"
                }`}
              >
                <h3 className="font-black text-lg text-cesi-jaune">
                  {jour}
                  {i === aujourdhuiIdx && (
                    <span className="ml-3 text-[10px] font-bold px-1.5 py-px rounded-full bg-cesi-jaune text-black align-middle">
                      Aujourd'hui
                    </span>
                  )}
                </h3>
                {liste.length === 0 ? (
                  <p className="text-muted text-sm">Pas de vente</p>
                ) : (
                  <ul className="space-y-2">
                    {liste.map((c) => (
                      <CarteCreneau key={c._id} c={c} />
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {parDate.size > 0 && (
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Événements ponctuels</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...parDate.entries()].map(([dateIso, liste]) => (
              <div key={dateIso} className="border border-line rounded-xl bg-card p-5 space-y-3">
                <h3 className="font-black text-lg capitalize">{formatDate(dateIso)}</h3>
                <ul className="space-y-2">
                  {liste.map((c) => (
                    <CarteCreneau key={c._id} c={c} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
