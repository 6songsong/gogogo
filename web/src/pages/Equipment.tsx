import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Cable,
  ChevronRight,
  Dumbbell,
  HeartPulse,
  PersonStanding,
  Settings2,
  type LucideIcon,
} from 'lucide-react';
import { equipmentList } from '../content/equipment';
import type { EquipmentCategory } from '../content/types';
import { difficultyLabels, equipmentCategoryLabels } from '../lib/labels';

const categoryIcons: Record<EquipmentCategory, LucideIcon> = {
  free_weight: Dumbbell,
  machine: Settings2,
  cable: Cable,
  bodyweight: PersonStanding,
  cardio: HeartPulse,
};

const categories = Object.keys(equipmentCategoryLabels) as EquipmentCategory[];

type Filter = 'all' | EquipmentCategory;

export default function Equipment() {
  const [filter, setFilter] = useState<Filter>('all');

  const items =
    filter === 'all' ? equipmentList : equipmentList.filter((item) => item.category === filter);

  return (
    <>
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-black">器械教学</h1>
          <p className="mt-1 text-xs text-muted">分步使用说明 · 常见错误 · 安全提示</p>
        </div>
        <span className="text-[11px] text-dim">{equipmentList.length} 个器械</span>
      </header>

      <div className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
            filter === 'all'
              ? 'border-primary/50 bg-primary/15 font-semibold text-primary'
              : 'border-line bg-surface text-muted'
          }`}
        >
          全部
        </button>
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setFilter(category)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
              filter === category
                ? 'border-primary/50 bg-primary/15 font-semibold text-primary'
                : 'border-line bg-surface text-muted'
            }`}
          >
            {equipmentCategoryLabels[category]}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2.5">
        {items.map((item) => {
          const Icon = categoryIcons[item.category];

          return (
            <Link
              key={item.id}
              to={`/equipment/${item.id}`}
              className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors active:bg-surface2"
            >
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface2">
                <Icon className="h-5 w-5 text-primary" strokeWidth={1.8} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[15px] font-semibold">{item.name}</p>
                  <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[10px] text-dim">
                    {difficultyLabels[item.difficulty]}
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] text-dim">
                  {equipmentCategoryLabels[item.category]} · {item.targetMuscles.join(' / ')}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-dim" />
            </Link>
          );
        })}
      </div>
    </>
  );
}
