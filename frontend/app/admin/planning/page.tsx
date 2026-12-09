"use client";

import { useCallback, useEffect, useState } from "react";
import AdminNav from "@/components/AdminNav";
import BoutonRafraichir from "@/components/BoutonRafraichir";
import PopupConfirmation from "@/components/PopupConfirmation";
import type { CreneauCrepe } from "@/lib/types";

const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"] as const;
const BATIMENTS = ["Orion", "Antares"] as const;

export default function AdminPlanning() {
  const [creneaux, setCreneaux] = useState<CreneauCrepe[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(true);

  // formulaire
  const [mode, setMode] = useState<"jour" | "date">("jour");
  const [jour, setJour] = useState<string>("Lundi");
  const [date, setDate] = useState<string>("");
  const [heureDebut, setHeureDebut] = useState("12:00");
  const [heureFin, setHeureFin] = useState("14:00");
  const [batiment, setBatiment] = useState<string>("Orion");
  const [envoi, setEnvoi] = useState(false);
  const [aSupprimer, setASupprimer] = useState<CreneauCrepe | null>(null);

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur(null);
    try {
      const r = await fetch("/api/planning");
      if (!r.ok) throw new Error("Erreur de chargement");
      const data = await r.json();
      setCreneaux(data.crepeaux ?? []);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Erreur de chargement");
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  async function ajouter(e: React.FormEvent) {
    e.preventDefault();
    setEnvoi(true);
    setErreur(null);
    try {
      const body: Record<string, string> = { heureDebut, heureFin, batiment };
      if (mode === "jour") body.jour = jour;
      else body.date = date;
      const r = await fetch("/api/admin/planning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Erreur lors de l'ajout");
      await charger();
      setDate("");
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "Erreur");
    } finally {
      setEnvoi(false);
    }
  }

  async function supprimer() {
    if (!aSupprimer) return;
    try {
      const r = await fetch(`/api/admin/planning/${aSupprimer._id}`, { method: "DELETE" });
      if (!r.ok) throw new Error("Erreur lors de la suppression");
      await charger();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Erreur");
    } finally {
      setASupprimer(null);
    }
  }

  async function basculerAnnule(c: CreneauCrepe) {
    try {
      const r = await fetch(`/api/admin/planning/${c._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ annule: !c.annule }),
      });
      if (!r.ok) throw new Error("Erreur lors de la mise à jour");
      await charger();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Erreur");
    }
  }

  const recurrents = creneaux.filter((c) => c.jour);
  const ponctuels = creneaux.filter((c) => c.date);

  function labelCreneau(c: CreneauCrepe) {
    const quand = c.jour ?? new Date(c.date!).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
    return `${quand} - ${c.heureDebut} à ${c.heureFin} - ${c.batiment}`;
  }

  return (
    <div>
      <AdminNav />
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-3xl font-black">Planning des crêpes</h1>
        <BoutonRafraichir onClick={charger} />
      </div>

      {erreur && <p className="text-red-500 mb-4">{erreur}</p>}

      {/* Formulaire d'ajout */}
      <form onSubmit={ajouter} className="border border-line rounded-xl bg-card p-5 mb-8 space-y-4">
        <h2 className="text-xl font-bold">Ajouter un créneau</h2>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("jour")}
            className={`px-4 py-2 rounded-lg font-bold text-sm transition-colors ${mode === "jour" ? "bg-cesi-jaune text-black" : "border border-line hover:border-cesi-jaune"}`}
          >
            Chaque semaine
          </button>
          <button
            type="button"
            onClick={() => setMode("date")}
            className={`px-4 py-2 rounded-lg font-bold text-sm transition-colors ${mode === "date" ? "bg-cesi-jaune text-black" : "border border-line hover:border-cesi-jaune"}`}
          >
            Date précise
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {mode === "jour" ? (
            <label className="block">
              <span className="text-sm text-muted font-bold">Jour</span>
              <select
                value={jour}
                onChange={(e) => setJour(e.target.value)}
                className="mt-1 w-full border border-line rounded-lg bg-surface px-3 py-2"
              >
                {JOURS.map((j) => (
                  <option key={j} value={j}>{j}</option>
                ))}
              </select>
            </label>
          ) : (
            <label className="block">
              <span className="text-sm text-muted font-bold">Date</span>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full border border-line rounded-lg bg-surface px-3 py-2"
              />
            </label>
          )}

          <label className="block">
            <span className="text-sm text-muted font-bold">Heure début</span>
            <input
              type="time"
              required
              value={heureDebut}
              onChange={(e) => setHeureDebut(e.target.value)}
              className="mt-1 w-full border border-line rounded-lg bg-surface px-3 py-2"
            />
          </label>

          <label className="block">
            <span className="text-sm text-muted font-bold">Heure fin</span>
            <input
              type="time"
              required
              value={heureFin}
              onChange={(e) => setHeureFin(e.target.value)}
              className="mt-1 w-full border border-line rounded-lg bg-surface px-3 py-2"
            />
          </label>

          <label className="block">
            <span className="text-sm text-muted font-bold">Bâtiment</span>
            <select
              value={batiment}
              onChange={(e) => setBatiment(e.target.value)}
              className="mt-1 w-full border border-line rounded-lg bg-surface px-3 py-2"
            >
              {BATIMENTS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </label>
        </div>

        <button
          type="submit"
          disabled={envoi}
          className="bg-cesi-jaune text-black font-bold px-6 py-2.5 rounded-lg hover:bg-yellow-300 transition-colors disabled:opacity-50"
        >
          {envoi ? "Ajout…" : "Ajouter le créneau"}
        </button>
      </form>

      {/* Liste des créneaux */}
      {chargement ? (
        <p className="text-muted">Chargement…</p>
      ) : creneaux.length === 0 ? (
        <p className="text-muted border border-line rounded-xl bg-card p-6">Aucun créneau pour le moment.</p>
      ) : (
        <div className="space-y-6">
          {recurrents.length > 0 && (
            <section>
              <h2 className="text-xl font-bold mb-3">Créneaux hebdomadaires ({recurrents.length})</h2>
              <ul className="space-y-2">
                {recurrents.map((c) => (
                  <li key={c._id} className={`flex items-center justify-between gap-3 border rounded-lg bg-card px-4 py-3 ${c.annule ? "border-line opacity-60" : "border-line"}`}>
                    <span className={`font-bold text-sm ${c.annule ? "line-through" : ""}`}>
                      {labelCreneau(c)}
                      {c.annule && <span className="ml-2 text-xs font-bold px-2 py-0.5 rounded-full bg-red-500/15 text-red-500">Annulé</span>}
                    </span>
                    <div className="flex gap-3 shrink-0">
                      <button
                        onClick={() => basculerAnnule(c)}
                        className={`text-sm font-bold ${c.annule ? "text-cesi-jaune hover:text-yellow-300" : "text-muted hover:text-cesi-jaune"}`}
                      >
                        {c.annule ? "Réactiver" : "Annuler"}
                      </button>
                      <button
                        onClick={() => setASupprimer(c)}
                        className="text-red-500 hover:text-red-400 text-sm font-bold"
                      >
                        Supprimer
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {ponctuels.length > 0 && (
            <section>
              <h2 className="text-xl font-bold mb-3">Événements ponctuels ({ponctuels.length})</h2>
              <ul className="space-y-2">
                {ponctuels.map((c) => (
                  <li key={c._id} className={`flex items-center justify-between gap-3 border rounded-lg bg-card px-4 py-3 ${c.annule ? "border-line opacity-60" : "border-line"}`}>
                    <span className={`font-bold text-sm capitalize ${c.annule ? "line-through" : ""}`}>
                      {labelCreneau(c)}
                      {c.annule && <span className="ml-2 text-xs font-bold px-2 py-0.5 rounded-full bg-red-500/15 text-red-500">Annulé</span>}
                    </span>
                    <div className="flex gap-3 shrink-0">
                      <button
                        onClick={() => basculerAnnule(c)}
                        className={`text-sm font-bold ${c.annule ? "text-cesi-jaune hover:text-yellow-300" : "text-muted hover:text-cesi-jaune"}`}
                      >
                        {c.annule ? "Réactiver" : "Annuler"}
                      </button>
                      <button
                        onClick={() => setASupprimer(c)}
                        className="text-red-500 hover:text-red-400 text-sm font-bold"
                      >
                        Supprimer
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {aSupprimer && (
        <PopupConfirmation
          titre="Supprimer le créneau"
          message={`Supprimer le créneau : ${labelCreneau(aSupprimer)} ?`}
          onConfirmer={supprimer}
          onAnnuler={() => setASupprimer(null)}
        />
      )}
    </div>
  );
}
