import assert from 'node:assert/strict';
import { EMPTY, addClip, allClips, apart, extOf, metaLine, parseState, removeClip, seekTimes, shiftDate, shortDay, span, whenLabel, type Clip } from './progress.ts';

const now = new Date(2026, 11, 26, 12);
const clip = (id: string, y: number, m: number, d: number): Clip => ({ id, file: id + '.mp4', thumb: null, at: new Date(y, m - 1, d, 12).toISOString(), stage: 0, note: '' });
const cart = { skillId: null, title: 'Cartwheel', fig: 'cartwheel' as const };

// Starting a skill, then adding to it
const one = addClip(EMPTY, cart, clip('a', 2026, 9, 6));
assert.equal(one.state.skills.length, 1); assert.equal(EMPTY.skills.length, 0, 'the old list is not changed');
const two = addClip(one.state, { ...cart, skillId: one.skillId }, clip('b', 2026, 12, 6));
assert.equal(two.skillId, one.skillId); assert.equal(two.state.skills[0].clips.length, 2);
// Typing the name of a skill already started adds to it instead of making a second one
assert.equal(addClip(two.state, { ...cart, title: ' cartwheel ' }, clip('c', 2026, 12, 7)).state.skills.length, 1);
// An older video chosen later still sorts into the right place
const old = addClip(two.state, cart, clip('z', 2026, 8, 1)).state.skills[0];
assert.deepEqual(old.clips.map(c => c.id), ['z', 'a', 'b']);
// A new skill goes first
assert.equal(addClip(two.state, { ...cart, title: 'Bridge' }, clip('d', 2026, 12, 8)).state.skills[0].title, 'Bridge');

// Words on screen
const k = two.state.skills[0];
assert.equal(metaLine(k, now), '2 videos over 13 weeks'); assert.equal(metaLine(one.state.skills[0], now), 'Started 6 Sep');
assert.equal(whenLabel(k, k.clips[0]), 'Day one'); assert.equal(whenLabel(k, k.clips[1]), 'Week 13');
assert.equal(whenLabel(k, clip('x', 2026, 9, 9)), 'Day 4');
assert.equal(apart(k.clips[0], k.clips[1]), '13 weeks apart'); assert.equal(apart(k.clips[1], k.clips[0]), '13 weeks apart');
assert.equal(apart(k.clips[0], k.clips[0]), 'Same day');
assert.equal(span(1), '1 day'); assert.equal(span(7), '1 week'); assert.equal(span(13), '1 week');
assert.equal(shortDay(clip('y', 2025, 2, 3).at, now), '3 Feb 2025');
// Clocks change in many places between these dates: still whole weeks
assert.equal(apart(clip('p', 2026, 3, 1), clip('q', 2026, 4, 12)), '6 weeks apart');

// Dates for older videos
const d = (iso: string) => { const x = new Date(iso); return [x.getFullYear(), x.getMonth() + 1, x.getDate()]; };
assert.deepEqual(d(shiftDate(clip('m', 2026, 3, 31).at, 'month', -1, now)), [2026, 2, 28], 'no skipping past short months');
assert.deepEqual(d(shiftDate(clip('m', 2026, 1, 15).at, 'month', -1, now)), [2025, 12, 15]);
assert.deepEqual(d(shiftDate(now.toISOString(), 'week', 1, now)), [2026, 12, 26], 'never in the future');

// Deleting
assert.equal(removeClip(two.state, 'a').skills[0].clips.length, 1);
assert.equal(removeClip(one.state, 'a').skills.length, 0, 'a skill with no videos goes');
assert.equal(allClips(two.state).length, 2);

// Saved data
assert.deepEqual(parseState(JSON.stringify({ ...two.state, agreedAt: 'x' })).skills, two.state.skills);
assert.deepEqual(parseState(null), EMPTY); assert.deepEqual(parseState('{oops'), EMPTY); assert.deepEqual(parseState('null'), EMPTY);
assert.equal(parseState(JSON.stringify({ skills: [{ id: 's', title: 'T', clips: [{ id: 1 }, clip('ok', 2026, 1, 1)] }, { id: 'e', title: 'E' }] })).skills[0].clips.length, 1);

// Files and the shared slider
assert.equal(extOf('file:///a/b.MOV'), 'mov'); assert.equal(extOf('blob:abc'), 'mp4');
assert.deepEqual(seekTimes(0.5, 10, 4), [5, 4]); assert.deepEqual(seekTimes(2, 10, 4), [10, 4]);
console.log('tumble progress videos: all tests passed');
