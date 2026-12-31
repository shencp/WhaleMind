import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { createOhubClientFromEnv, OhubClient, OhubError } from "./ohub.js";
import type {
  ChatMessage,
  ChatRequest,
  ChatResult,
  MediaJobRecord,
  MediaKind,
  MediaStatus,
  ModelCallMeta,
  ModelPricingSummary,
  ModelProtocol,
  ModelRoute,
  ModelRunRecord,
  ModelTier,
  OhubBalance,
  StructuredRequest,
  StructuredResult,
  UsageLedgerEntry
} from "./types.js";

export const DEFAULT_MODEL_ROUTES: Record<ModelTier, ModelRoute> = {
  T0: {
    tier: "T0",
    models: ["deepseek-v4-flash", "qwen3.5-flash"],
    maxOutputTokens: 800,
    temperature: 0.2,
    timeoutMs: 90_000
  },
  T1: {
    tier: "T1",
    models: ["deepseek-v4-flash", "qwen3.5-flash"],
    maxOutputTokens: 1400,
    temperature: 0.35,
    timeoutMs: 120_000
  },
  T2: {
    tier: "T2",
    models: ["doubao-seed-2-1-lite-260915", "deepseek-v4-flash"],
    maxOutputTokens: 1800,
    temperature: 0.2,
    timeoutMs: 180_000
  },
  T3: {
    tier: "T3",
    models: ["qwen3.5-flash", "doubao-seed-2-1-lite-260915"],
    maxOutputTokens: 1400,
    temperature: 0.2,
    timeoutMs: 180_000
  },
  T6: {
    tier: "T6",
    models: ["qwen3.5-flash", "deepseek-v4-flash"],
    maxOutputTokens: 1000,
    temperature: 0,
    timeoutMs: 120_000
  }
};

const ROUTE_ENV: Record<ModelTier, string> = {
  T0: "AI_MODEL_T0",
  T1: "AI_MODEL_T1",
  T2: "AI_MODEL_T2",
  T3: "AI_MODEL_T3",
  T6: "AI_MODEL_T6"
};

export const DEFAULT_MEDIA_MODELS: Partial<Record<MediaKind, string>> = {
  image: "tt-image-2.5"
};

export interface AiUsageSink {
  putModelRun(run: ModelRunRecord): void;
  listModelRuns(workspaceId: string): ModelRunRecord[];
  putUsageLedger(entry: UsageLedgerEntry): void;
  listMediaJobs(workspaceId: string): MediaJobRecord[];
  putMediaJob(job: MediaJobRecord): void;
}

export interface ModelGatewayOptions {
  env?: NodeJS.ProcessEnv;
  workspaceId: string;
  sink?: AiUsageSink;
  client?: OhubClient;
  fetchImpl?: typeof fetch;
  minBalance?: number;
}

export interface GatewayMediaRequest {
  kind: MediaKind;
  prompt: string;
  model?: string;
  params?: Record<string, unknown>;
  requestKey?: string;
  timeoutMs?: number;
}

export class AiGatewayError extends Error {
  readonly code: string;
  readonly retryable: boolean;
  readonly status?: number;

  constructor(message: string, options: { code: string; retryable?: boolean; status?: number }) {
    super(message);
    this.name = "AiGatewayError";
    this.code = options.code;
    this.retryable = options.retryable ?? false;
    this.status = options.status;
  }
}

function envModelList(env: NodeJS.ProcessEnv, key: string, fallback: string[]): string[] {
  const value = env[key];
  if (!value) return fallback;
  const models = value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return models.length > 0 ? models : fallback;
}

export function resolveModelRoutes(env: NodeJS.ProcessEnv = process.env): ModelRoute[] {
  return (Object.keys(DEFAULT_MODEL_ROUTES) as ModelTier[]).map((tier) => ({
    ...DEFAULT_MODEL_ROUTES[tier],
    models: envModelList(env, ROUTE_ENV[tier], DEFAULT_MODEL_ROUTES[tier].models)
  }));
}

function endpointFor(protocol: ModelProtocol, model: string): string {
  if (protocol === "anthropic") return "/v1/messages";
  if (protocol === "gemini") return `/v1beta/models/${model}:generateContent`;
  return "/v1/chat/completions";
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function errorCode(error: unknown): string {
  if (error instanceof OhubError) return error.code;
  if (error instanceof AiGatewayError) return error.code;
  return "unknown_error";
}

function isAuthOrBalanceError(error: unknown): boolean {
  if (error instanceof OhubError) {
    if (error.status === 402) return true;
    return ["insufficient_balance", "authentication_error", "recharge_required", "api_edit_not_allowed"].includes(error.code);
  }
  return error instanceof AiGatewayError && error.code === "insufficient_balance";
}

function stripJsonFence(text: string): string {
  const trimmed = text.trim();
  const fence = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return (fence?.[1] ?? trimmed).trim();
}

function parseJsonText(text: string): unknown {
  const cleaned = stripJsonFence(text);
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("Model output is not valid JSON");
  }
}

export class ModelGateway {
  readonly routes: ModelRoute[];
  readonly workspaceId: string;
  readonly minBalance: number;
  private readonly client?: OhubClient;
  private readonly sink?: AiUsageSink;
  private readonly env: NodeJS.ProcessEnv;
  private readonly mediaModels: Partial<Record<MediaKind, string>>;
  private readonly dailyCostLimit: number;

  constructor(options: ModelGatewayOptions) {
    this.env = options.env ?? process.env;
    this.workspaceId = options.workspaceId;
    this.sink = options.sink;
    this.client = options.client ?? createOhubClientFromEnv(this.env, options.fetchImpl) ?? undefined;
    this.routes = resolveModelRoutes(this.env);
    this.minBalance = options.minBalance ?? Number(this.env.AI_MIN_BALANCE ?? 0.05);
    this.mediaModels = {
      ...DEFAULT_MEDIA_MODELS,
      image: this.env.AI_MODEL_IMAGE || DEFAULT_MEDIA_MODELS.image,
      video: this.env.AI_MODEL_VIDEO || undefined,
      audio: this.env.AI_MODEL_AUDIO || undefined
    };
    this.dailyCostLimit = Number(this.env.AI_DAILY_COST_LIMIT ?? 1);
  }

  get configured(): boolean {
    return Boolean(this.client);
  }

  routeFor(tier: ModelTier): ModelRoute {
    const route = this.routes.find((item) => item.tier === tier);
    if (!route) throw new AiGatewayError(`Unknown model tier: ${tier}`, { code: "unknown_tier" });
    return route;
  }

  mediaModelFor(kind: MediaKind): string | undefined {
    return this.mediaModels[kind];
  }

  async getBalance(): Promise<OhubBalance> {
    if (!this.client) throw new AiGatewayError("OHUB is not configured", { code: "not_configured" });
    return this.client.getBalance();
  }

  async getPricing(model: string): Promise<ModelPricingSummary> {
    if (!this.client) throw new AiGatewayError("OHUB is not configured", { code: "not_configured" });
    return this.client.getPricing(model);
  }

  private async precheckBalance(): Promise<void> {
    if (!this.client) throw new AiGatewayError("OHUB is not configured", { code: "not_configured" });
    let balance: OhubBalance;
    try {
      balance = await this.client.getBalance();
    } catch {
      // The paid call will surface its own error. A transient balance lookup
      // outage should not make the whole gateway unusable.
      return;
    }
    if (balance.balance < this.minBalance) {
      throw new AiGatewayError(
        `OHUB balance ${balance.balance} is below the safety floor ${this.minBalance}`,
        { code: "insufficient_balance", retryable: false }
      );
    }
    if (this.sink && Number.isFinite(this.dailyCostLimit) && this.dailyCostLimit > 0) {
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);
      const since = today.toISOString();
      const spent = [...this.sink.listModelRuns(this.workspaceId), ...this.sink.listMediaJobs(this.workspaceId)]
        .filter((item) => item.createdAt >= since)
        .reduce((sum, item) => sum + item.costUnits, 0);
      if (spent >= this.dailyCostLimit) {
        throw new AiGatewayError(
          `Daily AI budget ${this.dailyCostLimit} credits is exhausted`,
          { code: "daily_budget_exceeded", retryable: false }
        );
      }
    }
  }

  private async estimateCost(model: string, promptTokens: number, completionTokens: number): Promise<{ costUnits: number; costEstimated: boolean }> {
    if (!this.client) return { costUnits: 0, costEstimated: false };
    try {
      const pricing = await this.client.getPricing(model);
      if (pricing.inputTokenPrice === null || pricing.outputTokenPrice === null) {
        return { costUnits: 0, costEstimated: false };
      }
      return {
        costUnits: (promptTokens * pricing.inputTokenPrice + completionTokens * pricing.outputTokenPrice) / 1_000_000,
        costEstimated: true
      };
    } catch {
      return { costUnits: 0, costEstimated: false };
    }
  }

  private async invoke(
    model: string,
    tier: ModelTier,
    taskKind: string,
    messages: ChatMessage[],
    maxOutputTokens: number,
    temperature: number,
    timeoutMs: number,
    brainRunId?: string
  ): Promise<{ content: string; meta: ModelCallMeta }> {
    if (!this.client) throw new AiGatewayError("OHUB is not configured", { code: "not_configured" });
    const started = Date.now();
    const protocol = await this.client.resolveProtocol(model);
    try {
      const response = await this.client.chat({
        model,
        messages,
        maxOutputTokens,
        temperature,
        timeoutMs,
        protocol
      });
      const latencyMs = Date.now() - started;
      const cost = await this.estimateCost(model, response.promptTokens, response.completionTokens);
      const meta: ModelCallMeta = {
        provider: "ohub",
        model,
        tier,
        protocol,
        endpoint: response.endpoint,
        taskKind,
        latencyMs,
        promptTokens: response.promptTokens,
        completionTokens: response.completionTokens,
        totalTokens: response.totalTokens,
        costUnits: cost.costUnits,
        costEstimated: cost.costEstimated,
        finishReason: response.finishReason
      };
      // `brainRunId` is retained by the caller through the meta; see recordRun.
      void brainRunId;
      return { content: response.content, meta };
    } catch (error) {
      if (error instanceof OhubError) throw error;
      if (error instanceof AiGatewayError) throw error;
      throw new AiGatewayError(errorMessage(error), { code: "model_call_failed", retryable: true });
    }
  }

  private recordRun(
    model: string,
    tier: ModelTier,
    taskKind: string,
    brainRunId: string | undefined,
    status: ModelRunRecord["status"],
    meta?: ModelCallMeta,
    error?: { code?: string; message?: string }
  ): void {
    const now = new Date().toISOString();
    const runId = randomUUID();
    const run: ModelRunRecord = {
      id: runId,
      workspaceId: this.workspaceId,
      ...(brainRunId ? { brainRunId } : {}),
      taskKind,
      tier,
      provider: "ohub",
      model,
      protocol: meta?.protocol ?? "openai",
      endpoint: meta?.endpoint ?? "",
      status,
      promptTokens: meta?.promptTokens ?? 0,
      completionTokens: meta?.completionTokens ?? 0,
      totalTokens: meta?.totalTokens ?? 0,
      costUnits: meta?.costUnits ?? 0,
      costEstimated: meta?.costEstimated ?? false,
      latencyMs: meta?.latencyMs ?? 0,
      finishReason: meta?.finishReason,
      errorCode: error?.code,
      errorMessage: error?.message,
      createdAt: now
    };
    if (!this.sink) return;
    try {
      this.sink.putModelRun(run);
      if (run.totalTokens > 0 || run.costUnits > 0) {
        this.sink.putUsageLedger({
          id: randomUUID(),
          workspaceId: this.workspaceId,
          modelRunId: runId,
          unit: "tokens",
          quantity: run.totalTokens,
          amount: run.costUnits,
          currency: "OHUB_CREDIT",
          createdAt: now
        });
      }
    } catch {
      // Usage logging must never destroy an otherwise successful model result.
    }
  }

  async chat(request: ChatRequest): Promise<ChatResult> {
    if (!this.client) throw new AiGatewayError("OHUB is not configured", { code: "not_configured" });
    const route = this.routeFor(request.tier);
    await this.precheckBalance();
    const maxTokens = Math.min(request.maxOutputTokens ?? route.maxOutputTokens, route.maxOutputTokens * 2);
    const temperature = request.temperature ?? route.temperature;
    let lastError: unknown;
    for (const model of route.models) {
      try {
        const invoked = await this.invoke(
          model,
          request.tier,
          request.taskKind,
          request.messages,
          maxTokens,
          temperature,
          route.timeoutMs,
          request.brainRunId
        );
        this.recordRun(model, request.tier, request.taskKind, request.brainRunId, "success", invoked.meta);
        return { content: invoked.content, meta: invoked.meta };
      } catch (error) {
        this.recordRun(model, request.tier, request.taskKind, request.brainRunId, "error", undefined, {
          code: errorCode(error),
          message: errorMessage(error)
        });
        lastError = error;
        if (isAuthOrBalanceError(error)) break;
      }
    }
    if (lastError instanceof OhubError) {
      throw new AiGatewayError(lastError.message, { code: lastError.code, retryable: lastError.retryable, status: lastError.status });
    }
    if (lastError instanceof AiGatewayError) throw lastError;
    throw new AiGatewayError(errorMessage(lastError ?? "All models failed"), { code: "all_models_failed", retryable: true });
  }

  async structured<T>(request: StructuredRequest<T>): Promise<StructuredResult<T>> {
    if (!this.client) throw new AiGatewayError("OHUB is not configured", { code: "not_configured" });
    const route = this.routeFor(request.tier);
    await this.precheckBalance();
    const maxTokens = Math.min(request.maxOutputTokens ?? route.maxOutputTokens, route.maxOutputTokens * 2);
    const temperature = request.temperature ?? route.temperature;
    const allowSchemaRetry = request.retryOnSchemaError !== false;
    let lastError: unknown;

    for (const model of route.models) {
      let repairMessages: ChatMessage[] | undefined;
      for (let attempt = 0; attempt < (allowSchemaRetry ? 2 : 1); attempt += 1) {
        const messages: ChatMessage[] = repairMessages ?? [
          { role: "system", content: request.system },
          { role: "user", content: request.user }
        ];
        let invoked: { content: string; meta: ModelCallMeta };
        try {
          invoked = await this.invoke(
            model,
            request.tier,
            request.taskKind,
            messages,
            maxTokens,
            temperature,
            route.timeoutMs,
            request.brainRunId
          );
        } catch (error) {
          this.recordRun(model, request.tier, request.taskKind, request.brainRunId, "error", undefined, {
            code: errorCode(error),
            message: errorMessage(error)
          });
          lastError = error;
          if (isAuthOrBalanceError(error)) {
            if (lastError instanceof OhubError) {
              throw new AiGatewayError(lastError.message, { code: lastError.code, retryable: lastError.retryable, status: lastError.status });
            }
            throw lastError instanceof AiGatewayError ? lastError : new AiGatewayError(errorMessage(error), { code: "model_call_failed", retryable: true });
          }
          repairMessages = undefined;
          break;
        }

        try {
          const parsed = parseJsonText(invoked.content);
          const validated = request.schema.safeParse(parsed);
          if (validated.success) {
            this.recordRun(model, request.tier, request.taskKind, request.brainRunId, "success", invoked.meta);
            return { data: validated.data, meta: invoked.meta };
          }
          const issue = validated.error.issues
            .slice(0, 6)
            .map((item) => `${item.path.join(".") || "response"}: ${item.message}`)
            .join("; ");
          this.recordRun(model, request.tier, request.taskKind, request.brainRunId, "error", invoked.meta, {
            code: "invalid_schema",
            message: issue
          });
          lastError = new AiGatewayError(`Model output failed schema validation: ${issue}`, { code: "invalid_schema", retryable: true });
          if (attempt === 0 && allowSchemaRetry) {
            repairMessages = [
              ...messages,
              { role: "assistant", content: invoked.content.slice(0, 3000) },
              {
                role: "user",
                content: `Your previous answer did not match the required JSON shape (${issue}). Return only one corrected JSON object matching the schema.`
              }
            ];
          }
        } catch (error) {
          this.recordRun(model, request.tier, request.taskKind, request.brainRunId, "error", invoked.meta, {
            code: "invalid_json",
            message: errorMessage(error)
          });
          lastError = new AiGatewayError(`Model output was not valid JSON: ${errorMessage(error)}`, {
            code: "invalid_json",
            retryable: true
          });
          if (attempt === 0 && allowSchemaRetry) {
            repairMessages = [
              ...messages,
              { role: "assistant", content: invoked.content.slice(0, 3000) },
              {
                role: "user",
                content: "Your previous answer was not valid JSON. Return only one valid JSON object, without markdown fences or commentary."
              }
            ];
          }
        }
      }
    }

    if (lastError instanceof OhubError) {
      throw new AiGatewayError(lastError.message, { code: lastError.code, retryable: lastError.retryable, status: lastError.status });
    }
    if (lastError instanceof AiGatewayError) throw lastError;
    throw new AiGatewayError(errorMessage(lastError ?? "All models failed"), { code: "all_models_failed", retryable: true });
  }

  async generateMedia(request: GatewayMediaRequest): Promise<MediaJobRecord> {
    if (!this.client) throw new AiGatewayError("OHUB is not configured", { code: "not_configured" });
    const requestKey = request.requestKey?.trim() || randomUUID();
    if (this.sink) {
      const existing = this.sink
        .listMediaJobs(this.workspaceId)
        .find((job) => job.requestKey === requestKey);
      if (existing) return existing;
    }
    const model = request.model?.trim() || this.mediaModelFor(request.kind);
    if (!model) throw new AiGatewayError(`No media model configured for ${request.kind}`, { code: "media_model_required" });
    await this.precheckBalance();
    const now = new Date().toISOString();
    const jobBase = {
      id: randomUUID(),
      workspaceId: this.workspaceId,
      requestKey,
      kind: request.kind,
      model,
      prompt: request.prompt,
      params: request.params ?? {},
      createdAt: now,
      updatedAt: now
    };
    try {
      const submitted = await this.client.submitMedia({
        model,
        prompt: request.prompt,
        params: request.params,
        timeoutMs: request.timeoutMs
      });
      const job: MediaJobRecord = {
        ...jobBase,
        taskId: submitted.taskId,
        state: "submitted",
        resultUrls: [],
        costUnits: 0,
        refunded: false
      };
      try {
        this.sink?.putMediaJob(job);
      } catch {}
      return job;
    } catch (error) {
      const failed: MediaJobRecord = {
        ...jobBase,
        taskId: "",
        state: "failed",
        resultUrls: [],
        costUnits: 0,
        refunded: false,
        error: errorMessage(error)
      };
      try {
        this.sink?.putMediaJob(failed);
      } catch {}
      throw error instanceof AiGatewayError
        ? error
        : new AiGatewayError(errorMessage(error), { code: errorCode(error), retryable: error instanceof OhubError ? error.retryable : true });
    }
  }

  async getMediaStatus(taskId: string): Promise<MediaStatus> {
    if (!this.client) throw new AiGatewayError("OHUB is not configured", { code: "not_configured" });
    const status = await this.client.getMediaStatus(taskId);
    if (this.sink) {
      const existing = this.sink.listMediaJobs(this.workspaceId).find((job) => job.taskId === taskId);
      if (existing) {
        const updated: MediaJobRecord = {
          ...existing,
          state: status.state,
          resultUrls: status.resultUrls,
          costUnits: status.costUnits,
          refunded: status.refunded,
          error: status.error,
          updatedAt: new Date().toISOString()
        };
        try {
          this.sink.putMediaJob(updated);
        } catch {}
      }
    }
    return status;
  }

  listMediaJobs(): MediaJobRecord[] {
    return this.sink?.listMediaJobs(this.workspaceId) ?? [];
  }

  async listModels(type?: "chat" | "image" | "video" | "audio"): Promise<Record<string, unknown>[]> {
    if (!this.client) throw new AiGatewayError("OHUB is not configured", { code: "not_configured" });
    return this.client.listModels(type);
  }
}

export function createModelGatewayFromEnv(options: Omit<ModelGatewayOptions, "env"> & { env?: NodeJS.ProcessEnv }): ModelGateway {
  return new ModelGateway({ ...options, env: options.env ?? process.env });
}
