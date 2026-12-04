import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass } from "@/shared/ui/styles";
import { CreateLodgeForm, canEditLodgeRegistration, getLodgeForEdit, listGrandBodies } from "@/modules/lodges";

export const metadata: Metadata = {
  title: "Editar logia · GLACH",
};

export const dynamic = "force-dynamic";

export default async function EditLodgePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const lodge = await getLodgeForEdit(user, (await params).id);
  if (!lodge) notFound();

  // Open grand bodies, plus the one the lodge is already in.
  const canEditRegistration = canEditLodgeRegistration(user);
  const grandBodies = canEditRegistration
    ? (await listGrandBodies(user)).filter((body) => body.canOpen || body.id === lodge.values.grandBodyId)
    : [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>Logias</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Editar {lodge.name}</h1>
      </div>
      <CreateLodgeForm
        grandBodies={grandBodies.map(({ id, name }) => ({ id, name }))}
        edit={{ lodgeId: lodge.id, values: lodge.values, hasImage: lodge.hasImage, canEditRegistration }}
      />
    </div>
  );
}
