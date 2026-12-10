import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  PlugZap,
  ShieldCheck,
  Trash2,
  Wallet,
} from 'lucide-react';
import { deleteAiSettings, fetchAiSettings, saveAiSettings, testAiSettings, type AiSettings } from '../api/ai';

const presets = [
  { label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { label: '豆包', baseUrl: 'https://ark.cn-beijing.volces.com/api/v3', model: 'doubao-pro-32k' },
  { label: '智谱', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash' },
  { label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
];

export default function AiSettingsPage() {
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [baseUrl, setBaseUrl] = useState('');
  const [model, setModel] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [busy, setBusy] = useState<'save' | 'test' | 'delete' | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    fetchAiSettings()
      .then(({ settings: result }) => {
        if (cancelled) return;
        setSettings(result);
        setBaseUrl(result.baseUrl ?? '');
        setModel(result.model ?? '');
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '设置加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function applyPreset(preset: (typeof presets)[number]) {
    setBaseUrl(preset.baseUrl);
    setModel(preset.model);
    setError('');
    setNotice('');
  }

  async function handleSave() {
    setBusy('save');
    setError('');
    setNotice('');

    try {
      const { settings: result } = await saveAiSettings({
        baseUrl: baseUrl.trim(),
        model: model.trim(),
        apiKey: apiKey.trim(),
      });
      setSettings(result);
      setApiKey('');
      setNotice('密钥已加密保存，仅你自己可用；智能生成将优先使用你的密钥');
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败，请重试');
    } finally {
      setBusy(null);
    }
  }

  async function handleTest() {
    setBusy('test');
    setError('');
    setNotice('');

    try {
      const result = await testAiSettings({
        baseUrl: baseUrl.trim(),
        model: model.trim() || undefined,
        apiKey: apiKey.trim() || undefined,
      });
      setNotice(`连接成功，可用模型 ${result.models} 个`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '连接测试失败');
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete() {
    if (!window.confirm('确定删除已保存的接口密钥吗？删除后智能生成将使用平台额度。')) return;

    setBusy('delete');
    setError('');
    setNotice('');

    try {
      const { settings: result } = await deleteAiSettings();
      setSettings(result);
      setApiKey('');
      setNotice('已删除密钥');
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败，请重试');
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
        <span className="rounded-full border border-line px-3 py-1 text-[11px] text-muted">智能设置</span>
      </header>

      <h1 className="mt-5 text-2xl font-black">使用你自己的智能密钥</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        填写任意兼容服务的接口地址与密钥，智能生成计划会优先走你的密钥，不消耗平台额度。
      </p>

      <section className="mt-4 flex items-start gap-2 rounded-xl border border-primary/25 bg-primary/5 px-4 py-3 text-[11px] leading-5 text-primary">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        密钥使用高强度加密存储，仅本人可用，任何接口都不会返回明文。
      </section>

      {loading ? (
        <div className="mt-5 h-56 animate-pulse rounded-2xl border border-line bg-surface" />
      ) : (
        <>
          {settings?.configured ? (
            <section className="mt-5 flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3.5">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-semibold text-primary">
                  <KeyRound className="h-4 w-4" />
                  已配置密钥 {settings.keyPreview}
                </p>
                <p className="mt-1 text-[11px] text-dim">
                  {settings.model} · {settings.baseUrl}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={busy !== null}
                className="inline-flex items-center gap-1 rounded-full border border-danger/40 px-3 py-1 text-[11px] text-danger disabled:opacity-60"
              >
                {busy === 'delete' ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Trash2 className="h-3 w-3" />
                )}
                删除
              </button>
            </section>
          ) : null}

          <section className="mt-5">
            <p className="text-xs font-semibold text-muted">常用服务（点击填充）</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {presets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="rounded-xl border border-line bg-surface px-3 py-2 text-xs text-muted active:bg-surface2"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </section>

          <section className="mt-5 space-y-3">
            <label className="block">
              <span className="text-xs font-semibold text-muted">接口地址</span>
              <input
                value={baseUrl}
                onChange={(event) => setBaseUrl(event.target.value)}
                placeholder="例如：https://api.deepseek.com/v1"
                className="mt-2 w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm outline-none placeholder:text-dim focus:border-primary/60"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-muted">模型名称</span>
              <input
                value={model}
                onChange={(event) => setModel(event.target.value)}
                placeholder="例如：deepseek-chat"
                className="mt-2 w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm outline-none placeholder:text-dim focus:border-primary/60"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-muted">接口密钥</span>
              <input
                type="password"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
                placeholder={settings?.configured ? '留空则保留已保存的密钥' : '粘贴你的密钥'}
                className="mt-2 w-full rounded-xl border border-line bg-surface2 px-4 py-3 text-sm outline-none placeholder:text-dim focus:border-primary/60"
              />
            </label>
          </section>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => void handleTest()}
              disabled={busy !== null || !baseUrl.trim()}
              className="flex items-center justify-center gap-2 rounded-xl border border-line bg-surface py-3.5 text-sm font-semibold disabled:opacity-60"
            >
              {busy === 'test' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PlugZap className="h-4 w-4 text-primary" />
              )}
              测试连接
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={busy !== null || !baseUrl.trim() || !model.trim() || (!apiKey.trim() && !settings?.configured)}
              className="flex items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-primaryInk disabled:opacity-60"
            >
              {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              保存密钥
            </button>
          </div>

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
      )}

      <Link
        to="/me/wallet"
        className="mt-6 flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3.5"
      >
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-primary" />
          <div>
            <p className="text-sm font-semibold">不想填密钥？使用平台额度</p>
            <p className="mt-0.5 text-[11px] text-dim">充值或兑换码获取额度，直接使用平台智能服务</p>
          </div>
        </div>
        <ArrowLeft className="h-4 w-4 rotate-180 text-dim" />
      </Link>
    </>
  );
}
