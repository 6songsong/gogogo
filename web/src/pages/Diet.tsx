import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, RefreshCw, Utensils } from 'lucide-react';
import { fetchNutritionPlan, type DietGoal, type NutritionPlan } from '../api/nutrition';
import FoodDiary from '../components/FoodDiary';
import { dietGoalLabels, dietGoalMeta, dietTemplates } from '../content/diet';
import { useAuthStore } from '../store/auth';

const goals: DietGoal[] = ['fat_loss', 'muscle_gain', 'maintain'];

const macroMeta: Array<{ key: 'protein' | 'carbs' | 'fat'; label: string; color: string; kcalPerGram: number }> = [
  { key: 'protein', label: '蛋白质', color: 'var(--primary)', kcalPerGram: 4 },
  { key: 'carbs', label: '碳水', color: '#0d9488', kcalPerGram: 4 },
  { key: 'fat', label: '脂肪', color: 'var(--accent)', kcalPerGram: 9 },
];

export default function Diet() {
  const status = useAuthStore((state) => state.status);
  const [goal, setGoal] = useState<DietGoal>('fat_loss');
  const [plan, setPlan] = useState<NutritionPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (status !== 'authenticated') {
      setPlan(null);
      setLoading(false);
      setError('');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    fetchNutritionPlan(goal)
      .then(({ plan: result }) => {
        if (!cancelled) setPlan(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setPlan(null);
          setError(err instanceof Error ? err.message : '饮食方案加载失败');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [status, goal, reloadKey]);

  const template = dietTemplates[goal];
  const macroTotal = plan
    ? plan.macros.protein * 4 + plan.macros.carbs * 4 + plan.macros.fat * 9
    : 0;

  return (
    <>
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-black tracking-tight">健身饮食</h1>
        <span className="rounded-full border border-line/80 bg-surface/60 px-3 py-1 text-[10px] text-muted">
          饮食方案
        </span>
      </header>

      <p className="mt-2 text-sm leading-6 text-muted">
        先算清每天该吃多少，再决定怎么吃。数值基于你的档案与最新体重估算。
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {goals.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setGoal(item)}
            className={`rounded-xl border py-2.5 text-xs transition-colors ${
              goal === item
                ? 'border-primary bg-primary/15 font-semibold text-primary'
                : 'border-line bg-surface text-muted active:bg-surface2'
            }`}
          >
            {dietGoalLabels[item]}
          </button>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-dim">{dietGoalMeta[goal]}</p>

      {status === 'anonymous' ? (
        <Link
          to="/login"
          state={{ from: '/diet' }}
          className="mt-4 flex items-center justify-between rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3.5"
        >
          <div>
            <p className="text-sm font-semibold text-primary">登录后计算专属热量与配比</p>
            <p className="mt-0.5 text-[11px] text-muted">先看下面的通用模板，登录后自动个性化</p>
          </div>
          <ArrowRight className="h-4 w-4 text-primary" />
        </Link>
      ) : null}

      {status === 'authenticated' && loading ? (
        <div className="mt-4 h-44 animate-pulse rounded-2xl border border-line bg-surface" />
      ) : null}

      {status === 'authenticated' && !loading && error ? (
        <div className="mt-4 rounded-2xl border border-danger/30 bg-danger/10 px-4 py-4">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            <div>
              <p className="text-xs font-semibold text-danger">暂时无法计算专属方案</p>
              <p className="mt-1 text-[11px] leading-5 text-danger/90">{error}</p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Link
              to="/me"
              className="rounded-lg bg-primary px-3 py-1.5 text-[11px] font-bold text-primaryInk"
            >
              去完善档案
            </Link>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-danger/40 px-3 py-1.5 text-[11px] text-danger"
            >
              <RefreshCw className="h-3 w-3" />
              重试
            </button>
          </div>
        </div>
      ) : null}

      {plan ? (
        <section className="relative mt-4 overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/[0.09] via-surface to-surface p-5 shadow-soft anim-rise">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-primary/10 blur-3xl"
          />
          <div className="relative flex items-end justify-between">
            <div>
              <p className="text-[11px] font-medium text-muted">每日目标热量</p>
              <p className="mt-1 flex items-baseline gap-1">
                <span className="text-4xl font-black tabular-nums text-primary">
                  {plan.targetCalories}
                </span>
                <span className="text-xs text-muted">千卡</span>
              </p>
            </div>
            <span className="rounded-full bg-primary/15 px-2.5 py-1 text-[10px] text-primary">
              {dietGoalLabels[plan.goal]}
            </span>
          </div>

          <p className="relative mt-2 text-[11px] leading-5 text-muted">{plan.note}</p>

          <div className="relative mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-surface2/80 px-3 py-2.5">
              <p className="text-[10px] text-dim">基础代谢</p>
              <p className="mt-1 text-base font-bold tabular-nums">{plan.bmr}</p>
            </div>
            <div className="rounded-xl bg-surface2/80 px-3 py-2.5">
              <p className="text-[10px] text-dim">每日总消耗</p>
              <p className="mt-1 text-base font-bold tabular-nums">{plan.tdee}</p>
            </div>
            <div className="rounded-xl bg-surface2/80 px-3 py-2.5">
              <p className="text-[10px] text-dim">体质指数</p>
              <p className="mt-1 text-base font-bold tabular-nums">{plan.body.bmi}</p>
            </div>
          </div>

          <div className="relative mt-4 space-y-2.5">
            {macroMeta.map((macro) => {
              const grams = plan.macros[macro.key];
              const kcal = grams * macro.kcalPerGram;
              const percent = macroTotal > 0 ? Math.round((kcal / macroTotal) * 100) : 0;

              return (
                <div key={macro.key}>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-muted">{macro.label}</span>
                    <span className="tabular-nums text-muted">
                      {grams} 克 · {percent}%
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface2">
                    <div
                      className="h-full rounded-full transition-[width] duration-700 ease-out"
                      style={{ width: `${percent}%`, background: macro.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="relative mt-4 text-[10px] text-dim">
            依据：{plan.body.weightKg} 千克 · {plan.body.heightCm} 厘米 · {plan.body.age} 岁 · 活动系数{' '}
            {plan.activityFactor}
          </p>
        </section>
      ) : null}

      {status === 'authenticated' ? (
        <FoodDiary goal={goal} target={plan?.targetCalories ?? null} />
      ) : null}

      <section className="mt-5">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-sm font-semibold text-muted">{template.title}</h2>
          <span className="text-[10px] text-dim">{template.tagline}</span>
        </div>

        <div className="space-y-3">
          {template.meals.map((meal) => {
            const calories = plan?.mealSplit.find((item) => item.key === meal.key)?.calories;

            return (
              <div key={meal.key} className="rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-surface2">
                      <Utensils className="h-3.5 w-3.5 text-primary" strokeWidth={1.8} />
                    </span>
                    <p className="text-sm font-semibold">{meal.label}</p>
                  </div>
                  <span className="text-[11px] tabular-nums text-muted">
                    {calories ? `${calories} 千卡` : `约 ${Math.round(meal.ratio * 100)}%`}
                  </span>
                </div>

                <ul className="mt-3 space-y-1.5">
                  {meal.example.map((item) => (
                    <li key={item} className="flex gap-2 text-[11px] leading-5 text-muted">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[10px] leading-4 text-dim">{meal.tip}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-4 rounded-2xl border border-line bg-surface p-4">
        <h2 className="text-sm font-semibold">饮食原则</h2>
        <ul className="mt-2.5 space-y-1.5">
          {template.principles.map((item) => (
            <li key={item} className="flex gap-2 text-[11px] leading-5 text-muted">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-4 rounded-2xl border border-line bg-surface p-4">
        <h2 className="text-sm font-semibold">食材替换建议</h2>
        <ul className="mt-2.5 space-y-1.5">
          {template.swaps.map((item) => (
            <li key={item} className="text-[11px] leading-5 text-muted">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-4 rounded-2xl border border-accent/25 bg-accent/5 p-4">
        <h2 className="text-sm font-semibold text-accent">外食 / 外卖怎么选</h2>
        <ul className="mt-2.5 space-y-1.5">
          {template.eatingOut.map((item) => (
            <li key={item} className="flex gap-2 text-[11px] leading-5 text-accent">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-4 text-center text-[10px] leading-5 text-dim">
        热量与宏量基于 Mifflin-St Jeor 公式估算，仅供参考，不替代营养师或医生建议。
      </p>
    </>
  );
}
