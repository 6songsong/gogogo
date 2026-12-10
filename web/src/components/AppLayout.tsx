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
    <div className="min-h-screen bg-bg text-ink">
      <div className="mx-auto w-full max-w-app px-5 pb-32 pt-[calc(var(--safe-top)+1.75rem)]">
        {offline ? (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-[11px] leading-5 text-danger">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            网络已断开，请检查网络连接；恢复后会自动继续。
          </div>
        ) : null}
        <Outlet />
      </div>

      <nav className="fixed inset-x-0 bottom-0 border-t border-line bg-[rgba(10,11,13,0.92)] backdrop-blur">
        <div className="mx-auto flex w-full max-w-app items-center justify-around px-2 pb-[calc(var(--safe-bottom)+6px)] pt-2">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `flex w-14 flex-col items-center gap-1 rounded-lg py-1 transition-colors ${
                  isActive ? 'text-primary' : 'text-dim'
                }`
              }
            >
              <tab.icon className="h-5 w-5" strokeWidth={1.8} />
              <span className="text-[10px]">{tab.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
