import { useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Save,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { ApiRequestError } from '../api/client';
import {
  generatePlan,
  matchPlan,
  savePlan,
  type BuiltPlan,
  type EquipmentAccess,
  type PlanGoal,
  type PlanInput,
  type PlanLevel,
  type PlanType,
} from '../api/plans';
import PlanWeekPanel from '../components/PlanWeekPanel';
import { useAuthStore } from '../store/auth';
import {
  equipmentLabels,
  goalLabels,
  levelLabels,
  muscleGroupLabels,
  muscleGroupOptions,
  planSourceLabels,
  planTypeLabels,
} from '../lib/labels';

const planTypes: PlanType[] = ['3month', '1month', '1week', '5day', '3day'];
const goals: PlanGoal[] = ['fat_loss', 'muscle_gain', 'shaping', 'strength', 'endurance'];
const levels: PlanLevel[] = ['beginner', 'intermediate'];
const equipmentOptions: EquipmentAccess[] = ['none', 'dumbbell', 'gym'];
const minuteOptions = [30, 45, 60, 90];
const dayOptions = [2, 3, 4, 5, 6];

function Chip({
  active,
  onClick,
  children,
  disabled,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl border px-3 py-2 text-xs transition-colors disabled:opacity-50 ${
        active
          ? 'border-primary bg-primary/15 font-semibold text-primary'
          : 'border-line bg-surface text-muted active:bg-surface2'
      }`}
    >
      {children}
    </button>
  );
}

function defaultDays(type: PlanType): number {
  if (type === '3day') return 3;
  if (type === '5day') return 5;
  return 4;
}

function parseType(value: string | null): PlanType {
  return planTypes.includes(value as PlanType) ? (value as PlanType) : '3day';
}

export default function PlanNew() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const status = useAuthStore((state) => state.status);

  const [type, setType] = useState<PlanType>(() => parseType(searchParams.get('type')));
  const [goal, setGoal] = useState<PlanGoal>('muscle_gain');
  const [level, setLevel] = useState<PlanLevel>('beginner');
  const [days, setDays] = useState(() => defaultDays(parseType(searchParams.get('type'))));
  const [minutes, setMinutes] = useState(45);
  const [equipment, setEquipment] = useState<EquipmentAccess>('dumbbell');
  const [injuries, setInjuries] = useState('');
  const [focusMuscles, setFocusMuscles] = useState<string[]>([]);

  const [plan, setPlan] = useState<BuiltPlan | null>(null);
  const [weekIndex, setWeekIndex] = useState(1);
  const [busy, setBusy] = useState<'match' | 'ai' | 'save' | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [aiGate, setAiGate] = useState<{ code: string; message: string } | null>(null);
  const previewRef = useRef<HTMLElement>(null);

  const fixedDays = type === '3day' ? 3 : type === '5day' ? 5 : null;

  function buildInput(): PlanInput {
    return {
      type,
      goal,
      level,
      daysPerWeek: fixedDays ?? days,
      sessionMinutes: minutes,
      equipment,
      injuries: injuries.trim() || undefined,
      focusMuscles: focusMuscles.length > 0 ? focusMuscles : undefined,
    };
  }

  function toggleMuscle(muscle: string) {
    setFocusMuscles((prev) => {
      if (prev.includes(muscle)) {
        return prev.filter((item) => item !== muscle);
      }
      return prev.length >= 6 ? prev : [...prev, muscle];
    });
  }

  function ensureLoggedIn(): boolean {
    if (status === 'authenticated') return true;

    navigate('/login', { state: { from: location.pathname + location.search } });
    return false;
  }

  function showPlan(next: BuiltPlan) {
    setPlan(next);
    setWeekIndex(1);
    window.setTimeout(() => previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  async function runMatch(reason?: string) {
    if (!ensureLoggedIn()) return;

    setBusy('match');
    setError('');
    setAiGate(null);
    setNotice(reason ?? '');

    try {
      const { plan: matched } = await matchPlan(buildInput());
      showPlan(matched);
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败，请重试');
    } finally {
      setBusy(null);
    }
  }

  async function runAi() {
    if (!ensureLoggedIn()) return;

    setBusy('ai');
    setError('');
    setNotice('');
    setAiGate(null);

    try {
      const { plan: generated, billing } = await generatePlan(buildInput());
      showPlan(generated);
      setNotice(
        billing?.usedPlatform
          ? `智能生成已完成，本次消耗平台额度 ${billing.cost}，确认后保存即可开始训练`
          : '智能生成已按你的条件完成，确认后保存即可开始训练',
      );
    } catch (err) {
      if (
        err instanceof ApiRequestError &&
        (err.code === 'AI_KEY_REQUIRED' ||
          err.code === 'AI_QUOTA_EXCEEDED' ||
          err.code === 'AI_KEY_INVALID')
      ) {
        setAiGate({ code: err.code, message: err.message });
        setBusy(null);
        return;
      }

      const isFallback =
        err instanceof ApiRequestError && (err.code === 'AI_UNAVAILABLE' || err.code === 'RATE_LIMITED');

      if (!isFallback) {
        setError(err instanceof Error ? err.message : '智能生成失败，请重试');
        setBusy(null);
        return;
      }

      try {
        const { plan: matched } = await matchPlan(buildInput());
        showPlan(matched);
        setNotice(
          err.code === 'RATE_LIMITED'
            ? '今日智能生成次数已用完，已为你匹配标准计划'
            : '智能生成暂时不可用，已为你匹配标准计划',
        );
      } catch (fallbackError) {
        setError(fallbackError instanceof Error ? fallbackError.message : '生成失败，请重试');
      } finally {
        setBusy(null);
      }
    }
  }

  async function handleSave() {
    if (!plan) return;
    if (!ensureLoggedIn()) return;

    setBusy('save');
    setError('');

    try {
      const { plan: saved } = await savePlan(plan);
      navigate(`/plans/${saved.id}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败，请重试');
      setBusy(null);
    }
  }

  function handleTypeChange(next: PlanType) {
    setType(next);
    setDays(defaultDays(next));
  }

  return (
    <>
      <header className="flex items-center justify-between">
        <Link to="/plans" className="inline-flex items-center gap-1 text-xs text-muted">
          <ArrowLeft className="h-4 w-4" />
          计划中心
        </Link>
        <span className="rounded-full border border-line px-3 py-1 text-[11px] text-muted">生成计划</span>
      </header>

      <h1 className="mt-5 text-2xl font-black">告诉我你的条件</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        内置匹配会立刻给出标准计划；智能生成会结合你的身体数据做个性化调整。
      </p>

      {status === 'anonymous' ? (
        <p className="mt-4 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-[11px] leading-5 text-primary">
          生成计划需要登录，点击下方按钮会先跳转登录，登录后自动回到这里。
        </p>
      ) : null}

      <section className="mt-6">
        <p className="text-xs font-semibold text-muted">计划类型</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {planTypes.map((item) => (
            <Chip key={item} active={type === item} onClick={() => handleTypeChange(item)}>
              {planTypeLabels[item]}
            </Chip>
          ))}
        </div>
      </section>

      <section className="mt-5">
        <p className="text-xs font-semibold text-muted">训练目标</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {goals.map((item) => (
            <Chip key={item} active={goal === item} onClick={() => setGoal(item)}>
              {goalLabels[item]}
            </Chip>
          ))}
        </div>
      </section>

      <section className="mt-5">
        <p className="text-xs font-semibold text-muted">训练水平</p>
        <div className="mt-2 flex gap-2">
          {levels.map((item) => (
            <Chip key={item} active={level === item} onClick={() => setLevel(item)}>
              {levelLabels[item]}
            </Chip>
          ))}
        </div>
      </section>

      <section className="mt-5">
        <p className="text-xs font-semibold text-muted">每周可训练天数</p>
        {fixedDays ? (
          <p className="mt-2 rounded-xl border border-line bg-surface px-3 py-2.5 text-xs text-muted">
            {planTypeLabels[type]}固定每周 {fixedDays} 练
          </p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            {dayOptions.map((item) => (
              <Chip key={item} active={days === item} onClick={() => setDays(item)}>
                {item} 天
              </Chip>
            ))}
          </div>
        )}
      </section>

      <section className="mt-5">
        <p className="text-xs font-semibold text-muted">单次训练时长</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {minuteOptions.map((item) => (
            <Chip key={item} active={minutes === item} onClick={() => setMinutes(item)}>
              {item} 分钟
            </Chip>
          ))}
        </div>
      </section>

      <section className="mt-5">
        <p className="text-xs font-semibold text-muted">器械条件</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {equipmentOptions.map((item) => (
            <Chip key={item} active={equipment === item} onClick={() => setEquipment(item)}>
              {equipmentLabels[item]}
            </Chip>
          ))}
        </div>
      </section>

      <section className="mt-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-muted">重点肌群（可选）</p>
          {focusMuscles.length > 0 ? (
            <button
              type="button"
              onClick={() => setFocusMuscles([])}
              className="text-[11px] text-dim"
            >
              清空
            </button>
          ) : null}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {muscleGroupOptions.map((item) => (
            <Chip key={item} active={focusMuscles.includes(item)} onClick={() => toggleMuscle(item)}>
              {muscleGroupLabels[item]}
            </Chip>
          ))}
        </div>
        <p className="mt-2 text-[10px] leading-4 text-dim">
          {focusMuscles.length > 0
            ? `已选：${focusMuscles.map((item) => muscleGroupLabels[item]).join('、')}，计划会围绕这些肌群安排训练日`
            : '不选则按每周训练天数自动做胸 / 背 / 肩 / 手臂 / 腿分化'}
        </p>
      </section>

      <section className="mt-5">
        <label className="block">
          <span className="text-xs font-semibold text-muted">伤病 / 限制（可选）</span>
          <input
            value={injuries}
            onChange={(event) => setInjuries(event.target.value)}
            maxLength={200}
            placeholder="例如：左膝旧伤、腰不适"
            className="mt-2 w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm outline-none placeholder:text-dim focus:border-primary/60"
          />
        </label>
      </section>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => void runMatch()}
          disabled={busy !== null}
          className="flex items-center justify-center gap-2 rounded-xl border border-line bg-surface py-3.5 text-sm font-semibold transition-colors active:bg-surface2 disabled:opacity-60"
        >
          {busy === 'match' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Wand2 className="h-4 w-4 text-primary" />
          )}
          内置匹配
        </button>
        <button
          type="button"
          onClick={() => void runAi()}
          disabled={busy !== null}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-primaryInk transition-opacity active:opacity-80 disabled:opacity-60"
        >
          {busy === 'ai' ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {busy === 'ai' ? '生成中…' : '智能生成'}
        </button>
      </div>
      <p className="mt-2 text-center text-[10px] text-dim">
        智能生成通常需要 10-40 秒，失败会自动回退为标准计划
      </p>

      {error ? (
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-xs leading-5 text-danger">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : null}

      {notice ? (
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs leading-5 text-primary">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {notice}
        </p>
      ) : null}

      {aiGate ? (
        <section className="mt-4 rounded-2xl border border-accent/30 bg-accent/5 p-4">
          <p className="flex items-start gap-2 text-xs leading-5 text-accent">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {aiGate.message}
          </p>
          <p className="mt-2 text-[11px] leading-5 text-muted">
            两种方式继续：填写自己的接口密钥（不消耗额度），或充值 / 兑换平台额度。
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              to="/me/ai"
              className="rounded-xl bg-primary py-2.5 text-center text-xs font-bold text-primaryInk active:opacity-80"
            >
              填写接口密钥
            </Link>
            <Link
              to="/me/wallet"
              className="rounded-xl border border-line bg-surface py-2.5 text-center text-xs font-semibold text-muted active:bg-surface2"
            >
              充值 / 兑换额度
            </Link>
          </div>
          <button
            type="button"
            onClick={() => void runMatch('已为你匹配标准计划，可先开练')}
            disabled={busy !== null}
            className="mt-2 w-full rounded-xl border border-line py-2.5 text-xs text-muted active:bg-surface2 disabled:opacity-60"
          >
            先用内置匹配
          </button>
        </section>
      ) : null}

      {plan ? (
        <section ref={previewRef} className="mt-8 scroll-mt-6">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-bold leading-6">{plan.title}</p>
                <p className="mt-1 text-[11px] text-dim">
                  {planTypeLabels[plan.type]} · {plan.content.cycleWeeks} 周 · 每周{' '}
                  {plan.content.frequencyPerWeek} 练 · 每次约 {plan.content.sessionMinutes} 分钟
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${
                  plan.source === 'ai' ? 'bg-accent/15 text-accent' : 'bg-primary/15 text-primary'
                }`}
              >
                {planSourceLabels[plan.source]}
              </span>
            </div>

            <p className="mt-3 text-xs leading-6 text-muted">{plan.content.summary}</p>

            {plan.content.focusMuscles && plan.content.focusMuscles.length > 0 ? (
              <p className="mt-2 text-[11px] text-primary">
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
          </div>

          <div className="mt-4 rounded-2xl border border-line bg-surface p-4">
            <PlanWeekPanel
              content={plan.content}
              weekIndex={weekIndex}
              onWeekChange={setWeekIndex}
            />
          </div>

          <div className="mt-4 rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs font-semibold text-muted">进阶策略</p>
            <ul className="mt-2 space-y-1.5">
              {plan.content.progression.map((item) => (
                <li key={item} className="flex gap-2 text-[11px] leading-5 text-muted">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 rounded-2xl border border-accent/25 bg-accent/5 p-4">
            <p className="text-xs font-semibold text-accent">安全提示</p>
            <ul className="mt-2 space-y-1.5">
              {plan.content.cautions.map((item) => (
                <li key={item} className="flex gap-2 text-[11px] leading-5 text-accent">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={busy !== null}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-primaryInk transition-opacity active:opacity-80 disabled:opacity-60"
          >
            {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            保存到我的计划
          </button>
        </section>
      ) : null}
    </>
  );
}
