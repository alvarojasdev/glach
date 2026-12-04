export const DOCUMENT_TYPES = ["RUT", "PASSPORT"] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const documentTypeLabels: Record<DocumentType, string> = { RUT: "RUT", PASSPORT: "Pasaporte" };

const RUT_SHAPE = /^(\d{7,8})-?([\dK])$/;
const PASSPORT_SHAPE = /^[A-Z0-9]{5,20}$/;

/** Modulo 11 check digit of a Chilean RUT. */
function checkDigit(body: string) {
  let sum = 0;
  let factor = 2;
  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const digit = 11 - (sum % 11);
  return digit === 11 ? "0" : digit === 10 ? "K" : String(digit);
}

/** The document type is not stored: a value written as a RUT is one, anything else is a passport. */
export function documentTypeOf(value: string): DocumentType {
  return !value || /^\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]$/.test(value) ? "RUT" : "PASSPORT";
}

/** Validates a document and returns it in its stored form (RUT as 12345678-5, passport in uppercase). */
export function parseDocument(type: DocumentType, input: string): { ok: true; value: string } | { ok: false; error: string } {
  const compact = input.replace(/[.\s]/g, "").toUpperCase();
  if (type === "RUT") {
    const match = RUT_SHAPE.exec(compact);
    if (!match || checkDigit(match[1]) !== match[2]) return { ok: false, error: "Ingresa un RUT válido, por ejemplo 12.345.678-5." };
    return { ok: true, value: `${match[1]}-${match[2]}` };
  }
  if (!PASSPORT_SHAPE.test(compact)) return { ok: false, error: "Ingresa un pasaporte válido (5 a 20 letras o números)." };
  return { ok: true, value: compact };
}
