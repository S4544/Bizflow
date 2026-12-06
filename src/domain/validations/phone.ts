/** Normalize an Indian-style phone number for comparison. Returns digits only (10-digit national number when possible). */
export function normalizePhone(input: string): string {
  let digits = input.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export function isValidPhone(input: string): boolean {
  const n = normalizePhone(input);
  return n.length >= 7 && n.length <= 15;
}
