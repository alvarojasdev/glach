// Look-alike characters (0/O, 1/l/I) are left out: the password is read and typed by a person.
const GROUPS = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnpqrstuvwxyz", "23456789", "#$%&*+-?@"];
const ALL = GROUPS.join("");

function randomIndex(max: number) {
  // Rejection sampling keeps every index equally likely.
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer);
  while (buffer[0] >= limit);
  return buffer[0] % max;
}

const pick = (chars: string) => chars[randomIndex(chars.length)];

/** A random password with at least one uppercase letter, lowercase letter, digit and symbol. */
export function generatePassword(length = 14) {
  const chars = [...GROUPS.map(pick), ...Array.from({ length: length - GROUPS.length }, () => pick(ALL))];
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
