import React, { useState } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { FigKey } from '../../data/skills';
import Figure from '../Figure';
import { uriFor } from './files';

/** The picture for a video, or the skill's drawing if there is no picture. */
export default function Still({ thumb, fig, style, figSize = '64%' }: { thumb: string | null; fig: FigKey; style?: StyleProp<ViewStyle>; figSize?: number | string }) {
  const [bad, setBad] = useState(false);
  return (
    <View style={[s.box, style]}>
      {thumb && !bad ? <Image source={{ uri: uriFor(thumb) }} onError={() => setBad(true)} resizeMode="cover" style={StyleSheet.absoluteFill} /> : <Figure name={fig} color="#FFC2D9" bg="#2A0614" size={figSize} />}
    </View>
  );
}
const s = StyleSheet.create({ box: { backgroundColor: '#4A1029', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' } });
