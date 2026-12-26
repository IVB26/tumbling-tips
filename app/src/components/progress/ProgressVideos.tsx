import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { useColors } from '../../ThemeContext';
import { fonts } from '../../theme';
import type { FigKey } from '../../data/skills';
import { STAGES, TITLE_MAX, allClips, findByTitle, metaLine, type ProgSkill, type Target } from '../../lib/progress';
import Figure from '../Figure';
import CameraStep, { type Draft } from './CameraStep';
import CompareView from './CompareView';
import SaveStep from './SaveStep';
import SkillView from './SkillView';
import Still from './Still';
import Terms from './Terms';
import { copyToPhotos, discard } from './files';
import { Back, Body, Btn, Card, Icon, Title } from './ui';
import { useProgress } from './useProgress';

export type Entry = 'videos' | 'terms';
type View_ = { at: 'home' | 'terms' | 'pick' } | { at: 'skill' | 'compare'; id: string } | { at: 'camera'; t: Target } | { at: 'save'; t: Target; draft: Draft };
const PICKS: [string, FigKey, string][] = [
  ['Forward Roll', 'roll', 'Beginner'], ['Cartwheel', 'cartwheel', 'Beginner'], ['Handstand', 'handstand', 'Beginner'],
  ['Bridge', 'bridge', 'Beginner'], ['Round-off', 'cartwheel', 'Intermediate'], ['Back Walkover', 'bridge', 'Intermediate'],
];

/** "My Tumble Progress in Videos", opened from the Library. The terms come first until they are agreed. */
export default function ProgressVideos({ entry, onClose }: { entry: Entry | null; onClose: () => void }) {
  const [back, setBack] = useState<() => void>(() => onClose);
  return (
    <Modal visible={!!entry} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => back()}>
      {entry ? <Inner entry={entry} onClose={onClose} onBackChange={setBack} /> : null}
    </Modal>
  );
}

function Inner({ entry, onClose, onBackChange }: { entry: Entry; onClose: () => void; onBackChange: React.Dispatch<React.SetStateAction<() => void>> }) {
  const c = useColors(), insets = useSafeAreaInsets();
  const p = useProgress(), { state } = p;
  const [view, setView] = useState<View_>({ at: entry === 'terms' ? 'terms' : 'home' });
  const [toast, setToast] = useState(''), [busy, setBusy] = useState(false), [own, setOwn] = useState('');
  const agreed = !!state.agreedAt;
  const skill = 'id' in view ? state.skills.find(k => k.id === view.id) : undefined;

  const say = useCallback((t: string) => setToast(t), []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3000); return () => clearTimeout(t); }, [toast]);

  const afterTarget = (t: Target) => setView(t.skillId ? { at: 'skill', id: t.skillId } : { at: 'pick' });
  const goBack = () => {
    if (!agreed) return onClose();
    switch (view.at) {
      case 'home': return onClose();
      case 'terms': return entry === 'terms' ? onClose() : setView({ at: 'home' });
      case 'compare': return setView({ at: 'skill', id: view.id });
      case 'camera': return afterTarget(view.t);
      case 'save': discard(view.draft.uri); return setView({ at: 'camera', t: view.t });
      default: return setView({ at: 'home' });
    }
  };
  // Android's back button does the same as the back link on the screen
  useEffect(() => { onBackChange(() => goBack); });

  const copyProblem = (r: 'denied' | 'failed') => {
    if (r === 'denied') Alert.alert('Photos is switched off', 'To keep copies, allow this app to add to your Photos in your phone’s settings.', [{ text: 'Not now', style: 'cancel' }, { text: 'Open settings', onPress: () => { Linking.openSettings().catch(() => {}); } }]);
    else Alert.alert('That didn’t copy', 'Check your phone has free space, then try again. Your videos are still here.');
  };
  const copy = async (files: string[]) => {
    setBusy(true);
    try { if (await copyToPhotos(files) === 'denied') copyProblem('denied'); else say('Copied to Photos'); } catch { copyProblem('failed'); }
    setBusy(false);
  };
  const tryTo = async (job: () => Promise<unknown>, done: string) => { setBusy(true); try { await job(); if (done) say(done); } catch { Alert.alert('That didn’t save', 'Nothing was changed. Please try again.'); } setBusy(false); };
  const start = (title: string, fig: FigKey) => {
    const old = findByTitle(state, title);
    setOwn('');
    setView(old ? { at: 'skill', id: old.id } : { at: 'camera', t: { skillId: null, title: title.trim(), fig } });
  };
  const openCard = (k: ProgSkill) => setView({ at: 'skill', id: k.id });

  const page = (children: React.ReactNode, footer?: React.ReactNode) => (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView key={view.at} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ padding: 18, paddingTop: insets.top + 10, paddingBottom: footer ? 18 : insets.bottom + 24, gap: 14 }}>{children}</ScrollView>
      {footer ? <View style={{ flexDirection: 'row', gap: 10, padding: 12, paddingHorizontal: 18, paddingBottom: insets.bottom + 12, backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.line }}>{footer}</View> : null}
    </View>
  );

  const screen = () => {
    if (p.status === 'loading') return <View style={{ flex: 1, backgroundColor: c.bg, justifyContent: 'center' }}><ActivityIndicator color={c.pink} /></View>;
    if (p.status === 'error') return page(<><Back label="Library" onPress={onClose} /><Title>Your videos couldn’t be opened</Title><Body>They are still on this phone. Please try again.</Body><Btn label="Try again" onPress={p.retry} /></>);
    if (!agreed || view.at === 'terms') return page(
      <Terms agreed={agreed} count={allClips(state).length} busy={busy} backLabel={agreed && entry === 'videos' ? 'My videos' : 'Library'} onBack={goBack}
        onAgree={() => tryTo(async () => { await p.agree(); setView({ at: 'home' }); }, '')} onCopyAll={() => copy(allClips(state).map(v => v.file))} onDeleteAll={() => tryTo(p.removeAll, 'All videos deleted')} />);
    if (view.at === 'camera') {
      const t = view.t;
      return <CameraStep title={t.title} ghost={state.skills.find(k => k.id === t.skillId)?.clips[0].thumb ?? null} onClose={goBack} say={say} onDone={draft => setView({ at: 'save', t, draft })} />;
    }
    if (view.at === 'save') {
      const { t, draft } = view, old = state.skills.find(k => k.id === t.skillId);
      return page(<SaveStep heading={old ? `${t.title}, video ${old.clips.length + 1}` : `${t.title}, day one`} draft={draft} startStage={old?.clips[old.clips.length - 1].stage ?? 0} onAgain={goBack}
        onSave={async v => {
          try { const id = await p.save(t, { ...v, uri: draft.uri, ms: draft.ms }); setView({ at: 'skill', id }); say(old ? 'Saved on this phone' : 'First video saved. Off you go!'); }
          catch { Alert.alert('That didn’t save', 'Check your phone has free space, then tap Save again. Your video is still here.'); }
        }} />);
    }
    if (view.at === 'compare' && skill && skill.clips.length > 1) return <CompareView skill={skill} onBack={goBack} say={say} onCopyError={copyProblem} />;
    if ((view.at === 'skill' || view.at === 'compare') && skill) return page(
      <SkillView skill={skill} busy={busy} onBack={goBack} onCopy={v => copy([v.file])} onDelete={v => tryTo(() => p.remove(v), 'Video deleted')} />,
      <>
        {skill.clips.length > 1 ? <Btn kind="soft" label="Then and now" onPress={() => setView({ at: 'compare', id: skill.id })} style={{ flex: 1 }} /> : null}
        <Btn label="Add a video" onPress={() => setView({ at: 'camera', t: { skillId: skill.id, title: skill.title, fig: skill.fig } })} style={{ flex: 1 }} />
      </>);
    if (view.at === 'pick') return page(
      <>
        <Back label="My videos" onPress={goBack} />
        <Title>Which skill are you starting?</Title>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {PICKS.map(([title, fig, level], i) => (
            <Pressable key={title} accessibilityRole="button" onPress={() => start(title, fig)} style={{ flexBasis: '45%', flexGrow: 1, backgroundColor: [c.blush, c.petal, c.petal, c.blush][i % 4], borderRadius: 22, padding: 14, gap: 4 }}>
              <View style={{ alignItems: 'center' }}><Figure name={fig} color={c.pinkDeep} bg={c.bg} size={78} /></View>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: c.ink }}>{title}</Text>
              <Text style={{ fontFamily: fonts.body, fontSize: 13, color: c.ink }}>{findByTitle(state, title) ? 'Already started' : level}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: c.ink }}>Something else?</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: -6 }}>
          <TextInput value={own} onChangeText={setOwn} maxLength={TITLE_MAX} accessibilityLabel="Type the skill" placeholder="Type the skill" placeholderTextColor={c.ink2} returnKeyType="next" onSubmitEditing={() => { if (own.trim()) start(own, 'mat'); }}
            style={{ flex: 1, minWidth: 0, height: 50, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1.5, borderColor: c.line, backgroundColor: c.surface, color: c.ink, fontFamily: fonts.body, fontSize: 16 }} />
          <Btn small kind="soft" label="Next" disabled={!own.trim()} onPress={() => start(own, 'mat')} style={{ paddingHorizontal: 22 }} />
        </View>
        <Body style={{ fontSize: 13.5 }}>Only film skills the coach is happy for you to practise, with a grown-up watching.</Body>
      </>);
    return page(
      <>
        <Back label="Library" onPress={onClose} />
        <View style={{ backgroundColor: '#B5124F', borderRadius: 26, padding: 20, gap: 8, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', right: 6, top: 14 }}><Svg viewBox="0 0 200 120" width={150} height={90}><Path d="M20 112Q92 -48 176 88" fill="none" stroke="#E6246E" strokeWidth={15} strokeLinecap="round" /><Circle cx={183} cy={104} r={13} fill="#FFC2D9" /></Svg></View>
          <View style={{ width: 190 }}><Title size={28} color="#fff">My Tumble Progress in Videos</Title></View>
          <Body color="#FFE3EE">Film a skill the day you start it. Add a video as you improve, then watch how far you’ve come.</Body>
        </View>
        {state.skills.length === 0 ? (
          <View style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: c.line, borderRadius: 24, padding: 24, alignItems: 'center', gap: 12 }}>
            <Still thumb={null} fig="cartwheel" style={{ width: 118, height: 118, borderRadius: 30 }} />
            <Title size={23}>What are you learning?</Title>
            <Body style={{ textAlign: 'center' }}>Wobbly is perfect. Your first video is the one you’ll love looking back at.</Body>
          </View>
        ) : state.skills.map(k => {
          const last = k.clips[k.clips.length - 1];
          const shots = k.clips.length > 1 ? [[k.clips[0], 'First'], [last, 'Latest']] as const : [[last, 'Day 1']] as const;
          return (
            <Pressable key={k.id} onPress={() => openCard(k)} accessibilityRole="button" accessibilityLabel={`${k.title}. ${metaLine(k)}. ${STAGES[last.stage]}`}>
              <Card style={{ padding: 10, flexDirection: 'row', gap: 14, alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', gap: 3, borderRadius: 16, overflow: 'hidden' }}>
                  {shots.map(([v, label]) => (
                    <View key={label}>
                      <Still thumb={v.thumb} fig={k.fig} style={{ width: 72, height: 96 }} />
                      <Text style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingVertical: 4, backgroundColor: 'rgba(42,6,20,.65)', textAlign: 'center', fontFamily: fonts.bodyBold, fontSize: 11, color: '#fff' }}>{label}</Text>
                    </View>
                  ))}
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ fontFamily: fonts.display, fontSize: 20, color: c.ink }}>{k.title}</Text>
                  <Text style={{ fontFamily: fonts.body, fontSize: 13.5, color: c.ink2 }}>{metaLine(k)}</Text>
                  <View style={{ alignSelf: 'flex-start', marginTop: 4, backgroundColor: c.blush, borderRadius: 8, paddingVertical: 3, paddingHorizontal: 10 }}><Text style={{ fontFamily: fonts.bodyBold, fontSize: 12.5, color: c.pinkDeep }}>{STAGES[last.stage]}</Text></View>
                </View>
              </Card>
            </Pressable>
          );
        })}
        <Btn label="Start a new skill" icon="plus" onPress={() => setView({ at: 'pick' })} />
        <Pressable onPress={() => setView({ at: 'terms' })} accessibilityRole="button" style={{ minHeight: 44, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="phone" color={c.ink2} size={18} /><Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: c.ink2 }}>Saved only on this phone</Text>
        </Pressable>
      </>);
  };
  return (
    <View style={{ flex: 1 }}>
      {screen()}
      {toast ? (
        <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 24, right: 24, bottom: insets.bottom + (view.at === 'camera' ? 210 : 96), alignItems: 'center' }}>
          <Text style={{ backgroundColor: '#3A0A20', color: '#fff', fontFamily: fonts.bodyBold, fontSize: 15, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 20, overflow: 'hidden', textAlign: 'center' }}>{toast}</Text>
        </View>
      ) : null}
    </View>
  );
}
