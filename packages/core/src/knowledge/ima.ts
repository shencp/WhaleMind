import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const DEFAULT_OPENAPI_BASE = "https://ima.qq.com";
const DEFAULT_MCP_URL = "https://ima.qq.com/mcp";
const DEFAULT_KNOWLEDGE_BASE_IDS = ["ima_kb_k80SFR2t"];
const IMA_SKILL_VERSION = "1.1.11";

export class ImaKnowledgeError extends Error {
  readonly code: string;
  readonly status?: number;

  constructor(message: string, options: { code?: string; status?: number } = {}) {
    super(message);
    this.name = "ImaKnowledgeError";
    this.code = options.code ?? "ima_error";
    this.status = options.status;
  }
}

export interface ImaKnowledgeBase {
  id: string;
  name: string;
  description: string;
  recommendedQuestions: string[];
}

export interface KnowledgeSearchHit {
  title: string;
  snippet: string;
  knowledgeBase: string;
  url?: string;
  score?: number;
  source: "mcp" | "openapi";
}

export interface KnowledgeSearchResult {
  mode: "mcp" | "openapi";
  hits: KnowledgeSearchHit[];
  /** True when the OpenAPI fallback could only return titles, not source text. */
  titlesOnly: boolean;
}

export interface KnowledgeProviderStatus {
  connected: boolean;
  mcpAvailable: boolean;
  openApiConfigured: boolean;
  knowledgeBases: Omit<ImaKnowledgeBase, "id">[];
  message?: string;
}

export interface ImaKnowledgeOptions {
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
  knowledgeBaseIds?: string[];
  mcpToken?: string;
  openApiBaseUrl?: string;
  mcpUrl?: string;
}

interface OpenApiCredentials {
  clientId: string;
  apiKey: string;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

function readFileSafe(filePath: string): string {
  try {
    return fs.readFileSync(filePath, "utf8").trim();
  } catch {
    return "";
  }
}

function stripBearerPrefix(value: string): string {
  return value.trim().replace(/^Bearer\s+/i, "").trim();
}

function parseKnowledgeBaseIds(env: NodeJS.ProcessEnv): string[] {
  const raw = env.IMA_KNOWLEDGE_BASE_IDS;
  if (!raw) return DEFAULT_KNOWLEDGE_BASE_IDS;
  const ids = raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return ids.length > 0 ? ids : DEFAULT_KNOWLEDGE_BASE_IDS;
}

/** Official IMA OpenAPI credentials: environment first, then the skill config files. */
function resolveOpenApiCredentials(env: NodeJS.ProcessEnv): OpenApiCredentials | undefined {
  const configDir = path.join(os.homedir(), ".config", "ima");
  const clientId =
    env.IMA_OPENAPI_CLIENTID ||
    env.IMA_CLIENT_ID ||
    readFileSafe(path.join(configDir, "client_id"));
  const apiKey =
    env.IMA_OPENAPI_APIKEY ||
    env.IMA_API_KEY ||
    readFileSafe(path.join(configDir, "api_key"));
  return clientId && apiKey ? { clientId, apiKey } : undefined;
}

// The IMA MCP connector is a local WorkBuddy capability. The helper below reads
// its read-only connector state and decrypts the bearer token in memory. It
// never writes, logs, or returns the token to a client. Deployments can set
// IMA_MCP_TOKEN explicitly instead of relying on a local WorkBuddy install.
const CONNECTOR_ID = "ima-mcp";
const HKDF_INFO = Buffer.from("workbuddy-oauth-credentials-v1", "utf8");
const AAD_SERVER_KEY = `connector-states:headerOverrides:${CONNECTOR_ID}`;

function checkMatches(value: Buffer, salt: Buffer, expected: unknown): boolean {
  if (typeof expected !== "string" || expected.length === 0) return true;
  const actual = crypto.createHash("sha256").update(value).update(salt).digest().subarray(0, 16).toString("base64");
  return actual === expected;
}

function decryptHeaderValue(
  record: unknown,
  fieldName: string,
  state: Record<string, unknown>,
  stateFile: string
): string | undefined {
  if (typeof record === "string") return stripBearerPrefix(record) || undefined;
  const value = asRecord(record);
  if (!value || typeof value.iv !== "string" || typeof value.tag !== "string" || typeof value.ct !== "string") return undefined;
  const header = asRecord(state.encryption);
  if (!header || header.scheme !== "aes-256-gcm" || header.kdf !== "hkdf-sha256") return undefined;
  let masterKey: Buffer;
  try {
    masterKey = fs.readFileSync(path.join(path.dirname(stateFile), ".master.key"));
  } catch {
    return undefined;
  }
  if (masterKey.length !== 32) return undefined;
  const accountIdentityKey = typeof state.accountIdentityKey === "string" ? state.accountIdentityKey : "";
  const userId = accountIdentityKey.split("||")[0] || path.basename(path.dirname(stateFile));
  if (!userId) return undefined;
  const salt = Buffer.from(String(header.salt ?? ""), "base64");
  if (salt.length !== 16) return undefined;
  const userIdBytes = Buffer.from(userId, "utf8");
  if (!checkMatches(userIdBytes, salt, header.userIdCheck)) return undefined;
  if (!checkMatches(masterKey, salt, header.keyCheck)) return undefined;
  try {
    const key = Buffer.from(
      crypto.hkdfSync("sha256", Buffer.concat([masterKey, userIdBytes]), salt, HKDF_INFO, 32)
    );
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(value.iv, "base64"));
    decipher.setAAD(Buffer.from(`${userId}|${AAD_SERVER_KEY}|${fieldName}`, "utf8"));
    decipher.setAuthTag(Buffer.from(value.tag, "base64"));
    const plaintext = Buffer.concat([decipher.update(Buffer.from(value.ct, "base64")), decipher.final()])
      .toString("utf8")
      .trim();
    return stripBearerPrefix(plaintext) || undefined;
  } catch {
    return undefined;
  }
}

function readWorkBuddyTokenFromStateFile(stateFile: string): string | undefined {
  let state: Record<string, unknown>;
  try {
    state = JSON.parse(fs.readFileSync(stateFile, "utf8")) as Record<string, unknown>;
  } catch {
    return undefined;
  }
  const overrides = asRecord(state.headerOverrides);
  if (!overrides) return undefined;
  const connector = asRecord(overrides[CONNECTOR_ID]);
  if (!connector) return undefined;
  for (const [fieldName, value] of Object.entries(connector)) {
    if (fieldName.toLowerCase() !== "authorization") continue;
    const token = decryptHeaderValue(value, fieldName, state, stateFile);
    if (token) return token;
  }
  return undefined;
}

function findWorkBuddyImaToken(env: NodeJS.ProcessEnv): string | undefined {
  const roots: string[] = [];
  if (env.WORKBUDDY_CONFIG_DIR) roots.push(path.resolve(env.WORKBUDDY_CONFIG_DIR));
  const homeRoot = path.join(os.homedir(), ".workbuddy");
  if (!roots.includes(homeRoot)) roots.push(homeRoot);
  const files: Array<{ file: string; mtimeMs: number }> = [];
  const seen = new Set<string>();
  const add = (file: string) => {
    if (seen.has(file)) return;
    try {
      files.push({ file, mtimeMs: fs.statSync(file).mtimeMs });
      seen.add(file);
    } catch {
      // WorkBuddy may not be installed on this machine.
    }
  };
  for (const root of roots) {
    add(path.join(root, "connector-states.json"));
    add(path.join(root, "connector-states.v3.json"));
    const connectorsDir = path.join(root, "connectors");
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(connectorsDir, { withFileTypes: true });
    } catch {
      // ignore
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      add(path.join(connectorsDir, entry.name, "connector-states.json"));
      add(path.join(connectorsDir, entry.name, "connector-states.v3.json"));
    }
  }
  const newest = (left: { mtimeMs: number }, right: { mtimeMs: number }) => right.mtimeMs - left.mtimeMs;
  const primary = files.filter((entry) => path.basename(entry.file) === "connector-states.json").sort(newest);
  const mirror = files.filter((entry) => path.basename(entry.file) !== "connector-states.json").sort(newest);
  for (const entry of [...primary, ...mirror]) {
    const token = readWorkBuddyTokenFromStateFile(entry.file);
    if (token) return token;
  }
  return undefined;
}

function resolveMcpToken(env: NodeJS.ProcessEnv, explicit?: string): string | undefined {
  const fromEnv = explicit || env.IMA_MCP_TOKEN || env.IMA_MCP_AUTHORIZATION;
  if (fromEnv) return stripBearerPrefix(fromEnv);
  if (env.IMA_MCP_ENABLED === "false") return undefined;
  return findWorkBuddyImaToken(env);
}

function parseMcpBody(text: string, contentType: string | null): unknown[] {
  if (!text.trim()) return [];
  if ((contentType ?? "").includes("text/event-stream")) {
    const messages: unknown[] = [];
    for (const block of text.split(/\r?\n\r?\n/)) {
      const data = block
        .split(/\r?\n/)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .join("\n");
      if (!data) continue;
      try {
        messages.push(JSON.parse(data));
      } catch {
        // Ignore keep-alive and partial frames.
      }
    }
    return messages;
  }
  try {
    return [JSON.parse(text)];
  } catch {
    return [];
  }
}

function messageResult(messages: unknown[], id: number): Record<string, unknown> | undefined {
  const message = messages.map(asRecord).find((item) => item?.id === id);
  return asRecord(message?.result);
}

export class ImaKnowledgeProvider {
  readonly knowledgeBaseIds: string[];
  private readonly env: NodeJS.ProcessEnv;
  private readonly fetchImpl: typeof fetch;
  private readonly openApiBaseUrl: string;
  private readonly mcpUrl: string;
  private readonly mcpToken?: string;
  private readonly credentials?: OpenApiCredentials;
  private knowledgeBaseCache?: ImaKnowledgeBase[];

  constructor(options: ImaKnowledgeOptions = {}) {
    this.env = options.env ?? process.env;
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.knowledgeBaseIds = options.knowledgeBaseIds ?? parseKnowledgeBaseIds(this.env);
    this.openApiBaseUrl = (options.openApiBaseUrl ?? this.env.IMA_OPENAPI_BASE_URL ?? DEFAULT_OPENAPI_BASE).replace(/\/+$/, "");
    this.mcpUrl = options.mcpUrl ?? this.env.IMA_MCP_URL ?? DEFAULT_MCP_URL;
    this.mcpToken = resolveMcpToken(this.env, options.mcpToken);
    this.credentials = resolveOpenApiCredentials(this.env);
  }

  get mcpAvailable(): boolean {
    return Boolean(this.mcpToken);
  }

  get openApiConfigured(): boolean {
    return Boolean(this.credentials);
  }

  private async openApi(apiPath: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
    if (!this.credentials) {
      throw new ImaKnowledgeError("IMA OpenAPI credentials are not configured", { code: "not_configured" });
    }
    let response: Response;
    try {
      response = await this.fetchImpl(`${this.openApiBaseUrl}/${apiPath}`, {
        method: "POST",
        headers: {
          "ima-openapi-clientid": this.credentials.clientId,
          "ima-openapi-apikey": this.credentials.apiKey,
          "ima-openapi-ctx": `skill_version=${IMA_SKILL_VERSION}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30_000)
      });
    } catch (error) {
      throw new ImaKnowledgeError(`IMA request failed: ${error instanceof Error ? error.message : String(error)}`, {
        code: "network_error"
      });
    }
    const text = await response.text();
    let payload: unknown;
    try {
      payload = text ? JSON.parse(text) : {};
    } catch {
      payload = undefined;
    }
    const record = asRecord(payload);
    if (!response.ok) {
      throw new ImaKnowledgeError(
        (typeof record?.msg === "string" && record.msg) || `IMA request failed (${response.status})`,
        { status: response.status, code: `http_${response.status}` }
      );
    }
    if (!record) throw new ImaKnowledgeError("IMA returned an empty response", { code: "invalid_response" });
    if (typeof record.code === "number" && record.code !== 0) {
      throw new ImaKnowledgeError(typeof record.msg === "string" ? record.msg : "IMA returned an error", {
        code: `ima_${record.code}`
      });
    }
    return asRecord(record.data) ?? {};
  }

  private async mcpPost(
    token: string,
    body: Record<string, unknown>,
    sessionId?: string
  ): Promise<{ messages: unknown[]; sessionId?: string }> {
    let response: Response;
    try {
      response = await this.fetchImpl(this.mcpUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          ...(sessionId ? { "mcp-session-id": sessionId } : {})
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30_000)
      });
    } catch (error) {
      throw new ImaKnowledgeError(`IMA MCP request failed: ${error instanceof Error ? error.message : String(error)}`, {
        code: "mcp_network_error"
      });
    }
    const text = await response.text();
    if (!response.ok) throw new ImaKnowledgeError(`IMA MCP request failed (${response.status})`, { code: "mcp_http_error" });
    return {
      messages: parseMcpBody(text, response.headers.get("content-type")),
      sessionId: response.headers.get("mcp-session-id") ?? sessionId
    };
  }

  private async mcpToolCall(
    token: string,
    toolName: string,
    args: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    const init = await this.mcpPost(token, {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: {},
        clientInfo: { name: "jingmoto-workbench", version: "0.1.0" }
      }
    });
    const sessionId = init.sessionId;
    try {
      await this.mcpPost(
        token,
        { jsonrpc: "2.0", method: "notifications/initialized" },
        sessionId
      );
    } catch {
      // Some MCP servers do not answer notifications; tools/call below decides.
    }
    const response = await this.mcpPost(
      token,
      { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: toolName, arguments: args } },
      sessionId
    );
    const result = messageResult(response.messages, 2);
    if (!result) throw new ImaKnowledgeError("IMA MCP returned no tool result", { code: "mcp_invalid_response" });
    if (result.isError === true) throw new ImaKnowledgeError("IMA MCP tool call failed", { code: "mcp_tool_error" });
    const content = Array.isArray(result.content) ? result.content : [];
    const textItem = content
      .map(asRecord)
      .find((item) => item?.type === "text" && typeof item.text === "string");
    if (!textItem || typeof textItem.text !== "string") {
      throw new ImaKnowledgeError("IMA MCP result has no text content", { code: "mcp_invalid_response" });
    }
    try {
      return JSON.parse(textItem.text) as Record<string, unknown>;
    } catch {
      throw new ImaKnowledgeError("IMA MCP result is not valid JSON", { code: "mcp_invalid_response" });
    }
  }

  private async searchViaMcp(query: string, topK: number): Promise<KnowledgeSearchHit[]> {
    if (!this.mcpToken) throw new ImaKnowledgeError("IMA MCP token is unavailable", { code: "mcp_unavailable" });
    const payload = await this.mcpToolCall(this.mcpToken, "search_knowledge_chunk_pro", {
      query,
      knowledge_base_ids: this.knowledgeBaseIds,
      top_k: topK
    });
    const results = Array.isArray(payload.results) ? payload.results : [];
    return results
      .map(asRecord)
      .filter((item): item is Record<string, unknown> => Boolean(item))
      .map((item) => ({
        title: typeof item.title === "string" ? item.title : "未命名资料",
        snippet: typeof item.chunk === "string" ? item.chunk : "",
        knowledgeBase: typeof item.knowledge_base_name === "string" ? item.knowledge_base_name : "IMA 知识库",
        url: typeof item.url === "string" ? item.url : undefined,
        score: typeof asRecord(item.score)?.rerank_score === "number" ? (asRecord(item.score)?.rerank_score as number) : undefined,
        source: "mcp" as const
      }))
      .filter((hit) => hit.title || hit.snippet);
  }

  private async knowledgeBaseNameMap(): Promise<Map<string, string>> {
    try {
      const bases = await this.getKnowledgeBases();
      return new Map(bases.map((base) => [base.id, base.name]));
    } catch {
      return new Map();
    }
  }

  private async searchViaOpenApi(query: string, topK: number, nameMap: Map<string, string>): Promise<KnowledgeSearchHit[]> {
    const results = await Promise.allSettled(
      this.knowledgeBaseIds.map((id) =>
        this.openApi("openapi/wiki/v1/search_knowledge", { query, knowledge_base_id: id, cursor: "" })
      )
    );
    const hits: KnowledgeSearchHit[] = [];
    const seen = new Set<string>();
    for (const [index, settled] of results.entries()) {
      if (settled.status !== "fulfilled") continue;
      const items = Array.isArray(settled.value.info_list) ? settled.value.info_list : [];
      for (const item of items) {
        const record = asRecord(item);
        if (!record) continue;
        const title = typeof record.title === "string" ? record.title : "";
        const mediaKey = typeof record.media_id === "string" ? record.media_id : title;
        if (!title || seen.has(mediaKey)) continue;
        seen.add(mediaKey);
        hits.push({
          title,
          snippet: typeof record.highlight_content === "string" ? record.highlight_content : "",
          knowledgeBase: nameMap.get(this.knowledgeBaseIds[index] ?? "") ?? "IMA 知识库",
          source: "openapi"
        });
        if (hits.length >= topK) return hits;
      }
    }
    if (hits.length === 0 && results.every((result) => result.status === "rejected")) {
      const firstError = results.find((result): result is PromiseRejectedResult => result.status === "rejected");
      throw firstError?.reason instanceof Error ? firstError.reason : new ImaKnowledgeError("IMA search failed");
    }
    return hits;
  }

  async getKnowledgeBases(): Promise<ImaKnowledgeBase[]> {
    if (this.knowledgeBaseCache) return this.knowledgeBaseCache;
    const data = await this.openApi("openapi/wiki/v1/get_knowledge_base", { ids: this.knowledgeBaseIds });
    const infos = asRecord(data.infos) ?? {};
    const bases = this.knowledgeBaseIds.map((id) => {
      const info = asRecord(infos[id]);
      return {
        id,
        name: typeof info?.name === "string" ? info.name : "IMA 知识库",
        description: typeof info?.description === "string" ? info.description : "",
        recommendedQuestions: Array.isArray(info?.recommended_questions)
          ? info.recommended_questions.filter((item): item is string => typeof item === "string")
          : []
      };
    });
    this.knowledgeBaseCache = bases;
    return bases;
  }

  async search(query: string, options: { topK?: number } = {}): Promise<KnowledgeSearchResult> {
    const trimmed = query.trim();
    if (!trimmed) return { mode: "openapi", hits: [], titlesOnly: false };
    const topK = Math.max(1, Math.min(options.topK ?? 5, 10));
    if (this.mcpToken) {
      try {
        const hits = await this.searchViaMcp(trimmed, topK);
        if (hits.length > 0) return { mode: "mcp", hits, titlesOnly: false };
      } catch {
        // Fall through to the documented OpenAPI search.
      }
    }
    const nameMap = await this.knowledgeBaseNameMap();
    const hits = await this.searchViaOpenApi(trimmed, topK, nameMap);
    return {
      mode: "openapi",
      hits,
      titlesOnly: hits.length > 0 && hits.every((hit) => !hit.snippet.trim())
    };
  }

  async getStatus(): Promise<KnowledgeProviderStatus> {
    const mcpAvailable = this.mcpAvailable;
    const openApiConfigured = this.openApiConfigured;
    try {
      const bases = await this.getKnowledgeBases();
      return {
        connected: true,
        mcpAvailable,
        openApiConfigured,
        knowledgeBases: bases.map(({ name, description, recommendedQuestions }) => ({
          name,
          description,
          recommendedQuestions
        }))
      };
    } catch (error) {
      return {
        connected: mcpAvailable,
        mcpAvailable,
        openApiConfigured,
        knowledgeBases: [],
        message: error instanceof Error ? error.message : String(error)
      };
    }
  }
}

export function createImaKnowledgeFromEnv(options: ImaKnowledgeOptions = {}): ImaKnowledgeProvider {
  return new ImaKnowledgeProvider({ ...options, env: options.env ?? process.env });
}
