import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { useColors } from '../../ThemeContext';
import { fonts } from '../../theme';
import { STAGES, metaLine, shortDay, whenLabel, type Clip, type ProgSkill } from '../../lib/progress';
import ClipPlayer from './ClipPlayer';
import Still from './Still';
import { uriFor } from './files';
import { Back, Btn, Card, Title } from './ui';

// The path is a quadratic curve from (40,92) to (282,92) that peaks in the middle.
const at = (t: number) => ({ x: 40 * (1 - t) ** 2 + 322 * t * (1 - t) + 282 * t * t, y: 92 * (1 - t) ** 2 - 8 * t * (1 - t) + 92 * t * t });
const HERO = '#B5124F';   // same in light and dark, so the pale words on it always stand out

function StageArc({ stage }: { stage: number }) {
  const curve = (to: number) => Array.from({ length: 41 }, (_, i) => at((i / 40) * to)).map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${STAGES[stage]}: step ${stage + 1} of 4`} style={{ aspectRatio: 322 / 124, marginTop: 6 }}>
      <Svg viewBox="0 0 322 124" width="100%" height="100%">
        <Path d={curve(1)} fill="none" stroke="#8E1442" strokeWidth={9} strokeLinecap="round" />
        {stage ? <Path d={curve(stage / 3)} fill="none" stroke="#FFC2D9" strokeWidth={9} strokeLinecap="round" /> : null}
        {STAGES.map((n, i) => {
          const p = at(i / 3), on = i === stage;
          return (
            <G key={n}>
              <Circle cx={p.x} cy={p.y} r={on ? 14 : 9} fill={on ? '#FFFFFF' : i < stage ? '#FFC2D9' : '#8E1442'} stroke={HERO} strokeWidth={3} />
              <SvgText x={p.x} y={p.y + 30} textAnchor="middle" fill={on ? '#FFFFFF' : '#FFD3E3'} fontSize={12.5} fontFamily={fonts.bodyBold}>{n}</SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

type Props = { skill: ProgSkill; busy: boolean; onBack: () => void; onCopy: (c: Clip) => void; onDelete: (c: Clip) => void };
export default function SkillView({ skill, busy, onBack, onCopy, onDelete }: Props) {
  const c = useColors();
  const [open, setOpen] = useState<string | null>(null), [sure, setSure] = useState(false);
  const newest = [...skill.clips].reverse();
  return (
    <>
      <Back label="My videos" onPress={onBack} />
      <View style={{ backgroundColor: HERO, borderRadius: 26, padding: 16 }}>
        <Title color="#fff">{skill.title}</Title>
        <Text style={{ color: '#FFE3EE', fontFamily: fonts.body, fontSize: 15, marginTop: 4 }}>{metaLine(skill)}</Text>
        <StageArc stage={newest[0].stage} />
      </View>
      {newest.map(v => {
        const on = open === v.id;
        return (
          <Card key={v.id} style={{ borderRadius: 22, overflow: 'hidden' }}>
            <Pressable onPress={() => { setOpen(on ? null : v.id); setSure(false); }} accessibilityRole="button" accessibilityState={{ expanded: on }} aria-expanded={on} style={{ flexDirection: 'row', gap: 14, alignItems: 'center', padding: 10 }}>
              <Still thumb={v.thumb} fig={skill.fig} style={{ width: 74, height: 74, borderRadius: 14 }} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: c.ink }}>{shortDay(v.at)}</Text>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13.5, color: c.pinkDeep }}>{whenLabel(skill, v)} · {STAGES[v.stage]}</Text>
                {v.note ? <Text style={{ fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: c.ink2 }}>{v.note}</Text> : null}
              </View>
            </Pressable>
            {on ? (
              <View style={{ padding: 10, paddingTop: 0, gap: 8 }}>
                <ClipPlayer uri={uriFor(v.file)} height={320} />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Btn small kind="soft" label={busy ? 'Copying…' : 'Copy to Photos'} disabled={busy} onPress={() => onCopy(v)} style={{ flex: 1 }} />
                  <Btn small kind="line" label={sure ? 'Yes, delete it' : 'Delete'} disabled={busy} onPress={() => { if (sure) { setSure(false); setOpen(null); onDelete(v); } else setSure(true); }} style={{ flex: 1 }} />
                </View>
              </View>
            ) : null}
          </Card>
        );
      })}
    </>
  );
}
