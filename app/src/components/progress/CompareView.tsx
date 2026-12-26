import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';
import { fonts } from '../../theme';
import { apart, seekTimes, shortDay, type ProgSkill } from '../../lib/progress';
import { copyToPhotos, uriFor } from './files';
import { Back, Icon, PlayIcon, Title } from './ui';

// Silent, because two soundtracks at once is just noise. Exact seeking keeps the two in step.
const setup = (p: VideoPlayer) => { p.loop = false; p.muted = true; p.audioMixingMode = 'mixWithOthers'; p.seekTolerance = { toleranceBefore: 0, toleranceAfter: 0 }; };

/** "Then and now": two videos side by side, played together. Always on a dark screen, in light and dark mode. */
export default function CompareView({ skill, onBack, say, onCopyError }: { skill: ProgSkill; onBack: () => void; say: (t: string) => void; onCopyError: (r: 'denied' | 'failed') => void }) {
  const insets = useSafeAreaInsets();
  const last = skill.clips.length - 1;
  const [pick, setPick] = useState<[number, number]>([0, last]);
  const A = skill.clips[pick[0]], B = skill.clips[pick[1]];
  const a = useVideoPlayer(uriFor(A.file), setup), b = useVideoPlayer(uriFor(B.file), setup);
  const [playing, setPlaying] = useState(false), [slow, setSlow] = useState(false), [at, setAt] = useState(0), [busy, setBusy] = useState(false);
  const width = useRef(1);

  useEffect(() => { a.playbackRate = b.playbackRate = slow ? 0.5 : 1; }, [a, b, slow]);
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      const open = (p: VideoPlayer) => p.status !== 'error' && (p.duration <= 0 || p.currentTime < p.duration - 0.08);
      setAt(Math.min(1, Math.max(a.currentTime, b.currentTime) / Math.max(a.duration, b.duration, 0.1)));
      if (!open(a) && !open(b)) { a.pause(); b.pause(); setPlaying(false); setAt(1); }
    }, 80);
    return () => clearInterval(t);
  }, [a, b, playing]);

  const seek = (f: number) => {
    const g = Math.min(1, Math.max(0, f)), [x, y] = seekTimes(g, a.duration || 0, b.duration || 0);
    a.pause(); b.pause(); setPlaying(false); a.currentTime = x; b.currentTime = y; setAt(g);
  };
  const toggle = () => {
    if (playing) { a.pause(); b.pause(); setPlaying(false); return; }
    if (at >= 0.98) seek(0);
    a.play(); b.play(); setPlaying(true);
  };
  const next = (side: 0 | 1) => { a.pause(); b.pause(); setPlaying(false); setAt(0); setPick(p => (side ? [p[0], (p[1] + 1) % (last + 1)] : [(p[0] + 1) % (last + 1), p[1]])); };
  // A new video on one side starts at the beginning, so the other side goes back too.
  useEffect(() => { a.currentTime = 0; b.currentTime = 0; }, [a, b]);
  const drag = (e: GestureResponderEvent) => seek(e.nativeEvent.locationX / width.current);
  const copy = async () => {
    setBusy(true);
    try { const r = await copyToPhotos([...new Set([A.file, B.file])]); if (r === 'denied') onCopyError('denied'); else say('Copied to Photos'); } catch { onCopyError('failed'); }
    setBusy(false);
  };

  const side = (i: 0 | 1, player: VideoPlayer, label: string) => {
    const c = i ? B : A;
    return (
      <View style={{ flex: 1, gap: 10 }}>
        <View style={[s.vid, i ? { borderTopRightRadius: 24, borderBottomRightRadius: 24 } : { borderTopLeftRadius: 24, borderBottomLeftRadius: 24 }]}>
          <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls={false} surfaceType="textureView" playsInline />
          <Text style={s.label}>{label}</Text>
        </View>
        <Pressable onPress={() => next(i)} accessibilityRole="button" accessibilityLabel={`${label}: ${shortDay(c.at)}. Change video`} style={s.date}>
          <Text style={s.ink}>{shortDay(c.at)}</Text><Icon name="down" color="#FFE8F0" size={16} weight={2.4} />
        </Pressable>
      </View>
    );
  };
  return (
    <ScrollView style={{ backgroundColor: '#1E0A14' }} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 14, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 18, gap: 12 }}>
      <Back label={skill.title} onPress={onBack} color="#FFC2D9" />
      <Title size={32} color="#fff">{apart(A, B)}</Title>
      <View style={{ flexDirection: 'row', gap: 6 }}>{side(0, a, 'Then')}{side(1, b, 'Now')}</View>
      <View accessible accessibilityRole="adjustable" accessibilityLabel="Move through both videos" accessibilityValue={{ min: 0, max: 100, now: Math.round(at * 100) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={e => seek(at + (e.nativeEvent.actionName === 'increment' ? 0.1 : -0.1))}
        onLayout={e => { width.current = e.nativeEvent.layout.width || 1; }} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false} onResponderGrant={drag} onResponderMove={drag} style={s.slider}>
        <View pointerEvents="none" style={s.track}><View style={[s.fill, { width: `${at * 100}%` }]} /></View>
        <View pointerEvents="none" style={[s.knob, { left: `${at * 100}%` }]} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable onPress={() => setSlow(!slow)} accessibilityRole="button" accessibilityState={{ selected: slow }} style={[s.pill, slow && { backgroundColor: '#FFC2D9', borderColor: '#FFC2D9' }]}><Text style={[s.ink, slow && { color: '#3A0A20' }]}>Slow motion</Text></Pressable>
        <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={playing ? 'Pause both' : 'Play both'} style={s.play}><PlayIcon playing={playing} size={34} /></Pressable>
        <Pressable onPress={copy} disabled={busy} accessibilityRole="button" accessibilityLabel="Copy both to Photos" style={s.pill}><Text style={s.ink}>{busy ? 'Copying…' : 'Copy both'}</Text></Pressable>
      </View>
    </ScrollView>
  );
}
const s = StyleSheet.create({
  vid: { height: 400, backgroundColor: '#2A0614', overflow: 'hidden', borderRadius: 6 },
  label: { position: 'absolute', top: 14, left: 16, fontFamily: fonts.display, fontSize: 24, color: '#fff', textShadowColor: 'rgba(0,0,0,.6)', textShadowRadius: 6 },
  date: { minHeight: 46, borderRadius: 14, borderWidth: 1.5, borderColor: '#6B2E49', backgroundColor: '#2A0F1D', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  ink: { color: '#FFE8F0', fontFamily: fonts.bodyBold, fontSize: 15 },
  slider: { height: 44, justifyContent: 'center', marginHorizontal: 10 },
  track: { height: 8, borderRadius: 4, backgroundColor: '#5C2A40', overflow: 'hidden' },
  fill: { height: 8, backgroundColor: '#FF4F8E' },
  knob: { position: 'absolute', width: 22, height: 22, borderRadius: 11, marginLeft: -11, backgroundColor: '#fff' },
  pill: { flex: 1, minHeight: 48, borderRadius: 999, borderWidth: 1.5, borderColor: '#6B2E49', alignItems: 'center', justifyContent: 'center' },
  play: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#E6246E', alignItems: 'center', justifyContent: 'center' },
});
