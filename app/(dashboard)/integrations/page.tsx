"use client";

import { useState, useEffect } from "react";
import { Plus, Plug, Loader2, CheckCircle2, X } from "lucide-react";

interface Integration {
  id: string;
  name: string;
  provider: string;
  isActive: boolean;
  createdAt: string;
}

const PROVIDERS = [
  { id: "hubspot",     name: "HubSpot",     color: "bg-orange-500", letter: "H", description: "CRM and marketing automation" },
  { id: "stripe",      name: "Stripe",      color: "bg-indigo-500", letter: "S", description: "Payments and billing" },
  { id: "slack",       name: "Slack",       color: "bg-purple-500", letter: "S", description: "Team messaging and notifications" },
  { id: "gmail",       name: "Gmail",       color: "bg-red-500",    letter: "G", description: "Email sending and receiving" },
  { id: "github",      name: "GitHub",      color: "bg-slate-600",  letter: "G", description: "Code and repository events" },
  { id: "airtable",    name: "Airtable",    color: "bg-yellow-500", letter: "A", description: "Database and spreadsheet workflows" },
  { id: "notion",      name: "Notion",      color: "bg-slate-700",  letter: "N", description: "Knowledge base and docs" },
  { id: "salesforce",  name: "Salesforce",  color: "bg-blue-500",   letter: "S", description: "Enterprise CRM and sales data" },
];

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: "", provider: "", apiKey: "", webhookSecret: "" });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  async function fetchIntegrations() {
    const res = await fetch("/api/integrations");
    const data = await res.json();
    setIntegrations(data.integrations ?? []);
    setLoading(false);
  }

  useEffect(() => { fetchIntegrations(); }, []);

  function isConnected(provider: string) {
    return integrations.some((i) => i.provider === provider && i.isActive);
  }

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError("");

    try {
      const res = await fetch("/api/integrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name || form.provider,
          provider: form.provider,
          config: { apiKey: form.apiKey },
          webhookSecret: form.webhookSecret || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        setSaveError(data.error ?? "Failed to connect integration");
        return;
      }

      setShowModal(false);
      setForm({ name: "", provider: "", apiKey: "", webhookSecret: "" });
      fetchIntegrations();
    } catch {
      setSaveError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Integrations</h1>
          <p className="text-slate-400 text-sm mt-1">Connect your tools and services to AgentFlow</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary">
          <Plus className="w-4 h-4" /> Add Integration
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {PROVIDERS.map((provider) => {
            const connected = isConnected(provider.id);
            return (
              <div key={provider.id} className="card p-5 hover:border-[#334155] transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-10 h-10 ${provider.color} rounded-xl flex items-center justify-center text-white font-bold text-lg`}>
                    {provider.letter}
                  </div>
                  {connected && (
                    <span className="badge-success">
                      <CheckCircle2 className="w-3 h-3" /> Connected
                    </span>
                  )}
                </div>
                <h3 className="font-semibold text-slate-100 mb-1">{provider.name}</h3>
                <p className="text-xs text-slate-500 mb-4">{provider.description}</p>
                <button
                  onClick={() => {
                    setForm((f) => ({ ...f, provider: provider.id, name: provider.name }));
                    setShowModal(true);
                  }}
                  className={connected ? "btn-secondary w-full justify-center text-sm" : "btn-primary w-full justify-center text-sm"}
                >
                  {connected ? "Configure" : "Connect"}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Connected integrations list */}
      {integrations.length > 0 && (
        <div className="card p-5">
          <h2 className="font-semibold text-slate-100 mb-4">Connected Integrations</h2>
          <div className="space-y-2">
            {integrations.map((integration) => (
              <div key={integration.id} className="flex items-center justify-between py-2.5 px-3 bg-[#1e2535] rounded-lg">
                <div className="flex items-center gap-3">
                  <Plug className="w-4 h-4 text-indigo-400" />
                  <div>
                    <div className="text-sm font-medium text-slate-200">{integration.name}</div>
                    <div className="text-xs text-slate-500">{integration.provider}</div>
                  </div>
                </div>
                <span className="badge-success">
                  <CheckCircle2 className="w-3 h-3" /> Active
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#161b27] border border-[#252d3d] rounded-2xl w-full max-w-md shadow-2xl animate-slideUp">
            <div className="flex items-center justify-between p-5 border-b border-[#252d3d]">
              <h2 className="font-semibold text-slate-100">Connect Integration</h2>
              <button
                onClick={() => { setShowModal(false); setSaveError(""); }}
                className="text-slate-500 hover:text-slate-300 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConnect} className="p-5 space-y-4">
              {saveError && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg px-4 py-3">
                  {saveError}
                </div>
              )}

              <div>
                <label className="label">Provider</label>
                <select
                  className="input"
                  value={form.provider}
                  onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))}
                  required
                >
                  <option value="">Select a provider...</option>
                  {PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Display Name</label>
                <input
                  type="text"
                  className="input"
                  placeholder="My HubSpot Integration"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>

              <div>
                <label className="label">API Key</label>
                <input
                  type="password"
                  className="input"
                  placeholder="sk-••••••••••••••••"
                  value={form.apiKey}
                  onChange={(e) => setForm((f) => ({ ...f, apiKey: e.target.value }))}
                  required
                />
                <p className="text-xs text-slate-500 mt-1">Stored encrypted with AES-256-GCM. Never exposed in API responses.</p>
              </div>

              <div>
                <label className="label">Webhook Secret <span className="text-slate-500">(optional)</span></label>
                <input
                  type="password"
                  className="input"
                  placeholder="whsec_••••••••"
                  value={form.webhookSecret}
                  onChange={(e) => setForm((f) => ({ ...f, webhookSecret: e.target.value }))}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setSaveError(""); }}
                  className="btn-secondary flex-1 justify-center"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary flex-1 justify-center" disabled={saving}>
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {saving ? "Connecting..." : "Connect"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
