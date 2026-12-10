import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  addFoodEntry,
  createCustomFood,
  deleteFoodEntry,
  fetchDayLog,
  fetchFoods,
  fetchRecommendations,
  type DayLog,
  type DietGoal,
  type FoodItem,
  type MealKey,
  type Recommendation,
  type RecommendItem,
} from '../api/nutrition';

type Props = {
  goal: DietGoal;
  target: number | null;
};

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function localDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function shiftDate(value: string, days: number): string {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);

  return localDateString(date);
}

function dateLabel(value: string): string {
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);

  return `${month}月${day}日 ${WEEKDAYS[date.getDay()]}`;
}

function toNumber(value: string): number {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : 0;
}

export default function FoodDiary({ goal, target }: Props) {
  const [date, setDate] = useState(() => localDateString());
  const [log, setLog] = useState<DayLog | null>(null);
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [addingFoodId, setAddingFoodId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [pickerMeal, setPickerMeal] = useState<MealKey | null>(null);
  const [keyword, setKeyword] = useState('');
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [foodsLoading, setFoodsLoading] = useState(false);
  const [foodsError, setFoodsError] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [grams, setGrams] = useState('100');
  const [customMode, setCustomMode] = useState(false);
  const [customBasis, setCustomBasis] = useState<'per100' | 'portion'>('per100');
  const [customName, setCustomName] = useState('');
  const [customKcal, setCustomKcal] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCarbs, setCustomCarbs] = useState('');
  const [customFat, setCustomFat] = useState('');
  const [pickerError, setPickerError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [{ log: result }, recResult] = await Promise.all([
        fetchDayLog(date, goal),
        fetchRecommendations(date, goal).catch(() => null),
      ]);

      setLog(result);
      setRecommendation(recResult?.recommendation ?? null);
    } catch (err) {
      setLog(null);
      setError(err instanceof Error ? err.message : '饮食记录加载失败');
    } finally {
      setLoading(false);
    }
  }, [date, goal]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!pickerMeal) return;

    let cancelled = false;
    setFoodsLoading(true);
    setFoodsError('');

    const timer = window.setTimeout(() => {
      fetchFoods(keyword.trim())
        .then(({ foods: result }) => {
          if (!cancelled) setFoods(result);
        })
        .catch((err: unknown) => {
          if (!cancelled) setFoodsError(err instanceof Error ? err.message : '食物库加载失败');
        })
        .finally(() => {
          if (!cancelled) setFoodsLoading(false);
        });
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [pickerMeal, keyword]);

  function openPicker(meal: MealKey) {
    setPickerMeal(meal);
    setKeyword('');
    setSelectedFood(null);
    setGrams('100');
    setCustomMode(false);
    setCustomBasis('per100');
    setCustomName('');
    setCustomKcal('');
    setCustomProtein('');
    setCustomCarbs('');
    setCustomFat('');
    setPickerError('');
  }

  function closePicker() {
    setPickerMeal(null);
    setSaving(false);
  }

  async function submitEntry() {
    if (!pickerMeal) return;

    const gramsValue = toNumber(grams);

    if (gramsValue <= 0) {
      setPickerError('请输入大于 0 的克数');
      return;
    }

    setSaving(true);
    setPickerError('');

    try {
      if (customMode) {
        const name = customName.trim();
        const kcalInput = toNumber(customKcal);

        if (!name) {
          setPickerError('请填写食物名称');
          setSaving(false);
          return;
        }

        if (kcalInput <= 0) {
          setPickerError(
            customBasis === 'portion' ? '请填写这一份的热量' : '请填写每 100 克的热量',
          );
          setSaving(false);
          return;
        }

        const per100Kcal =
          customBasis === 'portion' ? (kcalInput * 100) / gramsValue : kcalInput;

        if (per100Kcal > 900) {
          setPickerError('换算后每 100 克热量超过 900 千卡，请检查份量或热量');
          setSaving(false);
          return;
        }

        const { food } = await createCustomFood({
          name,
          kcal: Math.round(per100Kcal * 10) / 10,
          protein: customBasis === 'portion' ? 0 : toNumber(customProtein),
          carbs: customBasis === 'portion' ? 0 : toNumber(customCarbs),
          fat: customBasis === 'portion' ? 0 : toNumber(customFat),
        });

        await addFoodEntry({ date, meal: pickerMeal, foodId: food.id, grams: gramsValue });
      } else {
        if (!selectedFood) {
          setPickerError('请先选择食物');
          setSaving(false);
          return;
        }

        await addFoodEntry({
          date,
          meal: pickerMeal,
          foodId: selectedFood.id,
          grams: gramsValue,
        });
      }

      closePicker();
      await load();
    } catch (err) {
      setPickerError(err instanceof Error ? err.message : '添加失败，请重试');
      setSaving(false);
    }
  }

  async function removeEntry(id: number) {
    try {
      await deleteFoodEntry(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败，请重试');
    }
  }

  function nextMeal(): MealKey {
    const hour = new Date().getHours();

    if (hour < 10) return 'breakfast';
    if (hour < 15) return 'lunch';
    if (hour < 21) return 'dinner';

    return 'snack';
  }

  async function addRecommended(item: RecommendItem) {
    setAddingFoodId(item.foodId);

    try {
      await addFoodEntry({ date, meal: nextMeal(), foodId: item.foodId, grams: item.grams });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : '添加失败，请重试');
    } finally {
      setAddingFoodId(null);
    }
  }

  const activeTarget = log?.target ?? target;
  const totals = log?.totals ?? { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  const percent = activeTarget ? Math.min(100, Math.round((totals.kcal / activeTarget) * 100)) : 0;
  const remaining = activeTarget !== null ? Math.round(activeTarget - totals.kcal) : null;
  const isToday = date === localDateString();
  const nextMealKey = nextMeal();
  const nextMealLabel =
    log?.byMeal.find((meal) => meal.key === nextMealKey)?.label ?? '加餐';
  const previewKcal = customMode
    ? customBasis === 'portion'
      ? toNumber(customKcal)
      : toNumber(customKcal) * (toNumber(grams) / 100)
    : (selectedFood?.kcal ?? 0) * (toNumber(grams) / 100);

  return (
    <section className="mt-5">
      <div className="flex items-end justify-between">
        <h2 className="text-sm font-semibold">每日饮食记录</h2>
        <button
          type="button"
          onClick={() => setDate(localDateString())}
          className="text-[11px] text-dim"
        >
          回到今天
        </button>
      </div>

      <div className="mt-2 flex items-center justify-between rounded-xl border border-line bg-surface px-2 py-1.5">
        <button
          type="button"
          onClick={() => setDate((value) => shiftDate(value, -1))}
          className="grid h-8 w-8 place-items-center rounded-lg text-muted active:bg-surface2"
          aria-label="前一天"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="text-center">
          <p className="text-xs font-semibold">{dateLabel(date)}</p>
          <p className="text-[10px] text-dim">{date === localDateString() ? '今天' : date}</p>
        </div>
        <button
          type="button"
          onClick={() => setDate((value) => shiftDate(value, 1))}
          className="grid h-8 w-8 place-items-center rounded-lg text-muted active:bg-surface2"
          aria-label="后一天"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {error ? (
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-[11px] leading-5 text-danger">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : null}

      {loading && !log ? (
        <div className="mt-3 h-28 animate-pulse rounded-2xl border border-line bg-surface" />
      ) : null}

      {log ? (
        <div className="mt-3 rounded-2xl border border-line bg-surface p-4">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] font-medium text-muted">已摄入</p>
              <p className="mt-0.5 flex items-baseline gap-1">
                <span className="text-3xl font-black tabular-nums text-primary">
                  {Math.round(totals.kcal)}
                </span>
                <span className="text-[11px] text-muted">
                  {activeTarget !== null ? `/ ${Math.round(activeTarget)} 千卡` : '千卡'}
                </span>
              </p>
            </div>
            {remaining !== null ? (
              <span
                className={`rounded-full px-2.5 py-1 text-[10px] tabular-nums ${
                  remaining >= 0 ? 'bg-primary/15 text-primary' : 'bg-danger/15 text-danger'
                }`}
              >
                {remaining >= 0 ? `还可摄入 ${remaining}` : `已超出 ${Math.abs(remaining)}`} 千卡
              </span>
            ) : (
              <span className="rounded-full bg-surface2 px-2.5 py-1 text-[10px] text-muted">
                完善档案后显示目标
              </span>
            )}
          </div>

          <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-surface2">
            <div
              className={`h-full rounded-full ${remaining !== null && remaining < 0 ? 'bg-danger' : 'bg-primary'}`}
              style={{ width: `${activeTarget ? percent : 0}%` }}
            />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-surface2 px-2 py-2">
              <p className="text-[10px] text-dim">蛋白质</p>
              <p className="mt-0.5 text-sm font-bold tabular-nums">{totals.protein} 克</p>
            </div>
            <div className="rounded-xl bg-surface2 px-2 py-2">
              <p className="text-[10px] text-dim">碳水</p>
              <p className="mt-0.5 text-sm font-bold tabular-nums">{totals.carbs} 克</p>
            </div>
            <div className="rounded-xl bg-surface2 px-2 py-2">
              <p className="text-[10px] text-dim">脂肪</p>
              <p className="mt-0.5 text-sm font-bold tabular-nums">{totals.fat} 克</p>
            </div>
          </div>
        </div>
      ) : null}

      {recommendation && (recommendation.items.length > 0 || recommendation.note) ? (
        <div className="mt-3 rounded-2xl border border-accent/30 bg-accent/10 p-4">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-accent" />
            <p className="text-sm font-semibold">今日推荐</p>
          </div>
          <p className="mt-1 text-[11px] leading-5 text-muted">{recommendation.note}</p>

          {recommendation.items.length > 0 ? (
            <>
              <ul className="mt-2.5 space-y-1.5">
                {recommendation.items.map((item) => (
                  <li
                    key={item.foodId}
                    className="flex items-center justify-between rounded-xl bg-surface px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium">{item.name}</p>
                      <p className="text-[10px] tabular-nums text-dim">
                        建议 {item.grams} 克 · 蛋白 {item.protein} 克
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-[11px] font-semibold tabular-nums text-muted">
                        {item.kcal} 千卡
                      </span>
                      {isToday ? (
                        <button
                          type="button"
                          onClick={() => void addRecommended(item)}
                          disabled={addingFoodId === item.foodId}
                          className="rounded-lg bg-primary/15 px-2 py-1 text-[11px] font-semibold text-primary active:opacity-80 disabled:opacity-60"
                        >
                          {addingFoodId === item.foodId ? '添加中' : '添加'}
                        </button>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
              {isToday ? (
                <p className="mt-2 text-[10px] text-dim">
                  点「添加」会记到{nextMealLabel}，之后可在上方修改或删除
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}

      <div className="mt-3 space-y-3">
        {(log?.byMeal ?? []).map((meal) => (
          <div key={meal.key} className="rounded-2xl border border-line bg-surface p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">{meal.label}</p>
              <div className="flex items-center gap-2">
                <span className="text-[11px] tabular-nums text-muted">{meal.kcal} 千卡</span>
                <button
                  type="button"
                  onClick={() => openPicker(meal.key)}
                  className="inline-flex items-center gap-0.5 rounded-lg bg-primary/15 px-2 py-1 text-[11px] font-semibold text-primary active:opacity-80"
                >
                  <Plus className="h-3 w-3" />
                  添加
                </button>
              </div>
            </div>

            {meal.entries.length === 0 ? (
              <p className="mt-2 text-[11px] text-dim">还没有记录，想吃什么就填什么</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {meal.entries.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between rounded-xl bg-surface2 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs">{entry.name}</p>
                      <p className="text-[10px] tabular-nums text-dim">
                        {entry.grams} 克 · 蛋白 {entry.protein} 克
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-[11px] font-semibold tabular-nums text-muted">
                        {entry.kcal} 千卡
                      </span>
                      <button
                        type="button"
                        onClick={() => void removeEntry(entry.id)}
                        className="grid h-7 w-7 place-items-center rounded-lg text-dim active:bg-surface active:text-danger"
                        aria-label={`删除 ${entry.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      {pickerMeal ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 px-0">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-line bg-surface p-4 pb-6">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">
                添加{(log?.byMeal ?? []).find((item) => item.key === pickerMeal)?.label ?? '食物'}
              </p>
              <button
                type="button"
                onClick={closePicker}
                className="grid h-8 w-8 place-items-center rounded-lg text-muted active:bg-surface2"
                aria-label="关闭"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <label className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-surface2 px-3 py-2">
              <Search className="h-4 w-4 shrink-0 text-dim" />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="搜索食物，如鸡胸肉、米饭"
                className="w-full bg-transparent text-sm outline-none placeholder:text-dim"
              />
            </label>

            {foodsError ? <p className="mt-2 text-[11px] text-danger">{foodsError}</p> : null}

            {foodsLoading ? (
              <div className="mt-3 flex items-center justify-center py-6 text-dim">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            ) : (
              <ul className="mt-3 max-h-56 space-y-1.5 overflow-y-auto">
                {foods.map((food) => {
                  const active = !customMode && selectedFood?.id === food.id;

                  return (
                    <li key={food.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomMode(false);
                          setSelectedFood(food);
                          setPickerError('');
                        }}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left ${
                          active
                            ? 'border-primary bg-primary/10'
                            : 'border-line bg-surface2 active:bg-surface'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 text-xs">
                          {food.name}
                          {food.custom ? (
                            <span className="rounded bg-accent/15 px-1 py-0.5 text-[9px] text-accent">
                              自定义
                            </span>
                          ) : null}
                        </span>
                        <span className="text-[10px] tabular-nums text-muted">
                          {food.kcal} 千卡/100 克
                        </span>
                      </button>
                    </li>
                  );
                })}
                {!foodsLoading && foods.length === 0 ? (
                  <li className="py-4 text-center text-[11px] text-dim">
                    没找到，试试下面的自定义食物
                  </li>
                ) : null}
              </ul>
            )}

            <button
              type="button"
              onClick={() => {
                setCustomMode((value) => !value);
                setSelectedFood(null);
                setPickerError('');
              }}
              className={`mt-3 w-full rounded-xl border py-2 text-[11px] ${
                customMode
                  ? 'border-primary bg-primary/10 font-semibold text-primary'
                  : 'border-line text-muted active:bg-surface2'
              }`}
            >
              {customMode ? '返回食物库' : '找不到？自定义食物'}
            </button>

            {customMode ? (
              <div className="mt-3 space-y-2">
                <div className="flex gap-2">
                  {(
                    [
                      { key: 'per100', label: '按每 100 克' },
                      { key: 'portion', label: '按整份热量' },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => setCustomBasis(option.key)}
                      className={`flex-1 rounded-lg border py-1.5 text-[11px] ${
                        customBasis === option.key
                          ? 'border-primary bg-primary/10 font-semibold text-primary'
                          : 'border-line bg-surface2 text-muted'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <input
                  value={customName}
                  onChange={(event) => setCustomName(event.target.value)}
                  maxLength={20}
                  placeholder="食物名称，如 妈妈做的红烧肉"
                  className="w-full rounded-xl border border-line bg-surface2 px-3 py-2 text-sm outline-none placeholder:text-dim focus:border-primary/60"
                />
                <div className="grid grid-cols-2 gap-2">
                  <label className="rounded-xl border border-line bg-surface2 px-3 py-2">
                    <span className="text-[10px] text-dim">
                      {customBasis === 'portion' ? '这一份热量（千卡）' : '每 100 克热量（千卡）'}
                    </span>
                    <input
                      value={customKcal}
                      onChange={(event) => setCustomKcal(event.target.value)}
                      inputMode="decimal"
                      placeholder="必填"
                      className="mt-0.5 w-full bg-transparent text-sm outline-none placeholder:text-dim"
                    />
                  </label>
                  {customBasis === 'per100' ? (
                    <label className="rounded-xl border border-line bg-surface2 px-3 py-2">
                      <span className="text-[10px] text-dim">蛋白质（克）</span>
                      <input
                        value={customProtein}
                        onChange={(event) => setCustomProtein(event.target.value)}
                        inputMode="decimal"
                        placeholder="选填"
                        className="mt-0.5 w-full bg-transparent text-sm outline-none placeholder:text-dim"
                      />
                    </label>
                  ) : (
                    <div className="rounded-xl border border-line bg-surface2 px-3 py-2">
                      <span className="text-[10px] text-dim">按下方份量自动换算</span>
                      <p className="mt-0.5 text-[11px] leading-4 text-muted">
                        份量 {grams || 0} 克 约 {Math.round(previewKcal)} 千卡
                      </p>
                    </div>
                  )}
                  {customBasis === 'per100' ? (
                    <>
                      <label className="rounded-xl border border-line bg-surface2 px-3 py-2">
                        <span className="text-[10px] text-dim">碳水（克）</span>
                        <input
                          value={customCarbs}
                          onChange={(event) => setCustomCarbs(event.target.value)}
                          inputMode="decimal"
                          placeholder="选填"
                          className="mt-0.5 w-full bg-transparent text-sm outline-none placeholder:text-dim"
                        />
                      </label>
                      <label className="rounded-xl border border-line bg-surface2 px-3 py-2">
                        <span className="text-[10px] text-dim">脂肪（克）</span>
                        <input
                          value={customFat}
                          onChange={(event) => setCustomFat(event.target.value)}
                          inputMode="decimal"
                          placeholder="选填"
                          className="mt-0.5 w-full bg-transparent text-sm outline-none placeholder:text-dim"
                        />
                      </label>
                    </>
                  ) : null}
                </div>
              </div>
            ) : null}

            <div className="mt-3 rounded-xl border border-line bg-surface2 p-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted">份量（克）</span>
                <span className="text-[11px] font-semibold tabular-nums text-primary">
                  约 {Math.round(previewKcal)} 千卡
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <input
                  value={grams}
                  onChange={(event) => setGrams(event.target.value)}
                  inputMode="decimal"
                  className="w-24 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm tabular-nums outline-none focus:border-primary/60"
                />
                <div className="flex gap-1.5">
                  {['50', '100', '150', '200'].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setGrams(value)}
                      className={`rounded-lg px-2 py-1.5 text-[11px] ${
                        grams === value
                          ? 'bg-primary/15 font-semibold text-primary'
                          : 'bg-surface text-muted'
                      }`}
                    >
                      {value} 克
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {pickerError ? <p className="mt-2 text-[11px] text-danger">{pickerError}</p> : null}

            <button
              type="button"
              onClick={() => void submitEntry()}
              disabled={saving}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-bold text-primaryInk active:opacity-80 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {saving ? '添加中…' : '加入今日饮食'}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
