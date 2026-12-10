import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Backpack,
  CalendarCheck2,
  ChevronRight,
  Dumbbell,
  Flame,
  Play,
  Salad,
  Trophy,
  Wrench,
} from 'lucide-react';
import { fetchOverview, type Overview } from '../api/checkins';
import { fetchActivePlan, type ActivePlan } from '../api/plans';
import { useAuthStore } from '../store/auth';
import { weekdayLabels } from '../lib/labels';

type HealthState = 'checking' | 'online' | 'offline';

const modules = [
  { icon: Dumbbell, title: '健身计划', desc: '三月 / 一月 / 一周 · 五练 / 三练', to: '/plans' },
  { icon: Salad, title: '健身饮食', desc: '热量目标与三餐方案', to: '/diet' },
  { icon: Backpack, title: '健身装备', desc: '选购要点与价位区间', to: '/gear' },
  { icon: Wrench, title: '器械教学', desc: '分步使用与安全提示', to: '/equipment' },
];

const healthText: Record<HealthState, string> = {
  checking: '正在连接服务…',
  online: '后端服务已连接',
  offline: '后端未连接，请先启动 server',
};

export default function Home() {
  const [health, setHealth] = useState<HealthState>('checking');
  const [overview, setOverview] = useState<Overview | null>(null);
  const [active, setActive] = useState<ActivePlan | null>(null);
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);

  useEffect(() => {
    if (status !== 'authenticated') {
      setOverview(null);
      setActive(null);
      return;
    }

    let cancelled = false;

    Promise.all([fetchOverview(), fetchActivePlan()])
      .then(([overviewRes, activeRes]) => {
        if (cancelled) return;
        setOverview(overviewRes.overview);
        setActive(activeRes.active);
      })
      .catch(() => {
        // 首页数据失败不阻塞内容浏览，保持空态
      });

    return () => {
      cancelled = true;
    };
  }, [status]);

  useEffect(() => {
    const controller = new AbortController();

    fetch('/api/health', { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((body: { ok?: boolean }) => {
        setHealth(body.ok ? 'online' : 'offline');
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        setHealth('offline');
      });

    return () => controller.abort();
  }, []);

  const dotClass =
    health === 'online' ? 'bg-primary' : health === 'offline' ? 'bg-danger' : 'bg-dim';

  return (
    <>
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-sm font-black text-primaryInk">
            F
          </span>
          <span className="text-base font-bold tracking-[0.2em]">FITLAB</span>
        </div>
        <span className="rounded-full border border-line px-3 py-1 text-[11px] text-muted">
          M6 · 验收版
        </span>
      </header>

      <section className="mt-6">
        {status === 'loading' ? (
          <div className="h-[68px] animate-pulse rounded-2xl border border-line bg-surface" />
        ) : user ? (
          <Link
            to="/me"
            className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3 transition-colors active:bg-surface2"
          >
            <div>
              <p className="text-sm font-semibold">你好，{user.nickname}</p>
              <p className="mt-0.5 text-[11px] text-dim">计划与打卡会保存在你的账号里</p>
            </div>
            <ChevronRight className="h-4 w-4 text-dim" />
          </Link>
        ) : (
          <Link
            to="/login"
            className="flex items-center justify-between rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3 transition-colors active:bg-primary/15"
          >
            <div>
              <p className="text-sm font-semibold text-primary">登录后保存计划与打卡</p>
              <p className="mt-0.5 text-[11px] text-muted">注册只需昵称和密码</p>
            </div>
            <ChevronRight className="h-4 w-4 text-primary" />
          </Link>
        )}
      </section>

      {overview ? (
        <section className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-line bg-surface px-3 py-3">
            <div className="flex items-center gap-1 text-primary">
              <Flame className="h-3.5 w-3.5" strokeWidth={2} />
              <span className="text-xl font-black tabular-nums">{overview.streak}</span>
            </div>
            <p className="mt-1 text-[10px] text-dim">连续打卡（天）</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface px-3 py-3">
            <div className="flex items-center gap-1 text-ink">
              <CalendarCheck2 className="h-3.5 w-3.5 text-muted" strokeWidth={2} />
              <span className="text-xl font-black tabular-nums">{overview.weekCount}</span>
            </div>
            <p className="mt-1 text-[10px] text-dim">本周完成（次）</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface px-3 py-3">
            <div className="flex items-center gap-1 text-ink">
              <Dumbbell className="h-3.5 w-3.5 text-muted" strokeWidth={2} />
              <span className="text-xl font-black tabular-nums">{overview.totalCount}</span>
            </div>
            <p className="mt-1 text-[10px] text-dim">累计打卡（次）</p>
          </div>
        </section>
      ) : null}

      {status === 'authenticated' ? (
        active ? (
          <section className="mt-3 rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] uppercase tracking-[0.2em] text-dim">今日训练</p>
              <span className="text-[10px] text-dim">
                第 {active.weekIndex} 周 · {active.plan.title}
              </span>
            </div>
            <p className="mt-2 text-lg font-bold">
              {weekdayLabels[(active.day?.dayIndex ?? 1) - 1] ?? '今天'} ·{' '}
              {active.day?.label ?? '休息'}
            </p>
            <p className="mt-1 text-[11px] text-muted">
              {active.day?.type === 'train'
                ? `${active.day.exercises.length} 个动作 · 约 ${active.day.durationMin} 分钟`
                : active.day?.type === 'active_recovery'
                  ? '主动恢复日 · 快走或低强度有氧 20 分钟'
                  : '今天休息，恢复也是训练的一部分'}
            </p>
            {active.day?.type === 'train' ? (
              <Link
                to={`/plans/${active.plan.id}/day/${active.day.dayIndex}?week=${active.weekIndex}`}
                className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-xs font-bold text-primaryInk active:opacity-80"
              >
                <Play className="h-3.5 w-3.5" />
                开始今天的训练
              </Link>
            ) : (
              <Link
                to={`/plans/${active.plan.id}`}
                className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-line py-2.5 text-xs font-semibold text-muted"
              >
                查看计划
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </section>
        ) : (
          <Link
            to="/plans/new"
            className="mt-3 flex items-center justify-between rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3.5"
          >
            <div>
              <p className="text-sm font-semibold text-primary">还没有训练计划</p>
              <p className="mt-0.5 text-[11px] text-muted">30 秒生成一套，今天就能开练</p>
            </div>
            <ChevronRight className="h-4 w-4 text-primary" />
          </Link>
        )
      ) : null}

      <section className="mt-7">
        <p className="text-[11px] uppercase tracking-[0.3em] text-muted">Train · Eat · Equip</p>
        <h1 className="mt-3 text-4xl font-black leading-[1.15]">
          训练，
          <br />
          从<span className="text-primary">今天</span>开始。
        </h1>
        <p className="mt-4 text-sm leading-6 text-muted">
          选一套适合你的计划，吃得明白，练得安全。还有橄榄球会员小群等你加入。
        </p>
      </section>

      <section className="mt-6 flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3">
        <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} />
        <div className="min-w-0">
          <p className="text-sm">{healthText[health]}</p>
          <p className="mt-0.5 text-[11px] text-dim">接口 /api/health</p>
        </div>
      </section>

      <section className="mt-7">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-sm font-semibold text-muted">核心模块</h2>
          <span className="text-[11px] text-dim">全部模块已开放</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {modules.map((item) => (
            <Link
              key={item.title}
              to={item.to}
              className="rounded-2xl border border-line bg-surface p-4 transition-colors active:bg-surface2"
            >
              <div className="flex items-start justify-between">
                <item.icon className="h-5 w-5 text-primary" strokeWidth={1.8} />
                <ChevronRight className="h-3.5 w-3.5 text-dim" />
              </div>
              <p className="mt-6 text-[15px] font-semibold">{item.title}</p>
              <p className="mt-1 text-[11px] leading-5 text-dim">{item.desc}</p>
            </Link>
          ))}
          <Link
            to="/chat"
            className="col-span-2 rounded-2xl border border-[rgba(255,107,44,0.28)] bg-[rgba(255,107,44,0.08)] p-4 transition-colors active:bg-[rgba(255,107,44,0.12)]"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[15px] font-semibold">橄榄球 · 会员小群</p>
                <p className="mt-1 text-[11px] leading-5 text-[#d9a184]">
                  进群和同好聊球、约球、交流装备
                </p>
              </div>
              <Trophy className="h-6 w-6 shrink-0 text-accent" strokeWidth={1.8} />
            </div>
          </Link>
        </div>
      </section>
    </>
  );
}
