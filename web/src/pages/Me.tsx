import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, Bot, KeyRound, Lock, LogOut, Loader2, ShieldCheck, Wallet } from 'lucide-react';
import { fetchProfile, type Profile } from '../api/auth';
import BodyPanel from '../components/BodyPanel';
import ProfileForm from '../components/ProfileForm';
import { memberLevelLabels } from '../lib/labels';
import { useAuthStore } from '../store/auth';

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

export default function Me() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setProfileLoading(true);
    setProfileError('');

    fetchProfile()
      .then(({ profile: result }) => {
        if (!cancelled) setProfile(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) setProfileError(err instanceof Error ? err.message : '档案加载失败');
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!user) {
    return null;
  }

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <>
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-black tracking-tight">我的</h1>
        <span className="rounded-full border border-line/80 bg-surface/60 px-3 py-1 text-[10px] text-muted">
          个人中心
        </span>
      </header>

      <section className="relative mt-6 overflow-hidden rounded-3xl border border-line/80 bg-surface p-5 shadow-soft anim-rise">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-14 h-36 w-36 rounded-full bg-primary/10 blur-3xl"
        />
        <div className="relative flex items-center gap-4">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-primary2 text-xl font-black text-primaryInk shadow-glow">
            {user.nickname.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-lg font-bold">{user.nickname}</p>
              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] text-primary">
                已登录
              </span>
              <span className="rounded-full border border-line px-2 py-0.5 text-[10px] text-muted">
                {memberLevelLabels[user.memberLevel] ?? '普通会员'}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-dim">加入于 {formatDate(user.createdAt)}</p>
          </div>
        </div>
      </section>

      {profileError ? (
        <p className="mt-4 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-[11px] text-danger">
          {profileError}
        </p>
      ) : null}

      <ProfileForm profile={profile} loading={profileLoading} onSaved={setProfile} />

      <BodyPanel heightCm={profile?.heightCm ?? null} />

      <section className="mt-4 overflow-hidden rounded-2xl border border-line bg-surface">
        <Link to="/coach" className="flex items-center justify-between px-4 py-3.5 active:bg-surface2">
          <div className="flex items-center gap-3">
            <Bot className="h-4 w-4 text-primary" />
            <div>
              <p className="text-sm">新手教练</p>
              <p className="mt-0.5 text-[11px] text-dim">动作、补剂、训练安排，随时提问</p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-dim" />
        </Link>
        <Link
          to="/me/wallet"
          className="flex items-center justify-between border-t border-line px-4 py-3.5 active:bg-surface2"
        >
          <div className="flex items-center gap-3">
            <Wallet className="h-4 w-4 text-primary" />
            <div>
              <p className="text-sm">我的额度</p>
              <p className="mt-0.5 text-[11px] text-dim">充值、兑换码与智能额度流水</p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-dim" />
        </Link>
        <Link
          to="/me/ai"
          className="flex items-center justify-between border-t border-line px-4 py-3.5 active:bg-surface2"
        >
          <div className="flex items-center gap-3">
            <KeyRound className="h-4 w-4 text-primary" />
            <div>
              <p className="text-sm">智能设置</p>
              <p className="mt-0.5 text-[11px] text-dim">填写自己的接口密钥，智能生成不扣额度</p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-dim" />
        </Link>
        <Link
          to="/me/password"
          className="flex items-center justify-between border-t border-line px-4 py-3.5 active:bg-surface2"
        >
          <div className="flex items-center gap-3">
            <Lock className="h-4 w-4 text-primary" />
            <div>
              <p className="text-sm">修改密码</p>
              <p className="mt-0.5 text-[11px] text-dim">定期更换密码，保护账号安全</p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-dim" />
        </Link>
        {user.role === 'admin' ? (
          <Link
            to="/admin"
            className="flex items-center justify-between border-t border-line px-4 py-3.5 active:bg-surface2"
          >
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <div>
                <p className="text-sm">管理后台</p>
                <p className="mt-0.5 text-[11px] text-dim">会员等级、额度、兑换码与页面布置</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-dim" />
          </Link>
        ) : null}
      </section>

      <section className="mt-4 overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="flex items-center justify-between px-4 py-3.5">
          <span className="text-sm text-muted">账号编号</span>
          <span className="text-sm font-medium tabular-nums">#{user.id}</span>
        </div>
        <div className="flex items-center justify-between border-t border-line px-4 py-3.5">
          <span className="text-sm text-muted">账号类型</span>
          <span className="text-sm font-medium">{user.role === 'admin' ? '管理员' : '普通用户'}</span>
        </div>
      </section>

      <button
        type="button"
        onClick={handleLogout}
        disabled={loggingOut}
        className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-danger/40 text-sm font-semibold text-danger transition-colors active:bg-danger/10 disabled:opacity-60"
      >
        {loggingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
        退出登录
      </button>
    </>
  );
}
