"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Save, Loader2, CheckCircle2, Key, Bell, Shield, User } from "lucide-react";

const TABS = [
  { id: "profile",  label: "Profile",       icon: User },
  { id: "security", label: "Security",      icon: Shield },
  { id: "apikeys",  label: "API Keys",      icon: Key },
  { id: "notifs",   label: "Notifications", icon: Bell },
];

export default function SettingsPage() {
  const { data: session, update } = useSession();
  const [activeTab, setActiveTab] = useState("profile");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [profile, setProfile] = useState({
    name: session?.user?.name ?? "",
    email: session?.user?.email ?? "",
  });

  const [security, setSecurity] = useState({
    current: "",
    password: "",
    confirm: "",
  });
  const [securityError, setSecurityError] = useState("");
  const [securitySaving, setSecuritySaving] = useState(false);
  const [securitySaved, setSecuritySaved] = useState(false);

  const [notifs, setNotifs] = useState({
    runSuccess: true,
    runFailed: true,
    weeklyDigest: false,
    productUpdates: true,
  });

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    // TODO: Implement profile update API
    await new Promise((r) => setTimeout(r, 800));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div className="space-y-6 animate-fadeIn max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Settings</h1>
        <p className="text-slate-400 text-sm mt-1">Manage your account and preferences</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-[#161b27] border border-[#252d3d] rounded-lg w-fit">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.id ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "profile" && (
        <div className="card p-6">
          <h2 className="font-semibold text-slate-100 mb-5">Profile Information</h2>
          <form onSubmit={saveProfile} className="space-y-4 max-w-sm">
            <div>
              <label className="label">Full name</label>
              <input
                type="text"
                className="input"
                value={profile.name}
                onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Email address</label>
              <input
                type="email"
                className="input"
                value={profile.email}
                onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
              />
              <p className="text-xs text-slate-500 mt-1">Changing email requires re-verification.</p>
            </div>
            <div className="pt-1 flex items-center gap-3">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saving ? "Saving..." : "Save Changes"}
              </button>
              {saved && (
                <span className="text-sm text-green-400 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Saved
                </span>
              )}
            </div>
          </form>
        </div>
      )}

      {activeTab === "security" && (
        <div className="card p-6">
          <h2 className="font-semibold text-slate-100 mb-5">Change Password</h2>
          {securityError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg px-4 py-3 mb-5 max-w-sm">
              {securityError}
            </div>
          )}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSecurityError("");
              if (security.password !== security.confirm) {
                setSecurityError("New passwords do not match.");
                return;
              }
              if (security.password.length < 10) {
                setSecurityError("Password must be at least 10 characters.");
                return;
              }
              setSecuritySaving(true);
              // TODO: Implement password change API endpoint
              await new Promise((r) => setTimeout(r, 800));
              setSecuritySaving(false);
              setSecuritySaved(true);
              setSecurity({ current: "", password: "", confirm: "" });
              setTimeout(() => setSecuritySaved(false), 3000);
            }}
            className="space-y-4 max-w-sm"
          >
            <div>
              <label className="label">Current password</label>
              <input
                type="password"
                className="input"
                placeholder="••••••••••"
                value={security.current}
                onChange={(e) => setSecurity((s) => ({ ...s, current: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">New password</label>
              <input
                type="password"
                className="input"
                placeholder="••••••••••"
                value={security.password}
                onChange={(e) => setSecurity((s) => ({ ...s, password: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Confirm new password</label>
              <input
                type="password"
                className="input"
                placeholder="••••••••••"
                value={security.confirm}
                onChange={(e) => setSecurity((s) => ({ ...s, confirm: e.target.value }))}
              />
            </div>
            <div className="flex items-center gap-3">
              <button type="submit" className="btn-primary" disabled={securitySaving}>
                {securitySaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                {securitySaving ? "Updating..." : "Update Password"}
              </button>
              {securitySaved && (
                <span className="text-sm text-green-400 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Password updated
                </span>
              )}
            </div>
          </form>
        </div>
      )}

      {activeTab === "apikeys" && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-slate-100">API Keys</h2>
            <button className="btn-primary text-sm">
              <Key className="w-4 h-4" /> Generate Key
            </button>
          </div>
          <div className="border border-[#252d3d] rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#252d3d] bg-[#1e2535]">
                  <th className="text-left text-xs font-medium text-slate-500 uppercase px-4 py-3">Name</th>
                  <th className="text-left text-xs font-medium text-slate-500 uppercase px-4 py-3">Key</th>
                  <th className="text-left text-xs font-medium text-slate-500 uppercase px-4 py-3">Created</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-[#252d3d]">
                  <td className="px-4 py-3 text-sm text-slate-300">Production Key</td>
                  <td className="px-4 py-3 text-sm font-mono text-slate-500">sk_live_••••••••••3f2a</td>
                  <td className="px-4 py-3 text-sm text-slate-500">Jan 15, 2026</td>
                  <td className="px-4 py-3">
                    <button className="text-xs text-red-400 hover:text-red-300">Revoke</button>
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 text-sm text-slate-300">Development Key</td>
                  <td className="px-4 py-3 text-sm font-mono text-slate-500">sk_dev_••••••••••9c1b</td>
                  <td className="px-4 py-3 text-sm text-slate-500">Mar 1, 2026</td>
                  <td className="px-4 py-3">
                    <button className="text-xs text-red-400 hover:text-red-300">Revoke</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "notifs" && (
        <div className="card p-6">
          <h2 className="font-semibold text-slate-100 mb-5">Notification Preferences</h2>
          <div className="space-y-4 max-w-sm">
            {[
              { key: "runSuccess" as const, label: "Workflow run succeeded", desc: "Get notified when a workflow completes successfully" },
              { key: "runFailed" as const, label: "Workflow run failed", desc: "Get notified when a workflow fails" },
              { key: "weeklyDigest" as const, label: "Weekly digest", desc: "A weekly summary of your automation activity" },
              { key: "productUpdates" as const, label: "Product updates", desc: "New features and improvements to AgentFlow" },
            ].map((item) => (
              <div key={item.key} className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-200">{item.label}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{item.desc}</div>
                </div>
                <button
                  onClick={() => setNotifs((n) => ({ ...n, [item.key]: !n[item.key] }))}
                  className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${
                    notifs[item.key] ? "bg-indigo-600" : "bg-[#252d3d]"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                      notifs[item.key] ? "translate-x-5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
          <button className="btn-primary mt-6">
            <Save className="w-4 h-4" /> Save Preferences
          </button>
        </div>
      )}
    </div>
  );
}
