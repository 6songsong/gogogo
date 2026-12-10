import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Loader2 } from 'lucide-react';
import { fetchProfile, type Profile } from '../api/auth';
import BodyPanel from '../components/BodyPanel';
import ProfileForm from '../components/ProfileForm';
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
        <h1 className="text-2xl font-black">我的</h1>
        <span className="rounded-full border border-line px-3 py-1 text-[11px] text-muted">
          M6 · 验收版
        </span>
      </header>

      <section className="mt-6 flex items-center gap-4 rounded-2xl border border-line bg-surface p-5">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-primary text-xl font-black text-primaryInk">
          {user.nickname.slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-lg font-bold">{user.nickname}</p>
            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] text-primary">
              已登录
            </span>
          </div>
          <p className="mt-1 text-[11px] text-dim">加入于 {formatDate(user.createdAt)}</p>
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
        <div className="flex items-center justify-between px-4 py-3.5">
          <span className="text-sm text-muted">账号 ID</span>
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
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-danger/40 py-3.5 text-sm font-semibold text-danger transition-colors active:bg-danger/10 disabled:opacity-60"
      >
        {loggingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
        退出登录
      </button>
    </>
  );
}
