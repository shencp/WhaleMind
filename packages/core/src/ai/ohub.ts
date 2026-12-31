import type {
  ChatMessage,
  MediaKind,
  MediaStatus,
  ModelPricingSummary,
  ModelProtocol,
  OhubBalance
} from "./types.js";

const DEFAULT_BASE_URL = "https://api.lk888.ai/api";

export class OhubError extends Error {
  readonly status?: number;
  readonly code: string;
  readonly retryable: boolean;

  constructor(message: string, options: { status?: number; code?: string; retryable?: boolean } = {}) {
    super(message);
    this.name = "OhubError";
    this.status = options.status;
    this.code = options.code ?? "ohub_error";
    this.retryable = options.retryable ?? true;
  }
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function numberValue(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function modelPath(name: string): string {
  // OHUB explicitly supports slashes in model names (e.g. kimi/kimi-k2.7-code).
  return name.split("/").map(encodeURIComponent).join("/");
}

function errorFromResponse(status: number, payload: unknown, fallbackText: string): OhubError {
  const record = asRecord(payload);
  const nested = asRecord(record?.error);
  const message =
    (typeof nested?.message === "string" && nested.message) ||
    (typeof record?.msg === "string" && record.msg) ||
    (typeof record?.message === "string" && record.message) ||
    fallbackText.slice(0, 500) ||
    `OHUB request failed (${status})`;
  const code =
    (typeof nested?.code === "string" && nested.code) ||
    (typeof record?.code === "string" || typeof record?.code === "number" ? String(record.code) : "") ||
    `http_${status}`;
  const retryable = ![401, 402, 403, 422].includes(status);
  return new OhubError(message, { status, code, retryable });
}

function chatTextFromContent(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((part) => {
      const record = asRecord(part);
      return typeof record?.text === "string" ? record.text : "";
    })
    .join("");
}

export interface OhubChatResponse {
  content: string;
  protocol: ModelProtocol;
  endpoint: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  finishReason?: string;
}

export interface OhubClientOptions {
  apiKey: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

/**
 * Thin OHUB adapter. It supports the three chat protocols advertised by OHUB
 * (OpenAI-compatible, Anthropic Messages, Gemini generateContent) and the
 * asynchronous media API. Caching is process-local; no secrets are logged.
 */
export class OhubClient {
  readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly fetchImpl: typeof fetch;
  private readonly defaultTimeoutMs: number;
  private readonly detailCache = new Map<string, Record<string, unknown>>();
  private readonly pricingCache = new Map<string, ModelPricingSummary>();

  constructor(options: OhubClientOptions) {
    this.apiKey = options.apiKey;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.defaultTimeoutMs = options.timeoutMs ?? 120_000;
  }

  private async request(
    method: "GET" | "POST",
    path: string,
    body?: Record<string, unknown>,
    timeoutMs = this.defaultTimeoutMs
  ): Promise<Record<string, unknown>> {
    let response: Response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method,
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${this.apiKey}`,
          ...(body ? { "Content-Type": "application/json" } : {})
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new OhubError(`OHUB network error: ${message}`, { code: "network_error", retryable: true });
    }
    const text = await response.text();
    let payload: unknown;
    try {
      payload = text ? JSON.parse(text) : {};
    } catch {
      payload = undefined;
    }
    if (!response.ok) throw errorFromResponse(response.status, payload, text);
    const record = asRecord(payload);
    if (!record) throw new OhubError("OHUB returned an empty or non-JSON response", { code: "invalid_response" });
    // Some business errors are returned with HTTP 200 and a non-zero code.
    if (record.error) throw errorFromResponse(response.status, record, text);
    if (record.code !== undefined && ![0, 200].includes(numberValue(record.code, -1))) {
      throw errorFromResponse(response.status, record, text);
    }
    return record;
  }

  async getBalance(): Promise<OhubBalance> {
    const data = await this.request("GET", "/v1/skills/balance", undefined, 30_000);
    const source = asRecord(data.data) ?? data;
    if (typeof source.balance !== "number") throw new OhubError("OHUB balance response has no balance", { code: "invalid_response" });
    const quota = asRecord(source.api_key_quota);
    return {
      balance: source.balance,
      unit: typeof source.unit === "string" ? source.unit : "算力",
      used: typeof quota?.used === "number" ? quota.used : undefined,
      limit: typeof quota?.limit === "number" ? quota.limit : undefined
    };
  }

  async getModelDetail(model: string): Promise<Record<string, unknown>> {
    const cached = this.detailCache.get(model);
    if (cached) return cached;
    const data = await this.request("GET", `/v1/skills/models/${modelPath(model)}`, undefined, 30_000);
    const source = asRecord(data.data) ?? data;
    this.detailCache.set(model, source);
    return source;
  }

  async resolveProtocol(model: string): Promise<ModelProtocol> {
    try {
      const detail = await this.getModelDetail(model);
      const apiFormat = typeof detail.api_format === "string" ? detail.api_format : "";
      if (apiFormat === "anthropic" || apiFormat === "gemini" || apiFormat === "openai") return apiFormat;
      const endpointFormat = asArray(detail.api_endpoints)
        .map((item) => asRecord(item)?.format)
        .find((item): item is string => typeof item === "string");
      if (endpointFormat === "anthropic" || endpointFormat === "gemini") return endpointFormat;
      if (endpointFormat?.startsWith("openai")) return "openai";
    } catch {
      // The chat call itself will produce the actionable error. Default to the
      // most widely supported protocol so a missing detail does not hard-fail.
    }
    return "openai";
  }

  async chat(input: {
    model: string;
    messages: ChatMessage[];
    maxOutputTokens?: number;
    temperature?: number;
    timeoutMs?: number;
    protocol?: ModelProtocol;
  }): Promise<OhubChatResponse> {
    const protocol = input.protocol ?? (await this.resolveProtocol(input.model));
    const timeoutMs = input.timeoutMs ?? this.defaultTimeoutMs;
    const maxTokens = input.maxOutputTokens ?? 1200;
    const temperature = input.temperature ?? 0.2;

    if (protocol === "anthropic") {
      const system = input.messages.filter((message) => message.role === "system").map((message) => message.content).join("\n\n");
      const messages = input.messages
        .filter((message) => message.role !== "system")
        .map((message) => ({ role: message.role === "assistant" ? "assistant" : "user", content: message.content }));
      const data = await this.request(
        "POST",
        "/v1/messages",
        {
          model: input.model,
          max_tokens: maxTokens,
          temperature,
          ...(system ? { system } : {}),
          messages
        },
        timeoutMs
      );
      const response = asRecord(data.data) ?? data;
      const content = asArray(response.content)
        .map((part) => {
          const record = asRecord(part);
          return record?.type === "text" && typeof record.text === "string" ? record.text : "";
        })
        .join("");
      if (!content) throw new OhubError("OHUB Anthropic response contained no text", { code: "empty_response" });
      const usage = asRecord(response.usage);
      const promptTokens = numberValue(usage?.input_tokens);
      const completionTokens = numberValue(usage?.output_tokens);
      return {
        content,
        protocol,
        endpoint: "/v1/messages",
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens,
        finishReason: typeof response.stop_reason === "string" ? response.stop_reason : undefined
      };
    }

    if (protocol === "gemini") {
      const system = input.messages.filter((message) => message.role === "system").map((message) => message.content).join("\n\n");
      const contents = input.messages
        .filter((message) => message.role !== "system")
        .map((message) => ({
          role: message.role === "assistant" ? "model" : "user",
          parts: [{ text: message.content }]
        }));
      const data = await this.request(
        "POST",
        `/v1beta/models/${modelPath(input.model)}:generateContent`,
        {
          ...(system ? { system_instruction: { parts: [{ text: system }] } } : {}),
          contents,
          generationConfig: { temperature, maxOutputTokens: maxTokens }
        },
        timeoutMs
      );
      const response = asRecord(data.data) ?? data;
      const candidate = asRecord(asArray(response.candidates)[0]);
      const contentRecord = asRecord(candidate?.content);
      const content = asArray(contentRecord?.parts)
        .map((part) => {
          const record = asRecord(part);
          return typeof record?.text === "string" ? record.text : "";
        })
        .join("");
      if (!content) throw new OhubError("OHUB Gemini response contained no text", { code: "empty_response" });
      const usage = asRecord(response.usageMetadata);
      const promptTokens = numberValue(usage?.promptTokenCount);
      const completionTokens = numberValue(usage?.candidatesTokenCount);
      return {
        content,
        protocol,
        endpoint: `/v1beta/models/${modelPath(input.model)}:generateContent`,
        promptTokens,
        completionTokens,
        totalTokens: numberValue(usage?.totalTokenCount, promptTokens + completionTokens),
        finishReason: typeof candidate?.finishReason === "string" ? candidate.finishReason : undefined
      };
    }

    const data = await this.request(
      "POST",
      "/v1/chat/completions",
      {
        model: input.model,
        messages: input.messages,
        max_tokens: maxTokens,
        temperature
      },
      timeoutMs
    );
    const response = asRecord(data.data) ?? data;
    const choice = asRecord(asArray(response.choices)[0]);
    const message = asRecord(choice?.message);
    const content = chatTextFromContent(message?.content);
    if (!content) throw new OhubError("OHUB chat response contained no text", { code: "empty_response" });
    const usage = asRecord(response.usage);
    const promptTokens = numberValue(usage?.prompt_tokens);
    const completionTokens = numberValue(usage?.completion_tokens);
    return {
      content,
      protocol,
      endpoint: "/v1/chat/completions",
      promptTokens,
      completionTokens,
      totalTokens: numberValue(usage?.total_tokens, promptTokens + completionTokens),
      finishReason: typeof choice?.finish_reason === "string" ? choice.finish_reason : undefined
    };
  }

  async getPricing(model: string): Promise<ModelPricingSummary> {
    const cached = this.pricingCache.get(model);
    if (cached) return cached;
    const data = await this.request("GET", `/v1/skills/models/${modelPath(model)}/pricing`, undefined, 30_000);
    const response = asRecord(data.data) ?? data;
    const groups = asArray(response.channel_groups)
      .map(asRecord)
      .filter((group): group is Record<string, unknown> => Boolean(group));
    const active = groups.filter((group) => group.is_active === true);
    const candidates = active.length > 0 ? active : groups;
    const numericPrices = (key: string) =>
      candidates
        .map((group) => group[key])
        .filter((value): value is number => typeof value === "number" && Number.isFinite(value) && value > 0);
    const min = (values: number[]) => (values.length > 0 ? Math.min(...values) : null);
    const summary: ModelPricingSummary = {
      inputTokenPrice: min(numericPrices("input_token_price")),
      outputTokenPrice: min(numericPrices("output_token_price")),
      perCallPrice: min(numericPrices("base_price")),
      perSecondPrice: min(numericPrices("reference_video_price_per_second")),
      activeGroups: active.length
    };
    this.pricingCache.set(model, summary);
    return summary;
  }

  async listModels(type?: "chat" | "image" | "video" | "audio"): Promise<Record<string, unknown>[]> {
    const path = type ? `/v1/skills/models?type=${encodeURIComponent(type)}` : "/v1/skills/models";
    const data = await this.request("GET", path, undefined, 60_000);
    const response = asRecord(data.data) ?? data;
    return asArray(response.models)
      .map(asRecord)
      .filter((item): item is Record<string, unknown> => Boolean(item));
  }

  async submitMedia(input: {
    model: string;
    prompt: string;
    params?: Record<string, unknown>;
    timeoutMs?: number;
  }): Promise<{ taskId: string; raw: Record<string, unknown> }> {
    const data = await this.request(
      "POST",
      "/v1/media/generate",
      {
        model: input.model,
        prompt: input.prompt,
        ...(input.params && Object.keys(input.params).length > 0 ? { params: input.params } : {})
      },
      input.timeoutMs ?? this.defaultTimeoutMs
    );
    const payload = asRecord(data.data) ?? data;
    const taskId = payload.task_id ?? payload.taskId;
    if (taskId === undefined || taskId === null || String(taskId).trim() === "") {
      throw new OhubError("OHUB media response has no task_id", { code: "invalid_response" });
    }
    return { taskId: String(taskId), raw: payload };
  }

  async getMediaStatus(taskId: string): Promise<MediaStatus> {
    const data = await this.request("GET", `/v1/skills/task-status?task_id=${encodeURIComponent(taskId)}`, undefined, 30_000);
    const payload = asRecord(data.data) ?? data;
    const rawState = String(payload.state ?? payload.status ?? "pending");
    const isFinal = payload.is_final === true;
    const normalized = rawState.toLowerCase();
    const state: MediaStatus["state"] = isFinal
      ? normalized.includes("fail") || normalized.includes("error")
        ? "failed"
        : "success"
      : normalized.includes("running") || normalized.includes("process") || normalized.includes("generat")
        ? "running"
        : "submitted";
    const urls = [
      ...asArray(payload.result_urls).filter((url): url is string => typeof url === "string"),
      ...(typeof payload.result_url === "string" ? [payload.result_url] : [])
    ].filter((url, index, all) => url && all.indexOf(url) === index);
    return {
      taskId,
      state,
      rawState,
      isFinal,
      resultUrls: urls,
      costUnits: numberValue(payload.cost),
      refunded: payload.refunded === true,
      error: typeof payload.error === "string" ? payload.error : undefined,
      raw: payload
    };
  }

  /** Helper used by the gateway to keep model calls consistent. */
  get mediaKinds(): MediaKind[] {
    return ["image", "video", "audio"];
  }
}

export function createOhubClientFromEnv(
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl?: typeof fetch
): OhubClient | null {
  const apiKey = env.OHUB_API_KEY || env.API_KEY || env.LLM_API_KEY;
  if (!apiKey) return null;
  return new OhubClient({
    apiKey,
    baseUrl: env.OHUB_BASE_URL || env.LLM_BASE_URL || DEFAULT_BASE_URL,
    fetchImpl
  });
}
