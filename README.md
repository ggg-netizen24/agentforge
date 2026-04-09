# AgentFlow — AI Agent Workflow Automation Platform

A production-ready MVP SaaS application for building, running, and monitoring multi-step AI agent workflows.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser Client                        │
│  React 19 + Next.js App Router + ReactFlow + Tailwind CSS   │
└────────────────────────────┬────────────────────────────────┘
                             │ HTTPS
┌────────────────────────────▼────────────────────────────────┐
│                      Next.js Server                          │
│  App Router (RSC) · Route Handlers · Server Actions          │
│  NextAuth v5 (JWT sessions) · Middleware (route protection)  │
└────────────────────────────┬────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────┐
│                       Core Libraries                         │
│  lib/auth.ts        — NextAuth config (credentials)         │
│  lib/db.ts          — Prisma singleton                       │
│  lib/encryption.ts  — AES-256-GCM encrypt/decrypt           │
│  lib/execution.ts   — Workflow execution engine              │
│  lib/rate-limiter.ts— In-memory rate limiting               │
│  lib/audit.ts       — Audit log helper                       │
│  lib/validations.ts — Zod schemas                           │
└────────────────────────────┬────────────────────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────┐
│                      PostgreSQL via Prisma                    │
│  User · Workflow · WorkflowRun · RunLog · Integration        │
│  Agent · UsageEvent · AuditLog · PasswordResetToken          │
│  + NextAuth models (Account, Session, VerificationToken)     │
└─────────────────────────────────────────────────────────────┘
```

---

## Folder Structure

```
agentflow/
├── app/
│   ├── (auth)/                    # Public auth pages
│   │   ├── layout.tsx
│   │   ├── login/page.tsx
│   │   ├── signup/page.tsx
│   │   ├── forgot-password/page.tsx
│   │   └── reset-password/page.tsx
│   ├── (dashboard)/               # Protected SaaS pages
│   │   ├── layout.tsx             # Auth guard + DashboardLayout
│   │   ├── dashboard/page.tsx     # Stats + activity feed
│   │   ├── workflows/
│   │   │   ├── page.tsx           # Workflows list
│   │   │   └── builder/page.tsx   # ReactFlow builder
│   │   ├── runs/page.tsx          # Run monitoring
│   │   ├── integrations/page.tsx  # Integration management
│   │   ├── templates/page.tsx     # Template library
│   │   ├── settings/page.tsx      # Account settings
│   │   └── billing/page.tsx       # Subscription & billing
│   ├── api/
│   │   ├── auth/
│   │   │   ├── [...nextauth]/route.ts
│   │   │   ├── register/route.ts
│   │   │   ├── forgot-password/route.ts
│   │   │   └── reset-password/route.ts
│   │   ├── workflows/
│   │   │   ├── route.ts           # GET list, POST create
│   │   │   └── [id]/route.ts      # GET, PATCH, DELETE
│   │   ├── integrations/route.ts  # GET list, POST create
│   │   ├── runs/route.ts          # GET runs
│   │   └── webhooks/[integration]/route.ts
│   ├── layout.tsx                 # Root layout + SessionProvider
│   ├── globals.css                # Tailwind + custom classes
│   └── page.tsx                   # Marketing landing page
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx            # Nav sidebar
│   │   └── DashboardLayout.tsx    # Layout wrapper
│   └── workflow-builder/
│       └── CustomNode.tsx         # ReactFlow custom node
├── lib/
│   ├── auth.ts                    # NextAuth configuration
│   ├── db.ts                      # Prisma client singleton
│   ├── encryption.ts              # AES-256-GCM utilities
│   ├── execution.ts               # Workflow execution engine
│   ├── rate-limiter.ts            # In-memory rate limiter
│   ├── audit.ts                   # Audit log helper
│   └── validations.ts             # Zod validation schemas
├── prisma/
│   ├── schema.prisma              # Full data model
│   └── seed.ts                    # Demo data seed
├── middleware.ts                  # Route protection
├── package.json
├── tsconfig.json
├── next.config.ts
├── tailwind.config.ts
├── postcss.config.js
└── .env.example
```

---

## Schema Overview

| Model               | Purpose |
|---------------------|---------|
| `User`              | Authentication & ownership |
| `Account`           | OAuth provider accounts (NextAuth) |
| `Session`           | Active sessions (NextAuth) |
| `VerificationToken` | Email verification (NextAuth) |
| `PasswordResetToken`| Secure password reset flow |
| `Agent`             | Named AI agent configurations |
| `Workflow`          | Workflow definitions (JSON), versioned |
| `WorkflowRun`       | Individual execution instances |
| `RunLog`            | Step-level logs per run |
| `Integration`       | Third-party connections (credentials encrypted) |
| `UsageEvent`        | Billing-ready usage tracking |
| `AuditLog`          | Security audit trail |

### Enums

```
WorkflowStatus: DRAFT | ACTIVE | PAUSED
RunStatus:      QUEUED | RUNNING | SUCCESS | FAILED | RETRYING
NodeType:       TRIGGER | CONDITION | API_REQUEST | LLM | TRANSFORM | LOOP | DELAY | NOTIFICATION | WEBHOOK
```

---

## API Overview

| Method | Endpoint                          | Auth | Description |
|--------|-----------------------------------|------|-------------|
| POST   | `/api/auth/register`              | No   | Create account (Zod validated, bcrypt) |
| POST   | `/api/auth/forgot-password`       | No   | Request password reset link |
| POST   | `/api/auth/reset-password`        | No   | Reset password with token |
| GET    | `/api/workflows`                  | Yes  | List user's workflows |
| POST   | `/api/workflows`                  | Yes  | Create workflow |
| GET    | `/api/workflows/[id]`             | Yes  | Get workflow + runs |
| PATCH  | `/api/workflows/[id]`             | Yes  | Update workflow (increments version) |
| DELETE | `/api/workflows/[id]`             | Yes  | Delete workflow |
| GET    | `/api/integrations`               | Yes  | List integrations (secrets redacted) |
| POST   | `/api/integrations`               | Yes  | Connect integration (AES-256 encrypted) |
| GET    | `/api/runs`                       | Yes  | List runs with filters |
| POST   | `/api/webhooks/[integration]`     | HMAC | Receive webhook, trigger workflow runs |

---

## Sample Workflow JSON

```json
{
  "name": "Lead Follow-Up Agent",
  "status": "ACTIVE",
  "definition": {
    "nodes": [
      {
        "id": "trigger_1",
        "type": "TRIGGER",
        "label": "Webhook Trigger",
        "config": { "integration": "webhook", "event": "lead.created" }
      },
      {
        "id": "llm_1",
        "type": "LLM",
        "label": "Score Lead",
        "config": {
          "model": "gpt-4",
          "prompt": "Score this lead from 1-10 based on buying intent. Return JSON: { score: number, reason: string }"
        },
        "retryPolicy": { "maxAttempts": 2, "backoffSeconds": 3 }
      },
      {
        "id": "condition_1",
        "type": "CONDITION",
        "label": "High Value?",
        "config": { "expression": "score >= 7" }
      },
      {
        "id": "action_1",
        "type": "API_REQUEST",
        "label": "Create HubSpot Task",
        "config": { "provider": "hubspot", "method": "POST", "path": "/crm/v3/objects/tasks" }
      }
    ],
    "edges": [
      { "source": "trigger_1", "target": "llm_1" },
      { "source": "llm_1", "target": "condition_1" },
      { "source": "condition_1", "target": "action_1", "condition": "score >= 7" }
    ]
  }
}
```

---

## Local Setup

### Prerequisites
- Node.js 20+
- PostgreSQL 15+
- pnpm / npm / yarn

### 1. Clone and install

```bash
cd agentflow
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:
```
DATABASE_URL="postgresql://user:password@localhost:5432/agentflow"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="$(openssl rand -base64 32)"
ENCRYPTION_KEY="$(openssl rand -hex 32)"
```

### 3. Database setup

```bash
npm run prisma:migrate      # Run migrations
npm run prisma:generate     # Generate Prisma client
npm run prisma:seed         # Seed demo data
```

### 4. Start development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

**Demo credentials:**
- Email: `demo@agentflow.dev`
- Password: `Demo@12345!`

---

## Environment Variables

| Variable          | Required | Description |
|-------------------|----------|-------------|
| `DATABASE_URL`    | Yes      | PostgreSQL connection string |
| `NEXTAUTH_URL`    | Yes      | App base URL (e.g. `http://localhost:3000`) |
| `NEXTAUTH_SECRET` | Yes      | Secret for JWT signing (min 32 chars) |
| `ENCRYPTION_KEY`  | Yes      | 32-byte hex key for AES-256-GCM (64 hex chars) |

Generate secure values:
```bash
# NEXTAUTH_SECRET
openssl rand -base64 32

# ENCRYPTION_KEY (must be exactly 64 hex characters)
openssl rand -hex 32
```

---

## Tech Stack

| Layer         | Technology |
|---------------|------------|
| Framework     | Next.js 15 (App Router) |
| Language      | TypeScript 5 |
| UI            | React 19 + Tailwind CSS 3 |
| Flow Builder  | ReactFlow 11 |
| Auth          | NextAuth v5 beta |
| ORM           | Prisma 6 |
| Database      | PostgreSQL |
| Validation    | Zod |
| Encryption    | Node.js `crypto` (AES-256-GCM) |
| Password hash | bcryptjs (cost factor 12) |
| Icons         | Lucide React |

---

## Production Considerations

- **Queue**: Replace inline `processRun()` with BullMQ or Temporal (see comment in `lib/execution.ts`)
- **Email**: Add Resend/Nodemailer for password reset and notifications
- **Secrets**: Move to AWS Secrets Manager or Vault in production
- **Rate limiting**: Replace in-memory store with Redis for multi-instance deployments
- **Monitoring**: Add Sentry for error tracking, Datadog/Grafana for metrics
- **CI/CD**: Add GitHub Actions for test + deploy pipeline
