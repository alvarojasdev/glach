import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/shared/auth/guards";
import { eyebrowClass, primaryButtonClass } from "@/shared/ui/styles";
import { canManageGrandBodies, listGrandBodies } from "@/modules/lodges";

export const metadata: Metadata = { title: "Grandes logias · GLACH" };
export const dynamic = "force-dynamic";

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export default async function GrandBodiesPage() {
  const user = await requireUser();
  if (!canManageGrandBodies(user)) redirect("/dashboard");

  const bodies = await listGrandBodies(user);
  const totalLodges = bodies.reduce((sum, body) => sum + body.lodgeCount, 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={eyebrowClass}>Administración</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Grandes logias</h1>
          <div className="mt-3 h-px w-16 bg-gold" aria-hidden />
          <p className="mt-3 max-w-xl text-sm text-muted">
            {plural(bodies.length, "gran logia", "grandes logias")} y {plural(totalLodges, "logia", "logias")} en total. Elige una para ver y
            administrar las logias que le pertenecen.
          </p>
        </div>
        <Link href="/dashboard/grand-bodies/new" className={primaryButtonClass}>
          <span aria-hidden="true" className="mr-2 text-lg leading-none">+</span>
          Nueva gran logia
        </Link>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {bodies.map((body) => {
          const logo = body.logoKey ? `/api/grand-bodies/${body.id}/logo` : body.logoUrl;
          const content = (
            <>
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element -- public asset or authenticated route
                <img src={logo} alt="" className="h-24 w-24 shrink-0 rounded-full border border-border bg-white object-contain p-0.5" />
              ) : (
                <span aria-hidden="true" className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-2 border-gold bg-accent font-serif text-4xl font-semibold text-white">
                  {body.shortName.charAt(0)}
                </span>
              )}

              <div>
                <h2 className="font-serif text-2xl font-semibold leading-tight text-accent">{body.name}</h2>
                <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-gold">{body.shortName}</p>
              </div>

              <div className="h-px w-12 bg-border" aria-hidden />

              <div className="flex w-full justify-center gap-8 text-sm">
                <div>
                  <p className="text-2xl font-semibold text-foreground">{body.lodgeCount}</p>
                  <p className="text-muted">{body.lodgeCount === 1 ? "logia" : "logias"}</p>
                </div>
                {body.symbolicCount > 0 && (
                  <div>
                    <p className="text-2xl font-semibold text-foreground">{body.symbolicCount}</p>
                    <p className="text-muted">{body.symbolicCount === 1 ? "simbólica" : "simbólicas"}</p>
                  </div>
                )}
                {body.capitularCount > 0 && (
                  <div>
                    <p className="text-2xl font-semibold text-foreground">{body.capitularCount}</p>
                    <p className="text-muted">{body.capitularCount === 1 ? "capitular" : "capitulares"}</p>
                  </div>
                )}
              </div>

              {body.canOpen ? (
                <span className="mt-1 text-sm font-medium text-accent group-hover:underline">Ver logias →</span>
              ) : (
                <span className="mt-1 text-sm font-medium text-muted">Próximamente</span>
              )}
            </>
          );
          const card = "flex flex-col items-center gap-4 rounded-xl border border-border bg-surface px-6 pb-6 pt-8 text-center shadow-sm";
          return body.canOpen ? (
            <Link key={body.id} href={`/dashboard/grand-bodies/${body.id}`} className={`group ${card} transition hover:-translate-y-0.5 hover:border-gold hover:shadow-md`}>
              {content}
            </Link>
          ) : (
            <div key={body.id} aria-disabled="true" className={`${card} cursor-not-allowed opacity-60`}>
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
}
