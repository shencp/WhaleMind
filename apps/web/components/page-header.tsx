type Props = {
  kicker: string;
  title: string;
  subtitle?: string;
  meta?: string;
};

export function PageHeader({ kicker, title, subtitle, meta }: Props) {
  return (
    <header className="page-head">
      <div>
        <div className="eyebrow">{kicker}</div>
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {meta ? <div className="date-stamp">{meta}</div> : null}
    </header>
  );
}
