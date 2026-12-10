import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { changePasswordRequest } from '../api/auth';

export default function ChangePassword() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');

    if (newPassword.length < 6) {
      setError('新密码至少 6 位');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('两次输入的新密码不一致');
      return;
    }

    if (newPassword === currentPassword) {
      setError('新密码不能与当前密码相同');
      return;
    }

    setBusy(true);

    try {
      await changePasswordRequest(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice('密码已修改，下次登录请使用新密码');
    } catch (err) {
      setError(err instanceof Error ? err.message : '修改失败，请重试');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="flex items-center justify-between">
        <Link to="/me" className="inline-flex items-center gap-1 text-xs text-muted">
          <ArrowLeft className="h-4 w-4" />
          我的
        </Link>
        <span className="rounded-full border border-line px-3 py-1 text-[11px] text-muted">账号安全</span>
      </header>

      <h1 className="mt-5 text-2xl font-black">修改密码</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        输入当前密码并设置新密码，修改成功后当前登录保持有效，下次登录使用新密码。
      </p>

      <section className="mt-4 flex items-start gap-2 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-[11px] leading-5 text-primary">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        建议使用 8 位以上、包含字母和数字的密码，不要与其他网站共用。
      </section>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3">
        <label className="block">
          <span className="text-xs font-semibold text-muted">当前密码</span>
          <input
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            placeholder="请输入当前密码"
            autoComplete="current-password"
            className="mt-2 w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm outline-none placeholder:text-dim focus:border-primary/60"
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-muted">新密码</span>
          <input
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            placeholder="至少 6 位"
            autoComplete="new-password"
            className="mt-2 w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm outline-none placeholder:text-dim focus:border-primary/60"
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-muted">确认新密码</span>
          <input
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="再次输入新密码"
            autoComplete="new-password"
            className="mt-2 w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm outline-none placeholder:text-dim focus:border-primary/60"
          />
        </label>

        <button
          type="submit"
          disabled={busy || !currentPassword || !newPassword || !confirmPassword}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-primaryInk disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          确认修改
        </button>
      </form>

      {error ? (
        <p className="mt-4 rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-xs leading-5 text-danger">
          {error}
        </p>
      ) : null}

      {notice ? (
        <div className="mt-4">
          <p className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs leading-5 text-primary">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {notice}
          </p>
          <Link
            to="/me"
            className="mt-3 flex items-center justify-center rounded-xl border border-line bg-surface py-3 text-sm font-semibold"
          >
            返回我的
          </Link>
        </div>
      ) : null}
    </>
  );
}
