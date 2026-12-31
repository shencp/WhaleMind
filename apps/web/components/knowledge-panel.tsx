"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n/config";
import type { Messages } from "@/lib/i18n/dictionaries";
import { fmt } from "@/lib/i18n/template";
import { ArtifactMarkdown } from "./artifact-markdown";

type Labels = Messages["knowledge"];

interface Source {
  number: number;
  title: string;
  snippet: string;
  knowledgeBase: string;
  url?: string;
  source: string;
}

interface AskResult {
  ok: boolean;
  answer?: string | null;
  sources?: Source[];
  mode?: string;
  empty?: boolean;
  titlesOnly?: boolean;
  modelUnavailable?: boolean;
  modelError?: boolean;
  error?: string;
  model?: string;
}

interface KnowledgeStatus {
  ok: boolean;
  connected: boolean;
  mcpAvailable: boolean;
  openApiConfigured: boolean;
  knowledgeBases: Array<{ name: string; description?: string; recommendedQuestions?: string[] }>;
  message?: string;
}

export function KnowledgePanel({
  locale,
  labels,
  models
}: {
  locale: Locale;
  labels: Labels;
  models: Record<string, string>;
}) {
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<AskResult | null>(null);
  const [requestError, setRequestError] = useState("");
  const [status, setStatus] = useState<KnowledgeStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/knowledge/status", { cache: "no-store" });
        const data = (await response.json()) as KnowledgeStatus;
        if (!cancelled) setStatus(data);
      } catch {
        if (!cancelled) setStatus(null);
      } finally {
        if (!cancelled) setStatusLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function ask(raw: string) {
    const question = raw.trim();
    if (!question || pending) return;
    setPending(true);
    setRequestError("");
    setResult(null);
    try {
      const response = await fetch("/api/knowledge/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: question, locale })
      });
      const data = (await response.json()) as AskResult & { error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error ?? "Knowledge request failed");
      setResult(data);
    } catch {
      setRequestError(labels.answerError);
    } finally {
      setPending(false);
    }
  }

  const baseNames = status?.knowledgeBases.map((base) => base.name) ?? [];
  const statusLine = statusLoading
    ? labels.connecting
    : status?.connected
      ? baseNames.length > 0
        ? fmt(labels.connected, { names: baseNames.join(" · ") })
        : labels.connectedNoNames
      : labels.disconnected;
  const modeLine = status?.connected
    ? status.mcpAvailable
      ? labels.fullText
      : labels.titleOnly
    : null;
  const sources = result?.sources ?? [];
  const answerModel = result?.model ? models[result.model] ?? result.model : null;

  return (
    <section className="box knowledge-panel">
      <div className="box-head">
        <h2>{labels.panelTitle}</h2>
        <span className="meta">{labels.meta}</span>
      </div>
      <div className="box-pad">
        <p className="prose muted knowledge-intro">{labels.subtitle}</p>

        <div className={`knowledge-status ${status?.connected ? "is-connected" : "is-offline"}`} aria-live="polite">
          <span className="status-dot" aria-hidden="true" />
          <span>{statusLine}</span>
          {modeLine ? <span className="knowledge-mode">{modeLine}</span> : null}
        </div>

        <form
          className="knowledge-form"
          onSubmit={(event) => {
            event.preventDefault();
            void ask(query);
          }}
        >
          <label className="sr-only" htmlFor="knowledge-question">
            {labels.placeholder}
          </label>
          <textarea
            id="knowledge-question"
            rows={3}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={labels.placeholder}
            maxLength={500}
            disabled={pending}
          />
          <div className="knowledge-form-actions">
            <button className="btn primary" type="submit" disabled={pending || !query.trim()}>
              {pending ? labels.asking : labels.ask}
            </button>
            <span className="meta">{labels.disclaimer}</span>
          </div>
        </form>

        <div className="knowledge-samples">
          <span className="meta">{labels.tryTitle}</span>
          <div className="tag-row">
            {labels.samples.map((sample) => (
              <button
                key={sample}
                className="btn ghost knowledge-sample"
                type="button"
                disabled={pending}
                onClick={() => {
                  setQuery(sample);
                  void ask(sample);
                }}
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {requestError ? <div className="form-error">{requestError}</div> : null}

        {result ? (
          <div className="knowledge-result" aria-live="polite">
            {result.empty ? <div className="banner">{labels.noResults}</div> : null}
            {result.titlesOnly ? <div className="banner">{labels.titlesOnly}</div> : null}
            {result.modelUnavailable ? <div className="banner">{labels.modelUnavailable}</div> : null}
            {result.modelError ? <div className="banner">{labels.answerError}</div> : null}
            {result.answer ? (
              <div className="knowledge-answer">
                <div className="eyebrow">{labels.answerTitle}</div>
                <div className="knowledge-answer-body">
                  <ArtifactMarkdown content={result.answer} />
                </div>
                {answerModel ? <div className="mono muted knowledge-model">{labels.modelLabel}: {answerModel}</div> : null}
              </div>
            ) : null}

            {sources.length > 0 ? (
              <div className="knowledge-sources">
                <div className="eyebrow">{labels.sourcesTitle}</div>
                <div className="stack">
                  {sources.map((source) => (
                    <article className="evidence knowledge-source" key={`${source.number}-${source.title}`}>
                      <div className="source">
                        [{source.number}] {fmt(labels.sourceIn, { name: source.knowledgeBase })}
                      </div>
                      <p>
                        <strong>{source.title}</strong>
                      </p>
                      {source.snippet ? <p className="knowledge-source-snippet">{source.snippet}</p> : null}
                      {source.url ? (
                        <a className="inline-link knowledge-source-link" href={source.url} target="_blank" rel="noreferrer noopener">
                          {labels.openInIma} ↗
                        </a>
                      ) : null}
                    </article>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
