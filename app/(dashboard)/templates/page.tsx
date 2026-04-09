"use client";

import { useState, useEffect } from "react";
import { Copy, Loader2, ArrowRight, Zap, Users, FileText, Database, Share2 } from "lucide-react";
import { useRouter } from "next/navigation";

interface Template {
  id: string;
  name: string;
  description?: string;
  definition: object;
}

const TEMPLATE_META: Record<string, { icon: React.ElementType; color: string; bg: string; category: string; nodes: number }> = {
  "Lead Follow-Up Agent":       { icon: Users,    color: "text-green-400",  bg: "bg-green-500/10",  category: "Sales",    nodes: 5 },
  "Support Ticket Triage Agent": { icon: Zap,      color: "text-blue-400",   bg: "bg-blue-500/10",   category: "Support",  nodes: 5 },
  "Invoice Reminder Workflow":  { icon: FileText, color: "text-amber-400",  bg: "bg-amber-500/10",  category: "Finance",  nodes: 6 },
  "CRM Update Automation":      { icon: Database, color: "text-indigo-400", bg: "bg-indigo-500/10", category: "CRM",      nodes: 5 },
  "Social Content Pipeline":    { icon: Share2,   color: "text-pink-400",   bg: "bg-pink-500/10",   category: "Marketing",nodes: 5 },
};

const CATEGORIES = ["All", "Sales", "Support", "Finance", "CRM", "Marketing"];

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("All");
  const [creating, setCreating] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch("/api/workflows?template=true");
      const data = await res.json();
      setTemplates(data.workflows ?? []);
      setLoading(false);
    }
    load();
  }, []);

  async function useTemplate(template: Template) {
    setCreating(template.id);
    try {
      const res = await fetch("/api/workflows", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${template.name} (copy)`,
          description: template.description,
          definition: template.definition,
          status: "DRAFT",
        }),
      });
      if (res.ok) {
        router.push("/workflows");
      }
    } finally {
      setCreating(null);
    }
  }

  const filtered = templates.filter((t) => {
    if (category === "All") return true;
    const meta = TEMPLATE_META[t.name];
    return meta?.category === category;
  });

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Templates</h1>
        <p className="text-slate-400 text-sm mt-1">
          Start from a production-ready workflow template and customize it for your needs
        </p>
      </div>

      {/* Category filter */}
      <div className="flex gap-1 p-1 bg-[#161b27] border border-[#252d3d] rounded-lg w-fit">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              category === cat ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <Copy className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400">No templates found. Run the seed script to populate templates.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((template) => {
            const meta = TEMPLATE_META[template.name];
            const Icon = meta?.icon ?? Copy;
            return (
              <div
                key={template.id}
                className="card p-5 hover:border-[#334155] transition-all group relative overflow-hidden"
              >
                {/* Gradient decoration */}
                <div className={`absolute top-0 right-0 w-24 h-24 ${meta?.bg ?? "bg-indigo-500/5"} rounded-bl-[80px] opacity-50`} />

                <div className={`inline-flex p-2.5 rounded-xl ${meta?.bg ?? "bg-indigo-500/10"} mb-4`}>
                  <Icon className={`w-5 h-5 ${meta?.color ?? "text-indigo-400"}`} />
                </div>

                <div className="flex items-start justify-between mb-1">
                  <h3 className="font-semibold text-slate-100 text-sm leading-snug pr-2">{template.name}</h3>
                  {meta?.category && (
                    <span className="badge-info flex-shrink-0">{meta.category}</span>
                  )}
                </div>

                <p className="text-xs text-slate-500 mb-4 leading-relaxed">{template.description}</p>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">{meta?.nodes ?? "?"} nodes</span>
                  <button
                    onClick={() => useTemplate(template)}
                    disabled={creating === template.id}
                    className="btn-primary text-xs py-1.5 px-3"
                  >
                    {creating === template.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>Use Template <ArrowRight className="w-3.5 h-3.5" /></>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
