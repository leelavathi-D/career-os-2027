import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const formatINR = (n: number) => inr.format(n);
/** Format an LPA figure (e.g. 12) as ₹12 LPA. */
export const formatLPA = (n: number | null | undefined) =>
  n == null ? "—" : `₹${Number.isInteger(n) ? n : n.toFixed(1)} LPA`;
export const formatCTC = (lpa: number) => formatINR(lpa * 100000);

export const pct = (a: number, b: number) => (b <= 0 ? 0 : Math.min(100, Math.round((a / b) * 100)));
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
