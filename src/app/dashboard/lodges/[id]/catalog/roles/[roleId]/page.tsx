import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eyebrowClass, panelClass } from "@/shared/ui/styles";
import { DeleteButton, LodgeCatalogForm, deleteLodgeCatalogAction, getLodgeRole } from "@/modules/catalogs";
import { loadCatalogContext } from "../../loader";

export const metadata: Metadata = { title: "Editar rol · GLACH" };
export const dynamic = "force-dynamic";

export default async function EditRolPage({ params }: { params: Promise<{ id: string; roleId: string }> }) {
  const { user, lodge } = await loadCatalogContext(params);
  const itemId = Number((await params).roleId);
  if (!Number.isInteger(itemId)) notFound();
  const item = await getLodgeRole(user, lodge.id, itemId);
  if (!item) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className={eyebrowClass}>{lodge.name}</p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">{item.name}</h1>
      </div>
      <LodgeCatalogForm kind="role" lodgeId={lodge.id} id={item.id} initial={{ name: item.name, sortOrder: item.sortOrder }} />
      <div className={`${panelClass} max-w-xl p-6`}>
        <h2 className="mb-3 font-serif text-lg font-semibold">Eliminar rol</h2>
        {item.inUse ? (
          <p className="text-sm text-muted">Este rol está en uso, por lo que no se puede eliminar.</p>
        ) : (
          <DeleteButton action={deleteLodgeCatalogAction.bind(null, "role", lodge.id, item.id)} label="Eliminar este rol" />
        )}
      </div>
    </div>
  );
}
