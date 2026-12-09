import { connectDB } from "@/lib/db";
import { PlanningCrepe } from "@/lib/models/PlanningCrepe";
import PlanningClient from "@/components/PlanningClient";
import type { CreneauCrepe } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PlanningPage() {
  await connectDB();
  const tous = await PlanningCrepe.find({}).lean();
  // Sérialise ObjectId/Date en string pour le client component
  const creneaux = JSON.parse(JSON.stringify(tous)) as CreneauCrepe[];
  return <PlanningClient creneaux={creneaux} />;
}
