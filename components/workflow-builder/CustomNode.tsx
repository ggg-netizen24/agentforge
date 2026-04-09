"use client";

import { memo } from "react";
import { Handle, Position, NodeProps } from "reactflow";
import {
  Zap,
  GitBranch,
  Globe,
  Brain,
  Shuffle,
  RotateCcw,
  Clock,
  Bell,
  Webhook,
} from "lucide-react";

const NODE_CONFIG: Record<
  string,
  { icon: React.ElementType; color: string; border: string; bg: string; label: string }
> = {
  TRIGGER:      { icon: Zap,       color: "text-green-400",  border: "border-green-500/40",  bg: "bg-green-500/10",  label: "Trigger" },
  CONDITION:    { icon: GitBranch, color: "text-amber-400",  border: "border-amber-500/40",  bg: "bg-amber-500/10",  label: "Condition" },
  API_REQUEST:  { icon: Globe,     color: "text-blue-400",   border: "border-blue-500/40",   bg: "bg-blue-500/10",   label: "API Request" },
  LLM:          { icon: Brain,     color: "text-purple-400", border: "border-purple-500/40", bg: "bg-purple-500/10", label: "LLM" },
  TRANSFORM:    { icon: Shuffle,   color: "text-cyan-400",   border: "border-cyan-500/40",   bg: "bg-cyan-500/10",   label: "Transform" },
  LOOP:         { icon: RotateCcw, color: "text-orange-400", border: "border-orange-500/40", bg: "bg-orange-500/10", label: "Loop" },
  DELAY:        { icon: Clock,     color: "text-slate-400",  border: "border-slate-500/40",  bg: "bg-slate-500/10",  label: "Delay" },
  NOTIFICATION: { icon: Bell,      color: "text-pink-400",   border: "border-pink-500/40",   bg: "bg-pink-500/10",   label: "Notification" },
  WEBHOOK:      { icon: Webhook,   color: "text-indigo-400", border: "border-indigo-500/40", bg: "bg-indigo-500/10", label: "Webhook" },
};

interface NodeData {
  label?: string;
  nodeType: string;
  config?: Record<string, unknown>;
}

function CustomNode({ data, selected }: NodeProps<NodeData>) {
  const cfg = NODE_CONFIG[data.nodeType] ?? NODE_CONFIG.TRIGGER;
  const Icon = cfg.icon;

  return (
    <div
      className={`relative bg-[#161b27] border rounded-xl px-4 py-3 min-w-[160px] max-w-[200px] shadow-lg transition-all ${cfg.border} ${
        selected ? "ring-2 ring-indigo-500 ring-offset-1 ring-offset-[#0f1117]" : ""
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-2.5 !h-2.5 !bg-[#252d3d] !border-2 !border-slate-500 hover:!border-indigo-400"
      />

      <div className="flex items-center gap-2.5">
        <div className={`p-1.5 rounded-lg ${cfg.bg} flex-shrink-0`}>
          <Icon className={`w-3.5 h-3.5 ${cfg.color}`} />
        </div>
        <div className="min-w-0">
          <div className="text-xs font-medium text-slate-400">{cfg.label}</div>
          <div className="text-sm font-semibold text-slate-100 truncate leading-tight">
            {data.label ?? cfg.label}
          </div>
        </div>
      </div>

      {typeof data.config?.prompt === "string" && (
        <div className="mt-2 text-xs text-slate-500 truncate border-t border-[#252d3d] pt-1.5">
          {data.config.prompt.slice(0, 40)}…
        </div>
      )}

      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-2.5 !h-2.5 !bg-[#252d3d] !border-2 !border-slate-500 hover:!border-indigo-400"
      />
    </div>
  );
}

export default memo(CustomNode);
