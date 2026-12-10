import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useAuthStore } from '../store/auth';

type Mode = 'login' | 'register';

export default function Login() {
  const [mode, setMode] = useState<Mode>('login');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const status = useAuthStore((state) => state.status);
  const login = useAuthStore((state) => state.login);
  const register = useAuthStore((state) => state.register);

  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/me';

  useEffect(() => {
    if (status === 'authenticated') {
      navigate(from, { replace: true });
    }
  }, [status, from, navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(nickname.trim(), password);
      } else {
        await register(nickname.trim(), password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败，请重试');
    } finally {
      setSubmitting(false);
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError('');
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-bg text-ink">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-80 w-[520px] -translate-x-1/2 rounded-full bg-primary/10 blur-[110px]" />
        <div className="absolute -right-24 bottom-0 h-64 w-64 rounded-full bg-accent/10 blur-[100px]" />
      </div>

      <div className="relative mx-auto w-full max-w-app px-5 pb-16 pt-[calc(var(--safe-top)+1.75rem)]">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted transition-colors active:text-ink">
          <ArrowLeft className="h-4 w-4" />
          返回首页
        </Link>

        <div className="mt-9 flex items-center gap-2.5 anim-rise">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-base font-black text-primaryInk shadow-glow">
            健
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-wide">健身助手</span>
            <span className="block text-[10px] text-dim">练什么 · 怎么吃 · 用什么</span>
          </div>
        </div>

        <p
          className="mt-4 text-[13px] font-semibold tracking-wide text-primary anim-rise"
          style={{ animationDelay: '30ms' }}
        >
          为热爱，定制强大。
        </p>

        <h1 className="mt-5 text-3xl font-black tracking-tight anim-rise" style={{ animationDelay: '40ms' }}>
          {mode === 'login' ? '欢迎回来' : '创建账号'}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted anim-rise" style={{ animationDelay: '60ms' }}>
          {mode === 'login'
            ? '登录后可以保存计划、打卡和进入会员群。'
            : '只需要一个昵称和密码，随时可以开始训练。'}
        </p>

        <div className="mt-6 rounded-3xl border border-line/80 bg-surface/80 p-5 shadow-soft backdrop-blur anim-rise" style={{ animationDelay: '90ms' }}>
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-bg/60 p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`min-h-10 rounded-lg text-sm transition-colors ${
                mode === 'login'
                  ? 'bg-surface2 font-semibold text-ink'
                  : 'text-dim active:text-muted'
              }`}
            >
              登录
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`min-h-10 rounded-lg text-sm transition-colors ${
                mode === 'register'
                  ? 'bg-surface2 font-semibold text-ink'
                  : 'text-dim active:text-muted'
              }`}
            >
              注册
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <label className="block">
              <span className="text-xs text-muted">昵称</span>
              <input
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                autoComplete="username"
                placeholder="2-20 个字符"
                maxLength={20}
                className="mt-2 min-h-11 w-full rounded-xl border border-line bg-surface2 px-4 text-sm outline-none transition-colors placeholder:text-dim focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
              />
            </label>

            <label className="block">
              <span className="text-xs text-muted">密码</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="至少 6 位"
                maxLength={64}
                className="mt-2 min-h-11 w-full rounded-xl border border-line bg-surface2 px-4 text-sm outline-none transition-colors placeholder:text-dim focus:border-primary/60 focus:ring-2 focus:ring-primary/15"
              />
            </label>

            {error ? (
              <p className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-xs leading-5 text-danger">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primaryInk shadow-glow transition-transform active:scale-[0.99] disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === 'login' ? '登录' : '注册并登录'}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-[11px] leading-5 text-dim">
          账号数据保存在本地服务中，不会上传到第三方。
        </p>
      </div>
    </div>
  );
}
