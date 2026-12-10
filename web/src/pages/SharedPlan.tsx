import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Flame, Share2 } from 'lucide-react';
import { fetchSharedPlan, type StoredPlan } from '../api/plans';
import PlanWeekPanel from '../components/PlanWeekPanel';
import {
  goalLabels,
  levelLabels,
  muscleGroupLabels,
  planSourceLabels,
  planTypeLabels,
} from '../lib/labels';

export default function SharedPlan() {
  const { token } = useParams();
  const [plan, setPlan] = useState<StoredPlan | null>(null);
  const [author, setAuthor] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [weekIndex, setWeekIndex] = useState(1);

  useEffect(() => {
    let cancelled = false;

    if (!token) {
      setError('分享链接无效或已失效');
      setLoading(false);
      return;
    }

    fetchSharedPlan(token)
      .then((data) => {
        if (cancelled) return;
        setPlan(data.plan);
        setAuthor(data.authorNickname);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '分享内容加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="min-h-screen bg-bg text-ink">
      <div className="mx-auto w-full max-w-app px-5 pb-16 pt-[calc(var(--safe-top)+1.75rem)]">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-sm font-black text-primaryInk">
              F
            </span>
            <span className="text-base font-bold tracking-[0.2em]">健身助手</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1 text-[11px] text-muted">
            <Share2 className="h-3 w-3" />
            只读分享
          </span>
        </header>

        {loading ? (
          <div className="mt-6 space-y-3">
            <div className="h-40 animate-pulse rounded-2xl border border-line bg-surface" />
            <div className="h-64 animate-pulse rounded-2xl border border-line bg-surface" />
          </div>
        ) : error || !plan ? (
          <div className="mt-24 text-center">
            <p className="text-sm font-semibold">{error || '分享链接无效或已失效'}</p>
            <p className="mt-2 text-xs text-dim">链接可能已被分享者取消，或计划已删除</p>
            <Link
              to="/"
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primaryInk"
            >
              去 健身助手 看看
            </Link>
          </div>
        ) : (
          <>
            <p className="mt-5 text-[11px] text-dim">来自 {author} 的训练计划</p>
            <h1 className="mt-1 text-2xl font-black leading-8">{plan.title}</h1>
            <p className="mt-1.5 text-[11px] text-muted">
              {planTypeLabels[plan.type] ?? plan.type} · {goalLabels[plan.goal] ?? plan.goal} ·{' '}
              {levelLabels[plan.level] ?? plan.level} · {planSourceLabels[plan.source] ?? plan.source}
            </p>

            <section className="mt-4 rounded-2xl border border-line bg-surface p-4">
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-surface2 px-3 py-2.5">
                  <p className="text-[10px] text-dim">周期</p>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {plan.content.cycleWeeks}
                    <span className="ml-0.5 text-[11px] font-normal text-muted">周</span>
                  </p>
                </div>
                <div className="rounded-xl bg-surface2 px-3 py-2.5">
                  <p className="text-[10px] text-dim">每周</p>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {plan.content.frequencyPerWeek}
                    <span className="ml-0.5 text-[11px] font-normal text-muted">练</span>
                  </p>
                </div>
                <div className="rounded-xl bg-surface2 px-3 py-2.5">
                  <p className="text-[10px] text-dim">单次</p>
                  <p className="mt-1 text-lg font-bold tabular-nums">
                    {plan.content.sessionMinutes}
                    <span className="ml-0.5 text-[11px] font-normal text-muted">分</span>
                  </p>
                </div>
              </div>

              <p className="mt-3 text-xs leading-6 text-muted">{plan.content.summary}</p>

              {plan.content.focusMuscles && plan.content.focusMuscles.length > 0 ? (
                <p className="mt-2 text-[11px] text-primary">
                  重点肌群：
                  {plan.content.focusMuscles.map((item) => muscleGroupLabels[item] ?? item).join('、')}
                </p>
              ) : null}

              <div className="mt-3 flex flex-wrap gap-1.5">
                {plan.content.goals.map((item) => (
                  <span key={item} className="rounded-full bg-surface2 px-2.5 py-1 text-[10px] text-muted">
                    {item}
                  </span>
                ))}
              </div>
            </section>

            <section className="mt-4 rounded-2xl border border-line bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold">每周安排</h2>
              <PlanWeekPanel
                content={plan.content}
                weekIndex={weekIndex}
                onWeekChange={setWeekIndex}
              />
            </section>

            <section className="mt-4 rounded-2xl border border-line bg-surface p-4">
              <div className="flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-primary" strokeWidth={1.8} />
                <h2 className="text-sm font-semibold">进阶策略</h2>
              </div>
              <ul className="mt-2.5 space-y-1.5">
                {plan.content.progression.map((item) => (
                  <li key={item} className="flex gap-2 text-[11px] leading-5 text-muted">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>

            <section className="mt-4 rounded-2xl border border-accent/25 bg-accent/5 p-4">
              <h2 className="text-sm font-semibold text-accent">安全提示</h2>
              <ul className="mt-2.5 space-y-1.5">
                {plan.content.cautions.map((item) => (
                  <li key={item} className="flex gap-2 text-[11px] leading-5 text-accent">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>

            <Link
              to="/"
              className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-primaryInk active:opacity-80"
            >
              <ArrowLeft className="h-4 w-4 rotate-180" />
              我也要练，去 健身助手 生成计划
            </Link>
            <p className="mt-3 text-center text-[10px] text-dim">
              此页面为只读分享，无法编辑或打卡
            </p>
          </>
        )}
      </div>
    </div>
  );
}
