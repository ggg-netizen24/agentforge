import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

// Use string literals to avoid dependency on generated Prisma enums at compile time
type RunStatus = "QUEUED" | "RUNNING" | "SUCCESS" | "FAILED" | "RETRYING";
type NodeType = "TRIGGER" | "CONDITION" | "API_REQUEST" | "LLM" | "TRANSFORM" | "LOOP" | "DELAY" | "NOTIFICATION" | "WEBHOOK";

// TODO: Replace inline processing with BullMQ/Temporal for production.
// Swap processRun call in enqueueWorkflowRun with: await queue.add("run", { runId })
export async function enqueueWorkflowRun(
  workflowId: string,
  _userId: string,
  triggerData?: Record<string, unknown>
): Promise<string> {
  const run = await prisma.workflowRun.create({
    data: {
      workflowId,
      status: "QUEUED",
      triggerData: (triggerData ?? {}) as Prisma.InputJsonValue,
    },
  });

  // Fire-and-forget for MVP inline execution
  processRun(run.id).catch((err) => {
    console.error(`[Execution] Unhandled error in run ${run.id}:`, err);
  });

  return run.id;
}

export async function logStep(params: {
  runId: string;
  nodeId: string;
  nodeType: NodeType;
  status: RunStatus;
  message?: string;
  inputData?: Record<string, unknown>;
  outputData?: Record<string, unknown>;
  attempt?: number;
}): Promise<void> {
  await prisma.runLog.create({
    data: {
      runId: params.runId,
      nodeId: params.nodeId,
      nodeType: params.nodeType,
      status: params.status,
      message: params.message,
      inputData: params.inputData as Prisma.InputJsonValue | undefined,
      outputData: params.outputData as Prisma.InputJsonValue | undefined,
      attempt: params.attempt ?? 1,
    },
  });
}

interface WorkflowNode {
  id: string;
  type: NodeType;
  label?: string;
  config?: Record<string, unknown>;
  retryPolicy?: { maxAttempts: number; backoffSeconds: number };
}

interface WorkflowEdge {
  source: string;
  target: string;
  condition?: string;
}

interface WorkflowDefinition {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function executeNode(
  node: WorkflowNode,
  context: Record<string, unknown>
): Promise<Record<string, unknown>> {
  switch (node.type) {
    case "TRIGGER":
      return { triggered: true, timestamp: new Date().toISOString() };

    case "LLM":
      // TODO: Integrate with Anthropic/OpenAI SDK using node.config.model + node.config.prompt
      return {
        result: `Processed: ${node.config?.prompt ?? ""}`,
        score: Math.floor(Math.random() * 10) + 1,
        model: node.config?.model ?? "gpt-4",
      };

    case "API_REQUEST":
      // TODO: Make real HTTP request using node.config.provider, method, path, body
      return {
        provider: node.config?.provider,
        path: node.config?.path,
        method: node.config?.method ?? "GET",
        status: 200,
        data: { id: `mock_${Date.now()}`, success: true },
      };

    case "CONDITION": {
      const expression = node.config?.expression as string | undefined;
      // TODO: Evaluate expression against context safely (e.g., via vm.runInNewContext)
      return { matched: true, expression };
    }

    case "TRANSFORM":
      return { transformed: true, output: context.nodeOutputs };

    case "DELAY": {
      const seconds = (node.config?.seconds as number) ?? 1;
      // Cap at 5s in MVP to avoid long-running serverless functions
      await sleep(Math.min(seconds * 1000, 5_000));
      return { delayed: true, requestedSeconds: seconds };
    }

    case "NOTIFICATION":
      // TODO: Send via email/Slack/PagerDuty based on node.config.channel
      console.log(`[Notification] channel=${node.config?.channel} msg=${node.config?.message}`);
      return { sent: true, channel: node.config?.channel };

    case "WEBHOOK":
      // TODO: POST payload to node.config.url with optional auth headers
      return { delivered: true, url: node.config?.url };

    case "LOOP":
      return { iterations: node.config?.count ?? 1 };

    default:
      return { executed: true };
  }
}

export async function processRun(runId: string): Promise<void> {
  const run = await prisma.workflowRun.findUnique({
    where: { id: runId },
    include: { workflow: true },
  });

  if (!run) throw new Error(`Run ${runId} not found`);

  await prisma.workflowRun.update({
    where: { id: runId },
    data: { status: "RUNNING", startedAt: new Date() },
  });

  const definition = run.workflow.definition as unknown as WorkflowDefinition;

  if (!definition?.nodes?.length) {
    await prisma.workflowRun.update({
      where: { id: runId },
      data: {
        status: "FAILED",
        errorMessage: "Workflow definition has no nodes",
        completedAt: new Date(),
      },
    });
    return;
  }

  const { nodes, edges } = definition;

  // Build adjacency map for graph traversal
  const adjacency = new Map<string, string[]>();
  for (const edge of edges) {
    const targets = adjacency.get(edge.source) ?? [];
    targets.push(edge.target);
    adjacency.set(edge.source, targets);
  }

  const triggerNode = nodes.find((n) => n.type === "TRIGGER");
  if (!triggerNode) {
    await prisma.workflowRun.update({
      where: { id: runId },
      data: {
        status: "FAILED",
        errorMessage: "No TRIGGER node found in workflow definition",
        completedAt: new Date(),
      },
    });
    return;
  }

  const context: Record<string, unknown> = {
    triggerData: run.triggerData ?? {},
    nodeOutputs: {} as Record<string, unknown>,
  };

  // MVP: sequential BFS traversal
  // TODO: Upgrade to parallel DAG execution with topological sort for production
  const visited = new Set<string>();
  const queue: string[] = [triggerNode.id];

  try {
    while (queue.length > 0) {
      const nodeId = queue.shift()!;
      if (visited.has(nodeId)) continue;
      visited.add(nodeId);

      const node = nodes.find((n) => n.id === nodeId);
      if (!node) continue;

      const maxAttempts = node.retryPolicy?.maxAttempts ?? 1;
      const backoffSeconds = node.retryPolicy?.backoffSeconds ?? 3;

      let succeeded = false;
      let lastError: Error | null = null;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        if (attempt > 1) {
          await logStep({
            runId,
            nodeId,
            nodeType: node.type,
            status: "RETRYING",
            message: `Retry ${attempt}/${maxAttempts} after ${backoffSeconds}s backoff`,
            attempt,
          });
          await sleep(backoffSeconds * 1000);
        }

        try {
          const output = await executeNode(node, context);
          (context.nodeOutputs as Record<string, unknown>)[nodeId] = output;

          await logStep({
            runId,
            nodeId,
            nodeType: node.type,
            status: "SUCCESS",
            message: "Node executed successfully",
            outputData: output,
            attempt,
          });

          succeeded = true;
          break;
        } catch (err) {
          lastError = err instanceof Error ? err : new Error(String(err));
        }
      }

      if (!succeeded) {
        await logStep({
          runId,
          nodeId,
          nodeType: node.type,
          status: "FAILED",
          message: lastError?.message ?? "Unknown error",
          attempt: maxAttempts,
        });

        await prisma.workflowRun.update({
          where: { id: runId },
          data: {
            status: "FAILED",
            errorMessage: `Node "${node.label ?? nodeId}" failed after ${maxAttempts} attempts: ${lastError?.message}`,
            completedAt: new Date(),
          },
        });
        return;
      }

      // Enqueue downstream nodes
      const nextIds = adjacency.get(nodeId) ?? [];
      for (const nextId of nextIds) {
        if (!visited.has(nextId)) queue.push(nextId);
      }
    }

    await prisma.workflowRun.update({
      where: { id: runId },
      data: {
        status: "SUCCESS",
        outputData: context.nodeOutputs as Prisma.InputJsonValue,
        completedAt: new Date(),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await prisma.workflowRun.update({
      where: { id: runId },
      data: { status: "FAILED", errorMessage: message, completedAt: new Date() },
    });
  }
}
