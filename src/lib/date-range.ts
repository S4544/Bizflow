export type RangeKey = "today" | "7d" | "30d" | "custom";

export interface DateRange {
  key: RangeKey;
  from: Date;
  to: Date; // exclusive upper bound
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export function resolveRange(key: string | undefined, from?: string, to?: string, now: Date = new Date()): DateRange {
  const today = startOfDay(now);
  const tomorrow = new Date(today.getTime() + 86_400_000);
  if (key === "custom" && from && to) {
    const f = new Date(from);
    const t = new Date(to);
    if (!Number.isNaN(f.getTime()) && !Number.isNaN(t.getTime()) && f <= t) {
      return { key: "custom", from: startOfDay(f), to: new Date(startOfDay(t).getTime() + 86_400_000) };
    }
  }
  if (key === "7d") return { key: "7d", from: new Date(today.getTime() - 6 * 86_400_000), to: tomorrow };
  if (key === "30d") return { key: "30d", from: new Date(today.getTime() - 29 * 86_400_000), to: tomorrow };
  return { key: "today", from: today, to: tomorrow };
}
