type LodgeRef = { lodge: { name: string; number: number | null } };

const label = ({ lodge }: LodgeRef) => `${lodge.name}${lodge.number ? ` N° ${lodge.number}` : ""}`;

/** "Logia A", "Logia A y Logia B", "Logia A, Logia B y 2 más" (full = every name). */
export function formatLodges(lodges: LodgeRef[], full = false): string {
  const names = lodges.map(label);
  if (names.length <= 2 || full) {
    return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}`;
  }
  return `${names.slice(0, 2).join(", ")} y ${names.length - 2} más`;
}
