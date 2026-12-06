import type { CostCategory, PaymentKind, PaymentMethod, PaymentStatus } from "../models/constants";

/** All money is integer paise. No floating-point arithmetic. */

export interface PaymentLike {
  amountPaise: number;
  kind: PaymentKind | string;
  method: PaymentMethod | string;
  status: PaymentStatus | string;
}

export interface CostLike {
  category: CostCategory | string;
  amountPaise: number;
}

/** Convert whole rupees plus paise string input (e.g. "1500.50") to integer paise. Returns null if invalid. */
export function rupeesToPaise(input: string | number): number | null {
  const text = String(input).trim().replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const [whole, frac = ""] = text.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}

export function paiseToRupees(paise: number): string {
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(paise);
  const whole = Math.floor(abs / 100);
  const frac = String(abs % 100).padStart(2, "0");
  return `${sign}${whole}.${frac}`;
}

/** Format paise as Indian-grouped rupees, e.g. 150000 -> "₹1,500". */
export function formatINR(paise: number): string {
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(paise);
  const whole = String(Math.floor(abs / 100));
  const frac = abs % 100;
  let grouped: string;
  if (whole.length <= 3) grouped = whole;
  else grouped = whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + whole.slice(-3);
  return `${sign}₹${grouped}${frac ? "." + String(frac).padStart(2, "0") : ""}`;
}

const isValid = (p: PaymentLike) => p.status !== "VOIDED";

/** Total collected = sum of valid, non-voided PAYMENT records minus non-voided REFUND records. */
export function totalCollected(payments: PaymentLike[]): number {
  let total = 0;
  for (const p of payments) {
    if (!isValid(p)) continue;
    total += p.kind === "REFUND" ? -p.amountPaise : p.amountPaise;
  }
  return total;
}

/** Outstanding balance = agreed amount - total collected. Negative means overpaid. */
export function outstandingBalance(agreedPaise: number, payments: PaymentLike[]): number {
  return agreedPaise - totalCollected(payments);
}

/** Receivable balance for a single job: 0 if CANCELLED or overpaid. */
export function jobReceivable(
  status: string,
  agreedPaise: number,
  payments: PaymentLike[],
): number {
  if (status === "CANCELLED") return 0;
  return Math.max(0, outstandingBalance(agreedPaise, payments));
}

/** Total receivable across a set of jobs (excludes CANCELLED, clamps each job at 0). */
export function totalReceivable(
  jobs: Array<{ status: string; agreedAmountPaise: number; payments: PaymentLike[] }>,
): number {
  return jobs.reduce((sum, j) => sum + jobReceivable(j.status, j.agreedAmountPaise, j.payments), 0);
}

export function isOverpaid(agreedPaise: number, payments: PaymentLike[]): boolean {
  return outstandingBalance(agreedPaise, payments) < 0;
}

export function totalCosts(costs: CostLike[]): number {
  return costs.reduce((sum, c) => sum + c.amountPaise, 0);
}

/** Estimated profit = agreed amount - recorded job costs. This is NOT revenue or cash collected. */
export function estimatedProfit(agreedPaise: number, costs: CostLike[]): number {
  return agreedPaise - totalCosts(costs);
}

/** Margin in basis points (1% = 100). Null when the agreed amount is zero. */
export function marginBasisPoints(agreedPaise: number, costs: CostLike[]): number | null {
  if (agreedPaise <= 0) return null;
  return Math.round((estimatedProfit(agreedPaise, costs) * 10000) / agreedPaise);
}

export function collectedByMethod(payments: PaymentLike[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of payments) {
    if (!isValid(p)) continue;
    out[p.method] = (out[p.method] ?? 0) + (p.kind === "REFUND" ? -p.amountPaise : p.amountPaise);
  }
  return out;
}
