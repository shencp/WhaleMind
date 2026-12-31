import { PageHeader } from "@/components/page-header";
import { ArtifactMarkdown } from "@/components/artifact-markdown";
import {
  formatShort,
  humanArtifactType,
  humanCapability,
  humanModel,
  humanStatus,
  statusTone
} from "@/lib/format";
import { getDictionaryForRequest } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/template";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const { locale, t } = await getDictionaryForRequest();
  const store = getStore(locale);
  const artifacts = store.listArtifacts(WORKSPACE_ID).slice().reverse();
  const runs = store.listBrainRuns(WORKSPACE_ID).slice().reverse();
  const contextPacks = runs
    .map((run) => store.getContextPack(WORKSPACE_ID, run.contextPackId))
    .filter(Boolean)
    .slice(0, 3);

  return (
    <>
      <PageHeader
        kicker={t.library.kicker}
        title={t.library.title}
        subtitle={t.library.subtitle}
        meta={fmt(t.library.meta, { artifacts: artifacts.length, runs: runs.length })}
      />

      <div className="banner green">{t.library.banner}</div>

      <div className="grid-2">
        <div className="stack">
          {artifacts.map((artifact) => (
            <section className="box" key={artifact.id}>
              <div className="box-head">
                <h2>{artifact.title}</h2>
                <span className={`tag ${statusTone(artifact.status)}`}>{humanStatus(artifact.status, locale)}</span>
              </div>
              <div className="box-pad">
                <div className="tag-row">
                  <span className="tag">{humanArtifactType(artifact.type, locale)}</span>
                  <span className="tag">{fmt(t.library.version, { version: artifact.version })}</span>
                  {typeof artifact.meta.model === "string" ? (
                    <span className="tag green">
                      {fmt(t.library.aiTag, {
                        model:
                          t.labels.models[artifact.meta.model as keyof typeof t.labels.models] ??
                          artifact.meta.model
                      })}
                    </span>
                  ) : null}
                  <span className="tag">{fmt(t.library.citations, { count: artifact.citations.length })}</span>
                  <span className="tag">{formatShort(artifact.createdAt, locale)}</span>
                </div>
                {artifact.format === "markdown" ? (
                  <ArtifactMarkdown content={artifact.content} />
                ) : (
                  <pre className="artifact-body">{artifact.content}</pre>
                )}
                <div className="mono muted" style={{ marginTop: 12 }}>
                  {fmt(t.library.sources, { sources: artifact.sourceIds.join(", ") || "—" })}
                </div>
              </div>
            </section>
          ))}
        </div>

        <div className="stack">
          <section className="box">
            <div className="box-head">
              <h2>{t.library.contextTitle}</h2>
              <span className="meta">{fmt(t.library.contextMeta, { count: contextPacks.length })}</span>
            </div>
            {contextPacks.length > 0 ? (
              <div className="list">
                {contextPacks.map((pack) => pack ? (
                  <div key={pack.id} className="list-row">
                    <div className="row-main">
                      <strong>{pack.goal.slice(0, 46)}{pack.goal.length > 46 ? "…" : ""}</strong>
                      <span>{pack.summary}</span>
                      <small>
                        {fmt(t.library.contextMetaLine, {
                          known: pack.known.length,
                          unknown: pack.unknown.length,
                          conflicts: pack.conflicts.length,
                          tokens: pack.tokenEstimate
                        })}
                      </small>
                    </div>
                    <span className="tag blue">{t.library.contextTag}</span>
                  </div>
                ) : null)}
              </div>
            ) : (
              <div className="empty">{t.library.contextEmpty}</div>
            )}
          </section>

          <section className="box">
            <div className="box-head">
              <h2>{t.library.traceTitle}</h2>
              <span className="meta">{fmt(t.library.traceMeta, { count: runs.length })}</span>
            </div>
            {runs.length > 0 ? (
              <div className="box-pad">
                {runs.map((run) => (
                  <div key={run.id} style={{ paddingBottom: 14, marginBottom: 14, borderBottom: "1px solid var(--line)" }}>
                    <div className="split">
                      <strong>{humanCapability(run.capabilityId, locale)}</strong>
                      <span className={`tag ${run.state === "waiting_approval" ? "amber" : "green"}`}>
                        {t.labels.brainStates[run.state] ?? run.state}
                      </span>
                    </div>
                    <div className="mono muted" style={{ margin: "6px 0 10px" }}>
                      {fmt(t.library.traceRunMeta, {
                        model: humanModel(run.model, locale),
                        cost: JSON.stringify(run.cost),
                        ms: run.latencyMs ?? 0,
                        trace: run.trace.length
                      })}
                    </div>
                    <ol className="timeline">
                      {run.trace.map((step, index) => (
                        <li key={`${step.state}-${index}`}>
                          <time>{t.labels.brainStates[step.state] ?? step.state}</time>
                          <strong>{step.note}</strong>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">{t.library.traceEmpty}</div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
