"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Search,
  List,
  ExternalLink,
  MoreHorizontal,
  Pencil,
  Trash2,
  X,
  ChevronRight,
  Clock,
  Bell,
  Mail,
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileText,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  cn,
  formatCurrency,
  formatDate,
  STATUS_OPTIONS,
  SERVICE_TYPES,
  BID_TYPES,
} from "@/lib/utils";

interface Bid {
  id: string;
  dateSent: string;
  jobTitle: string;
  jobUrl: string | null;
  clientName: string | null;
  clientCountry: string | null;
  serviceType: string;
  clientBudget: number | null;
  myBid: number | null;
  jobType: string;
  bidType: string;
  connectsUsed: number | null;
  connectCost: number | null;
  proposalsWhenBid: number | null;
  totalProposals24h: number | null;
  unopened24h: number | null;
  opened24h: number | null;
  shortlisted24h: number | null;
  messaged24h: number | null;
  status: string;
  clientMessaged: boolean;
  messageDate: string | null;
  followUpNeeded: boolean;
  followUpDone: boolean;
  followUpDate: string | null;
  hiredDate: string | null;
  finalContract: number | null;
  daysToHire: number | null;
  coverLetter: string | null;
  screeningAnswers: string | null;
  notes: string | null;
  daysSinceMessage?: number;
}

interface Reminders {
  needs24hInsights: Bid[];
  pendingFollowUps: (Bid & { daysSinceMessage: number })[];
}

interface ScreeningQA {
  q: string;
  a: string;
}

type Tab = "all" | "reminders" | "followups";
type DetailTab = "overview" | "competition" | "proposal" | "followup";
type FormMode = "full" | "insights";

const defaultForm = {
  dateSent: new Date().toISOString().split("T")[0],
  jobTitle: "",
  jobUrl: "",
  clientName: "",
  clientCountry: "",
  serviceType: "Full Build",
  clientBudget: "",
  myBid: "",
  jobType: "Fixed",
  bidType: "Standard",
  connectsUsed: "25",
  proposalsWhenBid: "",
  totalProposals24h: "",
  unopened24h: "",
  opened24h: "",
  shortlisted24h: "",
  messaged24h: "",
  status: "Sent",
  clientMessaged: false,
  messageDate: "",
  followUpDone: false,
  followUpDate: "",
  hiredDate: "",
  finalContract: "",
  coverLetter: "",
  screeningAnswers: "",
  notes: "",
};

function daysBetween(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
}

function parseScreeningQA(raw: string | null): ScreeningQA[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch { /* not JSON, parse as text */ }
  // Legacy: parse "Q: ... A: ..." format
  const pairs: ScreeningQA[] = [];
  const parts = raw.split(/(?=Q:)/i);
  for (const part of parts) {
    const match = part.match(/Q:\s*(.*?)\s*A:\s*(.*)/is);
    if (match) pairs.push({ q: match[1].trim(), a: match[2].trim() });
    else if (part.trim()) pairs.push({ q: "", a: part.trim() });
  }
  return pairs.length > 0 ? pairs : [{ q: "", a: raw }];
}

function serializeScreeningQA(items: ScreeningQA[]): string {
  return JSON.stringify(items.filter(i => i.q || i.a));
}

function DetailRow({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">{label}</p>
      <p className="mt-0.5 text-sm text-gray-800">{value || "—"}</p>
    </div>
  );
}

export default function BidsPage() {
  const { status: sessionStatus } = useSession();
  const [bids, setBids] = useState<Bid[]>([]);
  const [reminders, setReminders] = useState<Reminders | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState<FormMode>("full");
  const [editingBid, setEditingBid] = useState<Bid | null>(null);
  const [formData, setFormData] = useState(defaultForm);
  const [screeningItems, setScreeningItems] = useState<ScreeningQA[]>([{ q: "", a: "" }]);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>("overview");

  const fetchBids = useCallback(() => {
    if (sessionStatus !== "authenticated") return;
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (serviceFilter) params.set("serviceType", serviceFilter);
    fetch(`/api/bids?${params}`)
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d)) setBids(d); })
      .finally(() => setLoading(false));
  }, [statusFilter, serviceFilter, sessionStatus]);

  const fetchReminders = useCallback(() => {
    if (sessionStatus !== "authenticated") return;
    fetch("/api/reminders")
      .then((r) => r.json())
      .then((d) => { if (!d.error) setReminders(d); });
  }, [sessionStatus]);

  useEffect(() => { fetchBids(); fetchReminders(); }, [fetchBids, fetchReminders]);

  const filteredBids = bids.filter(
    (b) =>
      b.jobTitle.toLowerCase().includes(search.toLowerCase()) ||
      b.clientName?.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setEditingBid(null);
    setFormData(defaultForm);
    setScreeningItems([{ q: "", a: "" }]);
    setFormMode("full");
    setShowForm(true);
  };

  const openEdit = (bid: Bid, mode: FormMode = "full") => {
    setEditingBid(bid);
    setFormData({
      dateSent: bid.dateSent.split("T")[0],
      jobTitle: bid.jobTitle,
      jobUrl: bid.jobUrl || "",
      clientName: bid.clientName || "",
      clientCountry: bid.clientCountry || "",
      serviceType: bid.serviceType,
      clientBudget: bid.clientBudget?.toString() || "",
      myBid: bid.myBid?.toString() || "",
      jobType: bid.jobType || "Fixed",
      bidType: bid.bidType,
      connectsUsed: bid.connectsUsed?.toString() || "25",
      proposalsWhenBid: bid.proposalsWhenBid?.toString() || "",
      totalProposals24h: bid.totalProposals24h?.toString() || "",
      unopened24h: bid.unopened24h?.toString() || "",
      opened24h: bid.opened24h?.toString() || "",
      shortlisted24h: bid.shortlisted24h?.toString() || "",
      messaged24h: bid.messaged24h?.toString() || "",
      status: bid.status,
      clientMessaged: bid.clientMessaged,
      messageDate: bid.messageDate?.split("T")[0] || "",
      followUpDone: bid.followUpDone,
      followUpDate: bid.followUpDate?.split("T")[0] || "",
      hiredDate: bid.hiredDate?.split("T")[0] || "",
      finalContract: bid.finalContract?.toString() || "",
      coverLetter: bid.coverLetter || "",
      screeningAnswers: bid.screeningAnswers || "",
      notes: bid.notes || "",
    });
    const parsed = parseScreeningQA(bid.screeningAnswers);
    setScreeningItems(parsed.length > 0 ? parsed : [{ q: "", a: "" }]);
    setFormMode(mode);
    setShowForm(true);
    setActiveMenu(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const connectsUsed = parseInt(formData.connectsUsed) || 25;
    const hiredDate = formData.hiredDate ? new Date(formData.hiredDate).toISOString() : null;
    const dateSent = new Date(formData.dateSent).toISOString();

    const payload = {
      dateSent,
      jobTitle: formData.jobTitle,
      jobUrl: formData.jobUrl || null,
      clientName: formData.clientName || null,
      clientCountry: formData.clientCountry || null,
      serviceType: formData.serviceType,
      clientBudget: formData.clientBudget ? parseFloat(formData.clientBudget) : null,
      myBid: formData.myBid ? parseFloat(formData.myBid) : null,
      jobType: formData.jobType,
      bidType: formData.bidType,
      connectsUsed,
      connectCost: +(connectsUsed * 0.15).toFixed(2),
      proposalsWhenBid: formData.proposalsWhenBid ? parseInt(formData.proposalsWhenBid) : null,
      totalProposals24h: formData.totalProposals24h ? parseInt(formData.totalProposals24h) : null,
      unopened24h: formData.unopened24h ? parseInt(formData.unopened24h) : null,
      opened24h: formData.opened24h ? parseInt(formData.opened24h) : null,
      shortlisted24h: formData.shortlisted24h ? parseInt(formData.shortlisted24h) : null,
      messaged24h: formData.messaged24h ? parseInt(formData.messaged24h) : null,
      status: formData.status,
      clientMessaged: formData.clientMessaged,
      messageDate: formData.messageDate ? new Date(formData.messageDate).toISOString() : null,
      followUpNeeded: formData.clientMessaged && !formData.followUpDone,
      followUpDone: formData.followUpDone,
      followUpDate: formData.followUpDate ? new Date(formData.followUpDate).toISOString() : null,
      hiredDate,
      finalContract: formData.finalContract ? parseFloat(formData.finalContract) : null,
      daysToHire: hiredDate ? daysBetween(formData.dateSent, formData.hiredDate) : null,
      coverLetter: formData.coverLetter || null,
      screeningAnswers: serializeScreeningQA(screeningItems) || null,
      notes: formData.notes || null,
    };

    if (editingBid) {
      await fetch(`/api/bids/${editingBid.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      await fetch("/api/bids", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }

    setSaving(false);
    setShowForm(false);
    fetchBids();
    fetchReminders();
  };

  const deleteBid = async (id: string) => {
    if (!confirm("Delete this bid?")) return;
    await fetch(`/api/bids/${id}`, { method: "DELETE" });
    setActiveMenu(null);
    fetchBids();
    fetchReminders();
  };

  const quickFollowUp = async (bid: Bid) => {
    await fetch(`/api/bids/${bid.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        followUpDone: true,
        followUpNeeded: false,
        followUpDate: new Date().toISOString(),
      }),
    });
    fetchBids();
    fetchReminders();
  };

  const quickStatusUpdate = async (bid: Bid, updates: Partial<Bid>) => {
    await fetch(`/api/bids/${bid.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    fetchBids();
    fetchReminders();
  };

  return (
    <AppShell>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-black tracking-tight">Bid Tracker</h1>
            <p className="mt-1 text-sm text-gray-500">
              {bids.length} total · {bids.filter((b) => b.status === "Hired").length} hired · {bids.filter((b) => b.status === "Sent" || b.status === "Viewed").length} active
            </p>
          </div>
          <button onClick={openAdd} className="btn-primary">
            <Plus className="h-4 w-4" />
            New Bid
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-5 flex items-center gap-1 rounded-xl bg-gray-100 p-1 w-fit">
          {[
            { id: "all" as Tab, label: "All Bids", icon: List },
            { id: "reminders" as Tab, label: "24h Insights", icon: Clock, count: reminders?.needs24hInsights.length },
            { id: "followups" as Tab, label: "Follow-ups", icon: Mail, count: reminders?.pendingFollowUps.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "relative flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all",
                activeTab === tab.id
                  ? "bg-white text-black shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              )}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={cn(
                  "ml-1 flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-xs font-semibold",
                  activeTab === tab.id ? "bg-amber-100 text-amber-700" : "bg-gray-200 text-gray-600"
                )}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ===== 24h Insights Tab ===== */}
        {activeTab === "reminders" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="rounded-xl border border-blue-100 bg-blue-50/50 px-5 py-4 mb-4">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="h-4 w-4 text-blue-600" />
                <p className="text-sm font-semibold text-blue-800">24-Hour Insights Check</p>
              </div>
              <p className="text-xs text-blue-600">
                Check each job&apos;s Insights tab on Upwork and fill in: Total Proposals, Unopened, Opened, Shortlisted, Messaged.
              </p>
            </div>
            {reminders?.needs24hInsights.length === 0 ? (
              <div className="card">
                <EmptyState icon={CheckCircle2} title="All caught up!" description="No bids are waiting for 24h insight data." />
              </div>
            ) : (
              <div className="space-y-2">
                {reminders?.needs24hInsights.map((bid) => {
                  const hoursSince = Math.floor((Date.now() - new Date(bid.dateSent).getTime()) / 3600000);
                  return (
                    <motion.div
                      key={bid.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="card-hover flex items-center gap-4 px-5 py-4 cursor-pointer"
                      onClick={() => openEdit(bid, "insights")}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                        <Eye className="h-5 w-5 text-blue-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{bid.jobTitle}</p>
                        <p className="text-xs text-gray-500">
                          Sent {formatDate(bid.dateSent)} · {hoursSince}h ago
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-gray-400">Proposals at bid</p>
                        <p className="text-sm font-semibold text-gray-700">{bid.proposalsWhenBid ?? "—"}</p>
                      </div>
                      <button className="btn-secondary text-xs py-1.5 px-3">Fill Insights</button>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* ===== Follow-ups Tab ===== */}
        {activeTab === "followups" && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="rounded-xl border border-amber-100 bg-amber-50/50 px-5 py-4 mb-4">
              <div className="flex items-center gap-2 mb-1">
                <Mail className="h-4 w-4 text-amber-600" />
                <p className="text-sm font-semibold text-amber-800">Pending Follow-ups</p>
              </div>
              <p className="text-xs text-amber-600">
                Clients who messaged you but haven&apos;t heard back. Don&apos;t let anything sit more than 48 hours.
              </p>
            </div>
            {reminders?.pendingFollowUps.length === 0 ? (
              <div className="card">
                <EmptyState icon={CheckCircle2} title="No pending follow-ups" description="You're all caught up on client responses." />
              </div>
            ) : (
              <div className="space-y-2">
                {reminders?.pendingFollowUps.map((bid) => {
                  const isUrgent = bid.daysSinceMessage >= 2;
                  const isWarning = bid.daysSinceMessage >= 1;
                  return (
                    <motion.div
                      key={bid.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={cn(
                        "card-hover flex items-center gap-4 px-5 py-4",
                        isUrgent && "border-red-200 bg-red-50/30",
                        isWarning && !isUrgent && "border-amber-200 bg-amber-50/30"
                      )}
                    >
                      <div className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                        isUrgent ? "bg-red-100" : "bg-amber-100"
                      )}>
                        {isUrgent ? <AlertTriangle className="h-5 w-5 text-red-500" /> : <Mail className="h-5 w-5 text-amber-500" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{bid.jobTitle}</p>
                        <p className="text-xs text-gray-500">
                          {bid.clientName}{bid.messageDate && ` · Messaged ${formatDate(bid.messageDate)}`}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={cn("text-lg font-bold", isUrgent ? "text-red-600" : "text-amber-600")}>
                          {bid.daysSinceMessage}d
                        </p>
                        <p className="text-[10px] text-gray-400 uppercase tracking-wide">ago</p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button onClick={() => openEdit(bid)} className="btn-secondary text-xs py-1.5 px-3">
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button onClick={() => quickFollowUp(bid)} className="btn-primary text-xs py-1.5 px-3">
                          <CheckCircle2 className="h-3 w-3" /> Done
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* ===== All Bids Tab ===== */}
        {activeTab === "all" && (
          <>
            {/* Reminder banners */}
            {((reminders?.needs24hInsights.length || 0) > 0 || (reminders?.pendingFollowUps.length || 0) > 0) && (
              <div className="mb-4 flex flex-wrap gap-3">
                {(reminders?.needs24hInsights.length || 0) > 0 && (
                  <button onClick={() => setActiveTab("reminders")} className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm transition-colors hover:bg-blue-100">
                    <Clock className="h-4 w-4 text-blue-600" />
                    <span className="font-medium text-blue-800">{reminders?.needs24hInsights.length} need 24h insights</span>
                  </button>
                )}
                {(reminders?.pendingFollowUps.length || 0) > 0 && (
                  <button onClick={() => setActiveTab("followups")} className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm transition-colors hover:bg-amber-100">
                    <Bell className="h-4 w-4 text-amber-600" />
                    <span className="font-medium text-amber-800">{reminders?.pendingFollowUps.length} pending follow-ups</span>
                  </button>
                )}
              </div>
            )}

            {/* Filters */}
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div className="relative flex-1 max-w-xs">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input type="text" placeholder="Search jobs or clients..." value={search} onChange={(e) => setSearch(e.target.value)} className="input-field pl-10" />
              </div>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field" style={{ width: "auto", minWidth: 140 }}>
                <option value="">All Statuses</option>
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)} className="input-field" style={{ width: "auto", minWidth: 140 }}>
                <option value="">All Services</option>
                {SERVICE_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Table */}
            {loading ? (
              <div className="card">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="flex gap-4 border-b border-gray-50 px-5 py-4">
                    <div className="h-4 w-24 skeleton rounded" />
                    <div className="h-4 w-48 skeleton rounded" />
                    <div className="h-4 w-20 skeleton rounded" />
                  </div>
                ))}
              </div>
            ) : filteredBids.length === 0 ? (
              <div className="card">
                <EmptyState
                  icon={List}
                  title="No bids yet"
                  description="Start tracking your Upwork proposals to see analytics and improve your win rate."
                  action={<button onClick={openAdd} className="btn-primary"><Plus className="h-4 w-4" /> Add Your First Bid</button>}
                />
              </div>
            ) : (
              <div className="card overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-100/80">
                      <th className="w-8 px-4 py-3"></th>
                      <th className="px-4 py-3 text-left text-[11px] font-medium text-gray-500 uppercase tracking-wider">Date</th>
                      <th className="px-4 py-3 text-left text-[11px] font-medium text-gray-500 uppercase tracking-wider">Job</th>
                      <th className="px-4 py-3 text-left text-[11px] font-medium text-gray-500 uppercase tracking-wider">Client</th>
                      <th className="px-4 py-3 text-left text-[11px] font-medium text-gray-500 uppercase tracking-wider">Service</th>
                      <th className="px-4 py-3 text-right text-[11px] font-medium text-gray-500 uppercase tracking-wider">My Bid</th>
                      <th className="px-4 py-3 text-left text-[11px] font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-4 py-3 w-10"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBids.map((bid) => {
                      const isExpanded = expandedRow === bid.id;
                      const needs24h = !bid.totalProposals24h && (Date.now() - new Date(bid.dateSent).getTime()) > 86400000 && !["Hired", "Rejected", "No Response", "Withdrawn"].includes(bid.status);
                      const needsFollowUp = bid.clientMessaged && !bid.followUpDone;
                      const computedDaysToHire = bid.hiredDate ? daysBetween(bid.dateSent, bid.hiredDate) : null;
                      const computedConnectCost = bid.connectsUsed ? +(bid.connectsUsed * 0.15).toFixed(2) : null;
                      const computedDaysSinceMsg = bid.messageDate ? Math.floor((Date.now() - new Date(bid.messageDate).getTime()) / 86400000) : null;

                      return (
                        <React.Fragment key={bid.id}>
                          <tr
                            className={cn(
                              "border-b border-gray-100 transition-colors cursor-pointer",
                              isExpanded ? "bg-white border-l-2 border-l-black" : "bg-[#fafafa] hover:bg-[#f0f0f0]",
                              needs24h && !isExpanded && "!bg-[#eef4ff]",
                              needsFollowUp && !isExpanded && "!bg-[#fef9ee]"
                            )}
                            onClick={() => { setExpandedRow(isExpanded ? null : bid.id); setDetailTab("overview"); }}
                          >
                            <td className="px-4 py-3.5">
                              <ChevronRight className={cn("h-4 w-4 text-gray-400 transition-transform", isExpanded && "rotate-90")} />
                            </td>
                            <td className="px-4 py-3.5 text-gray-600 whitespace-nowrap text-xs">{formatDate(bid.dateSent)}</td>
                            <td className="px-4 py-3.5 max-w-[220px]">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-gray-900 truncate">{bid.jobTitle}</span>
                                {needs24h && <span className="shrink-0 flex h-2 w-2 rounded-full bg-blue-400" title="Needs 24h insights" />}
                                {needsFollowUp && <span className="shrink-0 flex h-2 w-2 rounded-full bg-amber-400 animate-pulse" title="Needs follow-up" />}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="text-gray-800">{bid.clientName || "—"}</span>
                              {bid.clientCountry && <span className="text-gray-400 text-xs ml-1.5">{bid.clientCountry}</span>}
                            </td>
                            <td className="px-4 py-3.5 text-gray-600 whitespace-nowrap">{bid.serviceType}</td>
                            <td className="px-4 py-3.5 text-right">
                              <span className="font-semibold text-black">{bid.myBid ? formatCurrency(bid.myBid) : "—"}</span>
                              {bid.jobType === "Hourly" && <span className="text-[10px] text-gray-400">/hr</span>}
                              {bid.bidType === "Boosted" && <span className="ml-1.5 text-[10px] font-medium text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded">B</span>}
                            </td>
                            <td className="px-4 py-3.5"><StatusBadge status={bid.status} /></td>
                            <td className="px-4 py-3.5 relative" onClick={(e) => e.stopPropagation()}>
                              <button onClick={() => setActiveMenu(activeMenu === bid.id ? null : bid.id)} className="rounded-lg p-1.5 hover:bg-gray-100 transition-colors">
                                <MoreHorizontal className="h-4 w-4 text-gray-400" />
                              </button>
                              <AnimatePresence>
                                {activeMenu === bid.id && (
                                  <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="absolute right-0 top-full z-20 mt-1 w-44 rounded-xl border border-gray-100 bg-white p-1.5 shadow-lg">
                                    <button onClick={() => openEdit(bid)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
                                      <Pencil className="h-3.5 w-3.5" /> Edit
                                    </button>
                                    {needsFollowUp && (
                                      <button onClick={() => { quickFollowUp(bid); setActiveMenu(null); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-emerald-700 hover:bg-emerald-50">
                                        <CheckCircle2 className="h-3.5 w-3.5" /> Mark Followed Up
                                      </button>
                                    )}
                                    <button onClick={() => deleteBid(bid.id)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">
                                      <Trash2 className="h-3.5 w-3.5" /> Delete
                                    </button>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </td>
                          </tr>

                          {/* Expandable detail row — TABBED */}
                          {isExpanded && (
                            <tr className="border-b border-gray-200 bg-white border-l-2 border-l-black">
                              <td colSpan={8} className="px-6 py-4">
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                  {/* Detail tabs */}
                                  <div className="flex items-center gap-1 mb-4 border-b border-gray-200">
                                    {([
                                      { id: "overview" as DetailTab, label: "Overview" },
                                      { id: "competition" as DetailTab, label: "24h Insights", dot: needs24h },
                                      { id: "proposal" as DetailTab, label: "Proposal", show: !!(bid.coverLetter || bid.screeningAnswers) },
                                      { id: "followup" as DetailTab, label: "Follow-up", dot: needsFollowUp },
                                    ] as const).filter(t => t.show !== false).map((t) => (
                                      <button
                                        key={t.id}
                                        onClick={(e) => { e.stopPropagation(); setDetailTab(t.id); }}
                                        className={cn(
                                          "px-3 py-2 text-xs font-medium transition-colors border-b-2 -mb-px flex items-center gap-1.5",
                                          detailTab === t.id
                                            ? "border-black text-black"
                                            : "border-transparent text-gray-400 hover:text-gray-600"
                                        )}
                                      >
                                        {t.label}
                                        {t.dot && <span className={cn("h-1.5 w-1.5 rounded-full", t.id === "competition" ? "bg-blue-400" : "bg-amber-400")} />}
                                      </button>
                                    ))}
                                  </div>

                                  {/* Overview tab — with inline quick actions */}
                                  {detailTab === "overview" && (
                                    <div className="space-y-4">
                                      <div className="grid grid-cols-6 gap-6">
                                        <DetailRow label={`Client Budget${bid.jobType === "Hourly" ? " ($/hr)" : ""}`} value={bid.clientBudget ? formatCurrency(bid.clientBudget) : null} />
                                        <DetailRow label={`My Bid${bid.jobType === "Hourly" ? " ($/hr)" : ""}`} value={bid.myBid ? formatCurrency(bid.myBid) : null} />
                                        <DetailRow label="Bid Type" value={bid.bidType} />
                                        <DetailRow label="Connects" value={bid.connectsUsed} />
                                        <DetailRow label="Connect Cost" value={computedConnectCost ? `$${computedConnectCost}` : null} />
                                        <DetailRow label="Proposals at Bid" value={bid.proposalsWhenBid} />
                                      </div>
                                      {(bid.hiredDate || bid.finalContract) && (
                                        <div className="grid grid-cols-6 gap-6 pt-3 border-t border-gray-200">
                                          <DetailRow label="Hired Date" value={bid.hiredDate ? formatDate(bid.hiredDate) : null} />
                                          <DetailRow label="Contract" value={bid.finalContract ? formatCurrency(bid.finalContract) : null} />
                                          {computedDaysToHire !== null && (
                                            <DetailRow label="Days to Hire" value={<span className="font-semibold">{computedDaysToHire}d</span>} />
                                          )}
                                        </div>
                                      )}

                                      {/* Quick actions bar */}
                                      <div className="pt-3 border-t border-gray-200 flex items-center gap-3 flex-wrap" onClick={(e) => e.stopPropagation()}>
                                        {/* Status select */}
                                        <div className="flex items-center gap-2">
                                          <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">Status</span>
                                          <select
                                            value={bid.status}
                                            onChange={(e) => quickStatusUpdate(bid, { status: e.target.value })}
                                            className="input-field text-xs py-1.5"
                                            style={{ width: "auto", minWidth: 130 }}
                                          >
                                            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                                          </select>
                                        </div>

                                        <div className="w-px h-6 bg-gray-200" />

                                        {/* Client Messaged toggle */}
                                        <label className="flex items-center gap-2 cursor-pointer">
                                          <input
                                            type="checkbox"
                                            checked={bid.clientMessaged}
                                            onChange={(e) => quickStatusUpdate(bid, {
                                              clientMessaged: e.target.checked,
                                              messageDate: e.target.checked ? new Date().toISOString() : null,
                                              followUpNeeded: e.target.checked,
                                            })}
                                            className="h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                                          />
                                          <span className="text-xs font-medium text-gray-600">Client Messaged</span>
                                        </label>

                                        {/* Follow-up Done toggle */}
                                        {bid.clientMessaged && (
                                          <>
                                            <label className="flex items-center gap-2 cursor-pointer">
                                              <input
                                                type="checkbox"
                                                checked={bid.followUpDone}
                                                onChange={(e) => quickStatusUpdate(bid, {
                                                  followUpDone: e.target.checked,
                                                  followUpNeeded: !e.target.checked,
                                                  followUpDate: e.target.checked ? new Date().toISOString() : null,
                                                })}
                                                className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                                              />
                                              <span className="text-xs font-medium text-gray-600">Followed Up</span>
                                            </label>
                                            {computedDaysSinceMsg !== null && (
                                              <span className={cn(
                                                "text-xs font-medium px-2 py-0.5 rounded-full",
                                                computedDaysSinceMsg >= 2 ? "bg-red-100 text-red-700" : computedDaysSinceMsg >= 1 ? "bg-amber-100 text-amber-700" : "bg-gray-100 text-gray-600"
                                              )}>
                                                {computedDaysSinceMsg}d since msg
                                              </span>
                                            )}
                                          </>
                                        )}

                                        <div className="ml-auto flex items-center gap-2">
                                          {bid.jobUrl && (
                                            <a href={bid.jobUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700" onClick={(e) => e.stopPropagation()}>
                                              View on Upwork <ExternalLink className="h-3 w-3" />
                                            </a>
                                          )}
                                          <button onClick={(e) => { e.stopPropagation(); openEdit(bid); }} className="btn-ghost text-xs py-1 px-2">
                                            <Pencil className="h-3 w-3" /> Edit
                                          </button>
                                        </div>
                                      </div>

                                      {bid.notes && (
                                        <div className="pt-3 border-t border-gray-200">
                                          <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">Notes</p>
                                          <p className="mt-0.5 text-sm text-gray-600">{bid.notes}</p>
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {/* 24h Insights tab */}
                                  {detailTab === "competition" && (
                                    <div>
                                      {needs24h && (
                                        <div className="flex items-center gap-2 mb-3">
                                          <span className="text-xs text-blue-600 font-medium">Missing 24h data</span>
                                          <button onClick={(e) => { e.stopPropagation(); openEdit(bid, "insights"); }} className="text-xs font-medium text-blue-600 hover:text-blue-700 underline">
                                            Fill now
                                          </button>
                                        </div>
                                      )}
                                      <div className="grid grid-cols-5 gap-4">
                                        {[
                                          { label: "Total", value: bid.totalProposals24h },
                                          { label: "Unopened", value: bid.unopened24h },
                                          { label: "Opened", value: bid.opened24h },
                                          { label: "Shortlisted", value: bid.shortlisted24h },
                                          { label: "Messaged", value: bid.messaged24h },
                                        ].map((item) => (
                                          <div key={item.label} className={cn("rounded-lg p-3 text-center border", needs24h && item.value == null ? "bg-blue-50 border-blue-100" : "bg-white border-gray-100")}>
                                            <p className="text-lg font-semibold text-gray-800">{item.value ?? (needs24h ? "?" : "—")}</p>
                                            <p className="text-[10px] text-gray-400 mt-0.5">{item.label}</p>
                                          </div>
                                        ))}
                                      </div>
                                      <p className="mt-3 text-[11px] text-gray-400">Proposals when you bid: {bid.proposalsWhenBid ?? "—"}</p>
                                    </div>
                                  )}

                                  {/* Proposal tab */}
                                  {detailTab === "proposal" && (
                                    <div className="space-y-4">
                                      {bid.coverLetter && (
                                        <div>
                                          <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Cover Letter</p>
                                          <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed bg-white rounded-lg border border-gray-100 p-4">{bid.coverLetter}</p>
                                        </div>
                                      )}
                                      {bid.screeningAnswers && (
                                        <div>
                                          <p className="text-[11px] font-medium text-gray-400 uppercase tracking-wider mb-1">Screening Questions</p>
                                          <div className="space-y-2">
                                            {parseScreeningQA(bid.screeningAnswers).map((qa, i) => (
                                              <div key={i} className="bg-white rounded-lg border border-gray-100 p-4">
                                                {qa.q && <p className="text-xs font-medium text-gray-500 mb-1">Q: {qa.q}</p>}
                                                <p className="text-sm text-gray-700 whitespace-pre-wrap">{qa.a}</p>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}

                                  {/* Follow-up tab */}
                                  {detailTab === "followup" && (
                                    <div className="grid grid-cols-5 gap-6">
                                      <DetailRow label="Client Messaged" value={
                                        bid.clientMessaged ? <span className="text-emerald-600 font-medium">Yes</span> : <span className="text-gray-400">No</span>
                                      } />
                                      <DetailRow label="Message Date" value={bid.messageDate ? formatDate(bid.messageDate) : null} />
                                      <DetailRow label="Days Since Msg" value={
                                        computedDaysSinceMsg !== null ? (
                                          <span className={cn(computedDaysSinceMsg >= 2 ? "text-red-600 font-semibold" : computedDaysSinceMsg >= 1 ? "text-amber-600 font-medium" : "")}>
                                            {computedDaysSinceMsg}d
                                          </span>
                                        ) : null
                                      } />
                                      <DetailRow label="Follow-up" value={
                                        bid.followUpDone ? <span className="text-emerald-600 font-medium">Done {bid.followUpDate ? formatDate(bid.followUpDate) : ""}</span>
                                          : needsFollowUp ? <span className="text-amber-600 font-medium">Pending</span>
                                          : null
                                      } />
                                      {needsFollowUp && (
                                        <div className="flex items-end">
                                          <button onClick={(e) => { e.stopPropagation(); quickFollowUp(bid); }} className="btn-primary text-xs py-1.5 px-3">
                                            <CheckCircle2 className="h-3 w-3" /> Mark Done
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </motion.div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* ===== Add/Edit Modal (centered) ===== */}
        <AnimatePresence>
          {showForm && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={() => setShowForm(false)} />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="fixed inset-0 z-50 flex items-center justify-center p-4"
              >
                <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl" onClick={(e) => e.stopPropagation()}>
                  <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white/95 backdrop-blur-xl px-6 py-4 rounded-t-2xl">
                    <div>
                      <h2 className="text-lg font-semibold text-black">
                        {formMode === "insights" ? "Fill 24h Insights" : editingBid ? "Edit Bid" : "New Bid"}
                      </h2>
                      {formMode === "insights" && editingBid && (
                        <p className="text-xs text-gray-500 mt-0.5">{editingBid.jobTitle}</p>
                      )}
                    </div>
                    <button onClick={() => setShowForm(false)} className="rounded-lg p-2 hover:bg-gray-100"><X className="h-5 w-5 text-gray-400" /></button>
                  </div>
                  <form onSubmit={handleSubmit} className="p-6 space-y-6">

                    {/* Insights-first mode: 24h section at top, rest greyed out */}
                    {formMode === "insights" && (
                      <>
                        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-5">
                          <h3 className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" /> 24-Hour Insights
                          </h3>
                          <p className="text-[11px] text-blue-500 mb-4">Fill from Upwork&apos;s Insights tab for this job</p>
                          <div className="grid grid-cols-5 gap-3">
                            {[
                              { key: "totalProposals24h", label: "Total" },
                              { key: "unopened24h", label: "Unopened" },
                              { key: "opened24h", label: "Opened" },
                              { key: "shortlisted24h", label: "Shortlisted" },
                              { key: "messaged24h", label: "Messaged" },
                            ].map((f) => (
                              <div key={f.key}>
                                <label className="block text-[10px] font-medium text-blue-600 mb-1">{f.label}</label>
                                <input type="number" value={(formData as Record<string, string>)[f.key]} onChange={(e) => setFormData({ ...formData, [f.key]: e.target.value })} className="input-field text-center text-lg font-semibold" placeholder="—" autoFocus={f.key === "totalProposals24h"} />
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="opacity-40 pointer-events-none space-y-4">
                          <div className="grid grid-cols-6 gap-4 text-xs">
                            <DetailRow label="Date Sent" value={formatDate(formData.dateSent)} />
                            <DetailRow label="Service" value={formData.serviceType} />
                            <DetailRow label="My Bid" value={formData.myBid ? `$${formData.myBid}` : "—"} />
                            <DetailRow label="Status" value={formData.status} />
                            <DetailRow label="Bid Type" value={formData.bidType} />
                            <DetailRow label="Connects" value={formData.connectsUsed} />
                          </div>
                        </div>
                      </>
                    )}

                    {/* Full form mode */}
                    {formMode === "full" && (
                      <>
                        {/* Bid Details */}
                        <div>
                          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Bid Details</h3>
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">Date Sent</label>
                                <input type="date" value={formData.dateSent} onChange={(e) => setFormData({ ...formData, dateSent: e.target.value })} className="input-field" required />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">Status</label>
                                <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className="input-field">
                                  {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                                </select>
                              </div>
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1.5">Job Title</label>
                              <input type="text" value={formData.jobTitle} onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })} className="input-field" placeholder="e.g. Full Build — E-commerce Site" required />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1.5">Job URL</label>
                              <input type="url" value={formData.jobUrl} onChange={(e) => setFormData({ ...formData, jobUrl: e.target.value })} className="input-field" placeholder="https://www.upwork.com/jobs/..." />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">Client Name</label>
                                <input type="text" value={formData.clientName} onChange={(e) => setFormData({ ...formData, clientName: e.target.value })} className="input-field" />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">Country</label>
                                <input type="text" value={formData.clientCountry} onChange={(e) => setFormData({ ...formData, clientCountry: e.target.value })} className="input-field" />
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Pricing */}
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Pricing</h3>
                            <div className="flex items-center rounded-lg bg-gray-100 p-0.5">
                              {["Fixed", "Hourly"].map((t) => (
                                <button
                                  key={t}
                                  type="button"
                                  onClick={() => setFormData({ ...formData, jobType: t })}
                                  className={cn(
                                    "px-3 py-1 text-xs font-medium rounded-md transition-all",
                                    formData.jobType === t ? "bg-white text-black shadow-sm" : "text-gray-500 hover:text-gray-700"
                                  )}
                                >
                                  {t}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="space-y-4">
                            <div className="grid grid-cols-3 gap-4">
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">Service Type</label>
                                <select value={formData.serviceType} onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })} className="input-field">
                                  {SERVICE_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
                                </select>
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">Client Budget{formData.jobType === "Hourly" ? " ($/hr)" : ""}</label>
                                <input type="number" value={formData.clientBudget} onChange={(e) => setFormData({ ...formData, clientBudget: e.target.value })} className="input-field" placeholder="$" />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">My Bid{formData.jobType === "Hourly" ? " ($/hr)" : ""}</label>
                                <input type="number" value={formData.myBid} onChange={(e) => setFormData({ ...formData, myBid: e.target.value })} className="input-field" placeholder="$" />
                              </div>
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">Bid Type</label>
                                <select
                                  value={formData.bidType}
                                  onChange={(e) => {
                                    const bt = e.target.value;
                                    setFormData({ ...formData, bidType: bt, connectsUsed: bt === "Boosted" ? "40" : "25" });
                                  }}
                                  className="input-field"
                                >
                                  {BID_TYPES.map((s) => <option key={s} value={s}>{s}</option>)}
                                </select>
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">Connects</label>
                                <input type="number" value={formData.connectsUsed} onChange={(e) => setFormData({ ...formData, connectsUsed: e.target.value })} className="input-field" />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">Connect Cost</label>
                                <div className="input-field bg-gray-50 text-gray-500 cursor-default">
                                  ${((parseInt(formData.connectsUsed) || 0) * 0.15).toFixed(2)}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Competition */}
                        <div>
                          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Competition</h3>
                          <p className="text-[11px] text-gray-400 mb-3">Note the proposal count when you submit your bid</p>
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1.5">Proposals (when bid)</label>
                            <input type="number" value={formData.proposalsWhenBid} onChange={(e) => setFormData({ ...formData, proposalsWhenBid: e.target.value })} className="input-field" />
                          </div>
                        </div>

                        {/* Proposal — Cover Letter & Screening */}
                        <div>
                          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                            <FileText className="h-3.5 w-3.5" /> Proposal
                          </h3>
                          <p className="text-[11px] text-gray-400 mb-3">Save your cover letter and screening question answers for reference</p>
                          <div className="space-y-4">
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-1.5">Cover Letter</label>
                              <textarea value={formData.coverLetter} onChange={(e) => setFormData({ ...formData, coverLetter: e.target.value })} className="input-field min-h-[100px]" rows={5} placeholder="Paste your cover letter here..." />
                            </div>
                            <div>
                              <div className="flex items-center justify-between mb-1.5">
                                <label className="text-xs font-medium text-gray-500">Screening Questions & Answers</label>
                                <button
                                  type="button"
                                  onClick={() => setScreeningItems([...screeningItems, { q: "", a: "" }])}
                                  className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
                                >
                                  <Plus className="h-3 w-3" /> Add Question
                                </button>
                              </div>
                              <div className="space-y-3">
                                {screeningItems.map((item, i) => (
                                  <div key={i} className="rounded-lg border border-gray-200 p-3 space-y-2 relative">
                                    {screeningItems.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => setScreeningItems(screeningItems.filter((_, j) => j !== i))}
                                        className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-red-500 hover:bg-red-200 hover:text-red-600 transition-colors shadow-sm"
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    )}
                                    <input
                                      type="text"
                                      value={item.q}
                                      onChange={(e) => { const updated = [...screeningItems]; updated[i] = { ...updated[i], q: e.target.value }; setScreeningItems(updated); }}
                                      className="input-field text-xs"
                                      placeholder={`Question ${i + 1}`}
                                    />
                                    <textarea
                                      value={item.a}
                                      onChange={(e) => { const updated = [...screeningItems]; updated[i] = { ...updated[i], a: e.target.value }; setScreeningItems(updated); }}
                                      className="input-field text-xs min-h-[60px]"
                                      rows={2}
                                      placeholder="Your answer..."
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 24h Insights */}
                        <div className="rounded-xl border border-blue-100 bg-blue-50/30 p-4">
                          <h3 className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" /> 24-Hour Insights
                          </h3>
                          <p className="text-[11px] text-blue-500 mb-3">Fill after 24h from Upwork&apos;s Insights tab</p>
                          <div className="grid grid-cols-5 gap-3">
                            {[
                              { key: "totalProposals24h", label: "Total" },
                              { key: "unopened24h", label: "Unopened" },
                              { key: "opened24h", label: "Opened" },
                              { key: "shortlisted24h", label: "Shortlisted" },
                              { key: "messaged24h", label: "Messaged" },
                            ].map((f) => (
                              <div key={f.key}>
                                <label className="block text-[10px] font-medium text-blue-600 mb-1">{f.label}</label>
                                <input type="number" value={(formData as Record<string, string>)[f.key]} onChange={(e) => setFormData({ ...formData, [f.key]: e.target.value })} className="input-field text-center" placeholder="—" />
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Client Response */}
                        <div className="rounded-xl border border-amber-100 bg-amber-50/30 p-4">
                          <h3 className="text-xs font-semibold text-amber-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5" /> Client Response
                          </h3>
                          <div className="space-y-4">
                            <div className="flex items-center gap-6">
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input type="checkbox" checked={formData.clientMessaged}
                                  onChange={(e) => {
                                    const checked = e.target.checked;
                                    setFormData({
                                      ...formData,
                                      clientMessaged: checked,
                                      messageDate: checked && !formData.messageDate ? new Date().toISOString().split("T")[0] : formData.messageDate,
                                    });
                                  }}
                                  className="h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                                />
                                <span className="text-sm font-medium text-gray-700">Client Messaged</span>
                              </label>
                              {formData.clientMessaged && (
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input type="checkbox" checked={formData.followUpDone}
                                    onChange={(e) => setFormData({ ...formData, followUpDone: e.target.checked, followUpDate: e.target.checked && !formData.followUpDate ? new Date().toISOString().split("T")[0] : formData.followUpDate })}
                                    className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                                  />
                                  <span className="text-sm font-medium text-gray-700">Followed Up</span>
                                </label>
                              )}
                            </div>
                            {formData.clientMessaged && (
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-medium text-gray-500 mb-1.5">Message Date</label>
                                  <input type="date" value={formData.messageDate} onChange={(e) => setFormData({ ...formData, messageDate: e.target.value })} className="input-field" />
                                </div>
                                {formData.followUpDone && (
                                  <div>
                                    <label className="block text-xs font-medium text-gray-500 mb-1.5">Follow-up Date</label>
                                    <input type="date" value={formData.followUpDate} onChange={(e) => setFormData({ ...formData, followUpDate: e.target.value })} className="input-field" />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Outcome */}
                        {formData.status === "Hired" && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-4">
                            <h3 className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-3">Outcome</h3>
                            <div className="grid grid-cols-3 gap-4">
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">Hired Date</label>
                                <input type="date" value={formData.hiredDate} onChange={(e) => setFormData({ ...formData, hiredDate: e.target.value })} className="input-field" />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">Final Contract ($)</label>
                                <input type="number" value={formData.finalContract} onChange={(e) => setFormData({ ...formData, finalContract: e.target.value })} className="input-field" />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">Days to Hire</label>
                                <div className="input-field bg-gray-50 text-gray-500 cursor-default">
                                  {formData.hiredDate && formData.dateSent ? `${daysBetween(formData.dateSent, formData.hiredDate)}d` : "Auto"}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}

                        {/* Notes */}
                        <div>
                          <label className="block text-xs font-medium text-gray-500 mb-1.5">Notes</label>
                          <textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} className="input-field min-h-[60px]" rows={2} />
                        </div>
                      </>
                    )}

                    {/* Submit */}
                    <div className="flex gap-3 pt-4 border-t border-gray-100">
                      <button type="submit" disabled={saving} className="btn-primary flex-1">
                        {saving ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : formMode === "insights" ? "Save Insights" : editingBid ? "Save Changes" : "Add Bid"}
                      </button>
                      <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                    </div>
                  </form>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </motion.div>
    </AppShell>
  );
}
