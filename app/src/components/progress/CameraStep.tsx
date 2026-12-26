import React, { useEffect, useRef, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { fonts } from '../../theme';
import { MAX_SECONDS } from '../../lib/progress';
import { discard, uriFor } from './files';
import { Btn, Icon, Title } from './ui';

export type Draft = { uri: string; ms: number; chosen: boolean };
type Props = { title: string; ghost: string | null; onClose: () => void; onDone: (d: Draft) => void; say: (t: string) => void };

/** Films one skill (up to 30 seconds), or lets the parent choose a video they already have. */
export default function CameraStep({ title, ghost, onClose, onDone, say }: Props) {
  const insets = useSafeAreaInsets();
  const [cam, askCam] = useCameraPermissions(), [mic, askMic] = useMicrophonePermissions();
  const ref = useRef<CameraView>(null), alive = useRef(true), started = useRef(0);
  // iPhones say "ready" once, not again after flipping, so this is never set back to false
  const [ready, setReady] = useState(false), [front, setFront] = useState(false), [showGhost, setShowGhost] = useState(true);
  const [delay, setDelay] = useState(3), [wait, setWait] = useState(0), [rec, setRec] = useState(false), [sec, setSec] = useState(0);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const film = async () => {
    setRec(true); setSec(0); started.current = Date.now();
    try {
      const v = await ref.current?.recordAsync({ maxDuration: MAX_SECONDS });
      if (!v?.uri) throw new Error('nothing recorded');
      if (!alive.current) { discard(v.uri); return; }   // the camera was closed while filming
      onDone({ uri: v.uri, ms: Date.now() - started.current, chosen: false });
    } catch { if (alive.current) { setRec(false); say('That didn’t record. Please try again.'); } }
  };
  // Countdown before filming, then the time filmed so far
  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => { if (wait === 1) { setWait(0); film(); } else setWait(wait - 1); }, 1000);
    return () => clearTimeout(t);
  }, [wait]);
  useEffect(() => {
    if (!rec) return;
    const t = setInterval(() => setSec(Math.min(MAX_SECONDS, Math.floor((Date.now() - started.current) / 1000))), 250);
    return () => clearInterval(t);
  }, [rec]);

  const press = () => { if (rec) ref.current?.stopRecording(); else if (wait) setWait(0); else if (delay) setWait(delay); else film(); };
  const choose = async () => {
    try {
      const r = await launchImageLibraryAsync({ mediaTypes: ['videos'], allowsMultipleSelection: false });
      const v = r.assets?.[0];
      if (v && alive.current) onDone({ uri: v.uri, ms: v.duration ?? 0, chosen: true });
    } catch { say('That video couldn’t be opened.'); }
  };
  const allow = async () => {
    const r = cam && !cam.canAskAgain ? null : await askCam();
    if (!r) { Linking.openSettings().catch(() => {}); return; }
    if (r.granted) await askMic();   // saying no to sound is fine: the video is filmed silently
  };

  const close = <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close camera" style={s.round}><Icon name="close" color="#fff" size={20} weight={2.6} /></Pressable>;
  if (!cam) return <View style={s.fill} />;
  if (!cam.granted) return (
    <View style={[s.fill, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 24, paddingHorizontal: 20 }]}>
      {close}
      <View style={{ flex: 1, justifyContent: 'center', gap: 14 }}>
        <Title color="#fff">Let’s film your {title.toLowerCase()}</Title>
        <Text style={s.text}>The app needs your camera to film, and your microphone for sound. Your videos stay on this phone.</Text>
        <Btn label={cam.canAskAgain ? 'Continue' : 'Open phone settings'} onPress={allow} />
        <Btn label="Choose a video instead" kind="soft" onPress={choose} />
      </View>
    </View>
  );
  const busy = rec || wait > 0;
  const hint = wait ? `Get ready… ${wait}` : rec ? 'Filming. Tap the button to stop.' : ghost && showGhost ? 'Line up with your first video so they match' : 'Prop the phone up side-on, with your whole body in the picture';
  return (
    <View style={s.fill}>
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <CameraView ref={ref} style={StyleSheet.absoluteFill} mode="video" facing={front ? 'front' : 'back'} mute={!mic?.granted} videoQuality="1080p" onCameraReady={() => setReady(true)}
          onMountError={() => say('The camera couldn’t start.')} />
        {ghost && showGhost && !rec ? <Image source={{ uri: uriFor(ghost) }} resizeMode="cover" style={[StyleSheet.absoluteFill, { opacity: 0.35 }]} /> : null}
        <View style={[s.top, { top: insets.top + 10 }]}>{close}<Text style={s.name} numberOfLines={1}>{title}</Text><Text style={s.clock}>{rec ? `0:${String(sec).padStart(2, '0')}` : ''}</Text></View>
        <Text accessibilityLiveRegion="polite" style={[s.hint, wait > 0 && { fontSize: 26, fontFamily: fonts.display }]}>{hint}</Text>
      </View>
      <View style={{ padding: 16, paddingBottom: insets.bottom + 16, gap: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, opacity: busy ? 0.4 : 1 }}>
          {ghost ? <Pressable disabled={busy} onPress={() => setShowGhost(!showGhost)} accessibilityRole="button" accessibilityState={{ selected: showGhost }} style={[s.pill, showGhost && { backgroundColor: '#FFC2D9', borderColor: '#FFC2D9' }]}><Text style={[s.pillText, showGhost && { color: '#3A0A20' }]}>Show first video</Text></Pressable> : null}
          <Pressable disabled={busy} onPress={() => setDelay(delay === 3 ? 10 : delay === 10 ? 0 : 3)} accessibilityRole="button" style={s.pill}><Text style={s.pillText}>{delay ? `${delay} second timer` : 'Timer off'}</Text></Pressable>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable disabled={busy} onPress={choose} accessibilityRole="button" style={[s.side, { opacity: busy ? 0.4 : 1 }]}><Icon name="choose" color="#fff" size={26} /><Text style={s.sideText}>Choose a video</Text></Pressable>
          <Pressable onPress={press} disabled={!ready} accessibilityRole="button" accessibilityLabel={busy ? 'Stop' : 'Start filming'} style={[s.rec, { opacity: ready ? 1 : 0.4 }]}><View style={busy ? s.stop : s.dot} /></Pressable>
          <Pressable disabled={busy} onPress={() => setFront(!front)} accessibilityRole="button" style={[s.side, { opacity: busy ? 0.4 : 1 }]}><Icon name="flip" color="#fff" size={26} /><Text style={s.sideText}>Flip camera</Text></Pressable>
        </View>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#1E0A14' },
  text: { color: '#FFE3EE', fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  top: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(30,10,20,.6)', alignItems: 'center', justifyContent: 'center' },
  name: { color: '#fff', fontFamily: fonts.display, fontSize: 20, flexShrink: 1, textShadowColor: 'rgba(0,0,0,.6)', textShadowRadius: 6 },
  clock: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 16, minWidth: 44, textAlign: 'right', textShadowColor: 'rgba(0,0,0,.6)', textShadowRadius: 6 },
  hint: { position: 'absolute', left: 20, right: 20, bottom: 18, color: '#fff', fontFamily: fonts.bodyBold, fontSize: 16, textAlign: 'center', textShadowColor: 'rgba(0,0,0,.8)', textShadowRadius: 8 },
  pill: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1.5, borderColor: '#8A5A6E', justifyContent: 'center' },
  pillText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 14 },
  side: { flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 4 },
  sideText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 13 },
  rec: { width: 84, height: 84, borderRadius: 42, borderWidth: 5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  dot: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#FF4F8E' },
  stop: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#FF4F8E' },
});
