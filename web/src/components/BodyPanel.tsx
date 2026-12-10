import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Loader2, Plus, Scale, Trash2 } from 'lucide-react';
import {
  createBodyRecord,
  deleteBodyRecord,
  fetchBodyRecords,
  type BodyRecord,
} from '../api/body';

type Props = {
  heightCm: number | null;
};

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function todayInput(): string {
  const date = new Date();

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function shortDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function fullDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

export default function BodyPanel({ heightCm }: Props) {
  const [records, setRecords] = useState<BodyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [date, setDate] = useState(todayInput);
  const [weight, setWeight] = useState('');
  const [bodyFat, setBodyFat] = useState('');
  const [waist, setWaist] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    fetchBodyRecords()
      .then(({ records: list }) => {
        if (!cancelled) setRecords(list);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '身体数据加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const latest = records[records.length - 1] ?? null;
  const first = records[0] ?? null;
  const bmi =
    latest?.weightKg && heightCm
      ? Math.round((latest.weightKg / (heightCm / 100) ** 2) * 10) / 10
      : null;
  const weightDelta =
    latest?.weightKg != null && first?.weightKg != null && records.length > 1
      ? Math.round((latest.weightKg - first.weightKg) * 10) / 10
      : null;

  const chartData = records.map((record) => ({
    date: shortDate(record.recordedAt),
    weight: record.weightKg,
    fat: record.bodyFat,
  }));
  const hasWeight = records.some((record) => record.weightKg !== null);
  const hasFat = records.some((record) => record.bodyFat !== null);

  async function handleSubmit() {
    const weightValue = weight.trim() ? Number(weight) : undefined;
    const fatValue = bodyFat.trim() ? Number(bodyFat) : undefined;
    const waistValue = waist.trim() ? Number(waist) : undefined;

    if (weightValue === undefined && fatValue === undefined && waistValue === undefined) {
      setFormError('请至少填写体重、体脂率或腰围其中一项');
      return;
    }

    if (
      (weightValue !== undefined && !Number.isFinite(weightValue)) ||
      (fatValue !== undefined && !Number.isFinite(fatValue)) ||
      (waistValue !== undefined && !Number.isFinite(waistValue))
    ) {
      setFormError('请填写有效的数字');
      return;
    }

    setSubmitting(true);
    setFormError('');
    setNotice('');

    try {
      await createBodyRecord({
        weightKg: weightValue,
        bodyFat: fatValue,
        waistCm: waistValue,
        recordedAt: date || undefined,
      });
      setWeight('');
      setBodyFat('');
      setWaist('');
      setNotice('已记录本次身体数据');
      setReloadKey((key) => key + 1);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : '记录失败，请重试');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: number) {
    if (!window.confirm('确定删除这条身体数据吗？')) return;

    setDeletingId(id);

    try {
      await deleteBodyRecord(id);
      setReloadKey((key) => key + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败，请重试');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="mt-4 rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">身体数据</p>
          <p className="mt-0.5 text-[10px] text-dim">记录体重与体脂，查看趋势变化</p>
        </div>
        <Scale className="h-4 w-4 text-muted" strokeWidth={1.8} />
      </div>

      {loading ? (
        <div className="mt-4 h-24 animate-pulse rounded-xl bg-surface2" />
      ) : (
        <div className="mt-4 grid grid-cols-4 gap-2">
          <div className="rounded-xl bg-surface2 px-2.5 py-2.5">
            <p className="text-[9px] text-dim">体重</p>
            <p className="mt-1 text-sm font-bold tabular-nums">
              {latest?.weightKg ?? '—'}
              <span className="ml-0.5 text-[9px] font-normal text-muted">千克</span>
            </p>
          </div>
          <div className="rounded-xl bg-surface2 px-2.5 py-2.5">
            <p className="text-[9px] text-dim">体脂</p>
            <p className="mt-1 text-sm font-bold tabular-nums">
              {latest?.bodyFat ?? '—'}
              <span className="ml-0.5 text-[9px] font-normal text-muted">%</span>
            </p>
          </div>
          <div className="rounded-xl bg-surface2 px-2.5 py-2.5">
            <p className="text-[9px] text-dim">腰围</p>
            <p className="mt-1 text-sm font-bold tabular-nums">
              {latest?.waistCm ?? '—'}
              <span className="ml-0.5 text-[9px] font-normal text-muted">厘米</span>
            </p>
          </div>
          <div className="rounded-xl bg-surface2 px-2.5 py-2.5">
            <p className="text-[9px] text-dim">体质指数</p>
            <p className="mt-1 text-sm font-bold tabular-nums">{bmi ?? '—'}</p>
          </div>
        </div>
      )}

      {weightDelta !== null ? (
        <p className="mt-2 text-[10px] text-dim">
          较首条记录 {weightDelta > 0 ? '+' : ''}
          {weightDelta} 千克
        </p>
      ) : null}

      <div className="mt-4 rounded-xl border border-line bg-surface2/60 p-3">
        <p className="text-[11px] font-semibold text-muted">记录一次</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-[10px] text-dim">日期</span>
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="mt-1 w-full rounded-lg border border-line bg-bg px-2.5 py-2 text-xs text-ink outline-none focus:border-primary/60"
            />
          </label>
          <label className="block">
            <span className="text-[10px] text-dim">体重（千克）</span>
            <input
              value={weight}
              onChange={(event) => setWeight(event.target.value)}
              inputMode="decimal"
              placeholder="如 70.5"
              className="mt-1 w-full rounded-lg border border-line bg-bg px-2.5 py-2 text-xs outline-none placeholder:text-dim focus:border-primary/60"
            />
          </label>
          <label className="block">
            <span className="text-[10px] text-dim">体脂率（%）</span>
            <input
              value={bodyFat}
              onChange={(event) => setBodyFat(event.target.value)}
              inputMode="decimal"
              placeholder="如 18.5"
              className="mt-1 w-full rounded-lg border border-line bg-bg px-2.5 py-2 text-xs outline-none placeholder:text-dim focus:border-primary/60"
            />
          </label>
          <label className="block">
            <span className="text-[10px] text-dim">腰围（厘米）</span>
            <input
              value={waist}
              onChange={(event) => setWaist(event.target.value)}
              inputMode="decimal"
              placeholder="如 82"
              className="mt-1 w-full rounded-lg border border-line bg-bg px-2.5 py-2 text-xs outline-none placeholder:text-dim focus:border-primary/60"
            />
          </label>
        </div>

        {formError ? (
          <p className="mt-2 rounded-lg border border-danger/30 bg-danger/10 px-2.5 py-1.5 text-[10px] text-danger">
            {formError}
          </p>
        ) : null}

        {notice ? (
          <p className="mt-2 rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1.5 text-[10px] text-primary">
            {notice}
          </p>
        ) : null}

        <button
          type="button"
          onClick={() => void handleSubmit()}
          disabled={submitting}
          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary py-2.5 text-xs font-bold text-primaryInk disabled:opacity-60"
        >
          {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
          记录身体数据
        </button>
      </div>

      {error ? (
        <p className="mt-3 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[11px] text-danger">
          {error}
        </p>
      ) : null}

      {chartData.length >= 2 && (hasWeight || hasFat) ? (
        <div className="mt-4">
          <p className="text-[11px] font-semibold text-muted">趋势曲线</p>
          <div className="mt-2 h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: 'var(--text-dim)', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                />
                {hasWeight ? (
                  <YAxis
                    yAxisId="weight"
                    width={34}
                    domain={['dataMin - 1', 'dataMax + 1']}
                    tick={{ fill: 'var(--text-dim)', fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                  />
                ) : null}
                {hasFat ? (
                  <YAxis
                    yAxisId="fat"
                    orientation="right"
                    width={30}
                    domain={['dataMin - 2', 'dataMax + 2']}
                    tick={{ fill: 'var(--text-dim)', fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                  />
                ) : null}
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    fontSize: 11,
                  }}
                  labelStyle={{ color: 'var(--text-muted)' }}
                />
                {hasWeight ? (
                  <Line
                    yAxisId="weight"
                    type="monotone"
                    dataKey="weight"
                    name="体重（千克）"
                    stroke="var(--primary)"
                    strokeWidth={2}
                    dot={{ r: 2 }}
                    connectNulls
                  />
                ) : null}
                {hasFat ? (
                  <Line
                    yAxisId="fat"
                    type="monotone"
                    dataKey="fat"
                    name="体脂(%)"
                    stroke="var(--accent)"
                    strokeWidth={2}
                    dot={{ r: 2 }}
                    connectNulls
                  />
                ) : null}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-1 flex items-center justify-center gap-4 text-[10px] text-dim">
            {hasWeight ? (
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-3 rounded-full bg-primary" />
                体重
              </span>
            ) : null}
            {hasFat ? (
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-3 rounded-full bg-accent" />
                体脂
              </span>
            ) : null}
          </div>
        </div>
      ) : records.length > 0 ? (
        <p className="mt-4 text-center text-[10px] text-dim">再记录一次即可看到趋势曲线</p>
      ) : (
        <p className="mt-4 text-center text-[10px] text-dim">还没有身体数据，先记录第一条</p>
      )}

      {records.length > 0 ? (
        <div className="mt-4">
          <p className="text-[11px] font-semibold text-muted">历史记录</p>
          <div className="mt-2 space-y-1.5">
            {[...records]
              .reverse()
              .slice(0, 6)
              .map((record) => (
                <div
                  key={record.id}
                  className="flex items-center justify-between rounded-lg border border-line px-3 py-2"
                >
                  <div className="text-[10px] text-muted tabular-nums">
                    {fullDate(record.recordedAt)}
                  </div>
                  <div className="flex items-center gap-3 text-[10px] text-dim">
                    <span>{record.weightKg ?? '—'} 千克</span>
                    <span>{record.bodyFat ?? '—'}%</span>
                    <span>{record.waistCm ?? '—'} 厘米</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(record.id)}
                    disabled={deletingId === record.id}
                    className="text-dim transition-colors active:text-danger disabled:opacity-50"
                    aria-label="删除记录"
                  >
                    {deletingId === record.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
