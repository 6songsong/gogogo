import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Bot,
  KeyRound,
  Loader2,
  RotateCcw,
  SendHorizontal,
  Wallet,
} from 'lucide-react';
import { ApiRequestError } from '../api/client';
import { askCoach, fetchCoachInfo, type CoachInfo } from '../api/coach';

type ChatTurn = { id: number; role: 'user' | 'assistant'; content: string };

const GREETING =
  '我是新手教练。动作怎么做、蛋白粉怎么选、一周练几次，都可以直接问我，我会用大白话分步骤讲清楚。';

const SUGGESTIONS = [
  '高位下拉怎么做才标准？',
  '蛋白粉怎么选，需要买吗？',
  '新手一周练几次比较合适？',
  '练完第二天酸痛还能继续练吗？',
];

export default function Coach() {
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [info, setInfo] = useState<CoachInfo | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const nextId = useRef(1);

  function loadInfo(): void {
    fetchCoachInfo()
      .then(setInfo)
      .catch(() => {
        // 信息加载失败时仍允许提问，由服务端返回具体原因
      });
  }

  useEffect(() => {
    loadInfo();
  }, []);

  useEffect(() => {
    const el = scrollRef.current;

    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [turns, loading, error]);

  function resizeInput(): void {
    const el = inputRef.current;

    if (!el) return;

    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }

  async function send(text: string): Promise<void> {
    const question = text.trim();

    if (!question || loading) return;

    if (question.length < 2) {
      setError('再多说几个字，教练才听得懂');
      setErrorCode('VALIDATION_ERROR');
      return;
    }

    const history = turns.map(({ role, content }) => ({ role, content }));
    const userTurn: ChatTurn = { id: nextId.current++, role: 'user', content: question };

    setTurns((prev) => [...prev, userTurn]);
    setInput('');
    setError('');
    setErrorCode('');
    setLoading(true);

    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }

    try {
      const result = await askCoach(question, history);
      setTurns((prev) => [
        ...prev,
        { id: nextId.current++, role: 'assistant', content: result.answer },
      ]);

      if (result.billing.usedPlatform) {
        setInfo((prev) =>
          prev
            ? { ...prev, balance: Math.max(0, prev.balance - result.billing.cost) }
            : prev,
        );
      }
    } catch (err) {
      setTurns((prev) => prev.filter((turn) => turn.id !== userTurn.id));
      setInput(question);

      if (err instanceof ApiRequestError) {
        setError(err.message);
        setErrorCode(err.code);

        if (err.code === 'AI_KEY_REQUIRED' || err.code === 'AI_QUOTA_EXCEEDED') {
          loadInfo();
        }
      } else {
        setError('网络异常，请稍后重试');
        setErrorCode('NETWORK_ERROR');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleReset(): void {
    setTurns([]);
    setError('');
    setErrorCode('');
    setInput('');
  }

  const ownKey = info?.ownKey ?? false;
  const platformAvailable = info?.platformAvailable ?? false;
  const balance = info?.balance ?? 0;
  const coachCost = info?.coachCost ?? 500;
  const platformUsable = platformAvailable && balance >= coachCost;
  const blocked = info !== null && !ownKey && !platformUsable;
  const canSend = !loading && !blocked && input.trim().length > 0;
  const modeLabel = ownKey ? '自己的密钥' : platformUsable ? '平台额度' : '智能问答';

  return (
    <div className="flex h-[calc(100dvh-var(--safe-top)-9.5rem)] flex-col">
      <header className="flex items-center justify-between pb-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/15 text-primary">
            <Bot className="h-[18px] w-[18px]" strokeWidth={1.9} />
          </span>
          <div className="leading-tight">
            <h1 className="text-lg font-black tracking-tight">新手教练</h1>
            <p className="mt-0.5 text-[10px] text-dim">动作 · 补剂 · 训练安排</p>
          </div>
        </div>
        {turns.length > 0 ? (
          <button
            type="button"
            onClick={handleReset}
            className="flex min-h-9 items-center gap-1 rounded-full border border-line px-3 text-[11px] text-muted transition-colors active:bg-surface2"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重新开始
          </button>
        ) : (
          <span className="rounded-full border border-line/80 bg-surface/60 px-3 py-1 text-[10px] text-muted">
            {modeLabel}
          </span>
        )}
      </header>

      <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto pb-2">
        <div className="flex items-start gap-2">
          <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
            <Bot className="h-4 w-4" strokeWidth={2} />
          </span>
          <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-line/80 bg-surface px-3.5 py-2.5 shadow-soft">
            <p className="whitespace-pre-wrap break-words text-[13px] leading-6 text-ink">{GREETING}</p>
          </div>
        </div>

        {turns.map((turn) =>
          turn.role === 'user' ? (
            <div key={turn.id} className="flex justify-end">
              <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 shadow-glow">
                <p className="whitespace-pre-wrap break-words text-[13px] leading-6 text-primaryInk">
                  {turn.content}
                </p>
              </div>
            </div>
          ) : (
            <div key={turn.id} className="flex items-start gap-2">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
                <Bot className="h-4 w-4" strokeWidth={2} />
              </span>
              <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-line/80 bg-surface px-3.5 py-2.5 shadow-soft">
                <p className="whitespace-pre-wrap break-words text-[13px] leading-6 text-ink">
                  {turn.content}
                </p>
              </div>
            </div>
          ),
        )}

        {loading ? (
          <div className="flex items-start gap-2">
            <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
              <Bot className="h-4 w-4" strokeWidth={2} />
            </span>
            <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-line/80 bg-surface px-4 py-3.5 shadow-soft">
              {[0, 1, 2].map((index) => (
                <span
                  key={index}
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary/60"
                  style={{ animationDelay: `${index * 120}ms` }}
                />
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {info && !ownKey && !platformAvailable ? (
        <Link
          to="/me/ai"
          className="mb-2 flex items-center gap-3 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2.5"
        >
          <KeyRound className="h-4 w-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold text-primary">先填写自己的接口密钥</p>
            <p className="mt-0.5 text-[10px] leading-4 text-muted">
              平台智能服务未配置，填写后即可提问
            </p>
          </div>
          <span className="shrink-0 text-[11px] font-semibold text-primary">去填写</span>
        </Link>
      ) : null}

      {info && !ownKey && platformAvailable && !platformUsable ? (
        <div className="mb-2 flex items-center gap-3 rounded-xl border border-accent/30 bg-accent/10 px-3 py-2.5">
          <Wallet className="h-4 w-4 shrink-0 text-accent" />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold text-accent">平台额度不足</p>
            <p className="mt-0.5 text-[10px] leading-4 text-muted">
              每次提问消耗 {coachCost} 额度，充值后可直接提问
            </p>
          </div>
          <div className="flex shrink-0 gap-2 text-[11px] font-semibold">
            <Link to="/me/wallet" className="text-accent">
              去充值
            </Link>
            <Link to="/me/ai" className="text-primary">
              填密钥
            </Link>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="mb-2 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" />
          <p className="flex-1 text-[11px] leading-5 text-danger">{error}</p>
          {errorCode === 'AI_QUOTA_EXCEEDED' ? (
            <Link to="/me/wallet" className="shrink-0 text-[11px] font-semibold text-danger">
              去充值
            </Link>
          ) : null}
          {errorCode === 'AI_KEY_REQUIRED' ? (
            <Link to="/me/ai" className="shrink-0 text-[11px] font-semibold text-danger">
              去填写
            </Link>
          ) : null}
        </div>
      ) : null}

      {turns.length === 0 ? (
        <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
          {SUGGESTIONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => void send(item)}
              disabled={loading || blocked}
              className="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] text-muted transition-colors active:bg-surface2 disabled:opacity-50"
            >
              {item}
            </button>
          ))}
        </div>
      ) : null}

      {info && (ownKey || platformUsable) ? (
        <p className="mb-1 text-right text-[10px] text-dim">
          {ownKey ? '使用自己的密钥，不扣平台额度' : `平台额度剩余 ${balance} · 每次 ${coachCost}`}
        </p>
      ) : null}

      <div className="flex items-end gap-2 rounded-2xl border border-line bg-surface p-2 shadow-soft">
        <textarea
          ref={inputRef}
          rows={1}
          value={input}
          maxLength={500}
          disabled={blocked}
          onChange={(event) => {
            setInput(event.target.value);
            resizeInput();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void send(input);
            }
          }}
          placeholder={blocked ? '充值或填写接口密钥后再提问' : '问问动作、补剂或训练安排…'}
          className="max-h-28 min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-[13px] leading-6 text-ink outline-none placeholder:text-dim disabled:opacity-60"
        />
        <button
          type="button"
          onClick={() => void send(input)}
          disabled={!canSend}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary text-primaryInk shadow-glow transition-transform active:scale-95 disabled:opacity-40"
          aria-label="发送"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <SendHorizontal className="h-4 w-4" />
          )}
        </button>
      </div>

      <p className="mt-2 text-center text-[10px] leading-4 text-dim">
        回答由智能模型生成，仅供参考；疼痛或伤病请及时就医
      </p>
    </div>
  );
}
