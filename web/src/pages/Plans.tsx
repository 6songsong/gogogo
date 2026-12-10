import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronRight, ClipboardList, Loader2, Plus, RefreshCw } from 'lucide-react';
import { fetchPlans, type PlanSummary, type PlanType } from '../api/plans';
import { useAuthStore } from '../store/auth';
import { planSourceLabels, planTypeLabels, planTypeMeta } from '../lib/labels';

const planTypes: PlanType[] = ['3month', '1month', '1week', '5day', '3day'];

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' });
}

export default function Plans() {
  const status = useAuthStore((state) => state.status);
  const [plans, setPlans] = useState<PlanSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (status !== 'authenticated') {
      setPlans([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    fetchPlans()
      .then(({ plans: list }) => {
        if (!cancelled) setPlans(list);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '计划加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [status, reloadKey]);

  return (
    <>
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-black tracking-tight">训练计划</h1>
        <span className="rounded-full border border-line/80 bg-surface/60 px-3 py-1 text-[10px] text-muted">
          周期可选
        </span>
      </header>

      <p className="mt-2 text-sm leading-6 text-muted">
        选一种周期，告诉我们要练什么、能练多久，30 秒生成一套能直接开练的计划。
      </p>

      <section className="mt-5 grid grid-cols-2 gap-3">
        {planTypes.map((type) => {
          const meta = planTypeMeta[type];

          return (
            <Link
              key={type}
              to={`/plans/new?type=${type}`}
              className={`group relative overflow-hidden rounded-2xl border p-4 transition-all duration-200 active:scale-[0.99] ${
                type === '3month'
                  ? 'col-span-2 border-primary/30 bg-gradient-to-br from-primary/[0.10] via-surface to-surface shadow-soft'
                  : 'border-line/80 bg-surface active:bg-surface2'
              }`}
            >
              {type === '3month' ? (
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-primary/10 blur-2xl"
                />
              ) : null}
              <div className="relative flex items-start justify-between gap-2">
                <div>
                  <p className="text-[15px] font-semibold">{planTypeLabels[type]}</p>
                  <p className="mt-1 text-[11px] font-medium text-primary">{meta.weeks}</p>
                </div>
                <span className="rounded-full border border-line/80 bg-bg/40 px-2 py-0.5 text-[10px] text-dim">
                  {meta.tag}
                </span>
              </div>
              <div className="relative mt-4 flex items-end justify-between gap-2">
                <p className="text-[11px] leading-5 text-muted">{meta.desc}</p>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-dim transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </div>
            </Link>
          );
        })}
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted">我的计划</h2>
          {status === 'authenticated' ? (
            <Link
              to="/plans/new"
              className="flex items-center gap-1 rounded-full border border-primary/40 px-3 py-1 text-[11px] text-primary"
            >
              <Plus className="h-3 w-3" />
              新建
            </Link>
          ) : null}
        </div>

        {status === 'loading' ? (
          <div className="h-24 animate-pulse rounded-2xl border border-line bg-surface" />
        ) : status === 'anonymous' ? (
          <Link
            to="/login"
            state={{ from: '/plans' }}
            className="flex items-center justify-between rounded-2xl border border-primary/40 bg-primary/10 px-4 py-4"
          >
            <div>
              <p className="text-sm font-semibold text-primary">登录后生成并保存计划</p>
              <p className="mt-1 text-[11px] text-muted">计划、打卡记录都会保存在你的账号里</p>
            </div>
            <ChevronRight className="h-4 w-4 text-primary" />
          </Link>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-surface py-8 text-xs text-muted">
            <Loader2 className="h-4 w-4 animate-spin" />
            正在加载我的计划…
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-4">
            <p className="text-xs leading-5 text-danger">{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-danger/40 px-3 py-1.5 text-[11px] text-danger"
            >
              <RefreshCw className="h-3 w-3" />
              重试
            </button>
          </div>
        ) : plans.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line px-4 py-8 text-center">
            <ClipboardList className="mx-auto h-6 w-6 text-dim" strokeWidth={1.6} />
            <p className="mt-3 text-sm font-semibold">还没有保存的计划</p>
            <p className="mt-1 text-[11px] text-muted">选一种周期，生成你的第一套训练计划</p>
            <Link
              to="/plans/new"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primaryInk"
            >
              <Plus className="h-3.5 w-3.5" />
              生成计划
            </Link>
          </div>
        ) : (
          <div className="space-y-2.5">
            {plans.map((plan) => (
              <Link
                key={plan.id}
                to={`/plans/${plan.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-line/80 bg-surface px-4 py-3.5 transition-colors active:bg-surface2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold">{plan.title}</p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${
                        plan.source === 'ai'
                          ? 'bg-accent/15 text-accent'
                          : 'bg-primary/15 text-primary'
                      }`}
                    >
                      {planSourceLabels[plan.source] ?? plan.source}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[11px] text-dim">
                    {planTypeLabels[plan.type] ?? plan.type} · {plan.cycleWeeks} 周 · 每周{' '}
                    {plan.frequencyPerWeek} 练 · {formatDate(plan.createdAt)}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-dim" />
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
