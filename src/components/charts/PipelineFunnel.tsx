"use client";

import { motion } from "framer-motion";

interface PipelineData {
  sent: number;
  viewed: number;
  clientMessaged: number;
  interviewed: number;
  hired: number;
  rejected: number;
  noResponse: number;
}

const stages = [
  { key: "sent", label: "Sent", color: "bg-gray-400" },
  { key: "viewed", label: "Viewed", color: "bg-blue-400" },
  { key: "clientMessaged", label: "Messaged", color: "bg-amber-400" },
  { key: "interviewed", label: "Interviewed", color: "bg-purple-400" },
  { key: "hired", label: "Hired", color: "bg-emerald-500" },
  { key: "rejected", label: "Rejected", color: "bg-red-300" },
  { key: "noResponse", label: "No Response", color: "bg-gray-300" },
] as const;

export function PipelineFunnel({ data }: { data: PipelineData }) {
  const max = Math.max(...Object.values(data), 1);

  return (
    <div className="space-y-3">
      {stages.map((stage, i) => {
        const value = data[stage.key as keyof PipelineData];
        const width = Math.max((value / max) * 100, 4);
        return (
          <div key={stage.key} className="flex items-center gap-3">
            <span className="w-24 text-xs font-medium text-gray-500 text-right">
              {stage.label}
            </span>
            <div className="flex-1 h-8 bg-gray-50 rounded-lg overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${width}%` }}
                transition={{ duration: 0.6, delay: i * 0.08, ease: "easeOut" }}
                className={`h-full ${stage.color} rounded-lg flex items-center px-3`}
              >
                <span className="text-xs font-semibold text-white drop-shadow-sm">
                  {value}
                </span>
              </motion.div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
