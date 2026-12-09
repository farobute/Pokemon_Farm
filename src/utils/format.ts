import type { PokemonType, QualityTier, WorkCategory } from '@/types';

/** 将毫秒格式化为简洁秒数（如 2500 -> "2.5s"） */
export function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

/** 将毫秒格式化为中文可读时长（如 "1小时 12分 08秒"） */
export function formatDurationChinese(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return `${hours}小时 ${mins}分 ${secs}秒`;
  }
  if (mins > 0) {
    return `${mins}分 ${secs}秒`;
  }
  return `${secs}秒`;
}

export const TIER_LABELS: Readonly<Record<QualityTier, string>> = {
  common: '普通',
  uncommon: '优秀',
  rare: '稀有',
  epic: '史诗',
  legendary: '传说',
};

export const TIER_BADGE_CLASSES: Readonly<Record<QualityTier, string>> = {
  common: 'bg-slate-800 text-slate-300 border-slate-700',
  uncommon: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  rare: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  epic: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  legendary: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
};

export const WORK_CATEGORY_LABELS: Readonly<Record<WorkCategory, string>> = {
  foraging: '林地采集',
  farming: '农田种植',
  woodcutting: '森林伐木',
  mining: '矿脉采掘',
  fishing: '水域垂钓',
  psychic: '超能力共鸣',
  scavenging: '拾荒寻宝',
  commission: '生态委托',
  exploration: '无人区探险',
  crafting: '道具加工',
  cooking: '料理烹饪',
  construction: '农场建造',
};

export const WORK_CATEGORY_ICONS: Readonly<Record<WorkCategory, string>> = {
  foraging: '🌳',
  farming: '🌱',
  woodcutting: '🪓',
  mining: '⛏️',
  fishing: '🎣',
  psychic: '🔮',
  scavenging: '🗝️',
  commission: '🕊️',
  exploration: '🧭',
  crafting: '⚒️',
  cooking: '🍳',
  construction: '🏗️',
};

export const TYPE_LABELS: Readonly<Record<PokemonType, string>> = {
  normal: '一般',
  fire: '火',
  water: '水',
  grass: '草',
  electric: '电',
  ice: '冰',
  fighting: '格斗',
  poison: '毒',
  ground: '地面',
  flying: '飞行',
  psychic: '超能力',
  bug: '虫',
  rock: '岩石',
  ghost: '幽灵',
  dragon: '龙',
  dark: '恶',
  steel: '钢',
  fairy: '妖精',
};

export const TYPE_BADGE_CLASSES: Readonly<Record<PokemonType, string>> = {
  normal: 'bg-stone-500/20 text-stone-200 border-stone-500/30',
  fire: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  water: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  grass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  electric: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  ice: 'bg-cyan-500/20 text-cyan-200 border-cyan-500/30',
  fighting: 'bg-red-600/20 text-red-300 border-red-500/30',
  poison: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/30',
  ground: 'bg-amber-600/20 text-amber-300 border-amber-500/30',
  flying: 'bg-indigo-400/20 text-indigo-200 border-indigo-400/30',
  psychic: 'bg-pink-500/20 text-pink-300 border-pink-500/30',
  bug: 'bg-lime-500/20 text-lime-300 border-lime-500/30',
  rock: 'bg-yellow-700/25 text-amber-200 border-yellow-600/30',
  ghost: 'bg-violet-600/20 text-violet-300 border-violet-500/30',
  dragon: 'bg-indigo-600/25 text-indigo-300 border-indigo-500/40',
  dark: 'bg-neutral-700/40 text-neutral-300 border-neutral-600/40',
  steel: 'bg-slate-400/20 text-slate-200 border-slate-400/30',
  fairy: 'bg-rose-400/20 text-rose-200 border-rose-400/30',
};
