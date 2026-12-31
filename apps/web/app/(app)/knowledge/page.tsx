import { KnowledgePanel } from "@/components/knowledge-panel";
import { PageHeader } from "@/components/page-header";
import { getDictionaryForRequest } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function KnowledgePage() {
  const { locale, t } = await getDictionaryForRequest();
  return (
    <>
      <PageHeader
        kicker={t.knowledge.kicker}
        title={t.knowledge.title}
        subtitle={t.knowledge.subtitle}
        meta={t.knowledge.meta}
      />
      <KnowledgePanel locale={locale} labels={t.knowledge} models={t.labels.models} />
    </>
  );
}
