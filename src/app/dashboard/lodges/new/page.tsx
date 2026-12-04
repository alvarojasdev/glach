import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass } from "@/shared/ui/styles";
import { CreateLodgeForm, canCreateLodges, listGrandBodies } from "@/modules/lodges";

export const metadata: Metadata = {
  title: "Crear logia · GLACH",
};

export const dynamic = "force-dynamic";

export default async function NewLodgePage({ searchParams }: { searchParams: Promise<{ body?: string }> }) {
  const user = await requireUser();
  if (!canCreateLodges(user)) redirect("/dashboard");

  const grandBodies = (await listGrandBodies(user)).filter((item) => item.canOpen);
  const { body } = await searchParams;
  const defaultGrandBodyId = grandBodies.find((item) => item.id === body)?.id;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>Logias</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Crear logia</h1>
        <p className="mt-1 text-sm text-muted">Completa los datos de la logia y, si quieres, sube su imagen.</p>
      </div>
      <CreateLodgeForm
        grandBodies={grandBodies.map(({ id, name }) => ({ id, name }))}
        defaultGrandBodyId={defaultGrandBodyId}
      />
    </div>
  );
}
