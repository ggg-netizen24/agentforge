"use client";

import { useState, useCallback, useRef, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
  type Connection,
  type Edge,
  type Node,
} from "reactflow";
import "reactflow/dist/style.css";

import CustomNode from "@/components/workflow-builder/CustomNode";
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
  Save,
  Play,
  CheckCircle2,
  Loader2,
  ChevronRight,
} from "lucide-react";

const nodeTypes = { custom: CustomNode };

const NODE_PALETTE = [
  {
    category: "Triggers",
    items: [
      { type: "TRIGGER", label: "Webhook Trigger", icon: Webhook, color: "text-green-400", bg: "bg-green-500/10" },
      { type: "TRIGGER", label: "Schedule Trigger", icon: Clock, color: "text-green-400", bg: "bg-green-500/10" },
    ],
  },
  {
    category: "Logic",
    items: [
      { type: "CONDITION", label: "Condition", icon: GitBranch, color: "text-amber-400", bg: "bg-amber-500/10" },
      { type: "LOOP", label: "Loop", icon: RotateCcw, color: "text-orange-400", bg: "bg-orange-500/10" },
    ],
  },
  {
    category: "AI",
    items: [
      { type: "LLM", label: "LLM Node", icon: Brain, color: "text-purple-400", bg: "bg-purple-500/10" },
    ],
  },
  {
    category: "Actions",
    items: [
      { type: "API_REQUEST", label: "API Request", icon: Globe, color: "text-blue-400", bg: "bg-blue-500/10" },
      { type: "NOTIFICATION", label: "Notification", icon: Bell, color: "text-pink-400", bg: "bg-pink-500/10" },
      { type: "TRANSFORM", label: "Transform", icon: Shuffle, color: "text-cyan-400", bg: "bg-cyan-500/10" },
      { type: "DELAY", label: "Delay", icon: Clock, color: "text-slate-400", bg: "bg-slate-500/10" },
      { type: "WEBHOOK", label: "Webhook Out", icon: Webhook, color: "text-indigo-400", bg: "bg-indigo-500/10" },
    ],
  },
];

const CONFIG_FIELDS: Record<string, { label: string; key: string; type: string; placeholder: string }[]> = {
  TRIGGER: [
    { label: "Integration", key: "integration", type: "text", placeholder: "webhook, stripe, hubspot" },
    { label: "Event", key: "event", type: "text", placeholder: "lead.created" },
  ],
  LLM: [
    { label: "Model", key: "model", type: "text", placeholder: "gpt-4, claude-3-5-sonnet" },
    { label: "Prompt", key: "prompt", type: "textarea", placeholder: "Analyze this data and return..." },
    { label: "Max Retries", key: "maxAttempts", type: "number", placeholder: "2" },
    { label: "Backoff (s)", key: "backoffSeconds", type: "number", placeholder: "3" },
  ],
  API_REQUEST: [
    { label: "Provider", key: "provider", type: "text", placeholder: "hubspot, stripe, slack" },
    { label: "Method", key: "method", type: "text", placeholder: "GET, POST, PATCH" },
    { label: "Path", key: "path", type: "text", placeholder: "/api/v1/endpoint" },
  ],
  CONDITION: [
    { label: "Expression", key: "expression", type: "text", placeholder: "score >= 7" },
  ],
  NOTIFICATION: [
    { label: "Channel", key: "channel", type: "text", placeholder: "slack, email, pagerduty" },
    { label: "Message", key: "message", type: "textarea", placeholder: "Notification message" },
  ],
  DELAY: [
    { label: "Seconds", key: "seconds", type: "number", placeholder: "60" },
  ],
  LOOP: [
    { label: "Iterate Over", key: "iterateOver", type: "text", placeholder: "items" },
    { label: "Item Variable", key: "itemVar", type: "text", placeholder: "item" },
  ],
  TRANSFORM: [
    { label: "Output Format", key: "outputFormat", type: "text", placeholder: "crm_record" },
  ],
  WEBHOOK: [
    { label: "URL", key: "url", type: "text", placeholder: "https://example.com/webhook" },
    { label: "Method", key: "method", type: "text", placeholder: "POST" },
  ],
};

let nodeIdCounter = 0;
function newNodeId() {
  return `node_${++nodeIdCounter}_${Date.now()}`;
}

function WorkflowBuilderContent() {
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [workflowName, setWorkflowName] = useState("Untitled Workflow");
  const [workflowId, setWorkflowId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [loadingWorkflow, setLoadingWorkflow] = useState(!!editId);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<ReturnType<typeof Object.create> | null>(null);

  // Load existing workflow when editing
  useEffect(() => {
    if (!editId) return;
    async function loadWorkflow() {
      try {
        const res = await fetch(`/api/workflows/${editId}`);
        if (!res.ok) return;
        const data = await res.json();
        const wf = data.workflow;
        setWorkflowName(wf.name);
        setWorkflowId(wf.id);
        const def = wf.definition as { nodes?: Array<Record<string, unknown>>; edges?: Array<Record<string, unknown>> };
        if (def?.nodes) {
          const loaded = def.nodes.map((n: Record<string, unknown>) => ({
            id: n.id as string,
            type: "custom",
            position: (n.position as { x: number; y: number }) ?? { x: 250, y: 100 },
            data: { nodeType: n.type, label: n.label, config: n.config ?? {} },
          }));
          setNodes(loaded);
          nodeIdCounter = loaded.length;
        }
        if (def?.edges) {
          setEdges(
            def.edges.map((e: Record<string, unknown>, i: number) => ({
              id: `e-${i}`,
              source: e.source as string,
              target: e.target as string,
              data: e.condition ? { condition: e.condition } : undefined,
              style: { stroke: "#4f46e5", strokeWidth: 2 },
              animated: true,
            }))
          );
        }
      } finally {
        setLoadingWorkflow(false);
      }
    }
    loadWorkflow();
  }, [editId, setNodes, setEdges]);

  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNode(node);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
  }, []);

  function addNode(type: string, label: string) {
    const id = newNodeId();
    const newNode: Node = {
      id,
      type: "custom",
      position: { x: 250 + Math.random() * 100 - 50, y: 100 + nodes.length * 120 },
      data: { nodeType: type, label, config: {} },
    };
    setNodes((nds) => [...nds, newNode]);
  }

  function updateNodeConfig(key: string, value: string | number) {
    if (!selectedNode) return;
    setNodes((nds) =>
      nds.map((n) =>
        n.id === selectedNode.id
          ? { ...n, data: { ...n.data, config: { ...n.data.config, [key]: value } } }
          : n
      )
    );
    setSelectedNode((prev) =>
      prev ? { ...prev, data: { ...prev.data, config: { ...prev.data.config, [key]: value } } } : prev
    );
  }

  function updateNodeLabel(label: string) {
    if (!selectedNode) return;
    setNodes((nds) =>
      nds.map((n) => (n.id === selectedNode.id ? { ...n, data: { ...n.data, label } } : n))
    );
    setSelectedNode((prev) => (prev ? { ...prev, data: { ...prev.data, label } } : prev));
  }

  async function saveWorkflow(status: "DRAFT" | "ACTIVE") {
    setSaving(true);
    setSaveStatus("idle");
    try {
      const definition = {
        nodes: nodes.map((n) => ({
          id: n.id,
          type: n.data.nodeType,
          label: n.data.label,
          position: n.position,
          config: n.data.config,
        })),
        edges: edges.map((e) => ({
          source: e.source,
          target: e.target,
          condition: (e.data as { condition?: string } | undefined)?.condition,
        })),
      };

      const isEdit = !!workflowId;
      const url = isEdit ? `/api/workflows/${workflowId}` : "/api/workflows";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: workflowName, definition, status }),
      });

      if (!isEdit && res.ok) {
        const data = await res.json();
        setWorkflowId(data.workflow?.id ?? null);
      }

      if (!res.ok) throw new Error("Save failed");
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 3000);
    } catch {
      setSaveStatus("error");
    } finally {
      setSaving(false);
    }
  }

  const selectedNodeType = selectedNode?.data?.nodeType as string | undefined;
  const configFields = selectedNodeType ? CONFIG_FIELDS[selectedNodeType] ?? [] : [];

  return (
    <div className="h-[calc(100vh-2rem)] -mt-8 -mx-6 flex flex-col">
      {/* Top toolbar */}
      <div className="flex items-center gap-3 px-4 py-3 bg-[#161b27] border-b border-[#252d3d] flex-shrink-0">
        <input
          type="text"
          value={workflowName}
          onChange={(e) => setWorkflowName(e.target.value)}
          className="bg-transparent border-none text-slate-100 font-semibold text-sm focus:outline-none focus:bg-[#1e2535] focus:px-2 focus:rounded transition-all min-w-0 max-w-64"
          placeholder="Workflow name..."
        />
        <div className="h-5 w-px bg-[#252d3d]" />
        <div className="flex items-center gap-2 ml-auto">
          {saveStatus === "saved" && (
            <span className="text-xs text-green-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved
            </span>
          )}
          {saveStatus === "error" && (
            <span className="text-xs text-red-400">Save failed</span>
          )}
          <button
            onClick={() => saveWorkflow("DRAFT")}
            className="btn-secondary text-sm py-1.5"
            disabled={saving}
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save Draft
          </button>
          <button
            onClick={() => saveWorkflow("ACTIVE")}
            className="btn-primary text-sm py-1.5"
            disabled={saving}
          >
            <Play className="w-3.5 h-3.5" /> Publish
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Node palette */}
        <div className="w-56 bg-[#161b27] border-r border-[#252d3d] overflow-y-auto flex-shrink-0">
          <div className="p-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 px-1">
              Node Library
            </p>
            {NODE_PALETTE.map((group) => (
              <div key={group.category} className="mb-4">
                <p className="text-xs text-slate-600 uppercase tracking-wider font-medium mb-1.5 px-1">
                  {group.category}
                </p>
                <div className="space-y-1">
                  {group.items.map((item) => (
                    <button
                      key={`${item.type}-${item.label}`}
                      onClick={() => addNode(item.type, item.label)}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-sm text-slate-300 hover:bg-[#1e2535] hover:text-slate-100 transition-colors border border-transparent hover:border-[#252d3d]"
                      draggable
                    >
                      <div className={`p-1.5 rounded-md ${item.bg} flex-shrink-0`}>
                        <item.icon className={`w-3.5 h-3.5 ${item.color}`} />
                      </div>
                      <span className="truncate text-xs font-medium">{item.label}</span>
                      <ChevronRight className="w-3 h-3 text-slate-600 ml-auto" />
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Canvas */}
        <div className="flex-1" ref={reactFlowWrapper}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            onInit={setReactFlowInstance}
            nodeTypes={nodeTypes}
            fitView
            deleteKeyCode="Delete"
            defaultEdgeOptions={{
              style: { stroke: "#4f46e5", strokeWidth: 2 },
              animated: true,
            }}
          >
            <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#252d3d" />
            <Controls />
            <MiniMap
              nodeColor={() => "#6366f1"}
              maskColor="rgba(0,0,0,0.5)"
            />
          </ReactFlow>

          {nodes.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <Zap className="w-10 h-10 text-slate-700 mx-auto mb-3" />
                <p className="text-slate-500 text-sm font-medium">Click a node from the left panel to start building</p>
                <p className="text-slate-600 text-xs mt-1">Connect nodes by dragging from the handles</p>
              </div>
            </div>
          )}
        </div>

        {/* Config panel */}
        <div className="w-72 bg-[#161b27] border-l border-[#252d3d] overflow-y-auto flex-shrink-0">
          {selectedNode ? (
            <div className="p-4">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[#252d3d]">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Configure Node
                </span>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="label">Node Label</label>
                  <input
                    type="text"
                    className="input"
                    value={selectedNode.data.label ?? ""}
                    onChange={(e) => updateNodeLabel(e.target.value)}
                    placeholder="Node label..."
                  />
                </div>

                <div>
                  <label className="label">Type</label>
                  <div className="text-sm text-indigo-400 font-medium">{selectedNode.data.nodeType}</div>
                </div>

                {configFields.length > 0 && (
                  <>
                    <div className="border-t border-[#252d3d] pt-4">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                        Configuration
                      </p>
                      {configFields.map((field) => (
                        <div key={field.key} className="mb-3">
                          <label className="label">{field.label}</label>
                          {field.type === "textarea" ? (
                            <textarea
                              className="input h-24 resize-none"
                              placeholder={field.placeholder}
                              value={(selectedNode.data.config?.[field.key] as string) ?? ""}
                              onChange={(e) => updateNodeConfig(field.key, e.target.value)}
                            />
                          ) : (
                            <input
                              type={field.type}
                              className="input"
                              placeholder={field.placeholder}
                              value={(selectedNode.data.config?.[field.key] as string | number) ?? ""}
                              onChange={(e) =>
                                updateNodeConfig(
                                  field.key,
                                  field.type === "number" ? Number(e.target.value) : e.target.value
                                )
                              }
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {(selectedNodeType === "LLM" || selectedNodeType === "API_REQUEST") && (
                  <div className="border-t border-[#252d3d] pt-4">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                      Retry Policy
                    </p>
                    <div className="mb-3">
                      <label className="label">Max Attempts</label>
                      <input
                        type="number"
                        className="input"
                        placeholder="1"
                        min={1}
                        max={10}
                        value={(selectedNode.data.config?.maxAttempts as number) ?? ""}
                        onChange={(e) => updateNodeConfig("maxAttempts", Number(e.target.value))}
                      />
                    </div>
                    <div>
                      <label className="label">Backoff (seconds)</label>
                      <input
                        type="number"
                        className="input"
                        placeholder="3"
                        min={1}
                        value={(selectedNode.data.config?.backoffSeconds as number) ?? ""}
                        onChange={(e) => updateNodeConfig("backoffSeconds", Number(e.target.value))}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center p-6">
              <div className="w-12 h-12 bg-[#1e2535] rounded-xl flex items-center justify-center mb-3">
                <GitBranch className="w-5 h-5 text-slate-600" />
              </div>
              <p className="text-sm text-slate-500 font-medium">Select a node to configure</p>
              <p className="text-xs text-slate-600 mt-1">Click any node on the canvas</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function WorkflowBuilderPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen"><Loader2 className="w-6 h-6 text-indigo-400 animate-spin" /></div>}>
      <WorkflowBuilderContent />
    </Suspense>
  );
}
