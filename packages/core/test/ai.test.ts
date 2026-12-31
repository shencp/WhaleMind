import test from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import {
  DEMO_WORKSPACE_ID,
  ImaKnowledgeProvider,
  ModelGateway,
  OhubClient,
  SqliteStore,
  runOutreachTaskWithAI,
  type ImaKnowledgeProvider as ImaKnowledgeProviderType,
  type ModelGateway as ModelGatewayType
} from "../src/index.js";

function freshStore() {
  const store = new SqliteStore(":memory:");
  store.seedDemoIfEmpty();
  return store;
}

function responseJson(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
}

test("ModelGateway routes a structured call and records tokens, cost, and usage", async () => {
  const calls: string[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    const url = String(input);
    calls.push(url);
    if (url.endsWith("/v1/skills/balance")) return responseJson({ balance: 5, unit: "算力" });
    if (url.includes("/v1/skills/models/model-a/pricing")) {
      return responseJson({
        channel_groups: [{ is_active: true, input_token_price: 1, output_token_price: 2 }]
      });
    }
    if (url.endsWith("/v1/skills/models/model-a")) return responseJson({ api_format: "openai" });
    if (url.endsWith("/v1/chat/completions")) {
      const body = JSON.parse(String(init?.body ?? "{}")) as { model: string; messages: unknown[] };
      assert.equal(body.model, "model-a");
      assert.ok(Array.isArray(body.messages));
      return responseJson({
        choices: [{ message: { content: '{"ok":true}' }, finish_reason: "stop" }],
        usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 }
      });
    }
    throw new Error(`Unexpected fetch: ${url}`);
  };
  const store = new SqliteStore(":memory:");
  const gateway = new ModelGateway({
    env: { API_KEY: "test-key", AI_MODEL_T1: "model-a", AI_MIN_BALANCE: "0.05" },
    workspaceId: "ws_ai",
    sink: store,
    fetchImpl
  });
  const result = await gateway.structured({
    tier: "T1",
    taskKind: "test_structured",
    system: "Return JSON.",
    user: "Say ok.",
    schema: z.object({ ok: z.boolean() })
  });
  assert.equal(result.data.ok, true);
  assert.equal(result.meta.model, "model-a");
  assert.equal(result.meta.totalTokens, 15);
  assert.equal(result.meta.costEstimated, true);
  assert.ok(Math.abs(result.meta.costUnits - 0.00002) < 1e-9);
  const runs = store.listModelRuns("ws_ai");
  assert.equal(runs.length, 1);
  assert.equal(runs[0]?.status, "success");
  const ledger = store.listUsageLedger("ws_ai");
  assert.equal(ledger.length, 1);
  assert.equal(ledger[0]?.quantity, 15);
  assert.ok(calls.some((url) => url.includes("/v1/skills/balance")));
});

test("ModelGateway falls back to the next model when the first model fails", async () => {
  let calls = 0;
  const fakeFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/v1/skills/balance")) return responseJson({ balance: 5, unit: "算力" });
    if (url.endsWith("/pricing")) {
      return responseJson({ channel_groups: [{ is_active: true, input_token_price: 1, output_token_price: 1 }] });
    }
    if (url.endsWith("/v1/skills/models/model-a") || url.endsWith("/v1/skills/models/model-b")) {
      return responseJson({ api_format: "openai" });
    }
    if (url.endsWith("/v1/chat/completions")) {
      calls += 1;
      if (calls === 1) return responseJson({ error: { message: "upstream unavailable" } }, 503);
      return responseJson({
        choices: [{ message: { content: '{"ok":true}' } }],
        usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 }
      });
    }
    throw new Error(`Unexpected fetch: ${url}`);
  };
  const store = new SqliteStore(":memory:");
  const gateway = new ModelGateway({
    env: { API_KEY: "test-key", AI_MODEL_T1: "model-a,model-b" },
    workspaceId: "ws_ai",
    sink: store,
    fetchImpl: fakeFetch
  });
  const result = await gateway.chat({
    tier: "T1",
    taskKind: "test_fallback",
    messages: [{ role: "user", content: "Hi" }]
  });
  assert.equal(result.meta.model, "model-b");
  const runs = store.listModelRuns("ws_ai");
  assert.deepEqual(runs.map((run) => run.status), ["error", "success"]);
  assert.equal(runs[0]?.model, "model-a");
  assert.equal(runs[1]?.model, "model-b");
});

test("OHUB client supports Anthropic and Gemini response shapes", async () => {
  const protocols: Record<string, string> = { "model-anth": "anthropic", "model-gem": "gemini" };
  const fakeFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes("/v1/skills/models/model-anth")) return responseJson({ api_format: "anthropic" });
    if (url.includes("/v1/skills/models/model-gem")) return responseJson({ api_format: "gemini" });
    if (url.endsWith("/v1/messages")) {
      return responseJson({
        content: [{ type: "text", text: "hello from anthropic" }],
        usage: { input_tokens: 4, output_tokens: 3 },
        stop_reason: "end_turn"
      });
    }
    if (url.endsWith(":generateContent")) {
      return responseJson({
        candidates: [{ content: { parts: [{ text: "hello from gemini" }] }, finishReason: "STOP" }],
        usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 2, totalTokenCount: 7 }
      });
    }
    throw new Error(`Unexpected fetch: ${url}`);
  };
  const client = new OhubClient({ apiKey: "test-key", fetchImpl: fakeFetch });
  for (const model of Object.keys(protocols)) {
    const result = await client.chat({ model, messages: [{ role: "user", content: "hi" }] });
    assert.equal(result.protocol, protocols[model]);
    assert.equal(result.content, protocols[model] === "anthropic" ? "hello from anthropic" : "hello from gemini");
    assert.ok(result.totalTokens > 0);
  }
});

test("ModelGateway refuses to call a paid model below the safety balance", async () => {
  let chatCalls = 0;
  const fakeFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/v1/skills/balance")) return responseJson({ balance: 0.01, unit: "算力" });
    if (url.includes("/v1/chat/completions")) chatCalls += 1;
    throw new Error(`Unexpected fetch: ${url}`);
  };
  const gateway = new ModelGateway({
    env: { API_KEY: "test-key", AI_MODEL_T1: "model-a", AI_MIN_BALANCE: "0.05" },
    workspaceId: "ws_ai",
    fetchImpl: fakeFetch
  });
  await assert.rejects(
    () => gateway.chat({ tier: "T1", taskKind: "test_balance", messages: [{ role: "user", content: "hi" }] }),
    (error: unknown) => error instanceof Error && /below the safety floor/.test(error.message)
  );
  assert.equal(chatCalls, 0);
});

test("IMA provider uses MCP chunks first", async () => {
  const fakeFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    if (url.endsWith("/mcp")) {
      const body = JSON.parse(String(init?.body ?? "{}")) as { method?: string; id?: number };
      if (body.method === "initialize") return responseJson({ jsonrpc: "2.0", id: 1, result: { protocolVersion: "2025-06-18" } });
      if (body.method === "notifications/initialized") return new Response("", { status: 202 });
      if (body.method === "tools/call") {
        return responseJson({
          jsonrpc: "2.0",
          id: 2,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  results: [
                    {
                      title: "41-新手如何写一封成功的开发信.docx",
                      chunk: "写开发信要短、具体，先讲客户关心的事。",
                      knowledge_base_name: "外贸实战知识库",
                      url: "https://ima.qq.com/wiki/example",
                      score: { rerank_score: 0.91 }
                    }
                  ]
                })
              }
            ]
          }
        });
      }
    }
    throw new Error(`Unexpected fetch: ${url}`);
  };
  const provider = new ImaKnowledgeProvider({
    env: {},
    knowledgeBaseIds: ["ima_kb_k80SFR2t"],
    mcpToken: "test-token",
    fetchImpl: fakeFetch
  });
  const result = await provider.search("开发信怎么写", { topK: 3 });
  assert.equal(result.mode, "mcp");
  assert.equal(result.titlesOnly, false);
  assert.equal(result.hits[0]?.title, "41-新手如何写一封成功的开发信.docx");
  assert.match(result.hits[0]?.snippet ?? "", /短、具体/);
  assert.equal(result.hits[0]?.knowledgeBase, "外贸实战知识库");
});

test("IMA provider falls back to OpenAPI search when MCP is unavailable", async () => {
  const fakeFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.endsWith("/mcp")) return new Response("nope", { status: 500 });
    if (url.endsWith("/openapi/wiki/v1/get_knowledge_base")) {
      return responseJson({ code: 0, data: { infos: { kb1: { id: "kb1", name: "外贸实战知识库", description: "demo" } } } });
    }
    if (url.endsWith("/openapi/wiki/v1/search_knowledge")) {
      return responseJson({
        code: 0,
        data: { info_list: [{ media_id: "m1", title: "开发信参考.docx", highlight_content: "" }] }
      });
    }
    throw new Error(`Unexpected fetch: ${url}`);
  };
  const provider = new ImaKnowledgeProvider({
    env: { IMA_OPENAPI_CLIENTID: "client", IMA_OPENAPI_APIKEY: "key" },
    knowledgeBaseIds: ["kb1"],
    mcpToken: "bad-token",
    openApiBaseUrl: "https://ima.test",
    mcpUrl: "https://ima.test/mcp",
    fetchImpl: fakeFetch
  });
  const result = await provider.search("开发信", { topK: 3 });
  assert.equal(result.mode, "openapi");
  assert.equal(result.titlesOnly, true);
  assert.equal(result.hits[0]?.title, "开发信参考.docx");
  assert.equal(result.hits[0]?.knowledgeBase, "外贸实战知识库");
});

test("runOutreachTaskWithAI uses model output and IMA notes, then keeps the approval shell", async () => {
  const store = freshStore();
  const gateway = {
    configured: true,
    structured: async () => ({
      data: {
        subject: "Nitrile gloves for your food-service team",
        body:
          "Hi Alex, thank you for your note. We can share specifications, packaging details, and available certificate documents for your review. Our factory's certificate validity and busy-season capacity still need to be checked before we confirm anything. Would a short spec sheet be useful while you compare suppliers?",
        warnings: ["Certificate validity still needs confirmation."]
      },
      meta: {
        provider: "ohub",
        model: "deepseek-v4-flash",
        tier: "T1",
        protocol: "openai",
        endpoint: "/v1/chat/completions",
        taskKind: "outreach_writer",
        latencyMs: 1234,
        promptTokens: 100,
        completionTokens: 50,
        totalTokens: 150,
        costUnits: 0.001,
        costEstimated: true
      }
    })
  } as unknown as ModelGatewayType;
  const knowledge = {
    search: async () => ({
      mode: "mcp",
      titlesOnly: false,
      hits: [
        { title: "开发信参考", snippet: "开发信要简短、具体。", knowledgeBase: "外贸实战知识库", source: "mcp" }
      ]
    })
  } as unknown as ImaKnowledgeProviderType;
  const result = await runOutreachTaskWithAI(store, {
    workspaceId: DEMO_WORKSPACE_ID,
    gateway,
    knowledge,
    locale: "en"
  });
  assert.equal(result.run.mode, "llm");
  assert.equal(result.run.model, "deepseek-v4-flash");
  assert.match(result.artifact.content, /^Subject: Nitrile gloves/);
  assert.equal(result.artifact.meta.model, "deepseek-v4-flash");
  assert.deepEqual(result.knowledgeSources, ["开发信参考"]);
  assert.equal(result.approval.payload.model, "deepseek-v4-flash");
  assert.equal(result.approval.status, "pending");
  assert.equal(result.run.state, "waiting_approval");
  assert.equal(result.run.cost.totalTokens, 150);
});

test("runOutreachTaskWithAI falls back to deterministic output when the model fails", async () => {
  const store = freshStore();
  const gateway = {
    configured: true,
    structured: async () => {
      throw new Error("model unavailable");
    }
  } as unknown as ModelGatewayType;
  const result = await runOutreachTaskWithAI(store, {
    workspaceId: DEMO_WORKSPACE_ID,
    gateway,
    locale: "en"
  });
  assert.equal(result.run.mode, "deterministic_demo");
  assert.equal(result.run.model, "deterministic-demo");
  assert.match(result.fallbackReason ?? "", /model unavailable/);
  assert.equal(result.approval.status, "pending");
});
