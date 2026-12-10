import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, Wallet } from 'lucide-react';
import MissingContent from '../components/MissingContent';
import { gearList } from '../content/gear';
import { gearCategoryLabels } from '../lib/labels';

export default function GearDetail() {
  const { id } = useParams<{ id: string }>();
  const item = gearList.find((entry) => entry.id === id);

  if (!item) {
    return <MissingContent backTo="/gear" label="装备" />;
  }

  return (
    <>
      <Link to="/gear" className="inline-flex items-center gap-1 text-xs text-muted">
        <ArrowLeft className="h-4 w-4" />
        装备列表
      </Link>

      <header className="mt-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          {gearCategoryLabels[item.category]}
        </p>
        <h1 className="mt-2 text-3xl font-black">{item.name}</h1>
        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5">
          <Wallet className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs font-semibold tabular-nums text-primary">{item.priceRange}</span>
        </div>
      </header>

      <section className="mt-6">
        <h2 className="text-sm font-semibold text-muted">适用场景</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {item.scenes.map((scene) => (
            <span
              key={scene}
              className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-muted"
            >
              {scene}
            </span>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold text-muted">选购要点</h2>
        <div className="mt-3 space-y-2">
          {item.buyingTips.map((tip) => (
            <div
              key={tip}
              className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-3.5 py-3"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p className="text-[13px] leading-5 text-ink/90">{tip}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold text-muted">适合人群</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {item.suitableFor.map((target) => (
            <span
              key={target}
              className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-muted"
            >
              {target}
            </span>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-accent/30 bg-accent/[0.08] p-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-accent">注意事项</h2>
        </div>
        <ul className="mt-3 space-y-2">
          {item.cautions.map((caution) => (
            <li key={caution} className="flex items-start gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
              <p className="text-[13px] leading-5 text-ink/85">{caution}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
