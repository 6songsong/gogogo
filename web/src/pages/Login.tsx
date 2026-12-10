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
    <div className="min-h-screen bg-bg text-ink">
      <div className="mx-auto w-full max-w-app px-5 pb-16 pt-7">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted">
          <ArrowLeft className="h-4 w-4" />
          返回首页
        </Link>

        <div className="mt-10 flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-base font-black text-primaryInk">
            F
          </span>
          <span className="text-base font-bold tracking-[0.2em]">FITLAB</span>
        </div>

        <h1 className="mt-6 text-3xl font-black">{mode === 'login' ? '欢迎回来' : '创建账号'}</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          {mode === 'login'
            ? '登录后可以保存计划、打卡和进入会员群。'
            : '只需要一个昵称和密码，随时可以开始训练。'}
        </p>

        <div className="mt-7 grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface p-1">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`rounded-lg py-2 text-sm transition-colors ${
              mode === 'login' ? 'bg-surface2 font-semibold text-ink' : 'text-dim'
            }`}
          >
            登录
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`rounded-lg py-2 text-sm transition-colors ${
              mode === 'register' ? 'bg-surface2 font-semibold text-ink' : 'text-dim'
            }`}
          >
            注册
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="block">
            <span className="text-xs text-muted">昵称</span>
            <input
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              autoComplete="username"
              placeholder="2-20 个字符"
              maxLength={20}
              className="mt-2 w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm outline-none placeholder:text-dim focus:border-primary/60"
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
              className="mt-2 w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm outline-none placeholder:text-dim focus:border-primary/60"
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
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-primaryInk transition-opacity active:opacity-80 disabled:opacity-60"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {mode === 'login' ? '登录' : '注册并登录'}
          </button>
        </form>

        <p className="mt-6 text-center text-[11px] leading-5 text-dim">
          账号数据保存在本地服务中，不会上传到第三方。
        </p>
      </div>
    </div>
  );
}
