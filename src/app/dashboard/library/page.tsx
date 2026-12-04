import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/shared/auth/guards";
import { BROTHER_ROLE_CODE } from "@/shared/auth/roles";
import { eyebrowClass, inputClass, primaryButtonClass, secondaryButtonClass } from "@/shared/ui/styles";
import { AudienceDialog, canManageLibrary, listLibraryFiles } from "@/modules/library";

export const metadata: Metadata = {
  title: "Biblioteca · GLACH",
};

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const typeStyle: Record<string, string> = {
  PDF: "bg-red-50 text-red-800 ring-red-200",
  DOC: "bg-sky-50 text-sky-800 ring-sky-200",
  DOCX: "bg-sky-50 text-sky-800 ring-sky-200",
  XLS: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  XLSX: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  PPT: "bg-amber-50 text-amber-800 ring-amber-200",
  PPTX: "bg-amber-50 text-amber-800 ring-amber-200",
};
const fallbackStyle = "bg-slate-100 text-slate-700 ring-slate-200";

const extensionOf = (name: string) => (name.includes(".") ? name.split(".").pop()!.toUpperCase() : "ARCHIVO");

export default async function LibraryPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  // Everyone reads the files shared with them; only managers upload and see who each file is shared with.
  const canManage = canManageLibrary(user);

  const params = await searchParams;
  const read = (key: string) => (Array.isArray(params[key]) ? params[key]?.[0] : (params[key] as string | undefined))?.trim() ?? "";
  const q = read("q");
  const date = (key: string) => (/^\d{4}-\d{2}-\d{2}$/.test(read(key)) ? read(key) : "");
  const from = date("from");
  const to = date("to");

  const all = await listLibraryFiles(user);
  // File types present in the library, for the type filter.
  const types = [...new Set(all.map((file) => extensionOf(file.originalName)))].sort();
  const type = types.includes(read("type").toUpperCase()) ? read("type").toUpperCase() : "";

  const needle = q.toLowerCase();
  const fromTime = from ? new Date(`${from}T00:00:00Z`).getTime() : null;
  const toTime = to ? new Date(`${to}T00:00:00Z`).getTime() + 86_400_000 : null; // the whole last day
  const files = all.filter(
    (file) =>
      (!needle || `${file.title} ${file.originalName} ${file.description ?? ""}`.toLowerCase().includes(needle)) &&
      (!type || extensionOf(file.originalName) === type) &&
      (fromTime === null || file.createdAt.getTime() >= fromTime) &&
      (toTime === null || file.createdAt.getTime() < toTime),
  );
  const hasFilters = Boolean(q || type || from || to);
  const totalSize = all.reduce((sum, file) => sum + file.sizeBytes, 0);

  const stats = [
    { label: all.length === 1 ? "Archivo" : "Archivos", value: String(all.length) },
    { label: "Espacio usado", value: formatSize(totalSize) },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={eyebrowClass}>Material de estudio</p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight">Biblioteca</h1>
          <div className="mt-3 h-px w-16 bg-gold" aria-hidden />
          <p className="mt-3 max-w-xl text-sm text-muted">
            {canManage ? "Documentos para los hermanos. Cada archivo lo ven solo los roles y cargos que elijas al subirlo." : "Documentos y material de estudio disponibles para ti."}
          </p>
        </div>
        {canManage && (
          <Link href="/dashboard/library/upload" className={`${primaryButtonClass} gap-2`}>
            <span aria-hidden="true" className="text-lg leading-none">+</span>
            Subir archivo
          </Link>
        )}
      </div>

      {canManage && all.length > 0 && (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <dl className="grid grid-cols-2 gap-4 sm:w-96">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-lg border border-border bg-surface px-5 py-4 shadow-sm">
                <dd className="text-3xl font-semibold text-accent">{stat.value}</dd>
                <dt className="text-sm text-muted">{stat.label}</dt>
              </div>
            ))}
          </dl>

        </div>
      )}

      {all.length > 0 && (
        <form method="get" className="flex flex-wrap items-end gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
          <div className="flex min-w-56 flex-1 flex-col gap-1.5">
            <label htmlFor="q" className="text-sm font-medium">
              Buscar
            </label>
            <input id="q" name="q" type="search" defaultValue={q} placeholder="Título o nombre del archivo" className={inputClass} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="type" className="text-sm font-medium">
              Tipo de archivo
            </label>
            <select id="type" name="type" defaultValue={type} className={`${inputClass} w-44`}>
              <option value="">Todos los tipos</option>
              {types.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="from" className="text-sm font-medium">
              Subido desde
            </label>
            <input id="from" name="from" type="date" defaultValue={from} max={to || undefined} className={`${inputClass} w-44`} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="to" className="text-sm font-medium">
              Hasta
            </label>
            <input id="to" name="to" type="date" defaultValue={to} min={from || undefined} className={`${inputClass} w-44`} />
          </div>
          <div className="flex items-center gap-2">
            <button type="submit" className={primaryButtonClass}>
              Filtrar
            </button>
            {hasFilters && (
              <Link href="/dashboard/library" className={secondaryButtonClass}>
                Limpiar
              </Link>
            )}
          </div>
        </form>
      )}

      {all.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-surface px-6 py-16 text-center">
          <span aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 font-serif text-3xl text-accent">
            ❖
          </span>
          <div>
            <h2 className="font-serif text-2xl font-semibold text-accent">{canManage ? "La biblioteca está vacía" : "Aún no hay documentos para ti"}</h2>
            <p className="mt-1 max-w-md text-sm text-muted">{canManage ? "Sube el primer documento y elige qué roles y cargos pueden verlo." : "Cuando se comparta un documento contigo aparecerá aquí."}</p>
          </div>
          {canManage && (
            <Link href="/dashboard/library/upload" className={primaryButtonClass}>
              Subir el primer archivo
            </Link>
          )}
        </div>
      ) : files.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border bg-surface p-10 text-center text-sm text-muted">
          Ningún archivo coincide con estos filtros. <Link href="/dashboard/library" className="text-accent hover:underline">Quitar filtros</Link>
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-black/[0.02] text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Documento</th>
                {canManage && <th className="px-5 py-3 font-semibold">Quién puede verlo</th>}
                <th className="px-5 py-3 font-semibold">Subido</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {files.map((file) => {
                const ext = extensionOf(file.originalName);
                return (
                  <tr key={file.id} className="border-b border-border transition last:border-0 hover:bg-black/[0.02]">
                    <td className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        <span className={`mt-0.5 inline-flex min-w-12 justify-center rounded-md px-2 py-1 text-xs font-semibold ring-1 ring-inset ${typeStyle[ext] ?? fallbackStyle}`}>
                          {ext}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium">{file.title}</p>
                          {file.description && <p className="mt-0.5 max-w-md truncate text-xs text-muted">{file.description}</p>}
                          <p className="mt-0.5 text-xs text-muted">
                            {file.originalName} · {formatSize(file.sizeBytes)}
                          </p>
                        </div>
                      </div>
                    </td>
                    {canManage && (
                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <AudienceDialog
                            title={file.title}
                            everyone={file.roles.some((granted) => granted.role.code === BROTHER_ROLE_CODE)}
                            roles={file.roles.map((granted) => granted.role.name)}
                            offices={file.offices.map((granted) => ({ name: granted.office.name, lodge: granted.office.lodge?.name ?? null }))}
                          />
                          <Link href={`/dashboard/library/${file.id}/permissions`} className={`${secondaryButtonClass} whitespace-nowrap`}>
                            Editar permisos
                          </Link>
                        </div>
                      </td>
                    )}
                    <td className="whitespace-nowrap px-5 py-4">{file.createdAt.toLocaleDateString("es-CL", { timeZone: "UTC" })}</td>
                    <td className="px-5 py-4 text-right">
                      <a href={`/api/library/files/${file.id}`} className={secondaryButtonClass}>
                        Descargar
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
