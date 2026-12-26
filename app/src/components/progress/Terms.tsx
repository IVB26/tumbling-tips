import React, { useState } from 'react';
import { Pressable, View, Text } from 'react-native';
import { useColors } from '../../ThemeContext';
import { fonts } from '../../theme';
import { Back, Body, Btn, Card, Icon, ICON, Title } from './ui';

const POINTS: [keyof typeof ICON, string, string][] = [
  ['phone', 'Saved only here', 'We never upload your videos, and we can’t see them.'],
  ['lock', 'No sharing', 'There is no sharing inside the app.'],
  ['warn', 'Keep your own copies', 'If you lose this phone or delete the app, the videos are gone. Copy them to your Photos to keep them.'],
];
type Props = {
  agreed: boolean; count: number; busy: boolean; backLabel: string;
  onBack: () => void; onAgree: () => void; onCopyAll: () => void; onDeleteAll: () => void;
};
/** The first page of "My Tumble Progress". Once agreed it is only seen from the Library, as a copy. */
export default function Terms({ agreed, count, busy, backLabel, onBack, onAgree, onCopyAll, onDeleteAll }: Props) {
  const c = useColors();
  const [tick, setTick] = useState(false), [sure, setSure] = useState(false);
  return (
    <>
      <Back label={backLabel} onPress={onBack} />
      <Title color={c.pinkDeep}>My Tumble Progress</Title>
      <Title size={23}>Your videos stay on this phone</Title>
      <Card style={{ padding: 18, gap: 18 }}>
        {POINTS.map(([icon, head, text]) => (
          <View key={head} style={{ flexDirection: 'row', gap: 14 }}>
            <Icon name={icon} color={c.pinkDeep} size={26} />
            <View style={{ flex: 1, gap: 2 }}><Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: c.ink }}>{head}</Text><Body>{text}</Body></View>
          </View>
        ))}
      </Card>
      {agreed ? (
        <>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Icon name="tick" color={c.pinkDeep} weight={3} /><Body style={{ flex: 1 }}>You agreed to these terms and conditions</Body></View>
          {count ? (
            <>
              <Btn kind="soft" label={busy ? 'Copying…' : 'Copy all to Photos'} disabled={busy} onPress={onCopyAll} />
              <Btn kind="danger" label={sure ? 'Yes, delete every video' : 'Delete all videos'} disabled={busy} onPress={() => { if (sure) { setSure(false); onDeleteAll(); } else setSure(true); }} />
            </>
          ) : null}
        </>
      ) : (
        <>
          <Pressable onPress={() => setTick(!tick)} accessibilityRole="checkbox" accessibilityState={{ checked: tick }} aria-checked={tick}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56 }}>
            <View style={{ width: 30, height: 30, borderRadius: 9, borderWidth: 2, borderColor: c.pinkDeep, backgroundColor: tick ? c.pinkDeep : c.surface, alignItems: 'center', justifyContent: 'center' }}>
              {tick ? <Icon name="tick" color={c.bg} size={20} weight={3.4} /> : null}
            </View>
            <Text style={{ flex: 1, color: c.ink, fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 21 }}>I’m a parent or guardian, and I agree to these terms and conditions</Text>
          </Pressable>
          <Btn label="Continue" disabled={!tick || busy} onPress={onAgree} />
        </>
      )}
    </>
  );
}
