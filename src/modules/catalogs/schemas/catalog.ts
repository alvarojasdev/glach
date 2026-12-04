import { z } from "zod";

export const officeSchema = z.object({
  name: z.string().trim().min(2, "Ingresa un nombre (mínimo 2 caracteres).").max(100, "El nombre es muy largo."),
  sortOrder: z.coerce.number({ message: "Ingresa un número." }).int("Ingresa un número entero.").min(0).max(9999),
});

/** Offices and informational roles of a lodge share the same two fields. */
export const lodgeCatalogSchema = z.object({
  name: z.string().trim().min(2, "Ingresa un nombre (mínimo 2 caracteres).").max(100, "El nombre es muy largo."),
  sortOrder: z.coerce.number({ message: "Ingresa un número." }).int("Ingresa un número entero.").min(0).max(9999),
});

export const roleSchema = z.object({
  name: z.string().trim().min(2, "Ingresa un nombre (mínimo 2 caracteres).").max(100, "El nombre es muy largo."),
  scope: z.enum(["GLOBAL", "LODGE"], { message: "Selecciona el alcance." }),
  sortOrder: z.coerce.number({ message: "Ingresa un número." }).int("Ingresa un número entero.").min(0).max(9999),
});

export const officeScopeLabels = { GRAND: "Gran Logia", LODGE: "Logia" } as const;
export const roleScopeLabels = { GLOBAL: "Global (todas las logias)", LODGE: "De logia (solo su logia)" } as const;

export const PERMISSIONS = [
  { key: "canManageUsers", label: "Miembros", hint: "Crear y ver miembros dentro de su alcance." },
  { key: "canManageLodges", label: "Logias", hint: "Ver logias (crearlas solo con alcance global)." },
  { key: "canManageAgenda", label: "Agenda", hint: "Calendario y eventos." },
  { key: "canManageLibrary", label: "Biblioteca", hint: "Subir y administrar documentos (solo alcance global)." },
  { key: "canManageCatalogs", label: "Mantenedores", hint: "Editar cargos y roles (solo alcance global)." },
] as const;

/** Stable machine code from a display name: "Primer Diácono" -> "PRIMER_DIACONO". */
export function codeFromName(name: string): string {
  const code = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 50);
  return /^[A-Z]/.test(code) ? code : `X_${code}`.slice(0, 50);
}
