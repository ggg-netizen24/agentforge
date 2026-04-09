"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Plus, GitBranch, Search, MoreHorizontal, Play, Pause, Trash2, Copy, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface WorkflowRun {
  status: string;
  createdAt: string;
}

interface Workflow {
  id: string;
  name: string;
  description?: string;
  status: "DRAFT" | "ACTIVE" | "PAUSED";
  updatedAt: string;
  version: number;
  _count: { runs: number };
  runs: WorkflowRun[];
}

const STATUS_FILTERS = ["All", "ACTIVE", "DRAFT", "PAUSED"];

const STATUS_BADGE: Record<string, string> = {
  ACTIVE: "badge-success",
  DRAFT: "badge-gray",
  PAUSED: "badge-warning",
};

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const fetchWorkflows = useCallback(async () => {
    try {
      const params = statusFilter !== "All" ? `?status=${statusFilter}` : "";
      const res = await fetch(`/api/workflows${params}`);
      if (!res.ok) throw new Error("Failed to fetch workflows");
      const data = await res.json();
      setWorkflows(data.workflows);
    } catch {
      setError("Failed to load workflows.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchWorkflows();
  }, [fetchWorkflows]);

  async function updateStatus(id: string, status: string) {
    await fetch(`/api/workflows/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    fetchWorkflows();
    setOpenMenu(null);
  }

  async function deleteWorkflow(id: string) {
    if (!confirm("Delete this workflow and all its runs? This cannot be undone.")) return;
    await fetch(`/api/workflows/${id}`, { method: "DELETE" });
    fetchWorkflows();
    setOpenMenu(null);
  }

  const filtered = workflows.filter((wf) =>
    wf.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Workflows</h1>
          <p className="text-slate-400 text-sm mt-1">Build and manage your AI automation workflows</p>
        </div>
        <Link href="/workflows/builder" className="btn-primary">
          <Plus className="w-4 h-4" /> New Workflow
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            className="input pl-9"
            placeholder="Search workflows..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1 p-1 bg-[#161b27] border border-[#252d3d] rounded-lg">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                statusFilter === f
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
        </div>
      ) : error ? (
        <div className="card p-8 text-center text-red-400">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <GitBranch className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-slate-300 font-medium mb-1">
            {search ? "No workflows match your search" : "No workflows yet"}
          </h3>
          <p className="text-slate-500 text-sm mb-4">
            {search ? "Try a different search term" : "Create your first workflow to get started"}
          </p>
          {!search && (
            <Link href="/workflows/builder" className="btn-primary inline-flex">
              <Plus className="w-4 h-4" /> Create Workflow
            </Link>
          )}
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#252d3d]">
                <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3">Name</th>
                <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3">Status</th>
                <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3 hidden md:table-cell">Last Run</th>
                <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3 hidden md:table-cell">Runs</th>
                <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3 hidden lg:table-cell">Version</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#252d3d]">
              {filtered.map((wf) => (
                <tr key={wf.id} className="hover:bg-[#1e2535]/50 transition-colors">
                  <td className="px-5 py-4">
                    <div>
                      <div className="font-medium text-slate-200 text-sm">{wf.name}</div>
                      {wf.description && (
                        <div className="text-xs text-slate-500 mt-0.5 truncate max-w-xs">{wf.description}</div>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className={STATUS_BADGE[wf.status] ?? "badge-gray"}>{wf.status}</span>
                  </td>
                  <td className="px-5 py-4 hidden md:table-cell text-sm text-slate-400">
                    {wf.runs[0]
                      ? formatDistanceToNow(new Date(wf.runs[0].createdAt), { addSuffix: true })
                      : "Never"}
                  </td>
                  <td className="px-5 py-4 hidden md:table-cell text-sm text-slate-400">
                    {wf._count.runs}
                  </td>
                  <td className="px-5 py-4 hidden lg:table-cell text-sm text-slate-400">
                    v{wf.version}
                  </td>
                  <td className="px-5 py-4 relative">
                    <button
                      onClick={() => setOpenMenu(openMenu === wf.id ? null : wf.id)}
                      className="btn-ghost p-1.5"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    {openMenu === wf.id && (
                      <div className="absolute right-4 top-10 w-44 bg-[#161b27] border border-[#252d3d] rounded-xl shadow-xl z-10 py-1">
                        <Link
                          href={`/workflows/builder?id=${wf.id}`}
                          className="flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-[#1e2535] hover:text-slate-100"
                          onClick={() => setOpenMenu(null)}
                        >
                          <GitBranch className="w-3.5 h-3.5" /> Edit Builder
                        </Link>
                        {wf.status === "ACTIVE" ? (
                          <button
                            onClick={() => updateStatus(wf.id, "PAUSED")}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-[#1e2535] hover:text-slate-100"
                          >
                            <Pause className="w-3.5 h-3.5" /> Pause
                          </button>
                        ) : (
                          <button
                            onClick={() => updateStatus(wf.id, "ACTIVE")}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-300 hover:bg-[#1e2535] hover:text-slate-100"
                          >
                            <Play className="w-3.5 h-3.5" /> Activate
                          </button>
                        )}
                        <button
                          onClick={() => deleteWorkflow(wf.id)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
