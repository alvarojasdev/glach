import { z } from "zod";

export const EVENT_KINDS = ["EVENT", "ACTIVITY"] as const;

export const eventKindLabels: Record<(typeof EVENT_KINDS)[number], string> = {
  EVENT: "Evento",
  ACTIVITY: "Actividad",
};

// Forms send "" for empty optional fields; JSON clients send null or omit them.
const blankToUndefined = (value: unknown) =>
  value === null || (typeof value === "string" && value.trim() === "") ? undefined : value;

const time = z.preprocess(blankToUndefined, z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Usa el formato HH:MM.").optional());

export const createEventSchema = z
  .object({
    title: z.string().trim().min(2, "Ingresa un título (mínimo 2 caracteres).").max(150, "El título es muy largo."),
    kind: z.enum(EVENT_KINDS, { message: "Selecciona un tipo." }),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ingresa una fecha válida.").refine(
      (value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value),
      "Ingresa una fecha válida.",
    ),
    startTime: time,
    endTime: time,
    location: z.preprocess(blankToUndefined, z.string().trim().max(150, "El lugar es muy largo.").optional()),
    description: z.preprocess(blankToUndefined, z.string().trim().max(2000, "La descripción es muy larga.").optional()),
  })
  .superRefine((data, ctx) => {
    if (data.endTime && !data.startTime) {
      ctx.addIssue({ code: "custom", path: ["endTime"], message: "Indica primero la hora de inicio." });
    } else if (data.startTime && data.endTime && data.endTime < data.startTime) {
      ctx.addIssue({ code: "custom", path: ["endTime"], message: "La hora de término no puede ser anterior al inicio." });
    }
  });
