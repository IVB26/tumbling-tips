import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useColors } from '../../ThemeContext';
import { fonts } from '../../theme';

export const ICON = {
  back: 'M15 5l-7 7 7 7', plus: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6L6 18', down: 'M7 10l5 5 5-5', tick: 'M5 12.5l4.5 4.5L19 7.5',
  phone: 'M9 2.5h6a3 3 0 013 3v13a3 3 0 01-3 3H9a3 3 0 01-3-3v-13a3 3 0 013-3zM11 18h2', lock: 'M7 11V8a5 5 0 0110 0v3M6 11h12v9.5H6zM12 15v2',
  warn: 'M12 4L2.5 20.5h19zM12 10v4.500M12 17.500v.01', page: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', video: 'M3 7h11v10H3zM14 11l7-4v10l-7-4',
  choose: 'M7 3h11a3 3 0 013 3v11M3 10a3 3 0 013-3h8a3 3 0 013 3v8a3 3 0 01-3 3H6a3 3 0 01-3-3zM8.5 11.5l4 2.5-4 2.5z',
  flip: 'M4 11a8 8 0 0114-4.500L20 9M20 4v5h-5M20 13a8 8 0 01-14 4.500L4 15M4 20v-5h5',
} as const;
export const Icon = ({ name, color, size = 22, weight = 2 }: { name: keyof typeof ICON; color: string; size?: number; weight?: number }) => (
  <Svg viewBox="0 0 24 24" width={size} height={size}><Path d={ICON[name]} stroke={color} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>
);
export const PlayIcon = ({ playing, size = 24 }: { playing: boolean; size?: number }) => (
  <Svg viewBox="0 0 24 24" width={size} height={size}><Path fill="#fff" d={playing ? 'M6 4h4.5v16H6zM13.5 4H18v16h-4.500z' : 'M7 4.500v15a1 1 0 001.500.850l12-7.500a1 1 0 000-1.700l-12-7.500A1 1 0 007 4.500z'} /></Svg>
);

type BtnProps = { label: string; onPress: () => void; kind?: 'main' | 'soft' | 'line' | 'text' | 'danger'; icon?: keyof typeof ICON; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle> };
export function Btn({ label, onPress, kind = 'main', icon, disabled, small, style }: BtnProps) {
  const c = useColors();
  const bg = { main: c.pink, soft: c.blush, line: c.surface, text: 'transparent', danger: 'transparent' }[kind];
  const ink = { main: c.onPink, soft: c.pinkDeep, line: c.ink2, text: c.pinkDeep, danger: c.bg === '#1E0A14' ? '#FF9A8F' : '#A3271B' }[kind];
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [s.btn, { backgroundColor: disabled ? c.line : bg, minHeight: small || kind === 'text' || kind === 'danger' ? 46 : 54, borderRadius: small ? 14 : 999, opacity: pressed ? 0.75 : 1 },
        kind === 'line' && { borderWidth: 1.5, borderColor: c.line }, style]}>
      {icon ? <Icon name={icon} color={ink} weight={2.6} /> : null}
      <Text style={{ color: disabled ? c.ink2 : ink, fontFamily: fonts.bodyBold, fontSize: small ? 14.5 : kind === 'main' ? 19 : 16, textAlign: 'center', flexShrink: 1 }}>{label}</Text>
    </Pressable>
  );
}
export function Back({ label, onPress, color }: { label: string; onPress: () => void; color?: string }) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Back to ${label}`} style={s.back}>
      <Icon name="back" color={color ?? c.ink2} size={18} weight={2.4} /><Text style={{ color: color ?? c.ink2, fontFamily: fonts.bodyBold, fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}
export const Title = ({ children, size = 30, color }: { children: React.ReactNode; size?: number; color?: string }) => {
  const c = useColors();
  return <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: size, lineHeight: Math.round(size * 1.12), color: color ?? c.ink }}>{children}</Text>;
};
export const Body = ({ children, color, style }: { children: React.ReactNode; color?: string; style?: object }) => {
  const c = useColors();
  return <Text style={[{ fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: color ?? c.ink2 }, style]}>{children}</Text>;
};
export const Card = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => {
  const c = useColors();
  return <View style={[{ backgroundColor: c.surface, borderColor: c.line, borderWidth: 1.5, borderRadius: 24 }, style]}>{children}</View>;
};
const s = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 8 },
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, minHeight: 44, paddingRight: 14 },
});
