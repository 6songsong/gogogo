import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Gift,
  Loader2,
  Sparkles,
  Ticket,
  Wallet,
} from 'lucide-react';
import {
  fetchWallet,
  rechargePackage,
  redeemCode,
  type RechargePackage,
  type WalletData,
} from '../api/billing';

function formatTokens(value: number): string {
  return value.toLocaleString('zh-CN');
}

function formatTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function WalletPage() {
  const [data, setData] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [code, setCode] = useState('');

  function reload() {
    return fetchWallet()
      .then((result) => {
        setData(result);
        setError('');
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : '额度加载失败');
      })
      .finally(() => {
        setLoading(false);
      });
  }

  useEffect(() => {
    void reload();
  }, []);

  async function handleRecharge(pkg: RechargePackage) {
    const confirmed = window.confirm(
      `模拟充值「${pkg.name}」：支付 ¥${pkg.price}，到账 ${formatTokens(pkg.tokens)} 额度。\n这是演示环境，不会真实扣款。`,
    );

    if (!confirmed) return;

    setBusy(pkg.id);
    setError('');
    setNotice('');

    try {
      await rechargePackage(pkg.id);
      await reload();
      setNotice(`充值成功，已到账 ${formatTokens(pkg.tokens)} 额度`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '充值失败，请重试');
    } finally {
      setBusy(null);
    }
  }

  async function handleRedeem() {
    if (!code.trim()) return;

    setBusy('redeem');
    setError('');
    setNotice('');

    try {
      const result = await redeemCode(code.trim());
      await reload();
      setCode('');
      setNotice(`兑换成功，已到账 ${formatTokens(result.tokens)} 额度`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '兑换失败，请重试');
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
        <span className="rounded-full border border-line px-3 py-1 text-[11px] text-muted">我的额度</span>
      </header>

      <h1 className="mt-5 text-2xl font-black">平台智能额度</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        平台额度可用于智能生成计划和新手教练提问；如果你在「智能设置」里填写了自己的密钥，则不会消耗这里的额度。
      </p>

      {loading ? (
        <div className="mt-5 h-56 animate-pulse rounded-2xl border border-line bg-surface" />
      ) : (
        <>
          <section className="relative mt-5 overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/[0.09] via-surface to-surface p-5 shadow-soft anim-rise">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-primary/10 blur-3xl"
            />
            <div className="relative flex items-center gap-2 text-[11px] font-medium text-muted">
              <Wallet className="h-3.5 w-3.5" />
              当前余额
            </div>
            <p className="relative mt-2 text-4xl font-black tabular-nums text-primary">
              {formatTokens(data?.wallet.tokens ?? 0)}
            </p>
            <p className="relative mt-1 text-[11px] text-dim">
              智能生成每次 {formatTokens(data?.aiCost ?? 0)} 额度 · 教练提问每次{' '}
              {formatTokens(data?.coachCost ?? 0)} 额度
            </p>
          </section>

          <section className="mt-4">
            <div className="mb-2 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold">充值套餐</h2>
            </div>
            <div className="space-y-2">
              {(data?.packages ?? []).map((pkg) => (
                <div
                  key={pkg.id}
                  className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold">{pkg.name}</p>
                    <p className="mt-0.5 text-[11px] text-dim">
                      {formatTokens(pkg.tokens)} 额度 · 约 {Math.floor(pkg.tokens / (data?.aiCost ?? 5000))} 次智能生成
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRecharge(pkg)}
                    disabled={busy !== null}
                    className="inline-flex items-center gap-1 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primaryInk disabled:opacity-60"
                  >
                    {busy === pkg.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    ¥{pkg.price}
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10px] text-dim">演示环境为模拟支付，点击后立即到账，不产生真实扣款。</p>
          </section>

          <section className="mt-5 rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center gap-1.5">
              <Ticket className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold">兑换码</h2>
            </div>
            <div className="mt-3 flex gap-2">
              <input
                value={code}
                onChange={(event) => setCode(event.target.value.toUpperCase())}
                placeholder="请输入兑换码"
                className="min-w-0 flex-1 rounded-xl border border-line bg-surface2 px-3 py-2.5 text-sm uppercase tracking-wider outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-dim focus:border-primary/60"
              />
              <button
                type="button"
                onClick={() => void handleRedeem()}
                disabled={busy !== null || !code.trim()}
                className="shrink-0 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2.5 text-xs font-bold text-primary disabled:opacity-60"
              >
                {busy === 'redeem' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : '兑换'}
              </button>
            </div>
          </section>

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

          <section className="mt-6">
            <div className="mb-2 flex items-center gap-1.5">
              <Coins className="h-4 w-4 text-muted" />
              <h2 className="text-sm font-semibold text-muted">额度流水</h2>
            </div>
            {data && data.transactions.length > 0 ? (
              <div className="overflow-hidden rounded-2xl border border-line bg-surface">
                {data.transactions.map((item, index) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between px-4 py-3 ${
                      index > 0 ? 'border-t border-line' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs">{item.reason}</p>
                      <p className="mt-0.5 text-[10px] text-dim">
                        {formatTime(item.createdAt)} · 余额 {formatTokens(item.balanceAfter)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-sm font-bold tabular-nums ${
                        item.delta > 0 ? 'text-primary' : 'text-muted'
                      }`}
                    >
                      {item.delta > 0 ? '+' : ''}
                      {formatTokens(item.delta)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-line bg-surface px-4 py-8 text-center">
                <Gift className="mx-auto h-6 w-6 text-dim" />
                <p className="mt-2 text-xs text-muted">还没有额度记录</p>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
