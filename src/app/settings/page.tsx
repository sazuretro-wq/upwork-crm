"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import { Save, Check, Bell, Mail } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

interface Config {
  connectsPerStandard: number;
  connectsPerBoosted: number;
  monthlyConnectBudget: number;
  monthlyConnectCost: number;
  costPerConnect: number;
}

export default function SettingsPage() {
  const [config, setConfig] = useState<Config>({
    connectsPerStandard: 25,
    connectsPerBoosted: 40,
    monthlyConnectBudget: 1330,
    monthlyConnectCost: 200,
    costPerConnect: 0.15,
  });
  const { status: sessionStatus } = useSession();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [sendingReminder, setSendingReminder] = useState<string | null>(null);
  const [reminderResult, setReminderResult] = useState<string | null>(null);

  useEffect(() => {
    if (sessionStatus !== "authenticated") return;
    fetch("/api/config")
      .then((r) => r.json())
      .then((data) => { if (data && !data.error) setConfig(data); })
      .finally(() => setLoading(false));
  }, [sessionStatus]);

  const monthlyConnectBudget = config.costPerConnect > 0
    ? Math.floor(config.monthlyConnectCost / config.costPerConnect)
    : 0;

  const handleSave = async () => {
    setSaving(true);
    await fetch("/api/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...config, monthlyConnectBudget }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const fields = [
    { key: "connectsPerStandard", label: "Connects per Standard Bid", type: "number" },
    { key: "connectsPerBoosted", label: "Connects per Boosted Bid", type: "number" },
    { key: "monthlyConnectCost", label: "Monthly Connect Cost ($)", type: "number", step: "0.01" },
    { key: "costPerConnect", label: "Cost per Connect ($)", type: "number", step: "0.01" },
  ];

  if (loading) {
    return (
      <AppShell>
        <div className="max-w-xl space-y-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-16 skeleton rounded-xl" />
          ))}
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-xl">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-gray-900 tracking-tight">Settings</h1>
          <p className="mt-1 text-sm text-gray-500">
            Configure your Upwork connect costs and bidding defaults
          </p>
        </div>

        <div className="card divide-y divide-gray-100">
          {fields.map((field, i) => (
            <motion.div
              key={field.key}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center justify-between px-6 py-4"
            >
              <label className="text-sm font-medium text-gray-700">{field.label}</label>
              <input
                type={field.type}
                step={field.step}
                value={config[field.key as keyof Config]}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    [field.key]: parseFloat(e.target.value) || 0,
                  })
                }
                className="w-32 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-right text-sm font-medium
                           outline-none transition-all focus:border-black focus:ring-2 focus:ring-black/5 focus:bg-white"
              />
            </motion.div>
          ))}
          <div className="flex items-center justify-between px-6 py-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Monthly Connect Budget</label>
              <p className="text-xs text-gray-400 mt-0.5">Auto-calculated from cost & per-connect price</p>
            </div>
            <span className="w-32 rounded-lg bg-gray-100 px-3 py-2 text-right text-sm font-semibold text-gray-600">
              {monthlyConnectBudget.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            {saved ? (
              <>
                <Check className="h-4 w-4" />
                Saved
              </>
            ) : saving ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
        {/* Email Notifications */}
        <div className="mt-10">
          <h2 className="text-2xl font-semibold text-gray-900 tracking-tight">Email Notifications</h2>
          <p className="mt-1 text-sm text-gray-500">
            Get reminders for pending follow-ups and 24h insights via email
          </p>
        </div>

        <div className="card mt-4 divide-y divide-gray-100">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50">
                <Bell className="h-4 w-4 text-amber-500" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">Follow-up Reminders</p>
                <p className="text-xs text-gray-400">Notify when clients are waiting for a response</p>
              </div>
            </div>
            <button
              onClick={async () => {
                setSendingReminder("followups");
                setReminderResult(null);
                try {
                  const res = await fetch("/api/notifications/send-reminders", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ type: "followups" }),
                  });
                  const data = await res.json();
                  setReminderResult(data.results?.[0] || data.error || "Sent!");
                } catch { setReminderResult("Failed to send"); }
                setSendingReminder(null);
              }}
              disabled={sendingReminder !== null}
              className="btn-secondary text-xs"
            >
              {sendingReminder === "followups" ? <div className="h-3 w-3 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" /> : <><Mail className="h-3 w-3" /> Send Now</>}
            </button>
          </div>
          <div className="flex items-center justify-between px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50">
                <Bell className="h-4 w-4 text-blue-500" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700">24h Insights Reminders</p>
                <p className="text-xs text-gray-400">Notify when bids need insight data collected</p>
              </div>
            </div>
            <button
              onClick={async () => {
                setSendingReminder("insights");
                setReminderResult(null);
                try {
                  const res = await fetch("/api/notifications/send-reminders", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ type: "insights" }),
                  });
                  const data = await res.json();
                  setReminderResult(data.results?.[0] || data.error || "Sent!");
                } catch { setReminderResult("Failed to send"); }
                setSendingReminder(null);
              }}
              disabled={sendingReminder !== null}
              className="btn-secondary text-xs"
            >
              {sendingReminder === "insights" ? <div className="h-3 w-3 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" /> : <><Mail className="h-3 w-3" /> Send Now</>}
            </button>
          </div>
        </div>
        {reminderResult && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 text-sm text-gray-500 text-center">
            {reminderResult}
          </motion.p>
        )}
        <p className="mt-4 text-xs text-gray-400 text-center">
          Configure SMTP in your <code className="bg-gray-100 px-1.5 py-0.5 rounded text-[11px]">.env</code> file: SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM
        </p>
      </motion.div>
    </AppShell>
  );
}
