import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import { LodgeEmblem, canManageGrandBodies, canOpenGrandBody, getGrandBody, lodgeStatusLabels, lodgeTypeLabels } from "@/modules/lodges";

export const metadata: Metadata = { title: "Gran logia · GLACH" };
export const dynamic = "force-dynamic";

const formatDate = (date: Date | null) => (date ? date.toLocaleDateString("es-CL", { timeZone: "UTC" }) : "—");

const statusStyle = {
  ACTIVE: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  SUSPENDED: "bg-red-50 text-red-800 ring-red-200",
  DORMANT: "bg-amber-50 text-amber-800 ring-amber-200",
} as const;

const typeStyle = {
  SYMBOLIC: "bg-accent/10 text-accent ring-accent/20",
  CAPITULAR: "bg-gold/15 text-[#7a5d1c] ring-gold/30",
} as const;

const pill = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset";

export default async function GrandBodyPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!canManageGrandBodies(user)) redirect("/dashboard");

  const body = await getGrandBody(user, (await params).id);
  if (!body) notFound();
  if (!canOpenGrandBody(body.lodges)) redirect("/dashboard/grand-bodies");

  const logo = body.logoKey ? `/api/grand-bodies/${body.id}/logo` : body.logoUrl;
  const members = body.lodges.reduce(
    (sum, lodge) => sum + (lodge.type === "CAPITULAR" ? lodge._count.capitularMembers : lodge._count.users),
    0,
  );
  const active = body.lodges.filter((lodge) => lodge.status === "ACTIVE").length;

  const stats = [
    { label: body.lodges.length === 1 ? "Logia" : "Logias", value: body.lodges.length },
    { label: active === 1 ? "Activa" : "Activas", value: active },
    { label: members === 1 ? "Miembro" : "Miembros", value: members },
  ];

  return (
    <div className="flex flex-col gap-8">
      <nav aria-label="Ruta" className="text-sm text-muted">
        <Link href="/dashboard/grand-bodies" className="hover:text-accent hover:underline">
          Grandes logias
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="text-foreground">{body.shortName}</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- public asset or authenticated route
            <img src={logo} alt="" className="h-20 w-20 shrink-0 rounded-full border border-border bg-white object-contain p-0.5" />
          ) : (
            <span aria-hidden="true" className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-gold bg-accent font-serif text-3xl font-semibold text-white">
              {body.shortName.charAt(0)}
            </span>
          )}
          <div>
            <p className={eyebrowClass}>Gran logia</p>
            <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">{body.name}</h1>
            <div className="mt-3 h-px w-16 bg-gold" aria-hidden />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/dashboard/grand-bodies" className={`${secondaryButtonClass} gap-2`}>
            <span aria-hidden="true">←</span>
            Volver
          </Link>
          <Link href={`/dashboard/grand-bodies/${body.id}/edit`} className={secondaryButtonClass}>
            Editar gran logia
          </Link>
          <Link href={`/dashboard/lodges/new?body=${body.id}`} className={`${primaryButtonClass} gap-2`}>
            <span aria-hidden="true" className="text-lg leading-none">+</span>
            Crear logia
          </Link>
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-4 sm:max-w-xl">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-lg border border-border bg-surface px-5 py-4 shadow-sm">
            <dd className="text-3xl font-semibold text-accent">{stat.value}</dd>
            <dt className="text-sm text-muted">{stat.label}</dt>
          </div>
        ))}
      </dl>

      {body.lodges.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border bg-surface p-10 text-center text-sm text-muted">
          Esta gran logia aún no tiene logias. Crea la primera con el botón «Crear logia».
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface shadow-sm">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="border-b border-border bg-black/[0.02] text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Logia</th>
                <th className="px-5 py-3 font-semibold">Tipo</th>
                <th className="px-5 py-3 font-semibold">Valle</th>
                <th className="px-5 py-3 font-semibold">Administrador</th>
                <th className="px-5 py-3 text-right font-semibold">Miembros</th>
                <th className="px-5 py-3 font-semibold">Estado</th>
                <th className="px-5 py-3 font-semibold">Fundación</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {body.lodges.map((lodge) => (
                <tr key={lodge.id} className="border-b border-border transition last:border-0 hover:bg-black/[0.02]">
                  <td className="px-5 py-3">
                    <Link href={`/dashboard/lodges/${lodge.id}`} className="flex items-center gap-3">
                      <LodgeEmblem id={lodge.id} number={lodge.number} name={lodge.name} hasImage={Boolean(lodge.imageKey)} size="sm" />
                      <span>
                        <span className="block font-medium text-foreground hover:underline">{lodge.name}</span>
                        {lodge.number && <span className="block text-xs text-muted">N° {lodge.number}</span>}
                      </span>
                    </Link>
                  </td>
                  <td className="px-5 py-3">
                    <span className={`${pill} ${typeStyle[lodge.type]}`}>{lodgeTypeLabels[lodge.type]}</span>
                  </td>
                  <td className="px-5 py-3 text-muted">{lodge.valley ?? "—"}</td>
                  <td className="px-5 py-3">
                    {lodge.administrator ? `${lodge.administrator.firstName} ${lodge.administrator.lastName}` : <span className="text-muted">Sin administrador</span>}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums">
                    {lodge.type === "CAPITULAR" ? lodge._count.capitularMembers : lodge._count.users}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`${pill} ${statusStyle[lodge.status]}`}>{lodgeStatusLabels[lodge.status]}</span>
                  </td>
                  <td className="px-5 py-3 text-muted">{formatDate(lodge.foundedAt)}</td>
                  <td className="px-5 py-3 text-right">
                    <Link href={`/dashboard/lodges/${lodge.id}`} className={secondaryButtonClass}>
                      Ver
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
