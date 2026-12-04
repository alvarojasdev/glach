import { z } from "zod";

export const EVENT_AUDIENCES = ["EVERYONE", "LODGE", "SELECTED"] as const;

export const audienceLabels: Record<(typeof EVENT_AUDIENCES)[number], string> = {
  EVERYONE: "Todos los miembros",
  LODGE: "Una o varias logias",
  SELECTED: "Personas específicas",
};

const blankToUndefined = (value: unknown) =>
  value === null || (typeof value === "string" && value.trim() === "") ? undefined : value;

const time = z.preprocess(
  blankToUndefined,
  z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Usa el formato HH:MM.").optional(),
);

export const createGeneralEventSchema = z
  .object({
    title: z.string().trim().min(2, "Ingresa el motivo (mínimo 2 caracteres).").max(150, "El motivo es muy largo."),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Ingresa una fecha válida.")
      .refine(
        (value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value),
        "Ingresa una fecha válida.",
      ),
    startTime: time,
    endTime: time,
    location: z.preprocess(blankToUndefined, z.string().trim().max(150, "El lugar es muy largo.").optional()),
    description: z.preprocess(blankToUndefined, z.string().trim().max(2000, "La descripción es muy larga.").optional()),
    audience: z.enum(EVENT_AUDIENCES, { message: "Selecciona quiénes participan." }),
    lodgeIds: z.array(z.string().uuid("Selecciona logias válidas.")).max(200).default([]),
    participantIds: z.array(z.string().uuid()).max(500, "Demasiados participantes.").default([]),
  })
  .superRefine((data, ctx) => {
    if (data.endTime && !data.startTime) {
      ctx.addIssue({ code: "custom", path: ["endTime"], message: "Indica primero la hora de inicio." });
    } else if (data.startTime && data.endTime && data.endTime < data.startTime) {
      ctx.addIssue({ code: "custom", path: ["endTime"], message: "El término no puede ser antes del inicio." });
    }
  });
