"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import {
  Send,
  Eye,
  Trophy,
  DollarSign,
  TrendingUp,
  Clock,
  Users,
  AlertCircle,
  BarChart3,
  Target,
  Calendar,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { MetricCard } from "@/components/ui/MetricCard";
import { ChartCard } from "@/components/ui/ChartCard";
import { PipelineFunnel } from "@/components/charts/PipelineFunnel";
import { TrendChart } from "@/components/charts/TrendChart";
import { ServiceChart } from "@/components/charts/ServiceChart";
import { cn, formatCurrency, formatPercent } from "@/lib/utils";

type TimeFrame = "all" | "this_month" | "last_30" | "prev_month" | "custom";

function getDateRange(tf: TimeFrame): { from: string; to: string } | null {
  const now = new Date();
  if (tf === "all") return null;
  if (tf === "this_month") {
    const from = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: from.toISOString().split("T")[0], to: now.toISOString().split("T")[0] };
  }
  if (tf === "last_30") {
    const from = new Date(now.getTime() - 30 * 86400000);
    return { from: from.toISOString().split("T")[0], to: now.toISOString().split("T")[0] };
  }
  if (tf === "prev_month") {
    const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const to = new Date(now.getFullYear(), now.getMonth(), 0);
    return { from: from.toISOString().split("T")[0], to: to.toISOString().split("T")[0] };
  }
  return null;
}

interface DashboardData {
  bidActivity: {
    totalBids: number;
    standardBids: number;
    boostedBids: number;
    totalConnects: number;
    totalConnectCost: number;
  };
  serviceBreakdown: { name: string; count: number }[];
  followUp: {
    clientsMessaged: number;
    pendingFollowUps: number;
    followUpsCompleted: number;
  };
  pipeline: {
    sent: number;
    viewed: number;
    clientMessaged: number;
    interviewed: number;
    hired: number;
    rejected: number;
    noResponse: number;
  };
  winMetrics: {
    winRate: number;
    revenueWon: number;
    avgContract: number;
    avgDaysToHire: number;
    costPerWin: number;
    roi: number;
  };
  competition: {
    avgProposalsWhenBid: number;
    avgTotalProposals24h: number;
    avgOpened24h: number;
    avgShortlisted24h: number;
  };
  resources: {
    connectsRemaining: number;
    stdBidsRemaining: number;
  };
  trend: { week: string; bids: number; hired: number; revenue: number }[];
}

export default function DashboardPage() {
  const { status: sessionStatus } = useSession();
  const [data, setData] = useState<DashboardData | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [timeFrame, setTimeFrame] = useState<TimeFrame>("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const hasData = useRef(false);

  const fetchData = useCallback(() => {
    if (sessionStatus !== "authenticated") return;
    if (hasData.current) setRefreshing(true); else setInitialLoading(true);
    const range = timeFrame === "custom" && customFrom
      ? { from: customFrom, to: customTo || new Date().toISOString().split("T")[0] }
      : getDateRange(timeFrame);
    const params = new URLSearchParams();
    if (range) {
      params.set("dateFrom", range.from);
      params.set("dateTo", range.to);
    }
    fetch(`/api/dashboard?${params}`)
      .then((r) => r.json())
      .then((d) => { if (!d.error) { setData(d); hasData.current = true; } })
      .finally(() => { setInitialLoading(false); setRefreshing(false); });
  }, [sessionStatus, timeFrame, customFrom, customTo]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (initialLoading) {
    return (
      <AppShell>
        <div className="space-y-6">
          <div className="grid grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card p-5 h-28 skeleton" />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="card p-6 h-80 skeleton" />
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  if (!data) return null;

  return (
    <AppShell>
      <div className={cn("transition-opacity duration-200", refreshing ? "opacity-50" : "opacity-100")}>
        {/* Header */}
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">Dashboard</h1>
            <p className="mt-1 text-sm text-gray-500">
              Your Upwork bidding performance at a glance
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-xl bg-gray-100 p-1">
              {([
                { id: "all" as TimeFrame, label: "All Time" },
                { id: "this_month" as TimeFrame, label: "This Month" },
                { id: "last_30" as TimeFrame, label: "Last 30d" },
                { id: "prev_month" as TimeFrame, label: "Prev Month" },
                { id: "custom" as TimeFrame, label: "Custom" },
              ]).map((tf) => (
                <button
                  key={tf.id}
                  onClick={() => setTimeFrame(tf.id)}
                  className={cn(
                    "px-3 py-1.5 text-xs font-medium rounded-lg transition-all",
                    timeFrame === tf.id
                      ? "bg-white text-black shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  )}
                >
                  {tf.label}
                </button>
              ))}
            </div>
            {timeFrame === "custom" && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={customFrom}
                  onChange={(e) => setCustomFrom(e.target.value)}
                  className="rounded-lg border border-gray-200 bg-gray-50 px-2 py-1.5 text-xs outline-none focus:border-black focus:ring-1 focus:ring-black/5"
                />
                <span className="text-xs text-gray-400">to</span>
                <input
                  type="date"
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  className="rounded-lg border border-gray-200 bg-gray-50 px-2 py-1.5 text-xs outline-none focus:border-black focus:ring-1 focus:ring-black/5"
                />
              </div>
            )}
          </div>
        </div>

        {/* Urgent: Pending Follow-ups */}
        {data.followUp.pendingFollowUps > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4"
          >
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <div>
              <p className="text-sm font-semibold text-amber-800">
                {data.followUp.pendingFollowUps} pending follow-up{data.followUp.pendingFollowUps > 1 ? "s" : ""}
              </p>
              <p className="text-xs text-amber-600">
                Don&apos;t let anything sit more than 48 hours
              </p>
            </div>
          </motion.div>
        )}

        {/* Key Metrics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Total Bids"
            value={data.bidActivity.totalBids}
            subtitle={`${data.bidActivity.standardBids} standard · ${data.bidActivity.boostedBids} boosted`}
            icon={Send}
            color="default"
            delay={0}
          />
          <MetricCard
            label="Win Rate"
            value={formatPercent(data.winMetrics.winRate)}
            subtitle={`${data.pipeline.hired} hired of ${data.bidActivity.totalBids}`}
            icon={Trophy}
            color="emerald"
            delay={1}
          />
          <MetricCard
            label="Revenue Won"
            value={formatCurrency(data.winMetrics.revenueWon)}
            subtitle={`Avg ${formatCurrency(data.winMetrics.avgContract)} per contract`}
            icon={DollarSign}
            color="blue"
            delay={2}
          />
          <MetricCard
            label="ROI"
            value={`${data.winMetrics.roi.toFixed(1)}x`}
            subtitle={`${formatCurrency(data.winMetrics.costPerWin)} cost per win`}
            icon={TrendingUp}
            color="purple"
            delay={3}
          />
        </div>

        {/* Secondary Metrics */}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Connects Spent"
            value={data.bidActivity.totalConnects}
            subtitle={`${formatCurrency(data.bidActivity.totalConnectCost)} total cost`}
            icon={Target}
            color="amber"
            delay={4}
          />
          <MetricCard
            label="Avg Days to Hire"
            value={data.winMetrics.avgDaysToHire.toFixed(1)}
            subtitle="From bid to contract"
            icon={Clock}
            color="default"
            delay={5}
          />
          <MetricCard
            label="Clients Messaged"
            value={data.followUp.clientsMessaged}
            subtitle={`${data.followUp.followUpsCompleted} followed up`}
            icon={Users}
            color="blue"
            delay={6}
          />
          <MetricCard
            label="Connects Remaining"
            value={data.resources.connectsRemaining}
            subtitle={`~${data.resources.stdBidsRemaining} standard bids left`}
            icon={BarChart3}
            color="emerald"
            delay={7}
          />
        </div>

        {/* Charts Row */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartCard title="Weekly Trend" subtitle="Bids sent and wins over time" delay={8}>
            <TrendChart data={data.trend} />
          </ChartCard>
          <ChartCard title="Pipeline" subtitle="Current bid status distribution" delay={9}>
            <PipelineFunnel data={data.pipeline} />
          </ChartCard>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartCard title="Service Breakdown" subtitle="Bids by service type" delay={10}>
            <ServiceChart data={data.serviceBreakdown} />
          </ChartCard>
          <ChartCard title="Competition Insights" subtitle="Average proposal metrics" delay={11}>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Proposals at bid", value: data.competition.avgProposalsWhenBid.toFixed(1) },
                { label: "Total (24h)", value: data.competition.avgTotalProposals24h.toFixed(1) },
                { label: "Opened (24h)", value: data.competition.avgOpened24h.toFixed(1) },
                { label: "Shortlisted (24h)", value: data.competition.avgShortlisted24h.toFixed(1) },
              ].map((item, i) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 1.2 + i * 0.1 }}
                  className="rounded-xl bg-gray-50 p-4 text-center"
                >
                  <p className="text-2xl font-semibold text-gray-900">{item.value}</p>
                  <p className="mt-1 text-xs text-gray-500">{item.label}</p>
                </motion.div>
              ))}
            </div>
          </ChartCard>
        </div>
      </div>
    </AppShell>
  );
}
