import { Link } from 'react-router-dom';
import { ChevronRight, Clock3 } from 'lucide-react';
import type { PlanContent, PlanDay } from '../api/plans';
import { dayTypeLabels, weekdayLabels } from '../lib/labels';

type Props = {
  content: PlanContent;
  weekIndex: number;
  onWeekChange: (index: number) => void;
  dayHref?: (day: PlanDay, weekIndex: number) => string;
};

export default function PlanWeekPanel({ content, weekIndex, onWeekChange, dayHref }: Props) {
  const week = content.weeks.find((item) => item.weekIndex === weekIndex) ?? content.weeks[0];

  if (!week) {
    return null;
  }

  return (
    <div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {content.weeks.map((item) => (
          <button
            key={item.weekIndex}
            type="button"
            onClick={() => onWeekChange(item.weekIndex)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs transition-colors ${
              item.weekIndex === week.weekIndex
                ? 'border-primary bg-primary/15 font-semibold text-primary'
                : 'border-line text-muted active:bg-surface2'
            }`}
          >
            第 {item.weekIndex} 周
          </button>
        ))}
      </div>

      <p className="mt-3 text-xs leading-5 text-muted">
        本周重点：<span className="text-ink">{week.focus}</span>
      </p>

      <div className="mt-3 space-y-2">
        {week.days.map((day) => {
          const isTrain = day.type === 'train';
          const href = isTrain && dayHref ? dayHref(day, week.weekIndex) : null;
          const inner = (
            <>
              <div className="flex items-center gap-3">
                <span
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[11px] font-semibold ${
                    isTrain ? 'bg-primary/15 text-primary' : 'bg-surface2 text-dim'
                  }`}
                >
                  {weekdayLabels[day.dayIndex - 1] ?? `D${day.dayIndex}`}
                </span>
                <div className="min-w-0">
                  <p className={`truncate text-sm font-semibold ${isTrain ? 'text-ink' : 'text-muted'}`}>
                    {day.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-dim">
                    {dayTypeLabels[day.type] ?? day.type}
                    {isTrain
                      ? ` · ${day.exercises.length} 个动作 · 约 ${day.durationMin} 分钟`
                      : day.type === 'active_recovery'
                        ? ' · 约 20 分钟'
                        : ''}
                  </p>
                </div>
              </div>
              {isTrain ? (
                <div className="flex items-center gap-1 text-[11px] text-primary">
                  {href ? '开始' : '查看'}
                  <ChevronRight className="h-3.5 w-3.5" />
                </div>
              ) : (
                <Clock3 className="h-4 w-4 shrink-0 text-dim" />
              )}
            </>
          );

          const className = `flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${
            isTrain ? 'border-line bg-surface active:bg-surface2' : 'border-line/60 bg-surface/40'
          }`;

          return href ? (
            <Link key={day.dayIndex} to={href} className={className}>
              {inner}
            </Link>
          ) : (
            <div key={day.dayIndex} className={className}>
              {inner}
            </div>
          );
        })}
      </div>
    </div>
  );
}
