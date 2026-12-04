import type { Metadata } from "next";
import { eyebrowClass } from "@/shared/ui/styles";
import { LodgeCatalogForm, listLodgeRoles } from "@/modules/catalogs";
import { loadCatalogContext } from "../../loader";

export const metadata: Metadata = { title: "Nuevo rol · GLACH" };
export const dynamic = "force-dynamic";

export default async function NewRolPage({ params }: { params: Promise<{ id: string }> }) {
  const { user, lodge } = await loadCatalogContext(params);
  const items = await listLodgeRoles(user, lodge.id);
  const nextOrder = items.reduce((max, item) => Math.max(max, item.sortOrder), 0) + 1;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>{lodge.name}</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Nuevo rol</h1>
      </div>
      <LodgeCatalogForm kind="role" lodgeId={lodge.id} id={null} initial={{ name: "", sortOrder: nextOrder }} />
    </div>
  );
}
