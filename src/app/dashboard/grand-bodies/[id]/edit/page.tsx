import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass } from "@/shared/ui/styles";
import { GrandBodyForm, canManageGrandBodies, getGrandBody } from "@/modules/lodges";

export const metadata: Metadata = { title: "Editar gran logia · GLACH" };
export const dynamic = "force-dynamic";

export default async function EditGrandBodyPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!canManageGrandBodies(user)) redirect("/dashboard");

  const body = await getGrandBody(user, (await params).id);
  if (!body) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>Grandes logias</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">{body.name}</h1>
      </div>
      <GrandBodyForm
        id={body.id}
        initial={{ name: body.name, shortName: body.shortName }}
        currentLogoUrl={body.logoKey ? `/api/grand-bodies/${body.id}/logo` : body.logoUrl}
      />
    </div>
  );
}
