/**
 * 模型适配层的最小抽象。
 * Sprint 0 的 reference capability 不依赖网络；后续 Capability 可通过这个接口接入
 * 任意 OpenAI-compatible Chat Completions 网关（DeepSeek/OpenAI-compatible/self-hosted）。
 */
export interface JsonModelRequest {
  system: string;
  user: string;
  temperature?: number;
  model?: string;
}

export interface JsonModelClient {
  readonly id: string;
  completeJson<T>(request: JsonModelRequest): Promise<T>;
}

export interface OpenAIModelConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export class OpenAICompatibleJsonClient implements JsonModelClient {
  readonly id: string;
  private readonly config: OpenAIModelConfig;

  constructor(config: OpenAIModelConfig) {
    this.config = config;
    this.id = `openai-compatible:${config.model}`;
  }

  async completeJson<T>(request: JsonModelRequest): Promise<T> {
    const url = `${this.config.baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${this.config.apiKey}`
      },
      body: JSON.stringify({
        model: request.model ?? this.config.model,
        temperature: request.temperature ?? 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: request.system },
          { role: "user", content: request.user }
        ]
      })
    });
    if (!response.ok) {
      throw new Error(`Model request failed: ${response.status} ${await response.text()}`);
    }
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("Model response did not contain message content");
    return JSON.parse(content) as T;
  }
}

export class MockJsonClient implements JsonModelClient {
  readonly id = "mock-json";
  private readonly payload: unknown;

  constructor(payload: unknown) {
    this.payload = payload;
  }

  async completeJson<T>(): Promise<T> {
    return this.payload as T;
  }
}

export function createModelClientFromEnv(env: NodeJS.ProcessEnv = process.env): JsonModelClient | null {
  if (!env.LLM_API_KEY || !env.LLM_MODEL) return null;
  return new OpenAICompatibleJsonClient({
    baseUrl: env.LLM_BASE_URL ?? "https://api.openai.com/v1",
    apiKey: env.LLM_API_KEY,
    model: env.LLM_MODEL
  });
}
