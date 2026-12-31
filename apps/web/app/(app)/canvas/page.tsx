import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { humanEntityType, humanStatus, statusTone } from "@/lib/format";
import { getDictionaryForRequest } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/template";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";

const order = ["icp", "organization", "contact", "opportunity", "product", "supplier", "quote"];

export default async function CanvasIndexPage() {
  const { locale, t } = await getDictionaryForRequest();
  const store = getStore(locale);
  const entities = store
    .listEntities(WORKSPACE_ID)
    .slice()
    .sort((a, b) => {
      const ia = order.indexOf(a.type);
      const ib = order.indexOf(b.type);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  const claims = store.listClaims(WORKSPACE_ID);
  const relations = store.listRelations(WORKSPACE_ID);

  return (
    <>
      <PageHeader
        kicker={t.canvas.kicker}
        title={t.canvas.title}
        subtitle={t.canvas.subtitle}
        meta={fmt(t.canvas.meta, {
          objects: entities.length,
          claims: claims.length,
          relations: relations.length
        })}
      />

      <div className="banner green">{t.canvas.banner}</div>

      <div className="entity-grid">
        {entities.map((entity) => (
          <Link
            key={entity.id}
            className={`entity-card entity-card-${entity.type}`}
            href={`/canvas/${entity.type}/${entity.id}`}
          >
            <div className="split">
              <span className="tag blue">{humanEntityType(entity.type, locale)}</span>
              <span className={`tag ${statusTone(entity.status)}`}>
                {humanStatus(entity.status, locale)}
              </span>
            </div>
            <h3>{entity.name}</h3>
            <p>{entity.summary}</p>
            <footer>
              <span>
                {fmt(t.canvas.footer, {
                  evidence: entity.evidenceIds.length,
                  confidence: t.labels.confidence[entity.confidence as keyof typeof t.labels.confidence]
                })}
              </span>
              <span>{t.canvas.open}</span>
            </footer>
          </Link>
        ))}
      </div>
    </>
  );
}
