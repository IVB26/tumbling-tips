import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useColors } from '../../ThemeContext';
import { fonts } from '../../theme';
import { NOTE_MAX, STAGES, shiftDate, shortDay } from '../../lib/progress';
import ClipPlayer from './ClipPlayer';
import type { Draft } from './CameraStep';
import { Btn, Title } from './ui';

type Props = { heading: string; draft: Draft; startStage: number; onAgain: () => void; onSave: (v: { stage: number; note: string; at: string }) => Promise<void> };
export default function SaveStep({ heading, draft, startStage, onAgain, onSave }: Props) {
  const c = useColors();
  const [stage, setStage] = useState(startStage), [note, setNote] = useState(''), [at, setAt] = useState(() => new Date().toISOString()), [busy, setBusy] = useState(false);
  const label = { fontFamily: fonts.bodyBold, fontSize: 16, color: c.ink };
  const save = async () => { setBusy(true); try { await onSave({ stage, note, at }); } finally { setBusy(false); } };
  return (
    <>
      <Title size={28}>{heading}</Title>
      <ClipPlayer uri={draft.uri} height={250} />
      {draft.chosen ? (
        <View style={{ gap: 8 }}>
          <Text style={label}>When was it filmed? <Text style={{ color: c.pinkDeep }}>{shortDay(at)}</Text></Text>
          {([-1, 1] as const).map(dir => (
            <View key={dir} style={{ flexDirection: 'row', gap: 8 }}>
              {(['day', 'week', 'month'] as const).map(by => (
                <Btn key={by} small kind="line" label={`${dir < 0 ? '−' : '+'} 1 ${by}`} onPress={() => setAt(shiftDate(at, by, dir))} style={{ flex: 1, paddingHorizontal: 4 }} />
              ))}
            </View>
          ))}
        </View>
      ) : null}
      <View style={{ gap: 10 }}>
        <Text style={label}>How is it going?</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup">
          {STAGES.map((g, i) => {
            const on = i === stage;
            return (
              <Pressable key={g} onPress={() => setStage(i)} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on}
                style={{ flexBasis: '45%', flexGrow: 1, minHeight: 48, borderRadius: 14, borderWidth: 1.5, borderColor: on ? c.pinkDeep : c.line, backgroundColor: on ? c.blush : c.surface, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: on ? c.pinkDeep : c.ink }}>{g}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={{ gap: 6 }}>
        <Text style={label}>What are you proud of?</Text>
        <TextInput value={note} onChangeText={setNote} maxLength={NOTE_MAX} multiline accessibilityLabel="What are you proud of?" placeholder="You can leave this blank" placeholderTextColor={c.ink2}
          style={{ minHeight: 72, textAlignVertical: 'top', padding: 14, borderRadius: 14, borderWidth: 1.5, borderColor: c.line, backgroundColor: c.surface, color: c.ink, fontFamily: fonts.body, fontSize: 16 }} />
      </View>
      <Btn label={busy ? 'Saving…' : 'Save on this phone'} disabled={busy} onPress={save} />
      <Btn kind="text" label={draft.chosen ? 'Choose or film another' : 'Film it again'} disabled={busy} onPress={onAgain} />
    </>
  );
}
