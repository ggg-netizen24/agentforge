import Link from "next/link";
import {
  Zap,
  GitBranch,
  Play,
  RotateCcw,
  Plug,
  ScrollText,
  LayoutTemplate,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

const features = [
  {
    icon: GitBranch,
    title: "Visual Workflow Builder",
    description: "Drag-and-drop canvas to design multi-step AI agent workflows without writing a line of code.",
    color: "text-indigo-400",
    bg: "bg-indigo-500/10",
  },
  {
    icon: Play,
    title: "Multi-Step Execution",
    description: "Orchestrate triggers, conditions, LLM calls, API requests, and notifications in sequence.",
    color: "text-green-400",
    bg: "bg-green-500/10",
  },
  {
    icon: RotateCcw,
    title: "Smart Retry Policies",
    description: "Configure per-node retry attempts and exponential backoff to handle transient failures gracefully.",
    color: "text-amber-400",
    bg: "bg-amber-500/10",
  },
  {
    icon: Plug,
    title: "Native Integrations",
    description: "Connect HubSpot, Stripe, Slack, Salesforce, and dozens more with encrypted credential storage.",
    color: "text-blue-400",
    bg: "bg-blue-500/10",
  },
  {
    icon: ScrollText,
    title: "Real-Time Run Logs",
    description: "Monitor every workflow execution with detailed step-by-step logs, status, and error traces.",
    color: "text-purple-400",
    bg: "bg-purple-500/10",
  },
  {
    icon: LayoutTemplate,
    title: "Template Library",
    description: "Start from production-ready templates for lead follow-up, support triage, invoicing, and more.",
    color: "text-pink-400",
    bg: "bg-pink-500/10",
  },
];

const plans = [
  {
    name: "Starter",
    price: "$0",
    period: "forever",
    description: "For individuals and small projects",
    features: ["5 active workflows", "500 runs/month", "2 integrations", "7-day log retention", "Community support"],
    cta: "Start Free",
    href: "/signup",
    highlight: false,
  },
  {
    name: "Pro",
    price: "$49",
    period: "per month",
    description: "For growing teams with serious automation needs",
    features: [
      "Unlimited workflows",
      "10,000 runs/month",
      "Unlimited integrations",
      "90-day log retention",
      "Priority email support",
      "Advanced retry policies",
      "Webhook triggers",
    ],
    cta: "Start 14-Day Trial",
    href: "/signup",
    highlight: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "contact us",
    description: "For organizations requiring scale and compliance",
    features: [
      "Unlimited everything",
      "SLA guarantees",
      "SSO / SAML",
      "Audit logs export",
      "Dedicated support",
      "Custom integrations",
      "On-premise option",
    ],
    cta: "Contact Sales",
    href: "mailto:sales@agentflow.dev",
    highlight: false,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0f1117] text-slate-100">
      {/* Nav */}
      <nav className="border-b border-[#252d3d] sticky top-0 z-50 bg-[#0f1117]/90 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-2 text-xl font-bold">
            <Zap className="w-5 h-5 text-indigo-400" />
            <span>AgentFlow</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm text-slate-400 hover:text-slate-200 transition-colors px-3 py-2"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="btn-primary text-sm"
            >
              Get Started <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20 text-center">
        <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 rounded-full px-4 py-1.5 text-sm text-indigo-300 mb-8">
          <Zap className="w-3.5 h-3.5" />
          AI-native workflow automation
        </div>
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight mb-6">
          Automate Your{" "}
          <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            AI Agent
          </span>{" "}
          Workflows
        </h1>
        <p className="text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
          Build, run, and monitor intelligent multi-step workflows with a visual drag-and-drop builder.
          Connect your apps, define conditions, and let AI agents do the work.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/signup" className="btn-primary text-base px-6 py-3">
            Start Building Free <ArrowRight className="w-5 h-5" />
          </Link>
          <Link href="/login" className="btn-secondary text-base px-6 py-3">
            View Demo
          </Link>
        </div>
        {/* Hero visual */}
        <div className="mt-16 relative">
          <div className="bg-[#161b27] border border-[#252d3d] rounded-2xl p-6 max-w-4xl mx-auto shadow-2xl">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-3 h-3 rounded-full bg-red-500/60" />
              <div className="w-3 h-3 rounded-full bg-amber-500/60" />
              <div className="w-3 h-3 rounded-full bg-green-500/60" />
              <span className="text-xs text-slate-500 ml-2">Workflow Builder — Lead Follow-Up Agent</span>
            </div>
            <div className="bg-[#0f1117] rounded-xl h-64 flex items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0" style={{
                backgroundImage: "radial-gradient(circle, #252d3d 1px, transparent 1px)",
                backgroundSize: "24px 24px"
              }} />
              {/* Fake nodes */}
              <div className="relative flex items-center gap-8">
                {[
                  { label: "Webhook Trigger", color: "border-green-500", bg: "bg-green-500/10", text: "text-green-400" },
                  { label: "Score Lead (LLM)", color: "border-purple-500", bg: "bg-purple-500/10", text: "text-purple-400" },
                  { label: "Create Task", color: "border-blue-500", bg: "bg-blue-500/10", text: "text-blue-400" },
                ].map((node, i) => (
                  <div key={i} className="relative flex items-center">
                    {i > 0 && (
                      <div className="absolute -left-9 w-8 h-px bg-[#252d3d]" />
                    )}
                    <div className={`border ${node.color} ${node.bg} rounded-lg px-4 py-2.5 w-40 text-center`}>
                      <div className={`text-xs font-medium ${node.text}`}>{node.label}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">Everything you need to automate with AI</h2>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">
            A complete platform for building production-grade AI agent workflows.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => (
            <div key={feature.title} className="card p-6 hover:border-[#334155] transition-colors">
              <div className={`inline-flex p-2.5 rounded-lg ${feature.bg} mb-4`}>
                <feature.icon className={`w-5 h-5 ${feature.color}`} />
              </div>
              <h3 className="font-semibold text-slate-100 mb-2">{feature.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 border-t border-[#252d3d]">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">Simple, transparent pricing</h2>
          <p className="text-slate-400 text-lg">Start free. Upgrade as you scale.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`card p-6 flex flex-col ${
                plan.highlight
                  ? "border-indigo-500/50 ring-1 ring-indigo-500/30 relative"
                  : ""
              }`}
            >
              {plan.highlight && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-600 text-white text-xs font-medium px-3 py-1 rounded-full">
                  Most Popular
                </div>
              )}
              <div className="mb-6">
                <h3 className="font-bold text-lg mb-1">{plan.name}</h3>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-3xl font-bold">{plan.price}</span>
                  <span className="text-slate-400 text-sm">/{plan.period}</span>
                </div>
                <p className="text-slate-400 text-sm">{plan.description}</p>
              </div>
              <ul className="space-y-3 flex-1 mb-6">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href={plan.href}
                className={plan.highlight ? "btn-primary justify-center" : "btn-secondary justify-center"}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#252d3d] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-slate-400">
            <Zap className="w-4 h-4 text-indigo-400" />
            <span className="font-medium text-slate-200">AgentFlow</span>
            <span className="text-slate-600">·</span>
            <span className="text-sm">© {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-slate-500">
            <Link href="/login" className="hover:text-slate-300 transition-colors">Login</Link>
            <Link href="/signup" className="hover:text-slate-300 transition-colors">Sign Up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
