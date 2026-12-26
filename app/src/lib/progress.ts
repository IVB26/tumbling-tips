import type { FigKey } from '../data/skills';

/**
 * "My Tumble Progress in Videos": the list of skills being filmed. Everything here stays on the phone.
 * Only file NAMES are stored, never full paths: iPhones move the app's folder when the app updates.
 */
export const STAGES = ['Learning', 'With help', 'On my own', 'Nailed it'] as const;
export type Clip = { id: string; file: string; thumb: string | null; at: string; stage: number; note: string };
export type ProgSkill = { id: string; title: string; fig: FigKey; clips: Clip[] };
export type ProgState = { agreedAt: string | null; skills: ProgSkill[] };
/** The skill a new video belongs to: one already started (skillId), or a new one. */
export type Target = { skillId: string | null; title: string; fig: FigKey };

export const EMPTY: ProgState = { agreedAt: null, skills: [] };
export const MAX_SECONDS = 30;
export const NOTE_MAX = 140;
export const TITLE_MAX = 40;

const isClip = (c: any): c is Clip => !!c && typeof c.id === 'string' && typeof c.file === 'string' && !Number.isNaN(Date.parse(c.at));
const tidy = (c: Clip): Clip => ({ ...c, thumb: typeof c.thumb === 'string' ? c.thumb : null, note: typeof c.note === 'string' ? c.note : '', stage: STAGES[c.stage] ? c.stage : 0 });
/** Reads what was saved. Anything damaged is skipped so one bad entry cannot stop the screen from opening. */
export function parseState(raw: string | null): ProgState {
  if (!raw) return EMPTY;
  let d: any;
  try { d = JSON.parse(raw); } catch { return EMPTY; }
  const skills = (Array.isArray(d?.skills) ? d.skills : [])
    .map((s: any) => ({ ...s, clips: (Array.isArray(s?.clips) ? s.clips : []).filter(isClip).map(tidy) }))
    .filter((s: any) => typeof s.id === 'string' && typeof s.title === 'string' && s.clips.length);
  return { agreedAt: typeof d?.agreedAt === 'string' ? d.agreedAt : null, skills };
}

export const findByTitle = (s: ProgState, title: string) => s.skills.find(k => k.title.toLowerCase() === title.trim().toLowerCase());
const byDate = (a: Clip, b: Clip) => Date.parse(a.at) - Date.parse(b.at);

/** Adds a video, keeping the oldest first. A new skill goes to the top of the list. */
export function addClip(s: ProgState, t: Target, clip: Clip): { state: ProgState; skillId: string } {
  const old = s.skills.find(k => k.id === t.skillId) ?? findByTitle(s, t.title);
  if (old) return { skillId: old.id, state: { ...s, skills: s.skills.map(k => (k === old ? { ...k, clips: [...k.clips, clip].sort(byDate) } : k)) } };
  const made: ProgSkill = { id: 'v' + clip.id, title: t.title.trim(), fig: t.fig, clips: [clip] };
  return { skillId: made.id, state: { ...s, skills: [made, ...s.skills] } };
}
/** Deletes one video. A skill with no videos left is removed. */
export const removeClip = (s: ProgState, clipId: string): ProgState => ({
  ...s, skills: s.skills.map(k => ({ ...k, clips: k.clips.filter(c => c.id !== clipId) })).filter(k => k.clips.length),
});
export const allClips = (s: ProgState) => s.skills.flatMap(k => k.clips);

const midnight = (iso: string) => { const d = new Date(iso); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
export const daysBetween = (a: string, b: string) => Math.round(Math.abs(midnight(b) - midnight(a)) / 864e5);
const n = (q: number, w: string) => `${q} ${w}${q === 1 ? '' : 's'}`;
/** "5 days", "1 week", "13 weeks". Nothing is rounded up. */
export const span = (days: number) => (days < 7 ? n(days, 'day') : n(Math.floor(days / 7), 'week'));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "6 Dec", with the year added when it is not this year. */
export const shortDay = (iso: string, now = new Date()) => {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() === now.getFullYear() ? '' : ' ' + d.getFullYear()}`;
};
export function metaLine(k: ProgSkill, now = new Date()): string {
  const c = k.clips, days = daysBetween(c[0].at, c[c.length - 1].at);
  if (c.length === 1) return 'Started ' + shortDay(c[0].at, now);
  return days ? `${c.length} videos over ${span(days)}` : `${c.length} videos on ${shortDay(c[0].at, now)}`;
}
/** "Day one", "Day 4", "Week 13": how far into the skill a video was filmed. */
export function whenLabel(k: ProgSkill, c: Clip): string {
  const d = daysBetween(k.clips[0].at, c.at);
  return d === 0 ? 'Day one' : d < 7 ? `Day ${d + 1}` : `Week ${Math.floor(d / 7)}`;
}
export const apart = (a: Clip, b: Clip) => { const d = daysBetween(a.at, b.at); return d ? `${span(d)} apart` : 'Same day'; };

/** Moves a date back or forward for videos filmed earlier. Never goes into the future. */
export function shiftDate(iso: string, by: 'day' | 'week' | 'month', dir: 1 | -1, now = new Date()): string {
  const d = new Date(iso);
  if (by === 'month') { const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + dir); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
  else d.setDate(d.getDate() + dir * (by === 'week' ? 7 : 1));
  return (d > now ? now : d).toISOString();
}
/** Keeps a video's file type when it is stored. Unknown types are treated as mp4. */
export const extOf = (uri: string) => /\.(mp4|mov|m4v|webm|3gp|mkv)(?:[?#]|$)/i.exec(uri)?.[1].toLowerCase() ?? 'mp4';

/** Slider position (0 to 1) to a time in each video. Both videos share one clock, the longer one's. */
export const seekTimes = (f: number, a: number, b: number): [number, number] => {
  const t = Math.min(1, Math.max(0, f)) * Math.max(a, b);
  return [Math.min(t, a), Math.min(t, b)];
};
