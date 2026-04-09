import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { GitBranch, Play, AlertCircle, Plug, ArrowRight, Plus, Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    SUCCESS: "badge-success",
    FAILED: "badge-error",
    RUNNING: "badge-running",
    QUEUED: "badge-gray",
    RETRYING: "badge-warning",
  };
  return <span className={map[status] ?? "badge-gray"}>{status}</span>;
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const userId = session.user.id;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [
    activeWorkflows,
    runsToday,
    failedRuns,
    integrations,
    recentRuns,
    recentWorkflows,
  ] = await Promise.all([
    prisma.workflow.count({ where: { userId, status: "ACTIVE" } }),
    prisma.workflowRun.count({
      where: { workflow: { userId }, createdAt: { gte: todayStart } },
    }),
    prisma.workflowRun.count({
      where: { workflow: { userId }, status: "FAILED", createdAt: { gte: todayStart } },
    }),
    prisma.integration.count({ where: { userId, isActive: true } }),
    prisma.workflowRun.findMany({
      where: { workflow: { userId } },
      include: { workflow: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.workflow.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: 5,
      include: { _count: { select: { runs: true } } },
    }),
  ]);

  const stats = [
    {
      label: "Active Workflows",
      value: activeWorkflows,
      icon: GitBranch,
      color: "text-indigo-400",
      bg: "bg-indigo-500/10",
    },
    {
      label: "Runs Today",
      value: runsToday,
      icon: Play,
      color: "text-green-400",
      bg: "bg-green-500/10",
    },
    {
      label: "Failed Today",
      value: failedRuns,
      icon: AlertCircle,
      color: failedRuns > 0 ? "text-red-400" : "text-slate-400",
      bg: failedRuns > 0 ? "bg-red-500/10" : "bg-slate-500/10",
    },
    {
      label: "Integrations",
      value: integrations,
      icon: Plug,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
    },
  ];

  const statusMap: Record<string, string> = {
    ACTIVE: "badge-success",
    DRAFT: "badge-gray",
    PAUSED: "badge-warning",
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Dashboard</h1>
        <p className="text-slate-400 text-sm mt-1">Welcome back, {session.user.name ?? session.user.email}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-slate-400 text-sm">{stat.label}</span>
              <div className={`p-2 rounded-lg ${stat.bg}`}>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
            </div>
            <div className="text-3xl font-bold text-slate-100">{stat.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity feed */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-slate-100">Recent Runs</h2>
            <Link href="/runs" className="text-sm text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentRuns.length === 0 ? (
            <div className="text-center py-10 text-slate-500">
              <Play className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No runs yet. Activate a workflow to get started.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {(recentRuns as Array<{ id: string; status: string; createdAt: Date; workflow: { name: string } }>).map((run) => (
                <div key={run.id} className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-[#1e2535] transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0" />
                    <span className="text-sm text-slate-300 truncate">{run.workflow.name}</span>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                    <StatusBadge status={run.status} />
                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(run.createdAt, { addSuffix: true })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick actions + recent workflows */}
        <div className="space-y-5">
          <div className="card p-5">
            <h2 className="font-semibold text-slate-100 mb-4">Quick Actions</h2>
            <div className="space-y-2">
              <Link href="/workflows/builder" className="btn-primary w-full justify-center text-sm">
                <Plus className="w-4 h-4" /> New Workflow
              </Link>
              <Link href="/integrations" className="btn-secondary w-full justify-center text-sm">
                <Plug className="w-4 h-4" /> Add Integration
              </Link>
              <Link href="/templates" className="btn-secondary w-full justify-center text-sm">
                <GitBranch className="w-4 h-4" /> Browse Templates
              </Link>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-100">Workflows</h2>
              <Link href="/workflows" className="text-xs text-indigo-400 hover:text-indigo-300">
                View all
              </Link>
            </div>
            {recentWorkflows.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">No workflows yet</p>
            ) : (
              <div className="space-y-2">
                {(recentWorkflows as Array<{ id: string; name: string; status: string }>).map((wf) => (
                  <Link
                    key={wf.id}
                    href={`/workflows/builder?id=${wf.id}`}
                    className="flex items-center justify-between py-2 hover:bg-[#1e2535] px-2 rounded-lg transition-colors"
                  >
                    <span className="text-sm text-slate-300 truncate">{wf.name}</span>
                    <span className={statusMap[wf.status] ?? "badge-gray"}>{wf.status}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
