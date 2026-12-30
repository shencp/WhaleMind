import Link from "next/link";
import { PageHeader } from "@/components/page-header";

export default function OnboardingPage() {
  return (
    <>
      <PageHeader
        kicker="ONBOARDING / SPRINT 1"
        title="把你的公司装进容器。"
        subtitle="Sprint 0 保持一个可运行的演示容器；Sprint 1 会把这里替换为对话式 Onboarding 与可编辑的 Company Brief / Constitution / Brand Guide。"
        meta="Sprint 1 scope"
      />
      <div className="grid-2">
        <section className="box">
          <div className="box-head">
            <h2>Sprint 1 将实现</h2>
            <span className="meta">next milestone</span>
          </div>
          <div className="box-pad">
            <ol className="timeline">
              <li>
                <strong>选择起点</strong>
                <p>我有产品/供应商/产业带；我有目标市场/客户；我只有时间和意愿。</p>
              </li>
              <li>
                <strong>对话式问询 + 文件导入</strong>
                <p>8–12 个高价值问题；上传产品册、官网、供应商资料、旧邮件、Excel。</p>
              </li>
              <li>
                <strong>生成并确认</strong>
                <p>Company Brief · Constitution · Brand Guide · Starting Plan，全部可编辑、版本化并进入同一个容器。</p>
              </li>
              <li>
                <strong>分支化 Start Plan</strong>
                <p>根据用户已有资源推荐下一步 3 件事，而不是强迫所有小白走同一条流程。</p>
              </li>
            </ol>
          </div>
        </section>
        <section className="box">
          <div className="box-head">
            <h2>现在可以先看</h2>
            <span className="meta">Sprint 0 demo</span>
          </div>
          <div className="box-pad">
            <p className="prose">
              当前已存在一个匿名合成演示容器「海桥工业用品」。它包含了产品、供应商、ICP、客户组织、联系人、询盘、报价、证据、未知、案例与 2 个产物。
              {"\n\n"}打开 Today 查看 Brain 简报，或打开 Alex 的联系人画布运行一次 Sprint 0 walk-through。
            </p>
            <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
              <Link className="btn primary" href="/today">打开 Today</Link>
              <Link className="btn" href="/canvas/contact/ent_contact">打开联系人画布</Link>
              <Link className="btn" href="/inbox">打开审批箱</Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
