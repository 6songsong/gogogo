import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Loader2, Send, Users } from 'lucide-react';
import type { Socket } from 'socket.io-client';
import {
  fetchChatMessages,
  fetchChatRoom,
  type ChatMessage,
  type ChatRoom,
} from '../api/chat';
import { createChatSocket } from '../lib/chatSocket';
import { useAuthStore } from '../store/auth';

type TypingEvent = {
  roomId: number;
  userId: number;
  nickname: string;
  isTyping: boolean;
};

function formatTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

export default function ChatRoom() {
  const { roomId: roomIdParam } = useParams();
  const roomId = Number(roomIdParam);
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [roomError, setRoomError] = useState('');
  const [loadingRoom, setLoadingRoom] = useState(true);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const [connected, setConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  const [socketError, setSocketError] = useState('');

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [typingUsers, setTypingUsers] = useState<Record<number, string>>({});

  const socketRef = useRef<Socket | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const stickToBottom = useRef(true);
  const prependMeta = useRef<{ height: number; top: number } | null>(null);
  const typingTimer = useRef<number | undefined>(undefined);
  const typingSent = useRef(false);
  const typingTimeouts = useRef<Record<number, number>>({});

  useEffect(() => {
    let cancelled = false;

    if (!Number.isInteger(roomId) || roomId <= 0) {
      setRoomError('房间不存在或已关闭');
      setLoadingRoom(false);
      return;
    }

    setLoadingRoom(true);
    setRoomError('');

    Promise.all([fetchChatRoom(roomId), fetchChatMessages(roomId, { limit: 30 })])
      .then(([roomRes, historyRes]) => {
        if (cancelled) return;
        setRoom(roomRes.room);
        setOnlineCount(roomRes.room.onlineCount);
        setMessages(historyRes.messages);
        setHasMore(historyRes.hasMore);
      })
      .catch((err: unknown) => {
        if (!cancelled) setRoomError(err instanceof Error ? err.message : '聊天室加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoadingRoom(false);
      });

    return () => {
      cancelled = true;
    };
  }, [roomId]);

  useEffect(() => {
    if (!room || !user) return;

    const socket = createChatSocket();
    socketRef.current = socket;

    const clearTypingUser = (userId: number) => {
      setTypingUsers((prev) => {
        if (!(userId in prev)) return prev;
        const next = { ...prev };
        delete next[userId];
        return next;
      });
    };

    socket.on('connect', () => {
      setConnected(true);
      setSocketError('');
      socket.emit('room:join', { roomId: room.id }, (result?: { ok?: boolean; message?: string }) => {
        if (result && result.ok === false) {
          setSocketError(result.message ?? '进入房间失败');
        }
      });
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('connect_error', (error: Error) => {
      setConnected(false);
      if (error.message === 'AUTH_REQUIRED') {
        navigate(`/login`, { replace: true, state: { from: `/chat/${room.id}` } });
        return;
      }
      setSocketError('连接失败，请检查网络后重试');
    });

    socket.on('message:new', (message: ChatMessage) => {
      if (message.roomId !== room.id) return;
      setMessages((prev) => (prev.some((item) => item.id === message.id) ? prev : [...prev, message]));
      clearTypingUser(message.userId);
      if (stickToBottom.current) {
        window.setTimeout(() => {
          const el = listRef.current;
          if (el) el.scrollTop = el.scrollHeight;
        }, 0);
      }
    });

    socket.on('presence', (payload: { roomId: number; onlineCount: number }) => {
      if (payload.roomId === room.id) setOnlineCount(payload.onlineCount);
    });

    socket.on('typing', (payload: TypingEvent) => {
      if (payload.roomId !== room.id || payload.userId === user.id) return;

      if (!payload.isTyping) {
        clearTypingUser(payload.userId);
        return;
      }

      setTypingUsers((prev) => ({ ...prev, [payload.userId]: payload.nickname }));

      window.clearTimeout(typingTimeouts.current[payload.userId]);
      typingTimeouts.current[payload.userId] = window.setTimeout(() => {
        clearTypingUser(payload.userId);
      }, 3000);
    });

    socket.on('error', (payload: { message?: string }) => {
      setSocketError(payload?.message ?? '聊天服务出错，请重试');
    });

    return () => {
      socket.emit('typing', { roomId: room.id, isTyping: false });
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
      window.clearTimeout(typingTimer.current);
      Object.values(typingTimeouts.current).forEach((timer) => window.clearTimeout(timer));
      typingTimeouts.current = {};
      typingSent.current = false;
    };
  }, [room, user, navigate]);

  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;

    if (prependMeta.current) {
      const { height, top } = prependMeta.current;
      el.scrollTop = el.scrollHeight - height + top;
      prependMeta.current = null;
      return;
    }

    if (stickToBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  async function loadOlder() {
    if (!room || loadingOlder || !hasMore || messages.length === 0) return;

    const el = listRef.current;
    prependMeta.current = el ? { height: el.scrollHeight, top: el.scrollTop } : null;
    setLoadingOlder(true);
    setHistoryError('');

    try {
      const { messages: older, hasMore: more } = await fetchChatMessages(room.id, {
        before: messages[0].id,
        limit: 30,
      });
      setMessages((prev) => [...older, ...prev]);
      setHasMore(more);
    } catch (err) {
      prependMeta.current = null;
      setHistoryError(err instanceof Error ? err.message : '历史消息加载失败');
    } finally {
      setLoadingOlder(false);
    }
  }

  function handleInputChange(value: string) {
    setInput(value);
    setSendError('');

    const socket = socketRef.current;
    if (!socket || !room || !connected) return;

    if (!typingSent.current) {
      socket.emit('typing', { roomId: room.id, isTyping: true });
      typingSent.current = true;
    }

    window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => {
      socket.emit('typing', { roomId: room.id, isTyping: false });
      typingSent.current = false;
    }, 1200);
  }

  function handleSend() {
    const content = input.trim();
    const socket = socketRef.current;

    if (!content || !room) return;

    if (!socket || !connected) {
      setSendError('连接已断开，正在重连…');
      return;
    }

    setSending(true);
    setSendError('');

    socket.emit(
      'message:send',
      { roomId: room.id, content },
      (result?: { ok?: boolean; message?: string }) => {
        setSending(false);

        if (!result || result.ok !== true) {
          setSendError(result?.message ?? '发送失败，请重试');
          return;
        }

        setInput('');
        window.clearTimeout(typingTimer.current);
        socket.emit('typing', { roomId: room.id, isTyping: false });
        typingSent.current = false;
      },
    );
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  }

  const typingNames = Object.values(typingUsers);
  const title = room?.name ?? '群聊';

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <Link to="/chat" className="inline-flex items-center gap-1 text-xs text-muted">
          <ArrowLeft className="h-4 w-4" />
          群聊
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[10px] text-muted">
          <span className={`h-1.5 w-1.5 rounded-full ${connected ? 'bg-primary' : 'bg-dim'}`} />
          {connected ? '已连接' : '连接中'}
        </span>
      </header>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-black">{title}</h1>
          {room?.description ? (
            <p className="mt-1 truncate text-[11px] text-dim">{room.description}</p>
          ) : null}
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-muted">
          <Users className="h-3.5 w-3.5" />
          {onlineCount} 在线
        </span>
      </div>

      {loadingRoom ? (
        <div className="mt-4 h-[55vh] animate-pulse rounded-2xl border border-line bg-surface" />
      ) : null}

      {!loadingRoom && roomError ? (
        <div className="mt-4 rounded-2xl border border-danger/30 bg-danger/10 px-4 py-4">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            <div>
              <p className="text-xs font-semibold text-danger">无法进入该聊天室</p>
              <p className="mt-1 text-[11px] leading-5 text-danger/90">{roomError}</p>
            </div>
          </div>
          <Link
            to="/chat"
            className="mt-3 inline-flex rounded-lg bg-primary px-3 py-1.5 text-[11px] font-bold text-primaryInk"
          >
            返回群聊列表
          </Link>
        </div>
      ) : null}

      {!loadingRoom && room ? (
        <>
          {socketError ? (
            <p className="mt-3 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-[11px] text-danger">
              {socketError}
            </p>
          ) : null}

          <div
            ref={listRef}
            onScroll={() => {
              const el = listRef.current;
              if (!el) return;
              stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
            }}
            className="mt-3 h-[calc(100dvh-300px)] min-h-[300px] overflow-y-auto rounded-2xl border border-line bg-surface px-3 py-3"
          >
            {hasMore ? (
              <div className="mb-3 text-center">
                <button
                  type="button"
                  onClick={() => void loadOlder()}
                  disabled={loadingOlder}
                  className="rounded-full border border-line px-3 py-1 text-[10px] text-muted disabled:opacity-60"
                >
                  {loadingOlder ? '加载中…' : '加载更早的消息'}
                </button>
              </div>
            ) : null}

            {historyError ? (
              <p className="mb-3 rounded-lg border border-danger/30 bg-danger/10 px-2.5 py-1.5 text-[10px] text-danger">
                {historyError}
              </p>
            ) : null}

            {messages.length === 0 ? (
              <p className="mt-10 text-center text-[11px] text-dim">
                还没有消息，先打个招呼吧
              </p>
            ) : (
              <div className="space-y-3">
                {messages.map((message) => {
                  const own = message.userId === user?.id;

                  return (
                    <div key={message.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[82%] ${own ? 'items-end' : 'items-start'}`}>
                        {!own ? (
                          <p className="mb-1 text-[10px] text-dim">{message.nickname}</p>
                        ) : null}
                        <div
                          className={`rounded-2xl px-3.5 py-2 text-[13px] leading-5 ${
                            own
                              ? 'rounded-br-md bg-primary text-primaryInk'
                              : 'rounded-bl-md bg-surface2 text-ink'
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{message.content}</p>
                        </div>
                        <p
                          className={`mt-1 text-[9px] tabular-nums text-dim ${
                            own ? 'text-right' : 'text-left'
                          }`}
                        >
                          {formatTime(message.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-2 h-4">
            {typingNames.length > 0 ? (
              <p className="text-[10px] text-dim">
                {typingNames.slice(0, 2).join('、')} 正在输入…
              </p>
            ) : null}
          </div>

          {sendError ? (
            <p className="mb-2 rounded-lg border border-danger/30 bg-danger/10 px-2.5 py-1.5 text-[10px] text-danger">
              {sendError}
            </p>
          ) : null}

          <div className="flex items-center gap-2">
            <input
              value={input}
              onChange={(event) => handleInputChange(event.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={500}
              placeholder={connected ? '说点什么…' : '连接中，请稍候…'}
              disabled={!connected}
              className="min-w-0 flex-1 rounded-xl border border-line bg-surface2 px-3.5 py-3 text-sm outline-none placeholder:text-dim focus:border-primary/60 disabled:opacity-60"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!connected || sending || input.trim().length === 0}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-primaryInk disabled:opacity-50"
              aria-label="发送消息"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" strokeWidth={2} />
              )}
            </button>
          </div>

          <p className="mt-2 text-center text-[9px] text-dim">消息为纯文本，最多 500 字</p>
        </>
      ) : null}
    </>
  );
}
