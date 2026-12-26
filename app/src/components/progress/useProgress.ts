import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EMPTY, addClip, allClips, parseState, removeClip, type Clip, type ProgState, type Target } from '../../lib/progress';
import { discard, keepVideo, removeFiles } from './files';

const KEY = 'tt-progress-v1';
export type NewClip = { uri: string; ms: number; at: string; stage: number; note: string };

/** The saved skills and videos. Every change is written to the phone before the screen shows it. */
export function useProgress() {
  const [state, setState] = useState<ProgState>(EMPTY);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const now = useRef(state);
  // If reading fails, saving stays off: writing over a list we could not read would lose every video in it.
  const load = useCallback(() => {
    AsyncStorage.getItem(KEY).then(r => { now.current = parseState(r); setState(now.current); setStatus('ready'); }).catch(() => setStatus('error'));
  }, []);
  useEffect(load, [load]);
  const commit = useCallback(async (next: ProgState) => { await AsyncStorage.setItem(KEY, JSON.stringify(next)); now.current = next; setState(next); }, []);

  const agree = useCallback(() => commit({ ...now.current, agreedAt: new Date().toISOString() }), [commit]);
  const save = useCallback(async (t: Target, c: NewClip) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const kept = await keepVideo(c.uri, id, c.ms / 2);
    const { state: next, skillId } = addClip(now.current, t, { id, ...kept, at: c.at, stage: c.stage, note: c.note.trim() });
    try { await commit(next); } catch (e) { removeFiles(kept); throw e; }
    discard(c.uri);
    return skillId;
  }, [commit]);
  const remove = useCallback(async (c: Clip) => { await commit(removeClip(now.current, c.id)); removeFiles(c); }, [commit]);
  const removeAll = useCallback(async () => { const old = allClips(now.current); await commit({ ...now.current, skills: [] }); old.forEach(removeFiles); }, [commit]);
  return useMemo(() => ({ state, status, retry: load, agree, save, remove, removeAll }), [state, status, load, agree, save, remove, removeAll]);
}
export type Progress = ReturnType<typeof useProgress>;
