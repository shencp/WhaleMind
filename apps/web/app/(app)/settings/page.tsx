import { PageHeader } from "@/components/page-header";
import { AiStatusPanel } from "@/components/ai-status-panel";
import { getDictionaryForRequest } from "@/lib/i18n/server";
import { humanActor, humanStatus } from "@/lib/format";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { locale, t } = await getDictionaryForRequest();
  const store = getStore(locale);
  const workspace = store.getWorkspace(WORKSPACE_ID);
  const runCount = store.listBrainRuns(WORKSPACE_ID).length;
  const llmConfigured = Boolean(process.env.LLM_API_KEY && process.env.LLM_MODEL);
  const stageLabel = workspace
    ? t.labels.stages[workspace.stage as keyof typeof t.labels.stages] ?? workspace.stage
    : "—";

  return (
    <>
      <PageHeader
        kicker={t.settings.kicker}
        title={t.settings.title}
        subtitle={t.settings.subtitle}
        meta={t.settings.meta}
      />

      <div className="banner">{t.settings.banner}</div>

      <div className="grid-2">
        <section className="box">
          <div className="box-head">
            <h2>{t.settings.workspaceTitle}</h2>
            <span className="meta">{humanStatus(workspace?.status ?? "unknown", locale)}</span>
          </div>
          <div className="box-pad">
            <dl className="kv">
              <dt>{t.settings.name}</dt>
              <dd>{workspace?.name}</dd>
              <dt>{t.settings.stage}</dt>
              <dd>{stageLabel}</dd>
              <dt>{t.settings.owner}</dt>
              <dd>{humanActor(workspace?.ownerId ?? "unknown", locale)}</dd>
              <dt>{t.settings.locale}</dt>
              <dd>{locale === "zh" ? "中文 (zh-CN)" : "English (en)"}</dd>
              <dt>{t.settings.timezone}</dt>
              <dd>{workspace?.timezone === "Asia/Shanghai" ? t.settings.timezoneShanghai : workspace?.timezone}</dd>
            </dl>
          </div>
        </section>

        <section className="box">
          <div className="box-head">
            <h2>{t.settings.runtimeTitle}</h2>
            <span className="meta">{t.settings.runtimeMeta}</span>
          </div>
          <div className="box-pad">
            <dl className="kv">
              <dt>{t.settings.storage}</dt>
              <dd>{t.settings.storageValue}</dd>
              <dt>{t.settings.modelMode}</dt>
              <dd>{t.settings.modelModeValue}</dd>
              <dt>{t.settings.llmKey}</dt>
              <dd>{llmConfigured ? t.settings.llmConfigured : t.settings.llmNotConfigured}</dd>
              <dt>{t.settings.runs}</dt>
              <dd>{runCount}</dd>
              <dt>{t.settings.external}</dt>
              <dd>{t.settings.externalValue}</dd>
              <dt>{t.settings.tenant}</dt>
              <dd>{t.settings.tenantValue}</dd>
            </dl>
          </div>
        </section>
      </div>

      <div style={{ marginTop: 24 }}>
        <AiStatusPanel labels={t.settings.ai} models={t.labels.models} />
      </div>

      <section className="box" style={{ marginTop: 18 }}>
        <div className="box-head">
          <h2>{t.settings.acceptanceTitle}</h2>
          <span className="meta">{t.settings.acceptanceMeta}</span>
        </div>
        <div className="box-pad">
          <p className="prose">{t.settings.checklist.join("\n")}</p>
        </div>
      </section>
    </>
  );
}
