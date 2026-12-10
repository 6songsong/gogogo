import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ChevronRight,
  Lock,
  MessagesSquare,
  RefreshCw,
  Users,
} from 'lucide-react';
import { fetchChatRooms, joinChatRoom, type ChatRoom } from '../api/chat';

export default function Chat() {
  const navigate = useNavigate();
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [joiningSlug, setJoiningSlug] = useState<string | null>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    fetchChatRooms()
      .then(({ rooms: list }) => {
        if (!cancelled) setRooms(list);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '聊天室加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function handleOpen(room: ChatRoom) {
    setJoinError('');

    if (room.joined) {
      navigate(`/chat/${room.id}`);
      return;
    }

    setJoiningSlug(room.slug);
    setInviteCode('');
  }

  async function handleJoin(slug: string) {
    setJoining(true);
    setJoinError('');

    try {
      const { room } = await joinChatRoom(slug, inviteCode.trim());
      navigate(`/chat/${room.id}`);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : '加入失败，请重试');
    } finally {
      setJoining(false);
    }
  }

  return (
    <>
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-black tracking-tight">群聊</h1>
        <span className="rounded-full border border-line/80 bg-surface/60 px-3 py-1 text-[10px] text-muted">
          会员群
        </span>
      </header>

      <p className="mt-2 text-sm leading-6 text-muted">
        公共健身群随时开聊；橄榄球会员群凭邀请码进入，和同好聊比赛、约球。
      </p>

      {loading ? (
        <div className="mt-5 space-y-3">
          <div className="h-24 animate-pulse rounded-2xl border border-line bg-surface" />
          <div className="h-24 animate-pulse rounded-2xl border border-line bg-surface" />
        </div>
      ) : null}

      {!loading && error ? (
        <div className="mt-5 rounded-2xl border border-danger/30 bg-danger/10 px-4 py-4">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            <div>
              <p className="text-xs font-semibold text-danger">聊天室加载失败</p>
              <p className="mt-1 text-[11px] leading-5 text-danger/90">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-3 inline-flex items-center gap-1 rounded-lg border border-danger/40 px-3 py-1.5 text-[11px] text-danger"
          >
            <RefreshCw className="h-3 w-3" />
            重试
          </button>
        </div>
      ) : null}

      {!loading && !error ? (
        <div className="mt-5 space-y-3">
          {rooms.map((room) => {
            const joiningThis = joiningSlug === room.slug;

            return (
              <section
                key={room.id}
                className="overflow-hidden rounded-2xl border border-line bg-surface"
              >
                <button
                  type="button"
                  onClick={() => handleOpen(room)}
                  className="flex w-full items-start gap-3 px-4 py-4 text-left"
                >
                  <span
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                      room.isMemberOnly ? 'bg-accent/15' : 'bg-primary/15'
                    }`}
                  >
                    {room.isMemberOnly ? (
                      <Lock className="h-5 w-5 text-accent" strokeWidth={1.8} />
                    ) : (
                      <MessagesSquare className="h-5 w-5 text-primary" strokeWidth={1.8} />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[15px] font-semibold">{room.name}</span>
                      {room.isMemberOnly ? (
                        <span className="shrink-0 rounded-full border border-accent/30 bg-accent/10 px-1.5 py-0.5 text-[9px] text-accent">
                          会员
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1 block text-[11px] leading-5 text-dim">
                      {room.description}
                    </span>
                    <span className="mt-2 flex items-center gap-3 text-[10px] text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {room.onlineCount} 人在线
                      </span>
                      {room.isMemberOnly ? (
                        <span className={room.joined ? 'text-primary' : 'text-dim'}>
                          {room.joined ? '已加入' : '需要邀请码'}
                        </span>
                      ) : (
                        <span className="text-primary">可直接进入</span>
                      )}
                    </span>
                  </span>
                  <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-dim" />
                </button>

                {joiningThis ? (
                  <div className="border-t border-line px-4 py-3.5">
                    <p className="text-[11px] text-muted">输入群主提供的邀请码</p>
                    <div className="mt-2 flex gap-2">
                      <input
                        value={inviteCode}
                        onChange={(event) => {
                          setInviteCode(event.target.value);
                          setJoinError('');
                        }}
                        placeholder="邀请码"
                        maxLength={64}
                        className="min-w-0 flex-1 rounded-lg border border-line bg-surface2 px-3 py-2 text-sm outline-none placeholder:text-dim focus:border-primary/60"
                      />
                      <button
                        type="button"
                        onClick={() => void handleJoin(room.slug)}
                        disabled={joining || inviteCode.trim().length === 0}
                        className="shrink-0 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primaryInk disabled:opacity-60"
                      >
                        {joining ? '加入中…' : '加入'}
                      </button>
                    </div>
                    {joinError ? (
                      <p className="mt-2 rounded-lg border border-danger/30 bg-danger/10 px-2.5 py-1.5 text-[10px] text-danger">
                        {joinError}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </section>
            );
          })}
        </div>
      ) : null}
    </>
  );
}
