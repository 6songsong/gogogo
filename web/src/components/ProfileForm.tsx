import { useEffect, useState, type ReactNode } from 'react';
import { Check, Loader2, Pencil, Save } from 'lucide-react';
import { updateProfile, type Profile, type ProfileUpdate } from '../api/auth';
import { equipmentLabels, genderLabels, goalLabels, levelLabels } from '../lib/labels';

type Props = {
  profile: Profile | null;
  loading: boolean;
  onSaved: (profile: Profile) => void;
};

type FormState = {
  gender: string;
  age: string;
  height: string;
  goal: string;
  level: string;
  days: string;
  equipment: string;
  minutes: string;
  injuries: string;
};

const goals = ['fat_loss', 'muscle_gain', 'shaping', 'strength', 'endurance'];
const levels = ['beginner', 'intermediate'];
const equipmentOptions = ['none', 'dumbbell', 'gym'];

function toForm(profile: Profile | null): FormState {
  return {
    gender: profile?.gender ?? '',
    age: profile?.age ? String(profile.age) : '',
    height: profile?.heightCm ? String(profile.heightCm) : '',
    goal: profile?.goal ?? '',
    level: profile?.level ?? '',
    days: profile?.daysPerWeek ? String(profile.daysPerWeek) : '',
    equipment: profile?.equipment ?? '',
    minutes: profile?.sessionMinutes ? String(profile.sessionMinutes) : '',
    injuries: profile?.injuries ?? '',
  };
}

function Option({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border px-2.5 py-1.5 text-[11px] transition-colors ${
        active
          ? 'border-primary bg-primary/15 font-semibold text-primary'
          : 'border-line bg-surface2 text-muted active:bg-surface'
      }`}
    >
      {children}
    </button>
  );
}

export default function ProfileForm({ profile, loading, onSaved }: Props) {
  const [editing, setEditing] = useState(!profile?.heightCm);
  const [form, setForm] = useState<FormState>(() => toForm(profile));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setForm(toForm(profile));
    setEditing(!profile?.heightCm);
  }, [profile]);

  function patch(key: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setNotice('');
  }

  async function handleSave() {
    setSaving(true);
    setError('');
    setNotice('');

    const input: ProfileUpdate = {
      gender: (form.gender || null) as ProfileUpdate['gender'],
      age: form.age ? Number(form.age) : null,
      heightCm: form.height ? Number(form.height) : null,
      goal: (form.goal || null) as ProfileUpdate['goal'],
      level: (form.level || null) as ProfileUpdate['level'],
      daysPerWeek: form.days ? Number(form.days) : null,
      equipment: (form.equipment || null) as ProfileUpdate['equipment'],
      sessionMinutes: form.minutes ? Number(form.minutes) : null,
      injuries: form.injuries.trim() ? form.injuries.trim() : null,
    };

    try {
      const { profile: saved } = await updateProfile(input);
      onSaved(saved);
      setEditing(false);
      setNotice('档案已保存');
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败，请重试');
    } finally {
      setSaving(false);
    }
  }

  const summaryRows = [
    { label: '性别', value: profile?.gender ? genderLabels[profile.gender] : '—' },
    { label: '年龄', value: profile?.age ? `${profile.age} 岁` : '—' },
    { label: '身高', value: profile?.heightCm ? `${profile.heightCm} cm` : '—' },
    { label: '目标', value: profile?.goal ? goalLabels[profile.goal] : '—' },
    { label: '水平', value: profile?.level ? levelLabels[profile.level] : '—' },
    { label: '器械', value: profile?.equipment ? equipmentLabels[profile.equipment] : '—' },
    {
      label: '频率',
      value: profile?.daysPerWeek ? `每周 ${profile.daysPerWeek} 练` : '—',
    },
    {
      label: '单次',
      value: profile?.sessionMinutes ? `${profile.sessionMinutes} 分钟` : '—',
    },
  ];

  return (
    <section className="mt-4 rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold">训练档案</p>
          <p className="mt-0.5 text-[10px] text-dim">用于计划匹配与饮食热量计算</p>
        </div>
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin text-dim" />
        ) : (
          <button
            type="button"
            onClick={() => {
              setEditing((value) => !value);
              setError('');
              setNotice('');
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-[11px] text-muted"
          >
            {editing ? <Check className="h-3 w-3" /> : <Pencil className="h-3 w-3" />}
            {editing ? '收起' : '编辑'}
          </button>
        )}
      </div>

      {notice ? (
        <p className="mt-3 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-[11px] text-primary">
          {notice}
        </p>
      ) : null}

      {editing ? (
        <div className="mt-4 space-y-4">
          <div>
            <p className="text-[11px] text-muted">性别</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {['male', 'female', 'other'].map((item) => (
                <Option key={item} active={form.gender === item} onClick={() => patch('gender', item)}>
                  {genderLabels[item]}
                </Option>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] text-muted">年龄</span>
              <input
                value={form.age}
                onChange={(event) => patch('age', event.target.value)}
                inputMode="numeric"
                placeholder="如 28"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface2 px-3 py-2 text-sm outline-none placeholder:text-dim focus:border-primary/60"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-muted">身高（cm）</span>
              <input
                value={form.height}
                onChange={(event) => patch('height', event.target.value)}
                inputMode="decimal"
                placeholder="如 175"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface2 px-3 py-2 text-sm outline-none placeholder:text-dim focus:border-primary/60"
              />
            </label>
          </div>

          <div>
            <p className="text-[11px] text-muted">训练目标</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {goals.map((item) => (
                <Option key={item} active={form.goal === item} onClick={() => patch('goal', item)}>
                  {goalLabels[item]}
                </Option>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] text-muted">训练水平</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {levels.map((item) => (
                <Option key={item} active={form.level === item} onClick={() => patch('level', item)}>
                  {levelLabels[item]}
                </Option>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] text-muted">器械条件</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {equipmentOptions.map((item) => (
                <Option
                  key={item}
                  active={form.equipment === item}
                  onClick={() => patch('equipment', item)}
                >
                  {equipmentLabels[item]}
                </Option>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] text-muted">每周训练天数</span>
              <input
                value={form.days}
                onChange={(event) => patch('days', event.target.value)}
                inputMode="numeric"
                placeholder="1-7"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface2 px-3 py-2 text-sm outline-none placeholder:text-dim focus:border-primary/60"
              />
            </label>
            <label className="block">
              <span className="text-[11px] text-muted">单次时长（分钟）</span>
              <input
                value={form.minutes}
                onChange={(event) => patch('minutes', event.target.value)}
                inputMode="numeric"
                placeholder="如 45"
                className="mt-1.5 w-full rounded-lg border border-line bg-surface2 px-3 py-2 text-sm outline-none placeholder:text-dim focus:border-primary/60"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-[11px] text-muted">伤病 / 限制（可选）</span>
            <input
              value={form.injuries}
              onChange={(event) => patch('injuries', event.target.value)}
              maxLength={200}
              placeholder="如 左膝旧伤"
              className="mt-1.5 w-full rounded-lg border border-line bg-surface2 px-3 py-2 text-sm outline-none placeholder:text-dim focus:border-primary/60"
            />
          </label>

          {error ? (
            <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[11px] leading-5 text-danger">
              {error}
            </p>
          ) : null}

          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-bold text-primaryInk disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            保存档案
          </button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
          {summaryRows.map((row) => (
            <div key={row.label} className="flex items-center justify-between text-[11px]">
              <span className="text-dim">{row.label}</span>
              <span className="text-ink">{row.value}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
