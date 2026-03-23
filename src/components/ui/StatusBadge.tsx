"use client";

import { cn, STATUS_COLORS } from "@/lib/utils";

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-medium",
        STATUS_COLORS[status] || "bg-gray-100 text-gray-600"
      )}
    >
      {status}
    </span>
  );
}
