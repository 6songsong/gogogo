import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  LayoutList,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import {
  createRedeemCodes,
  fetchAdminOverview,
  fetchAdminSettings,
  fetchAdminUsers,
  fetchRedeemCodes,
  patchAdminUser,
  saveAdminSettings,
  type AdminOverview,
  type AdminUser,
  type RedeemCode,
} from '../api/admin';
import type { HomeSection } from '../api/site';
import { homeSectionLabels, memberLevelLabels } from '../lib/labels';
import { useAuthStore } from '../store/auth';

type Tab = 'overview' | 'users' | 'codes' | 'layout';

const tabs: Array<{ id: Tab; label: string; icon: typeof Users }> = [
  { id: 'overview', label: '概览', icon: ShieldCheck },
  { id: 'users', label: '用户', icon: Users },
  { id: 'codes', label: '兑换码', icon: Ticket },
  { id: 'layout', label: '页面布置', icon: LayoutList },
];

const memberLevels = ['free', 'pro', 'vip'] as const;

function formatTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

export default function Admin() {
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);

  const [tab, setTab] = useState<Tab>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [query, setQuery] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [codes, setCodes] = useState<RedeemCode[]>([]);
  const [sections, setSections] = useState<HomeSection[]>([]);
  const [codeForm, setCodeForm] = useState({ tokens: 50000, count: 5, note: '' });
  const [newCodes, setNewCodes] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (status !== 'authenticated' || user?.role !== 'admin') return;

    let cancelled = false;
    setLoading(true);
    setError('');

    const task =
      tab === 'overview'
        ? fetchAdminOverview().then((data) => {
            if (!cancelled) setOverview(data);
          })
        : tab === 'users'
          ? fetchAdminUsers(query).then((data) => {
              if (!cancelled) setUsers(data.users);
            })
          : tab === 'codes'
            ? fetchRedeemCodes().then((data) => {
                if (!cancelled) setCodes(data.codes);
              })
            : fetchAdminSettings().then((data) => {
                if (!cancelled) setSections(data.homeSections);
              });

    task
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tab, status, user?.role, query, reloadKey]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  async function updateUser(id: number, patch: Parameters<typeof patchAdminUser>[1]) {
    setBusy(`user-${id}`);
    setError('');
    setNotice('');

    try {
      const { user: updated } = await patchAdminUser(id, patch);
      setUsers((prev) => prev.map((item) => (item.id === id ? updated : item)));
      setNotice(`已更新用户 ${updated.nickname}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新失败，请重试');
    } finally {
      setBusy(null);
    }
  }

  async function handleCreateCodes() {
    setBusy('codes');
    setError('');
    setNotice('');
    setNewCodes([]);

    try {
      const { codes: created } = await createRedeemCodes({
        tokens: codeForm.tokens,
        count: codeForm.count,
        note: codeForm.note.trim() || undefined,
      });
      setNewCodes(created.map((item) => item.code));
      setNotice(`已生成 ${created.length} 个兑换码`);
      const list = await fetchRedeemCodes();
      setCodes(list.codes);
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败，请重试');
    } finally {
      setBusy(null);
    }
  }

  function moveSection(index: number, direction: -1 | 1) {
    setSections((prev) => {
      const next = [...prev];
      const target = index + direction;

      if (target < 0 || target >= next.length) return prev;

      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function handleSaveLayout() {
    setBusy('layout');
    setError('');
    setNotice('');

    try {
      const { homeSections } = await saveAdminSettings({ homeSections: sections });
      setSections(homeSections);
      setNotice('页面布置已保存，首页立即生效');
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败，请重试');
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <header className="flex items-center justify-between">
        <Link to="/me" className="inline-flex items-center gap-1 text-xs text-muted">
          <ArrowLeft className="h-4 w-4" />
          我的
        </Link>
        <span className="inline-flex items-center gap-1 rounded-full border border-primary/40 px-3 py-1 text-[11px] text-primary">
          <ShieldCheck className="h-3 w-3" />
          管理后台
        </span>
      </header>

      <h1 className="mt-5 text-2xl font-black">运营控制台</h1>
      <p className="mt-2 text-sm leading-6 text-muted">管理会员等级、额度、兑换码与首页模块布置。</p>

      <div className="mt-5 -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setNotice('');
              setError('');
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${
              tab === item.id
                ? 'border-primary bg-primary/15 font-semibold text-primary'
                : 'border-line text-muted active:bg-surface2'
            }`}
          >
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-5 h-48 animate-pulse rounded-2xl border border-line bg-surface" />
      ) : null}

      {tab === 'overview' && overview ? (
        <section className="mt-4 grid grid-cols-2 gap-2">
          {[
            { label: '注册用户', value: overview.users },
            { label: '管理员', value: overview.admins },
            { label: '计划总数', value: overview.plans },
            { label: '智能计划', value: overview.aiPlans },
            { label: '打卡次数', value: overview.checkins },
            { label: '聊天消息', value: overview.messages },
            { label: '累计发放额度', value: overview.tokensIssued },
            { label: '未使用兑换码', value: overview.unusedCodes },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-line bg-surface px-4 py-3.5">
              <p className="text-2xl font-black tabular-nums">{item.value.toLocaleString('zh-CN')}</p>
              <p className="mt-1 text-[11px] text-dim">{item.label}</p>
            </div>
          ))}
        </section>
      ) : null}

      {tab === 'users' ? (
        <section className="mt-4">
          <div className="flex gap-2">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索昵称"
              className="min-w-0 flex-1 rounded-xl border border-line bg-surface2 px-3 py-2.5 text-sm outline-none placeholder:text-dim focus:border-primary/60"
            />
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="shrink-0 rounded-lg border border-line px-3 text-muted"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 space-y-2">
            {users.map((item) => (
              <div key={item.id} className="rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate text-sm font-semibold">
                      {item.nickname}
                      {item.role === 'admin' ? (
                        <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[9px] text-primary">
                          管理员
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-1 text-[11px] text-dim">
                      #{item.id} · 加入 {formatTime(item.createdAt)} · {item.planCount} 个计划
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-bold tabular-nums text-primary">
                    {item.tokens.toLocaleString('zh-CN')}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select
                    value={item.memberLevel}
                    onChange={(event) =>
                      void updateUser(item.id, {
                        memberLevel: event.target.value as AdminUser['memberLevel'],
                      })
                    }
                    disabled={busy !== null}
                    className="rounded-lg border border-line bg-surface2 px-2 py-1.5 text-[11px] text-ink"
                  >
                    {memberLevels.map((level) => (
                      <option key={level} value={level}>
                        {memberLevelLabels[level]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void updateUser(item.id, { tokensDelta: 10000 })}
                    disabled={busy !== null}
                    className="rounded-lg border border-line px-2 py-1.5 text-[11px] text-muted active:bg-surface2"
                  >
                    +1 万额度
                  </button>
                  {item.role === 'admin' ? (
                    item.id === user.id ? (
                      <span className="text-[10px] text-dim">当前账号</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`取消 ${item.nickname} 的管理员权限？`)) {
                            void updateUser(item.id, { role: 'user' });
                          }
                        }}
                        disabled={busy !== null}
                        className="rounded-lg border border-danger/40 px-2 py-1.5 text-[11px] text-danger"
                      >
                        取消管理员
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`将 ${item.nickname} 设为管理员？`)) {
                          void updateUser(item.id, { role: 'admin' });
                        }
                      }}
                      disabled={busy !== null}
                      className="rounded-lg border border-primary/40 px-2 py-1.5 text-[11px] text-primary"
                    >
                      设为管理员
                    </button>
                  )}
                  {busy === `user-${item.id}` ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                  ) : null}
                </div>
              </div>
            ))}
            {users.length === 0 ? (
              <p className="rounded-2xl border border-line bg-surface px-4 py-8 text-center text-xs text-dim">
                没有匹配的用户
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {tab === 'codes' ? (
        <section className="mt-4">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold">生成兑换码</h2>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[11px] text-dim">每个额度</span>
                <input
                  type="number"
                  value={codeForm.tokens}
                  onChange={(event) =>
                    setCodeForm((prev) => ({ ...prev, tokens: Number(event.target.value) }))
                  }
                  className="mt-1 w-full rounded-xl border border-line bg-surface2 px-3 py-2.5 text-sm outline-none focus:border-primary/60"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-dim">生成数量</span>
                <input
                  type="number"
                  value={codeForm.count}
                  onChange={(event) =>
                    setCodeForm((prev) => ({ ...prev, count: Number(event.target.value) }))
                  }
                  className="mt-1 w-full rounded-xl border border-line bg-surface2 px-3 py-2.5 text-sm outline-none focus:border-primary/60"
                />
              </label>
            </div>
            <input
              value={codeForm.note}
              onChange={(event) => setCodeForm((prev) => ({ ...prev, note: event.target.value }))}
              placeholder="备注（可选，如 双十一活动）"
              className="mt-2 w-full rounded-xl border border-line bg-surface2 px-3 py-2.5 text-sm outline-none placeholder:text-dim focus:border-primary/60"
            />
            <button
              type="button"
              onClick={() => void handleCreateCodes()}
              disabled={busy !== null}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-bold text-primaryInk disabled:opacity-60"
            >
              {busy === 'codes' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ticket className="h-4 w-4" />}
              生成兑换码
            </button>

            {newCodes.length > 0 ? (
              <div className="mt-3 rounded-xl border border-primary/30 bg-primary/5 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-primary">本次生成</p>
                  <button
                    type="button"
                    onClick={() => void navigator.clipboard?.writeText(newCodes.join('\n'))}
                    className="inline-flex items-center gap-1 text-[11px] text-primary"
                  >
                    <Copy className="h-3 w-3" />
                    复制全部
                  </button>
                </div>
                <p className="mt-2 break-all font-mono text-[11px] leading-5 text-ink">
                  {newCodes.join('  ')}
                </p>
              </div>
            ) : null}
          </div>

          <div className="mt-4 space-y-2">
            {codes.map((item) => (
              <div
                key={item.code}
                className="flex items-center justify-between rounded-xl border border-line bg-surface px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="font-mono text-xs">{item.code}</p>
                  <p className="mt-0.5 text-[10px] text-dim">
                    {item.tokens.toLocaleString('zh-CN')} 额度 ·{' '}
                    {item.usedBy ? `${item.usedBy} 已使用` : '未使用'}
                    {item.note ? ` · ${item.note}` : ''}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${
                    item.usedBy ? 'bg-surface2 text-dim' : 'bg-primary/15 text-primary'
                  }`}
                >
                  {item.usedBy ? '已使用' : '可用'}
                </span>
              </div>
            ))}
            {codes.length === 0 ? (
              <p className="rounded-2xl border border-line bg-surface px-4 py-8 text-center text-xs text-dim">
                还没有兑换码，先生成一批
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {tab === 'layout' ? (
        <section className="mt-4">
          <p className="text-[11px] leading-5 text-dim">
            调整首页模块顺序与显隐，保存后所有用户刷新即可看到。
          </p>
          <div className="mt-3 space-y-2">
            {sections.map((section, index) => (
              <div
                key={section.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className={`text-sm ${section.visible ? 'font-semibold' : 'text-dim line-through'}`}>
                    {homeSectionLabels[section.id] ?? section.id}
                  </p>
                  <p className="mt-0.5 text-[10px] text-dim">位置 {index + 1}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveSection(index, -1)}
                    disabled={index === 0}
                    className="rounded-lg border border-line p-1.5 text-muted disabled:opacity-40"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(index, 1)}
                    disabled={index === sections.length - 1}
                    className="rounded-lg border border-line p-1.5 text-muted disabled:opacity-40"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSections((prev) =>
                        prev.map((item) =>
                          item.id === section.id ? { ...item, visible: !item.visible } : item,
                        ),
                      )
                    }
                    className={`rounded-lg border p-1.5 ${
                      section.visible ? 'border-primary/40 text-primary' : 'border-line text-dim'
                    }`}
                  >
                    {section.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void handleSaveLayout()}
            disabled={busy !== null || sections.length === 0}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3 text-sm font-bold text-primaryInk disabled:opacity-60"
          >
            {busy === 'layout' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            保存页面布置
          </button>
        </section>
      ) : null}

      {error ? (
        <p className="mt-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-xs leading-5 text-danger">
          {error}
        </p>
      ) : null}

      {notice ? (
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs leading-5 text-primary">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {notice}
        </p>
      ) : null}
    </>
  );
}
