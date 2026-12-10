import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Lock, Trophy } from 'lucide-react';
import { rugbySections } from '../content/rugby';
import type { RugbyCategory } from '../content/types';
import { rugbyCategoryLabels } from '../lib/labels';

const categories = Object.keys(rugbyCategoryLabels) as RugbyCategory[];

type Filter = 'all' | RugbyCategory;

export default function Rugby() {
  const [filter, setFilter] = useState<Filter>('all');
  const [openId, setOpenId] = useState<string | null>(rugbySections[0]?.id ?? null);

  const items =
    filter === 'all' ? rugbySections : rugbySections.filter((item) => item.category === filter);

  return (
    <>
      <header className="rounded-2xl border border-accent/25 bg-[radial-gradient(120%_120%_at_100%_0%,rgba(255,107,44,0.16),rgba(20,22,26,0.9))] p-5">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-accent" />
          <span className="text-[11px] uppercase tracking-[0.25em] text-accent">Rugby</span>
        </div>
        <h1 className="mt-2 text-2xl font-black">橄榄球入门</h1>
        <p className="mt-2 text-xs leading-5 text-muted">
          分清英式与美式，看懂得分和对抗，第一次看球也能跟上节奏。
        </p>
      </header>

      <div className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
            filter === 'all'
              ? 'border-accent/60 bg-accent/15 font-semibold text-accent'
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
                ? 'border-accent/60 bg-accent/15 font-semibold text-accent'
                : 'border-line bg-surface text-muted'
            }`}
          >
            {rugbyCategoryLabels[category]}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2.5">
        {items.map((section) => {
          const expanded = openId === section.id;

          return (
            <div
              key={section.id}
              className="overflow-hidden rounded-2xl border border-line bg-surface"
            >
              <button
                type="button"
                onClick={() => setOpenId(expanded ? null : section.id)}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
              >
                <span className="shrink-0 rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 text-[10px] text-accent">
                  {rugbyCategoryLabels[section.category]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold leading-5">{section.title}</span>
                  <span className="mt-1 block text-[11px] leading-5 text-dim">
                    {section.summary}
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-dim transition-transform ${
                    expanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {expanded ? (
                <div className="border-t border-line px-4 pb-4 pt-3.5">
                  <div className="space-y-4">
                    {section.blocks.map((block) => (
                      <div key={block.heading}>
                        <p className="text-[13px] font-semibold text-ink/90">{block.heading}</p>
                        <p className="mt-1.5 text-[12px] leading-6 text-muted">{block.text}</p>
                        {block.bullets?.length ? (
                          <ul className="mt-2 space-y-1.5">
                            {block.bullets.map((bullet) => (
                              <li key={bullet} className="flex items-start gap-2">
                                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                                <span className="text-[12px] leading-5 text-muted">{bullet}</span>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <section className="mt-6 rounded-2xl border border-accent/25 bg-accent/[0.07] p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">橄榄球会员小群</p>
            <p className="mt-1 text-[11px] leading-5 text-muted">
              登录后凭邀请码进群，和同好聊比赛、约球、交流装备。
            </p>
          </div>
          <Lock className="h-5 w-5 shrink-0 text-accent" />
        </div>
        <Link
          to="/chat"
          className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-[11px] font-bold text-[#1a1206] active:opacity-85"
        >
          进入会员群聊
        </Link>
      </section>
    </>
  );
}
