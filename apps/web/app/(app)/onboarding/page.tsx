import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { getDictionaryForRequest } from "@/lib/i18n/server";

export default async function OnboardingPage() {
  const { t } = await getDictionaryForRequest();

  return (
    <>
      <PageHeader
        kicker={t.onboarding.kicker}
        title={t.onboarding.title}
        subtitle={t.onboarding.subtitle}
        meta={t.onboarding.meta}
      />
      <div className="grid-2">
        <section className="box">
          <div className="box-head">
            <h2>{t.onboarding.leftTitle}</h2>
            <span className="meta">{t.onboarding.leftMeta}</span>
          </div>
          <div className="box-pad">
            <ol className="timeline">
              {t.onboarding.steps.map((step) => (
                <li key={step.title}>
                  <strong>{step.title}</strong>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section className="box">
          <div className="box-head">
            <h2>{t.onboarding.rightTitle}</h2>
            <span className="meta">{t.onboarding.rightMeta}</span>
          </div>
          <div className="box-pad">
            <p className="prose">{t.onboarding.demoBody}</p>
            <div className="button-row">
              <Link className="btn primary" href="/today">{t.onboarding.openToday}</Link>
              <Link className="btn" href="/canvas/contact/ent_contact">{t.onboarding.openContact}</Link>
              <Link className="btn" href="/inbox">{t.onboarding.openInbox}</Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
