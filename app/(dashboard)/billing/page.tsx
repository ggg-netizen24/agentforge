"use client";

import { CheckCircle2, CreditCard, ArrowUpRight, Download } from "lucide-react";

const PLANS = [
  {
    name: "Starter",
    price: "$0",
    period: "forever",
    features: ["5 active workflows", "500 runs/month", "2 integrations", "7-day log retention"],
    current: false,
  },
  {
    name: "Pro",
    price: "$49",
    period: "per month",
    features: ["Unlimited workflows", "10,000 runs/month", "Unlimited integrations", "90-day log retention", "Priority support"],
    current: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "contact us",
    features: ["Unlimited everything", "SLA guarantees", "SSO / SAML", "Audit log export", "Dedicated support"],
    current: false,
  },
];

const INVOICES = [
  { id: "INV-003", date: "Mar 1, 2026", amount: "$49.00", status: "Paid" },
  { id: "INV-002", date: "Feb 1, 2026", amount: "$49.00", status: "Paid" },
  { id: "INV-001", date: "Jan 1, 2026", amount: "$49.00", status: "Paid" },
];

const USAGE = [
  { label: "Workflow Runs", used: 3420, limit: 10000 },
  { label: "Active Workflows", used: 12, limit: null },
  { label: "Integrations", used: 4, limit: null },
];

export default function BillingPage() {
  return (
    <div className="space-y-8 animate-fadeIn max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Billing</h1>
        <p className="text-slate-400 text-sm mt-1">Manage your subscription and usage</p>
      </div>

      {/* Current plan */}
      <div className="card p-6">
        <div className="flex items-start justify-between mb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="font-semibold text-slate-100 text-lg">Pro Plan</h2>
              <span className="badge-success">Active</span>
            </div>
            <p className="text-slate-400 text-sm">Your next billing date is April 1, 2026</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-slate-100">$49</div>
            <div className="text-xs text-slate-500">per month</div>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-[#1e2535] rounded-lg mb-5">
          <CreditCard className="w-4 h-4 text-slate-400" />
          <span className="text-sm text-slate-300">Visa ending in 4242</span>
          <button className="ml-auto text-xs text-indigo-400 hover:text-indigo-300">Update</button>
        </div>

        {/* Usage bars */}
        <div className="space-y-3">
          {USAGE.map((item) => (
            <div key={item.label}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-slate-400">{item.label}</span>
                <span className="text-xs text-slate-400">
                  {item.used.toLocaleString()}
                  {item.limit ? ` / ${item.limit.toLocaleString()}` : " (unlimited)"}
                </span>
              </div>
              {item.limit && (
                <div className="h-1.5 bg-[#252d3d] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full transition-all"
                    style={{ width: `${Math.min((item.used / item.limit) * 100, 100)}%` }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Plan comparison */}
      <div>
        <h2 className="font-semibold text-slate-100 mb-4">Change Plan</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`card p-5 ${plan.current ? "border-indigo-500/40 ring-1 ring-indigo-500/20" : ""}`}
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-slate-100">{plan.name}</h3>
                {plan.current && <span className="badge-info">Current</span>}
              </div>
              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-2xl font-bold">{plan.price}</span>
                <span className="text-slate-500 text-xs">/{plan.period}</span>
              </div>
              <ul className="space-y-2 mb-5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-slate-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                className={plan.current ? "btn-secondary w-full justify-center text-sm" : "btn-primary w-full justify-center text-sm"}
                disabled={plan.current}
              >
                {plan.current ? "Current Plan" : plan.name === "Enterprise" ? "Contact Sales" : "Switch Plan"}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Invoice history */}
      <div className="card p-5">
        <h2 className="font-semibold text-slate-100 mb-4">Billing History</h2>
        <div className="border border-[#252d3d] rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#252d3d] bg-[#1e2535]">
                <th className="text-left text-xs font-medium text-slate-500 uppercase px-4 py-3">Invoice</th>
                <th className="text-left text-xs font-medium text-slate-500 uppercase px-4 py-3">Date</th>
                <th className="text-left text-xs font-medium text-slate-500 uppercase px-4 py-3">Amount</th>
                <th className="text-left text-xs font-medium text-slate-500 uppercase px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#252d3d]">
              {INVOICES.map((inv) => (
                <tr key={inv.id} className="hover:bg-[#1e2535]/50 transition-colors">
                  <td className="px-4 py-3 text-sm font-mono text-slate-300">{inv.id}</td>
                  <td className="px-4 py-3 text-sm text-slate-400">{inv.date}</td>
                  <td className="px-4 py-3 text-sm text-slate-300 font-medium">{inv.amount}</td>
                  <td className="px-4 py-3"><span className="badge-success">{inv.status}</span></td>
                  <td className="px-4 py-3">
                    <button className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1">
                      <Download className="w-3.5 h-3.5" /> PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
