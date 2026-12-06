export type ClassValue = string | false | null | undefined | ClassValue[];

/** Tiny class-name joiner (avoids an extra dependency). */
export function clsx(...inputs: ClassValue[]): string {
  const out: string[] = [];
  for (const i of inputs) {
    if (!i) continue;
    if (Array.isArray(i)) {
      const nested = clsx(...i);
      if (nested) out.push(nested);
    } else out.push(i);
  }
  return out.join(" ");
}
