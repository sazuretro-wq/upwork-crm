"use client";

import { motion } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface TrendData {
  week: string;
  bids: number;
  hired: number;
  revenue: number;
}

export function TrendChart({ data }: { data: TrendData[] }) {
  const formatted = data.map((d) => ({
    ...d,
    label: new Date(d.week).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
  }));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, delay: 0.3 }}
      className="h-[280px]"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={formatted} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
          <defs>
            <linearGradient id="bidGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1A1A1A" stopOpacity={0.12} />
              <stop offset="100%" stopColor="#1A1A1A" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="hiredGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity={0.15} />
              <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#F5F5F5" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#999999" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#999999" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "white",
              border: "1px solid #E5E5E5",
              borderRadius: "8px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
              fontSize: "13px",
            }}
          />
          <Area
            type="monotone"
            dataKey="bids"
            stroke="#1A1A1A"
            strokeWidth={2}
            fill="url(#bidGradient)"
            name="Bids Sent"
          />
          <Area
            type="monotone"
            dataKey="hired"
            stroke="#10b981"
            strokeWidth={2}
            fill="url(#hiredGradient)"
            name="Hired"
          />
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  );
}
