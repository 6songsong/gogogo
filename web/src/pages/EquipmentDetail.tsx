import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Repeat2, ShieldAlert, XCircle } from 'lucide-react';
import MissingContent from '../components/MissingContent';
import { equipmentList } from '../content/equipment';
import { difficultyLabels, equipmentCategoryLabels } from '../lib/labels';

export default function EquipmentDetail() {
  const { id } = useParams<{ id: string }>();
  const item = equipmentList.find((entry) => entry.id === id);

  if (!item) {
    return <MissingContent backTo="/equipment" label="器械" />;
  }

  return (
    <>
      <Link to="/equipment" className="inline-flex items-center gap-1 text-xs text-muted">
        <ArrowLeft className="h-4 w-4" />
        器械列表
      </Link>

      <header className="mt-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          {equipmentCategoryLabels[item.category]} · {difficultyLabels[item.difficulty]}
        </p>
        <h1 className="mt-2 text-3xl font-black">{item.name}</h1>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {item.targetMuscles.map((muscle) => (
            <span
              key={muscle}
              className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] text-muted"
            >
              {muscle}
            </span>
          ))}
        </div>
      </header>

      <section className="mt-7">
        <h2 className="text-sm font-semibold text-muted">使用步骤</h2>
        <ol className="mt-3 space-y-3">
          {item.steps.map((step, index) => (
            <li key={step} className="flex gap-3 rounded-2xl border border-line bg-surface p-4">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-black text-primaryInk">
                {index + 1}
              </span>
              <p className="text-[13px] leading-6 text-ink/90">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold text-muted">常见错误</h2>
        <div className="mt-3 space-y-2">
          {item.commonMistakes.map((mistake) => (
            <div
              key={mistake}
              className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/[0.06] px-3.5 py-3"
            >
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
              <p className="text-[13px] leading-5 text-ink/85">{mistake}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-accent/30 bg-accent/[0.08] p-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-accent">安全提示</h2>
        </div>
        <ul className="mt-3 space-y-2">
          {item.safety.map((tip) => (
            <li key={tip} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
              <p className="text-[13px] leading-5 text-ink/85">{tip}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6">
        <div className="flex items-center gap-2">
          <Repeat2 className="h-4 w-4 text-muted" />
          <h2 className="text-sm font-semibold text-muted">替代动作</h2>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {item.alternatives.map((alternative) => (
            <span
              key={alternative}
              className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs text-muted"
            >
              {alternative}
            </span>
          ))}
        </div>
      </section>
    </>
  );
}
