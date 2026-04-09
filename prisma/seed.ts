import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const TEMPLATES = [
  {
    name: "Lead Follow-Up Agent",
    description: "Automatically score and follow up with incoming leads via webhook triggers",
    definition: {
      nodes: [
        {
          id: "trigger_1",
          type: "TRIGGER",
          label: "Webhook Trigger",
          position: { x: 250, y: 50 },
          config: { integration: "webhook", event: "lead.created" },
        },
        {
          id: "llm_1",
          type: "LLM",
          label: "Score Lead",
          position: { x: 250, y: 180 },
          config: {
            model: "gpt-4",
            prompt:
              "Analyze the following lead data and score this lead from 1-10 based on buying intent, company size, and role. Return JSON: { score: number, reason: string }",
          },
          retryPolicy: { maxAttempts: 2, backoffSeconds: 3 },
        },
        {
          id: "condition_1",
          type: "CONDITION",
          label: "High Value Lead?",
          position: { x: 250, y: 310 },
          config: { expression: "score >= 7" },
        },
        {
          id: "action_1",
          type: "API_REQUEST",
          label: "Create HubSpot Task",
          position: { x: 100, y: 440 },
          config: {
            provider: "hubspot",
            method: "POST",
            path: "/crm/v3/objects/tasks",
            body: { subject: "Follow up with high-value lead", status: "NOT_STARTED" },
          },
        },
        {
          id: "notify_1",
          type: "NOTIFICATION",
          label: "Notify Sales Team",
          position: { x: 400, y: 440 },
          config: { channel: "slack", message: "New low-value lead received — added to nurture sequence" },
        },
      ],
      edges: [
        { source: "trigger_1", target: "llm_1" },
        { source: "llm_1", target: "condition_1" },
        { source: "condition_1", target: "action_1", condition: "score >= 7" },
        { source: "condition_1", target: "notify_1", condition: "score < 7" },
      ],
    },
  },
  {
    name: "Support Ticket Triage Agent",
    description: "Classify incoming support tickets by urgency and route to the right team",
    definition: {
      nodes: [
        {
          id: "trigger_1",
          type: "TRIGGER",
          label: "New Ticket Webhook",
          position: { x: 250, y: 50 },
          config: { integration: "webhook", event: "ticket.created" },
        },
        {
          id: "llm_1",
          type: "LLM",
          label: "Classify Ticket",
          position: { x: 250, y: 180 },
          config: {
            model: "gpt-4",
            prompt:
              "Classify this support ticket. Return JSON: { urgency: 'low'|'medium'|'high'|'critical', category: string, suggestedTeam: string }",
          },
          retryPolicy: { maxAttempts: 3, backoffSeconds: 5 },
        },
        {
          id: "transform_1",
          type: "TRANSFORM",
          label: "Format Ticket Data",
          position: { x: 250, y: 310 },
          config: { mapping: { priority: "urgency", assignedTeam: "suggestedTeam" } },
        },
        {
          id: "action_1",
          type: "API_REQUEST",
          label: "Update Ticket in Zendesk",
          position: { x: 250, y: 440 },
          config: { provider: "zendesk", method: "PATCH", path: "/api/v2/tickets/{id}" },
        },
        {
          id: "notify_1",
          type: "NOTIFICATION",
          label: "Alert On-Call for Critical",
          position: { x: 100, y: 570 },
          config: { channel: "pagerduty", message: "Critical support ticket requires immediate attention" },
        },
      ],
      edges: [
        { source: "trigger_1", target: "llm_1" },
        { source: "llm_1", target: "transform_1" },
        { source: "transform_1", target: "action_1" },
        { source: "action_1", target: "notify_1", condition: "urgency === 'critical'" },
      ],
    },
  },
  {
    name: "Invoice Reminder Workflow",
    description: "Send automated payment reminders for overdue invoices at scheduled intervals",
    definition: {
      nodes: [
        {
          id: "trigger_1",
          type: "TRIGGER",
          label: "Schedule Trigger",
          position: { x: 250, y: 50 },
          config: { integration: "schedule", cron: "0 9 * * *", timezone: "UTC" },
        },
        {
          id: "action_1",
          type: "API_REQUEST",
          label: "Fetch Overdue Invoices",
          position: { x: 250, y: 180 },
          config: {
            provider: "stripe",
            method: "GET",
            path: "/v1/invoices",
            params: { status: "open", due_date_lt: "now" },
          },
        },
        {
          id: "loop_1",
          type: "LOOP",
          label: "For Each Invoice",
          position: { x: 250, y: 310 },
          config: { iterateOver: "invoices", itemVar: "invoice" },
        },
        {
          id: "condition_1",
          type: "CONDITION",
          label: "Days Overdue Check",
          position: { x: 250, y: 440 },
          config: { expression: "invoice.daysOverdue >= 7" },
        },
        {
          id: "notify_1",
          type: "NOTIFICATION",
          label: "Send Reminder Email",
          position: { x: 250, y: 570 },
          config: { channel: "email", template: "invoice_reminder", subject: "Invoice Payment Reminder" },
        },
        {
          id: "delay_1",
          type: "DELAY",
          label: "Wait 24 Hours",
          position: { x: 100, y: 570 },
          config: { seconds: 86400 },
        },
      ],
      edges: [
        { source: "trigger_1", target: "action_1" },
        { source: "action_1", target: "loop_1" },
        { source: "loop_1", target: "condition_1" },
        { source: "condition_1", target: "notify_1", condition: "daysOverdue >= 7" },
        { source: "condition_1", target: "delay_1", condition: "daysOverdue < 7" },
      ],
    },
  },
  {
    name: "CRM Update Automation",
    description: "Sync customer interactions across systems and keep CRM records up to date",
    definition: {
      nodes: [
        {
          id: "trigger_1",
          type: "TRIGGER",
          label: "Customer Event Webhook",
          position: { x: 250, y: 50 },
          config: { integration: "webhook", event: "customer.interaction" },
        },
        {
          id: "transform_1",
          type: "TRANSFORM",
          label: "Normalize Event Data",
          position: { x: 250, y: 180 },
          config: { normalize: true, outputFormat: "crm_record" },
        },
        {
          id: "action_1",
          type: "API_REQUEST",
          label: "Upsert Salesforce Contact",
          position: { x: 100, y: 310 },
          config: { provider: "salesforce", method: "PATCH", path: "/sobjects/Contact/{id}" },
          retryPolicy: { maxAttempts: 3, backoffSeconds: 10 },
        },
        {
          id: "action_2",
          type: "API_REQUEST",
          label: "Update HubSpot Deal",
          position: { x: 400, y: 310 },
          config: { provider: "hubspot", method: "PATCH", path: "/crm/v3/objects/deals/{id}" },
          retryPolicy: { maxAttempts: 3, backoffSeconds: 10 },
        },
        {
          id: "notify_1",
          type: "NOTIFICATION",
          label: "Log to Slack",
          position: { x: 250, y: 440 },
          config: { channel: "slack", message: "CRM records updated for customer {{customerId}}" },
        },
      ],
      edges: [
        { source: "trigger_1", target: "transform_1" },
        { source: "transform_1", target: "action_1" },
        { source: "transform_1", target: "action_2" },
        { source: "action_1", target: "notify_1" },
      ],
    },
  },
  {
    name: "Social Content Pipeline",
    description: "Generate and schedule social media content using AI across multiple platforms",
    definition: {
      nodes: [
        {
          id: "trigger_1",
          type: "TRIGGER",
          label: "Weekly Schedule",
          position: { x: 250, y: 50 },
          config: { integration: "schedule", cron: "0 8 * * MON", timezone: "America/New_York" },
        },
        {
          id: "action_1",
          type: "API_REQUEST",
          label: "Fetch Blog Posts",
          position: { x: 250, y: 180 },
          config: { provider: "cms", method: "GET", path: "/api/posts", params: { status: "published", limit: 5 } },
        },
        {
          id: "loop_1",
          type: "LOOP",
          label: "For Each Post",
          position: { x: 250, y: 310 },
          config: { iterateOver: "posts", itemVar: "post" },
        },
        {
          id: "llm_1",
          type: "LLM",
          label: "Generate Social Copy",
          position: { x: 250, y: 440 },
          config: {
            model: "gpt-4",
            prompt:
              "Create engaging social media posts for Twitter, LinkedIn, and Instagram based on this blog post. Keep each platform's tone appropriate. Return JSON with keys: twitter, linkedin, instagram",
          },
          retryPolicy: { maxAttempts: 2, backoffSeconds: 5 },
        },
        {
          id: "action_2",
          type: "API_REQUEST",
          label: "Schedule Posts via Buffer",
          position: { x: 250, y: 570 },
          config: { provider: "buffer", method: "POST", path: "/1/updates/create.json" },
        },
      ],
      edges: [
        { source: "trigger_1", target: "action_1" },
        { source: "action_1", target: "loop_1" },
        { source: "loop_1", target: "llm_1" },
        { source: "llm_1", target: "action_2" },
      ],
    },
  },
];

async function main() {
  console.log("🌱 Seeding AgentFlow database...");

  // Demo user
  const passwordHash = await bcrypt.hash("Demo@12345!", 12);
  const user = await prisma.user.upsert({
    where: { email: "demo@agentflow.dev" },
    update: {},
    create: {
      email: "demo@agentflow.dev",
      name: "Demo User",
      passwordHash,
    },
  });
  console.log(`✅ Demo user: ${user.email}`);

  // Demo agent
  const agent = await prisma.agent.upsert({
    where: { id: "demo-agent-001" },
    update: {},
    create: {
      id: "demo-agent-001",
      name: "Demo AI Agent",
      description: "A general-purpose agent for workflow automation demos",
      config: { model: "gpt-4", temperature: 0.7, maxTokens: 2000 },
      userId: user.id,
    },
  });
  console.log(`✅ Demo agent: ${agent.name}`);

  // Template workflows
  for (const template of TEMPLATES) {
    const existing = await prisma.workflow.findFirst({
      where: { name: template.name, userId: user.id, isTemplate: true },
    });
    if (!existing) {
      await prisma.workflow.create({
        data: {
          name: template.name,
          description: template.description,
          status: "ACTIVE",
          definition: template.definition,
          isTemplate: true,
          userId: user.id,
          agentId: agent.id,
        },
      });
      console.log(`✅ Template: ${template.name}`);
    } else {
      console.log(`⏭️  Template already exists: ${template.name}`);
    }
  }

  // Sample usage events
  const eventTypes = ["workflow.created", "workflow.run", "integration.connected", "user.login"];
  for (const eventType of eventTypes) {
    await prisma.usageEvent.create({
      data: {
        userId: user.id,
        eventType,
        metadata: { source: "seed", timestamp: new Date().toISOString() },
      },
    });
  }
  console.log("✅ Sample usage events created");

  console.log("\n✨ Seed complete! Demo credentials:");
  console.log("   Email:    demo@agentflow.dev");
  console.log("   Password: Demo@12345!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
