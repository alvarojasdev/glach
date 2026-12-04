import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass, secondaryButtonClass } from "@/shared/ui/styles";
import { GrandBodyForm, canManageGrandBodies } from "@/modules/lodges";

export const metadata: Metadata = { title: "Nueva gran logia · GLACH" };
export const dynamic = "force-dynamic";

export default async function NewGrandBodyPage() {
  const user = await requireUser();
  if (!canManageGrandBodies(user)) redirect("/dashboard");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex w-full max-w-2xl flex-wrap items-end justify-between gap-4">
        <div>
          <p className={eyebrowClass}>Grandes logias</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Nueva gran logia</h1>
          <p className="mt-1 text-sm text-muted">Después podrás crear las logias que le pertenecen.</p>
        </div>
        <Link href="/dashboard/grand-bodies" className={`${secondaryButtonClass} gap-2`}>
          <span aria-hidden="true">←</span>
          Volver
        </Link>
      </div>
      <GrandBodyForm id={null} initial={{ name: "", shortName: "" }} currentLogoUrl={null} />
    </div>
  );
}
