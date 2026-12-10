import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { ClipboardList, Home, Salad, Trophy, User, WifiOff } from 'lucide-react';

const tabs = [
  { to: '/', label: '首页', icon: Home, end: true },
  { to: '/plans', label: '计划', icon: ClipboardList },
  { to: '/diet', label: '饮食', icon: Salad },
  { to: '/rugby', label: '橄榄球', icon: Trophy },
  { to: '/me', label: '我的', icon: User },
];

export default function AppLayout() {
  const { pathname } = useLocation();
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const goOnline = () => setOffline(false);
    const goOffline = () => setOffline(true);

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);

    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-bg text-ink">
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-80 w-[520px] -translate-x-1/2 rounded-full bg-primary/10 blur-[110px]" />
        <div className="absolute -right-28 bottom-24 h-64 w-64 rounded-full bg-accent/10 blur-[100px]" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-app px-5 pb-32 pt-[calc(var(--safe-top)+1.5rem)]">
        {offline ? (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-[11px] leading-5 text-danger anim-fade">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            网络已断开，请检查网络连接；恢复后会自动继续。
          </div>
        ) : null}
        <Outlet />
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line/80 bg-[rgba(255,255,255,0.9)] backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-app items-stretch justify-around px-3 pb-[calc(var(--safe-bottom)+6px)] pt-1.5">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `relative flex min-h-11 w-14 flex-col items-center justify-center gap-0.5 rounded-xl transition-all duration-200 active:scale-95 ${
                  isActive ? 'text-primary' : 'text-dim'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`absolute -top-[7px] h-[3px] w-6 rounded-full bg-primary transition-opacity duration-200 ${
                      isActive ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                  <tab.icon className="h-5 w-5" strokeWidth={isActive ? 2 : 1.75} />
                  <span className={`text-[10px] ${isActive ? 'font-semibold' : 'font-medium'}`}>
                    {tab.label}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
