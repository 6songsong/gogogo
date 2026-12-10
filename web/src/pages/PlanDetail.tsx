import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Copy, Flame, Loader2, Play, RefreshCw, Share2, Trash2 } from 'lucide-react';
import {
  deletePlan,
  fetchPlan,
  sharePlan,
  unsharePlan,
  type StoredPlan,
} from '../api/plans';
import PlanWeekPanel from '../components/PlanWeekPanel';
import { goalLabels, levelLabels, muscleGroupLabels, planSourceLabels, planTypeLabels } from '../lib/labels';

export default function PlanDetail() {
  const { id } = useParams();
  const planId = Number(id);
  const navigate = useNavigate();

  const [plan, setPlan] = useState<StoredPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [weekIndex, setWeekIndex] = useState(1);
  const [deleting, setDeleting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!Number.isInteger(planId) || planId <= 0) {
      setError('计划不存在或已删除');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    fetchPlan(planId)
      .then(({ plan: detail }) => {
        if (cancelled) return;
        setPlan(detail);
        setWeekIndex(1);
        setShareToken(detail.shareToken);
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
  }, [planId, reloadKey]);

  async function handleDelete() {
    if (!plan) return;

    const confirmed = window.confirm(`确定删除「${plan.title}」吗？打卡记录会保留。`);

    if (!confirmed) return;

    setDeleting(true);

    try {
      await deletePlan(plan.id);
      navigate('/plans', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败，请重试');
      setDeleting(false);
    }
  }

  async function handleShare() {
    if (!plan) return;

    setShareBusy(true);
    setError('');

    try {
      const { shareToken: token } = await sharePlan(plan.id);
      setShareToken(token);
      await copyShareLink(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成分享链接失败，请重试');
    } finally {
      setShareBusy(false);
    }
  }

  async function copyShareLink(token: string) {
    const url = `${window.location.origin}/s/${token}`;

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('复制分享链接', url);
    }
  }

  async function handleUnshare() {
    if (!plan) return;

    if (!window.confirm('取消分享后，之前的链接将立即失效。确定取消吗？')) return;

    setShareBusy(true);
    setError('');

    try {
      await unsharePlan(plan.id);
      setShareToken(null);
      setCopied(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : '取消分享失败，请重试');
    } finally {
      setShareBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-6 w-24 animate-pulse rounded-lg bg-surface" />
        <div className="h-40 animate-pulse rounded-2xl border border-line bg-surface" />
        <div className="h-64 animate-pulse rounded-2xl border border-line bg-surface" />
      </div>
    );
  }

  if (error || !plan) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="text-sm font-semibold">{error || '计划不存在或已删除'}</p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2 text-xs text-muted"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            重试
          </button>
          <Link
            to="/plans"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primaryInk"
          >
            返回计划中心
          </Link>
        </div>
      </div>
    );
  }

  const firstTrainDay = plan.content.weeks[0]?.days.find((day) => day.type === 'train');

  return (
    <>
      <header className="flex items-center justify-between">
        <Link to="/plans" className="inline-flex items-center gap-1 text-xs text-muted">
          <ArrowLeft className="h-4 w-4" />
          计划中心
        </Link>
        <button
          type="button"
          onClick={() => void handleDelete()}
          disabled={deleting}
          className="inline-flex items-center gap-1 rounded-full border border-danger/40 px-3 py-1 text-[11px] text-danger disabled:opacity-60"
        >
          {deleting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
          删除
        </button>
      </header>

      <section className="mt-5 rounded-2xl border border-line bg-surface p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-black leading-7">{plan.title}</h1>
            <p className="mt-1.5 text-[11px] text-dim">
              {planTypeLabels[plan.type] ?? plan.type} · {goalLabels[plan.goal] ?? plan.goal} ·{' '}
              {levelLabels[plan.level] ?? plan.level}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${
              plan.source === 'ai' ? 'bg-accent/15 text-accent' : 'bg-primary/15 text-primary'
            }`}
          >
            {planSourceLabels[plan.source] ?? plan.source}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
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

        <p className="mt-4 text-xs leading-6 text-muted">{plan.content.summary}</p>

        {plan.content.focusMuscles && plan.content.focusMuscles.length > 0 ? (
          <p className="mt-3 text-[11px] text-primary">
            重点肌群：{plan.content.focusMuscles.map((item) => muscleGroupLabels[item] ?? item).join('、')}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {plan.content.goals.map((item) => (
            <span key={item} className="rounded-full bg-surface2 px-2.5 py-1 text-[10px] text-muted">
              {item}
            </span>
          ))}
        </div>

        {firstTrainDay ? (
          <Link
            to={`/plans/${plan.id}/day/${firstTrainDay.dayIndex}?week=1`}
            className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-bold text-primaryInk active:opacity-80"
          >
            <Play className="h-4 w-4" />
            开始第 1 周训练
          </Link>
        ) : null}
      </section>

      <section className="mt-4 rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-center gap-1.5">
          <Share2 className="h-4 w-4 text-primary" strokeWidth={1.8} />
          <h2 className="text-sm font-semibold">分享计划</h2>
        </div>
        <p className="mt-1 text-[11px] leading-5 text-dim">
          生成只读链接，朋友可以直接查看这套计划，但不能编辑或打卡。
        </p>

        {shareToken ? (
          <div className="mt-3 space-y-2">
            <div className="flex gap-2">
              <input
                readOnly
                value={`${window.location.origin}/s/${shareToken}`}
                onFocus={(event) => event.currentTarget.select()}
                className="min-w-0 flex-1 rounded-xl border border-line bg-surface2 px-3 py-2 text-[11px] text-muted outline-none"
              />
              <button
                type="button"
                onClick={() => void copyShareLink(shareToken)}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-[11px] font-semibold text-primary"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? '已复制' : '复制'}
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-dim">任何拿到链接的人都可以查看</span>
              <button
                type="button"
                onClick={() => void handleUnshare()}
                disabled={shareBusy}
                className="text-[11px] text-danger disabled:opacity-60"
              >
                取消分享
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void handleShare()}
            disabled={shareBusy}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-line py-2.5 text-xs font-semibold text-muted active:bg-surface2 disabled:opacity-60"
          >
            {shareBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Share2 className="h-3.5 w-3.5" />}
            生成分享链接
          </button>
        )}
      </section>

      <section className="mt-5 rounded-2xl border border-line bg-surface p-4">
        <h2 className="mb-3 text-sm font-semibold">每周安排</h2>
        <PlanWeekPanel
          content={plan.content}
          weekIndex={weekIndex}
          onWeekChange={setWeekIndex}
          dayHref={(day, week) => `/plans/${plan.id}/day/${day.dayIndex}?week=${week}`}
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
    </>
  );
}
