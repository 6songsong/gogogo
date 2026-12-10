import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Footprints,
  Hand,
  Package,
  Pill,
  Shield,
  Shirt,
  type LucideIcon,
} from 'lucide-react';
import { gearList } from '../content/gear';
import type { GearCategory } from '../content/types';
import { gearCategoryLabels } from '../lib/labels';

const categoryIcons: Record<GearCategory, LucideIcon> = {
  shoes: Footprints,
  gloves: Hand,
  protection: Shield,
  apparel: Shirt,
  supplement: Pill,
  accessory: Package,
};

const categories = Object.keys(gearCategoryLabels) as GearCategory[];

type Filter = 'all' | GearCategory;

export default function Gear() {
  const [filter, setFilter] = useState<Filter>('all');

  const items = filter === 'all' ? gearList : gearList.filter((item) => item.category === filter);

  return (
    <>
      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-black">健身装备</h1>
          <p className="mt-1 text-xs text-muted">该买什么 · 怎么挑 · 花多少钱</p>
        </div>
        <span className="text-[11px] text-dim">{gearList.length} 件装备</span>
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
            {gearCategoryLabels[category]}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2.5">
        {items.map((item) => {
          const Icon = categoryIcons[item.category];

          return (
            <Link
              key={item.id}
              to={`/gear/${item.id}`}
              className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors active:bg-surface2"
            >
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface2">
                <Icon className="h-5 w-5 text-primary" strokeWidth={1.8} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold">{item.name}</p>
                <p className="mt-1 truncate text-[11px] text-dim">
                  {gearCategoryLabels[item.category]} · {item.priceRange}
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
