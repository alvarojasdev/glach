import { z } from "zod";

export const LODGE_TYPES = ["SYMBOLIC", "CAPITULAR"] as const;

// Capitular lodges are closed for now: they cannot be created or entered. Set to true to open them again.
export const OPEN_CAPITULAR_LODGES = false;

/** The types a new lodge can be given. */
export const CREATABLE_LODGE_TYPES = LODGE_TYPES.filter((type) => OPEN_CAPITULAR_LODGES || type !== "CAPITULAR");

export const lodgeTypeLabels: Record<(typeof LODGE_TYPES)[number], string> = {
  SYMBOLIC: "Simbólica",
  CAPITULAR: "Capitular",
};

export const LODGE_STATUSES = ["ACTIVE", "SUSPENDED", "DORMANT"] as const;

export const lodgeStatusLabels: Record<(typeof LODGE_STATUSES)[number], string> = {
  ACTIVE: "Activa",
  SUSPENDED: "Suspendida",
  DORMANT: "En receso",
};

// Forms send "" for empty optional fields; JSON clients send null or omit them.
const blankToUndefined = (value: unknown) =>
  value === null || (typeof value === "string" && value.trim() === "") ? undefined : value;

export const createLodgeSchema = z.object({
  grandBodyId: z.string({ message: "Selecciona la gran logia." }).uuid("Selecciona la gran logia."),
  name: z.string().trim().min(2, "Ingresa el nombre de la logia (mínimo 2 caracteres).").max(150, "El nombre es muy largo."),
  number: z.preprocess(
    blankToUndefined,
    z.coerce
      .number({ message: "Ingresa un número válido." })
      .int("Ingresa un número entero.")
      .min(1, "El número debe ser al menos 1.")
      .max(9999, "El número es muy grande.")
      .optional(),
  ),
  valley: z.preprocess(blankToUndefined, z.string().trim().max(100, "El valle es muy largo.").optional()),
  type: z.enum(LODGE_TYPES, { message: "Selecciona el tipo de logia." }),
  status: z.enum(LODGE_STATUSES, { message: "Selecciona un estado." }),
  foundedAt: z.preprocess(
    blankToUndefined,
    z.coerce
      .date({ message: "Ingresa una fecha válida." })
      .refine((date) => date <= new Date(), "La fecha de fundación no puede ser futura.")
      .optional(),
  ),
});
