import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Backpack,
  Bot,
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
import { fetchHomeSections, type HomeSection, type HomeSectionId } from '../api/site';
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
  offline: '后端未连接，请先启动服务',
};

const defaultSections: HomeSection[] = [
  { id: 'account', visible: true },
  { id: 'stats', visible: true },
  { id: 'today', visible: true },
  { id: 'hero', visible: true },
  { id: 'health', visible: true },
  { id: 'modules', visible: true },
];

export default function Home() {
  const [health, setHealth] = useState<HealthState>('checking');
  const [overview, setOverview] = useState<Overview | null>(null);
  const [active, setActive] = useState<ActivePlan | null>(null);
  const [sections, setSections] = useState<HomeSection[]>(defaultSections);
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
    let cancelled = false;

    fetchHomeSections()
      .then(({ homeSections }) => {
        if (!cancelled && homeSections.length > 0) {
          setSections(homeSections);
        }
      })
      .catch(() => {
        // 页面布置加载失败时使用默认顺序
      });

    return () => {
      cancelled = true;
    };
  }, []);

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

  function renderSection(id: HomeSectionId) {
    switch (id) {
      case 'account':
        return (
          <section className="mt-6 anim-rise">
            {status === 'loading' ? (
              <div className="h-[68px] animate-pulse rounded-2xl border border-line/80 bg-surface" />
            ) : user ? (
              <Link
                to="/me"
                className="flex items-center justify-between rounded-2xl border border-line/80 bg-surface px-4 py-3 transition-colors active:bg-surface2"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/15 text-sm font-bold text-primary">
                    {user.nickname.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">你好，{user.nickname}</p>
                    <p className="mt-0.5 text-[11px] text-dim">计划与打卡会保存在你的账号里</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-dim" />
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
        );

      case 'stats': {
        if (!overview) return null;

        const stats = [
          { icon: Flame, label: '连续打卡', unit: '天', value: overview.streak, accent: true },
          { icon: CalendarCheck2, label: '本周完成', unit: '次', value: overview.weekCount, accent: false },
          { icon: Dumbbell, label: '累计打卡', unit: '次', value: overview.totalCount, accent: false },
        ];

        return (
          <section className="mt-3 grid grid-cols-3 gap-2 anim-rise" style={{ animationDelay: '60ms' }}>
            {stats.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-line/80 bg-surface px-3 py-3"
              >
                <item.icon
                  className={`h-4 w-4 ${item.accent ? 'text-primary' : 'text-muted'}`}
                  strokeWidth={1.8}
                />
                <p className="mt-2 flex items-baseline gap-0.5">
                  <span className="text-2xl font-black leading-none tabular-nums">{item.value}</span>
                  <span className="text-[10px] text-dim">{item.unit}</span>
                </p>
                <p className="mt-1 text-[10px] text-dim">{item.label}</p>
              </div>
            ))}
          </section>
        );
      }

      case 'today':
        return status === 'authenticated' ? (
          active ? (
            <section className="relative mt-3 overflow-hidden rounded-2xl border border-line/80 bg-surface p-4 anim-rise">
              <span className="absolute inset-y-4 left-0 w-[3px] rounded-r-full bg-primary" />
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold text-primary">今日训练</p>
                <span className="rounded-full bg-surface2 px-2.5 py-0.5 text-[10px] tabular-nums text-muted">
                  第 {active.weekIndex} 周
                </span>
              </div>
              <p className="mt-2 text-xl font-bold leading-7">
                {weekdayLabels[(active.day?.dayIndex ?? 1) - 1] ?? '今天'} ·{' '}
                {active.day?.label ?? '休息'}
              </p>
              <p className="mt-1 truncate text-[11px] text-muted">
                {active.day?.type === 'train'
                  ? `${active.plan.title} · ${active.day.exercises.length} 个动作 · 约 ${active.day.durationMin} 分钟`
                  : active.day?.type === 'active_recovery'
                    ? '主动恢复日 · 快走或低强度有氧 20 分钟'
                    : '今天休息，恢复也是训练的一部分'}
              </p>
              {active.day?.type === 'train' ? (
                <Link
                  to={`/plans/${active.plan.id}/day/${active.day.dayIndex}?week=${active.weekIndex}`}
                  className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary text-xs font-bold text-primaryInk shadow-glow transition-transform active:scale-[0.99]"
                >
                  <Play className="h-3.5 w-3.5" />
                  开始今天的训练
                </Link>
              ) : (
                <Link
                  to={`/plans/${active.plan.id}`}
                  className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line text-xs font-semibold text-muted transition-colors active:bg-surface2"
                >
                  查看计划
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </section>
          ) : (
            <Link
              to="/plans/new"
              className="mt-3 flex items-center justify-between rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3.5 transition-colors active:bg-primary/15"
            >
              <div>
                <p className="text-sm font-semibold text-primary">还没有训练计划</p>
                <p className="mt-0.5 text-[11px] text-muted">30 秒生成一套，今天就能开练</p>
              </div>
              <ChevronRight className="h-4 w-4 text-primary" />
            </Link>
          )
        ) : null;

      case 'hero':
        return (
          <section
            className="relative mt-6 overflow-hidden rounded-3xl border border-line/80 bg-surface p-6 shadow-soft anim-rise"
            style={{ animationDelay: '30ms' }}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-primary/15 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-20 -left-10 h-40 w-40 rounded-full bg-accent/10 blur-3xl"
            />
            <div className="relative">
              <p className="text-[11px] font-semibold tracking-wide text-primary">
                健身 · 橄榄球 · 专属计划
              </p>
              <h1 className="mt-3 text-[34px] font-black leading-[1.15] tracking-tight">
                为热爱，
                <br />
                定制<span className="text-primary">强大</span>。
              </h1>
              <p className="mt-3 max-w-[17rem] text-[13px] leading-6 text-muted">
                健身也好，橄榄球也好，都从一份只属于你的计划开始。
              </p>
              <div className="mt-5 flex gap-2.5">
                <Link
                  to="/plans/new"
                  className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary text-sm font-bold text-primaryInk shadow-glow transition-transform active:scale-[0.98]"
                >
                  定制训练计划
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/diet"
                  className="flex min-h-11 items-center justify-center rounded-xl border border-line px-4 text-sm font-semibold text-muted transition-colors active:bg-surface2"
                >
                  看饮食
                </Link>
              </div>
            </div>
          </section>
        );

      case 'health':
        return (
          <section className="mt-4 flex items-center gap-3 rounded-2xl border border-line/80 bg-surface px-4 py-3 anim-rise">
            <span className="relative flex h-2 w-2 shrink-0">
              {health === 'checking' ? (
                <span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${dotClass} opacity-60`} />
              ) : null}
              <span className={`relative inline-flex h-2 w-2 rounded-full ${dotClass}`} />
            </span>
            <div className="min-w-0">
              <p className="text-[13px]">{healthText[health]}</p>
              <p className="mt-0.5 text-[10px] text-dim">服务运行状态</p>
            </div>
          </section>
        );

      case 'modules':
        return (
          <section className="mt-6 anim-rise">
            <div className="mb-3 flex items-end justify-between">
              <h2 className="text-sm font-semibold text-muted">核心模块</h2>
              <span className="text-[11px] text-dim">全部模块已开放</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Link
                to="/coach"
                className="col-span-2 flex items-center justify-between gap-4 rounded-2xl border border-primary/30 bg-primary/10 p-4 transition-colors active:bg-primary/15"
              >
                <div>
                  <p className="text-sm font-semibold text-primary">新手教练</p>
                  <p className="mt-1 text-[11px] leading-5 text-muted">
                    高位下拉怎么做、蛋白粉怎么选，直接问
                  </p>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                  <Bot className="h-5 w-5" strokeWidth={1.8} />
                </span>
              </Link>
              {modules.map((item) => (
                <Link
                  key={item.title}
                  to={item.to}
                  className="group rounded-2xl border border-line/80 bg-surface p-4 transition-all duration-200 active:scale-[0.98] active:bg-surface2"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-primary">
                    <item.icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                  </span>
                  <p className="mt-4 text-sm font-semibold">{item.title}</p>
                  <p className="mt-1 text-[11px] leading-5 text-dim">{item.desc}</p>
                  <ChevronRight className="mt-2 h-3.5 w-3.5 text-dim transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              ))}
              <Link
                to="/chat"
                className="col-span-2 flex items-center justify-between gap-4 rounded-2xl border border-accent/25 bg-accent/[0.07] p-4 transition-colors active:bg-accent/10"
              >
                <div>
                  <p className="text-sm font-semibold">橄榄球 · 会员小群</p>
                  <p className="mt-1 text-[11px] leading-5 text-accent">
                    进群和同好聊球、约球、交流装备
                  </p>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent">
                  <Trophy className="h-5 w-5" strokeWidth={1.8} />
                </span>
              </Link>
            </div>
          </section>
        );

      default:
        return null;
    }
  }

  return (
    <>
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-base font-black text-primaryInk shadow-glow">
            健
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-wide">健身助手</span>
            <span className="block text-[10px] text-dim">练什么 · 怎么吃 · 用什么</span>
          </div>
        </div>
        <span className="rounded-full border border-line/80 bg-surface/60 px-3 py-1 text-[10px] text-muted">
          运营版
        </span>
      </header>

      {sections
        .filter((section) => section.visible)
        .map((section) => (
          <Fragment key={section.id}>{renderSection(section.id)}</Fragment>
        ))}
    </>
  );
}
