import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export const STATUS_OPTIONS = [
  "Sent",
  "Viewed",
  "Client Messaged",
  "Interviewed",
  "Hired",
  "Rejected",
  "No Response",
  "Withdrawn",
] as const;

export const SERVICE_TYPES = [
  "Design Only",
  "Dev Only",
  "Full Build",
  "Redesign",
  "Consultation",
] as const;

export const BID_TYPES = ["Standard", "Boosted"] as const;

export const STATUS_COLORS: Record<string, string> = {
  Sent: "bg-gray-100 text-gray-600",
  Viewed: "bg-blue-50 text-blue-700",
  "Client Messaged": "bg-amber-50 text-amber-700",
  Interviewed: "bg-purple-50 text-purple-700",
  Hired: "bg-emerald-50 text-emerald-700",
  Rejected: "bg-red-50 text-red-600",
  "No Response": "bg-gray-100 text-gray-400",
  Withdrawn: "bg-gray-100 text-gray-400",
};
