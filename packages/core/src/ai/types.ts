import type { z } from "zod";

export type ModelTier = "T0" | "T1" | "T2" | "T3" | "T6";
export type ModelProtocol = "openai" | "anthropic" | "gemini";
export type MediaKind = "image" | "video" | "audio";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ModelRoute {
  tier: ModelTier;
  models: string[];
  maxOutputTokens: number;
  temperature: number;
  timeoutMs: number;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  /** Estimated OHUB credit units (1 unit = 1 CNY on the local site). */
  costUnits: number;
  costEstimated: boolean;
}

export interface ModelCallMeta extends TokenUsage {
  provider: "ohub";
  model: string;
  tier: ModelTier;
  protocol: ModelProtocol;
  endpoint: string;
  taskKind: string;
  latencyMs: number;
  finishReason?: string;
}

export interface ChatRequest {
  tier: ModelTier;
  taskKind: string;
  messages: ChatMessage[];
  maxOutputTokens?: number;
  temperature?: number;
  brainRunId?: string;
}

export interface StructuredRequest<T> {
  tier: ModelTier;
  taskKind: string;
  system: string;
  user: string;
  schema: z.ZodType<T>;
  maxOutputTokens?: number;
  temperature?: number;
  brainRunId?: string;
  retryOnSchemaError?: boolean;
}

export interface ChatResult {
  content: string;
  meta: ModelCallMeta;
}

export interface StructuredResult<T> {
  data: T;
  meta: ModelCallMeta;
}

export interface ModelRunRecord {
  id: string;
  workspaceId: string;
  brainRunId?: string;
  taskKind: string;
  tier: ModelTier;
  provider: "ohub";
  model: string;
  protocol: ModelProtocol;
  endpoint: string;
  status: "success" | "error";
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  costUnits: number;
  costEstimated: boolean;
  latencyMs: number;
  finishReason?: string;
  errorCode?: string;
  errorMessage?: string;
  createdAt: string;
}

export interface UsageLedgerEntry {
  id: string;
  workspaceId: string;
  modelRunId: string;
  unit: "tokens";
  quantity: number;
  amount: number;
  currency: "OHUB_CREDIT";
  balanceAfter?: number;
  createdAt: string;
}

export interface MediaJobRecord {
  id: string;
  workspaceId: string;
  requestKey: string;
  kind: MediaKind;
  model: string;
  prompt: string;
  params: Record<string, unknown>;
  taskId: string;
  state: "submitted" | "running" | "success" | "failed";
  resultUrls: string[];
  costUnits: number;
  refunded: boolean;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OhubBalance {
  balance: number;
  unit: string;
  used?: number;
  limit?: number;
}

export interface MediaStatus {
  taskId: string;
  state: MediaJobRecord["state"];
  rawState: string;
  isFinal: boolean;
  resultUrls: string[];
  costUnits: number;
  refunded: boolean;
  error?: string;
  raw: Record<string, unknown>;
}

export interface ModelPricingSummary {
  inputTokenPrice: number | null;
  outputTokenPrice: number | null;
  perCallPrice: number | null;
  perSecondPrice: number | null;
  activeGroups: number;
}
