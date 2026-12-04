import { z } from "zod";
import { DOCUMENT_TYPES } from "../lib/identity-document";

export const DEGREES = ["PROFANE", "APPRENTICE", "FELLOW_CRAFT", "MASTER_MASON"] as const;

export const degreeLabels: Record<(typeof DEGREES)[number], string> = {
  PROFANE: "Profano",
  APPRENTICE: "Aprendiz",
  FELLOW_CRAFT: "Compañero",
  MASTER_MASON: "Maestro Masón",
};

export const userStatusLabels = {
  INVITED: "Invitado",
  ACTIVE: "Activo",
  SUSPENDED: "Suspendido",
  DECEASED: "Fallecido",
  DISABLED: "Deshabilitado",
} as const;

// Forms send "" for empty optional fields; JSON clients send null or omit them.
const blankToUndefined = (value: unknown) =>
  value === null || (typeof value === "string" && value.trim() === "") ? undefined : value;

const optionalText = (max: number, message: string) =>
  z.preprocess(
    (value) => {
      const blank = blankToUndefined(value);
      return typeof blank === "string" ? blank.trim() : blank;
    },
    z.string().max(max, message).optional(),
  );

const optionalDate = z.preprocess(
  blankToUndefined,
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ingresa una fecha válida.")
    .refine((value) => !Number.isNaN(Date.parse(value)) && new Date(value) <= new Date(), "Ingresa una fecha válida.")
    .transform((value) => new Date(`${value}T00:00:00.000Z`))
    .optional(),
);

export const createUserSchema = z.object({
    firstName: z.string().trim().min(1, "Ingresa los nombres.").max(100, "Los nombres son muy largos."),
    lastName: z.string().trim().min(1, "Ingresa los apellidos.").max(100, "Los apellidos son muy largos."),
    email: z.string().trim().toLowerCase().email("Ingresa un correo válido.").max(254, "El correo es muy largo."),
    nationalIdType: z.enum(DOCUMENT_TYPES, { message: "Selecciona RUT o pasaporte." }).default("RUT"),
    nationalId: optionalText(30, "El documento de identidad es muy largo."),
    birthDate: optionalDate,
    initiationDate: optionalDate,
    birthPlace: optionalText(150, "El lugar de nacimiento es muy largo."),
    nationality: optionalText(100, "La nacionalidad es muy larga."),
    maritalStatus: optionalText(50, "El estado civil es muy largo."),
    profession: optionalText(150, "La profesión es muy larga."),
    phone: optionalText(40, "El teléfono es muy largo."),
    city: optionalText(100, "La ciudad es muy larga."),
    address: optionalText(250, "La dirección es muy larga."),
    notes: optionalText(2000, "Las notas son muy largas."),
    emergencyContactName: optionalText(200, "El nombre es muy largo."),
    emergencyContactRelationship: optionalText(100, "El parentesco es muy largo."),
    emergencyContactPhone: optionalText(40, "El teléfono es muy largo."),
    emergencyContactEmail: z.preprocess(
      (value) => {
        const blank = blankToUndefined(value);
        return typeof blank === "string" ? blank.trim().toLowerCase() : blank;
      },
      z.string().email("Ingresa un correo válido.").max(254, "El correo es muy largo.").optional(),
    ),
    emergencyContactAddress: optionalText(250, "La dirección es muy larga."),
    role: z.string().regex(/^[A-Z][A-Z0-9_]{1,59}$/, "Selecciona un rol."),
    degree: z.enum(DEGREES, { message: "Selecciona un grado." }),
    lodgeId: z.preprocess(blankToUndefined, z.string().uuid("Selecciona una logia válida.").optional()),
    lodgeRoleIds: z.array(z.coerce.number().int().positive()).max(100).default([]),
    capitularLodgeIds: z.array(z.string().uuid("Selecciona logias válidas.")).max(100).default([]),
    adminLodgeId: z.preprocess(blankToUndefined, z.string().uuid("Selecciona una logia válida.").optional()),
    password: z.string().min(8, "La contraseña temporal necesita al menos 8 caracteres.").max(200),
});

/** Editing: same fields, but the password is only sent when it is being replaced. */
export const updateUserSchema = createUserSchema.extend({
  password: z.preprocess(
    blankToUndefined,
    z.string().min(8, "La contraseña necesita al menos 8 caracteres.").max(200).optional(),
  ),
});
