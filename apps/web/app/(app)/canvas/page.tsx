import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { humanEntityType, humanStatus, statusTone } from "@/lib/format";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";

const order = ["icp", "organization", "contact", "opportunity", "product", "supplier", "quote"];

export default function CanvasIndexPage() {
  const store = getStore();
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
        kicker="CANVAS / COMPANY WORLD"
        title="对象画布"
        subtitle="不是 CRM 列表，而是你公司的世界状态：对象、关系、证据、未知、时间和下一步。"
        meta={`${entities.length} objects · ${claims.length} claims · ${relations.length} relations`}
      />

      <div className="banner green">
        功能从本体的不同外延生长：同一个对象可以切换销售 / 谈判 / 供应链 / 内容 / 风控 /
        关系 / 知识视角。v0.1 先聚焦销售与证据视角。
      </div>

      <div className="entity-grid">
        {entities.map((entity) => (
          <Link
            key={entity.id}
            className="entity-card"
            href={`/canvas/${entity.type}/${entity.id}`}
          >
            <div className="split">
              <span className="tag blue">{humanEntityType(entity.type)}</span>
              <span className={`tag ${statusTone(entity.status)}`}>{humanStatus(entity.status)}</span>
            </div>
            <h3>{entity.name}</h3>
            <p>{entity.summary}</p>
            <footer>
              <span>{entity.evidenceIds.length} evidence · {entity.confidence} confidence</span>
              <span>open canvas →</span>
            </footer>
          </Link>
        ))}
      </div>
    </>
  );
}
