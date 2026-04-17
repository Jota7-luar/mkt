"use client";

type PanelCardProps = {
  eyebrow: string;
  title: string;
  description: string;
  children?: React.ReactNode;
};

export function PanelCard({ eyebrow, title, description, children }: PanelCardProps) {
  return (
    <section className="rounded-[30px] border border-[var(--border)] bg-[var(--card)] p-6 shadow-sm backdrop-blur">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-700">{eyebrow}</p>
      <div className="mt-3">
        <h3 className="font-[family-name:var(--font-heading)] text-xl font-semibold text-ink-900">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-6 text-ink-500">{description}</p>
      </div>
      {children ? <div className="mt-6">{children}</div> : null}
    </section>
  );
}
