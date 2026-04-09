"use client";

import { useState, useEffect, useCallback } from "react";
import { Play, Loader2, Clock, CheckCircle2, XCircle, AlertCircle, RefreshCw } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";

interface WorkflowRun {
  id: string;
  status: string;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  errorMessage?: string;
  workflow: { id: string; name: string };
  _count: { logs: number };
}

const STATUS_TABS = ["All", "RUNNING", "SUCCESS", "FAILED", "QUEUED", "RETRYING"];

const STATUS_CONFIG: Record<string, { badge: string; icon: React.ElementType }> = {
  SUCCESS:  { badge: "badge-success", icon: CheckCircle2 },
  FAILED:   { badge: "badge-error",   icon: XCircle },
  RUNNING:  { badge: "badge-running", icon: Loader2 },
  QUEUED:   { badge: "badge-gray",    icon: Clock },
  RETRYING: { badge: "badge-warning", icon: AlertCircle },
};

function duration(run: WorkflowRun): string {
  if (!run.startedAt) return "—";
  const end = run.completedAt ? new Date(run.completedAt) : new Date();
  const ms = end.getTime() - new Date(run.startedAt).getTime();
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}

export default function RunsPage() {
  const [runs, setRuns] = useState<WorkflowRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedRun, setSelectedRun] = useState<WorkflowRun | null>(null);

  const fetchRuns = useCallback(async () => {
    try {
      const params = statusFilter !== "All" ? `?status=${statusFilter}` : "";
      const res = await fetch(`/api/runs${params}`);
      const data = await res.json();
      setRuns(data.runs ?? []);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchRuns();
  }, [fetchRuns]);

  // Auto-refresh when there are active runs (separate effect to avoid infinite loop)
  useEffect(() => {
    const hasActive = runs.some((r) => r.status === "RUNNING" || r.status === "QUEUED");
    if (!hasActive) return;
    const interval = setInterval(fetchRuns, 10_000);
    return () => clearInterval(interval);
  }, [runs, fetchRuns]);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Workflow Runs</h1>
          <p className="text-slate-400 text-sm mt-1">Monitor all workflow executions and step logs</p>
        </div>
        <button onClick={fetchRuns} className="btn-secondary text-sm">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 p-1 bg-[#161b27] border border-[#252d3d] rounded-lg w-fit">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setStatusFilter(tab)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
              statusFilter === tab ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
        </div>
      ) : runs.length === 0 ? (
        <div className="card p-16 text-center">
          <Play className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-slate-300 font-medium mb-1">No runs found</h3>
          <p className="text-slate-500 text-sm">Activate a workflow to see runs here</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Runs list */}
          <div className="lg:col-span-2 card overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#252d3d]">
                  <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3">Workflow</th>
                  <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3">Status</th>
                  <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3 hidden md:table-cell">Duration</th>
                  <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3 hidden md:table-cell">Steps</th>
                  <th className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-5 py-3">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252d3d]">
                {runs.map((run) => {
                  const cfg = STATUS_CONFIG[run.status] ?? STATUS_CONFIG.QUEUED;
                  const Icon = cfg.icon;
                  const isSelected = selectedRun?.id === run.id;
                  return (
                    <tr
                      key={run.id}
                      onClick={() => setSelectedRun(isSelected ? null : run)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? "bg-indigo-600/10" : "hover:bg-[#1e2535]/50"
                      }`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="text-sm font-medium text-slate-200">{run.workflow.name}</div>
                        <div className="text-xs text-slate-500 font-mono mt-0.5">{run.id.slice(0, 8)}…</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`${cfg.badge} gap-1`}>
                          <Icon className={`w-3 h-3 ${run.status === "RUNNING" ? "animate-spin" : ""}`} />
                          {run.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 hidden md:table-cell text-sm text-slate-400">
                        {duration(run)}
                      </td>
                      <td className="px-5 py-3.5 hidden md:table-cell text-sm text-slate-400">
                        {run._count.logs}
                      </td>
                      <td className="px-5 py-3.5 text-sm text-slate-400">
                        {formatDistanceToNow(new Date(run.createdAt), { addSuffix: true })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Run detail */}
          <div className="card p-5">
            {selectedRun ? (
              <div>
                <h3 className="font-semibold text-slate-100 mb-1">{selectedRun.workflow.name}</h3>
                <div className="text-xs text-slate-500 font-mono mb-4">{selectedRun.id}</div>

                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Status</span>
                    <span className={STATUS_CONFIG[selectedRun.status]?.badge ?? "badge-gray"}>
                      {selectedRun.status}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Created</span>
                    <span className="text-slate-300">
                      {format(new Date(selectedRun.createdAt), "MMM d, HH:mm:ss")}
                    </span>
                  </div>
                  {selectedRun.startedAt && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Started</span>
                      <span className="text-slate-300">
                        {format(new Date(selectedRun.startedAt), "HH:mm:ss")}
                      </span>
                    </div>
                  )}
                  {selectedRun.completedAt && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Completed</span>
                      <span className="text-slate-300">
                        {format(new Date(selectedRun.completedAt), "HH:mm:ss")}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-500">Duration</span>
                    <span className="text-slate-300">{duration(selectedRun)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Steps logged</span>
                    <span className="text-slate-300">{selectedRun._count.logs}</span>
                  </div>
                </div>

                {selectedRun.errorMessage && (
                  <div className="mt-4 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                    <p className="text-xs font-medium text-red-400 mb-1">Error</p>
                    <p className="text-xs text-red-300 font-mono break-words">{selectedRun.errorMessage}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center py-8">
                <Clock className="w-8 h-8 text-slate-600 mb-2" />
                <p className="text-sm text-slate-500">Click a run to see details</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
