import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Dumbbell,
  Flame,
  Loader2,
  Play,
  SkipForward,
  Timer,
} from 'lucide-react';
import { createCheckin, type Overview } from '../api/checkins';
import { fetchPlan, type PlanDay, type StoredPlan } from '../api/plans';
import { dayTypeLabels, weekdayLabels } from '../lib/labels';

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function PlanDayPage() {
  const { id, day: dayParam } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const planId = Number(id);
  const dayIndex = Number(dayParam);
  const weekIndex = Math.max(1, Number(searchParams.get('week')) || 1);

  const [plan, setPlan] = useState<StoredPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [elapsed, setElapsed] = useState(0);
  const [progress, setProgress] = useState<Record<number, number>>({});
  const [rest, setRest] = useState<{ total: number; endsAt: number } | null>(null);
  const [restLeft, setRestLeft] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [done, setDone] = useState<Overview | null>(null);

  useEffect(() => {
    if (!Number.isInteger(planId) || planId <= 0) {
      setError('计划不存在或已删除');
      setLoading(false);
      return;
    }

    let cancelled = false;

    fetchPlan(planId)
      .then(({ plan: detail }) => {
        if (!cancelled) setPlan(detail);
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
  }, [planId]);

  useEffect(() => {
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!rest) return;

    const timer = window.setInterval(() => {
      const left = Math.ceil((rest.endsAt - Date.now()) / 1000);

      if (left <= 0) {
        setRest(null);
        setRestLeft(0);
      } else {
        setRestLeft(left);
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [rest]);

  const day: PlanDay | null = useMemo(() => {
    if (!plan) return null;

    const week = plan.content.weeks.find((item) => item.weekIndex === weekIndex) ?? plan.content.weeks[0];

    return week?.days.find((item) => item.dayIndex === dayIndex) ?? null;
  }, [plan, weekIndex, dayIndex]);

  const totalSets = day?.exercises.reduce((sum, exercise) => sum + Math.max(exercise.sets, 1), 0) ?? 0;
  const doneSets = day?.exercises.reduce(
    (sum, exercise, index) => sum + Math.min(progress[index] ?? 0, Math.max(exercise.sets, 1)),
    0,
  ) ?? 0;

  function completeSet(index: number) {
    if (!day) return;

    const exercise = day.exercises[index];

    if (!exercise) return;

    const total = Math.max(exercise.sets, 1);
    const current = progress[index] ?? 0;

    if (current >= total) return;

    const next = current + 1;
    setProgress((prev) => ({ ...prev, [index]: next }));

    if (next < total && exercise.restSec > 0) {
      setRest({ total: exercise.restSec, endsAt: Date.now() + exercise.restSec * 1000 });
      setRestLeft(exercise.restSec);
    }
  }

  async function handleFinish() {
    if (!plan || !day) return;

    setSaving(true);
    setSaveError('');
    setRest(null);

    try {
      const { overview } = await createCheckin({
        planId: plan.id,
        dayIndex: day.dayIndex,
        durationSec: elapsed,
      });
      setDone(overview);
      window.scrollTo(0, 0);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : '打卡失败，请重试');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        <div className="h-6 w-24 animate-pulse rounded-lg bg-surface" />
        <div className="h-28 animate-pulse rounded-2xl border border-line bg-surface" />
        <div className="h-40 animate-pulse rounded-2xl border border-line bg-surface" />
      </div>
    );
  }

  if (error || !plan || !day) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="text-sm font-semibold">{error || '这一天的训练不存在'}</p>
        <Link
          to={plan ? `/plans/${plan.id}` : '/plans'}
          className="mt-4 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primaryInk"
        >
          返回计划
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-primary/15">
          <CheckCircle2 className="h-8 w-8 text-primary" strokeWidth={1.8} />
        </div>
        <h1 className="mt-5 text-2xl font-black">打卡成功</h1>
        <p className="mt-2 text-xs text-muted">
          {weekdayLabels[day.dayIndex - 1] ?? `第 ${day.dayIndex} 天`} · {day.label} · 用时{' '}
          {formatClock(elapsed)}
        </p>

        <div className="mt-6 grid w-full grid-cols-2 gap-3">
          <div className="rounded-2xl border border-line bg-surface px-4 py-4">
            <div className="flex items-center justify-center gap-1.5 text-primary">
              <Flame className="h-4 w-4" strokeWidth={2} />
              <span className="text-3xl font-black tabular-nums">{done.streak}</span>
            </div>
            <p className="mt-1 text-[11px] text-muted">连续打卡天数</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface px-4 py-4">
            <p className="text-3xl font-black tabular-nums text-primary">{done.weekCount}</p>
            <p className="mt-1 text-[11px] text-muted">本周完成次数</p>
          </div>
        </div>

        <div className="mt-6 flex w-full gap-3">
          <Link
            to={`/plans/${plan.id}`}
            className="flex-1 rounded-xl border border-line bg-surface py-3 text-sm font-semibold"
          >
            返回计划
          </Link>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex-1 rounded-xl bg-primary py-3 text-sm font-bold text-primaryInk"
          >
            回首页
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <header className="flex items-center justify-between">
        <Link
          to={`/plans/${plan.id}`}
          className="inline-flex min-w-0 items-center gap-1 text-xs text-muted"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="truncate">{plan.title}</span>
        </Link>
        <span className="flex shrink-0 items-center gap-1 rounded-full border border-line px-3 py-1 text-[11px] text-muted tabular-nums">
          <Timer className="h-3 w-3" />
          {formatClock(elapsed)}
        </span>
      </header>

      <section className="mt-5 rounded-2xl border border-line bg-surface p-5">
        <p className="text-[11px] font-medium text-muted">
          第 {weekIndex} 周 · {weekdayLabels[day.dayIndex - 1] ?? `第 ${day.dayIndex} 天`}
        </p>
        <h1 className="mt-2 text-2xl font-black">{day.label}</h1>
        <p className="mt-1.5 text-[11px] text-dim">
          {dayTypeLabels[day.type] ?? day.type} · {day.exercises.length} 个动作 · 约{' '}
          {day.durationMin} 分钟
        </p>

        <div className="mt-4">
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>训练进度</span>
            <span className="tabular-nums">
              {doneSets} / {totalSets} 组
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface2">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${totalSets === 0 ? 0 : Math.round((doneSets / totalSets) * 100)}%` }}
            />
          </div>
        </div>
      </section>

      {day.type !== 'train' && day.exercises.length === 0 ? (
        <section className="mt-4 rounded-2xl border border-line bg-surface p-5 text-center">
          <Clock3 className="mx-auto h-6 w-6 text-dim" strokeWidth={1.6} />
          <p className="mt-3 text-sm font-semibold">今天是休息日</p>
          <p className="mt-1 text-[11px] leading-5 text-muted">
            恢复也是训练的一部分。睡好、吃够蛋白质，明天继续。
          </p>
        </section>
      ) : null}

      <div className="mt-4 space-y-3">
        {day.exercises.map((exercise, index) => {
          const total = Math.max(exercise.sets, 1);
          const completed = Math.min(progress[index] ?? 0, total);
          const finished = completed >= total;

          return (
            <section
              key={`${exercise.name}-${index}`}
              className={`rounded-2xl border p-4 transition-colors ${
                finished ? 'border-primary/40 bg-primary/5' : 'border-line bg-surface'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-surface2 text-[10px] font-semibold text-muted">
                      {index + 1}
                    </span>
                    <p className="truncate text-sm font-semibold">{exercise.name}</p>
                  </div>
                  <p className="mt-1.5 text-[11px] text-dim">
                    {exercise.sets} 组 × {exercise.reps}
                    {exercise.restSec > 0 ? ` · 组间休息 ${exercise.restSec} 秒` : ''}
                  </p>
                  {exercise.targetMuscles.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {exercise.targetMuscles.map((muscle) => (
                        <span
                          key={muscle}
                          className="rounded-full bg-surface2 px-2 py-0.5 text-[10px] text-muted"
                        >
                          {muscle}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {exercise.equipment && exercise.equipment.length > 0 ? (
                    <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] text-primary">
                      <Dumbbell className="h-3 w-3" />
                      {exercise.equipment.join('、')}
                    </p>
                  ) : null}
                  {exercise.note ? (
                    <p className="mt-2 text-[10px] leading-4 text-dim">{exercise.note}</p>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                  <div className="flex gap-1">
                    {Array.from({ length: total }).map((_, setIndex) => (
                      <span
                        key={setIndex}
                        className={`h-1.5 w-3 rounded-full ${
                          setIndex < completed ? 'bg-primary' : 'bg-surface2'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => completeSet(index)}
                    disabled={finished}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                      finished
                        ? 'bg-primary/15 text-primary'
                        : 'border border-line text-muted active:bg-surface2'
                    }`}
                  >
                    {finished ? (
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        已完成
                      </span>
                    ) : total === 1 ? (
                      '完成'
                    ) : (
                      `完成第 ${completed + 1} 组`
                    )}
                  </button>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {saveError ? (
        <p className="mt-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-xs leading-5 text-danger">
          {saveError}
        </p>
      ) : null}

      <button
        type="button"
        onClick={() => void handleFinish()}
        disabled={saving}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-primaryInk transition-opacity active:opacity-80 disabled:opacity-60"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
        完成训练并打卡
      </button>
      <p className="mt-2 text-center text-[10px] text-dim">打卡会记录用时并计入连续天数</p>

      {rest ? (
        <div className="fixed inset-x-0 bottom-[calc(var(--safe-bottom)+64px)] z-30 px-5">
          <div className="mx-auto flex w-full max-w-app items-center justify-between gap-3 rounded-2xl border border-primary/40 bg-surface px-4 py-3 shadow-soft">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-primary/15">
                <Timer className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-[10px] text-muted">组间休息</p>
                <p className="text-2xl font-black tabular-nums leading-6 text-primary">
                  {formatClock(restLeft)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface2">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${rest.total === 0 ? 0 : Math.round((restLeft / rest.total) * 100)}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setRest(null);
                  setRestLeft(0);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-[11px] text-muted"
              >
                <SkipForward className="h-3 w-3" />
                跳过
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
