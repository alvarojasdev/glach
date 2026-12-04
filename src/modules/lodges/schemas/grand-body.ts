import { z } from "zod";

export const grandBodySchema = z.object({
  name: z.string().trim().min(2, "Ingresa el nombre de la gran logia (mínimo 2 caracteres).").max(150, "El nombre es muy largo."),
  shortName: z.string().trim().min(2, "Ingresa un nombre corto (mínimo 2 caracteres).").max(30, "El nombre corto es muy largo (máximo 30)."),
});

export type GrandBodyField = "name" | "shortName" | "logo";
