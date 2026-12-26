import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { fonts } from '../../theme';
import { PlayIcon } from './ui';

/** One video with a play button. */
export default function ClipPlayer({ uri, height }: { uri: string; height: number }) {
  const player = useVideoPlayer(uri, p => { p.loop = false; p.audioMixingMode = 'mixWithOthers'; });
  const [playing, setPlaying] = useState(false), [broken, setBroken] = useState(false);
  useEffect(() => {
    const subs = [
      player.addListener('playingChange', e => setPlaying(e.isPlaying)),
      player.addListener('statusChange', e => setBroken(e.status === 'error')),
    ];
    return () => subs.forEach(x => x.remove());
  }, [player]);
  const toggle = () => {
    if (player.playing) { player.pause(); return; }
    if (player.duration > 0 && player.currentTime >= player.duration - 0.1) player.currentTime = 0;
    player.play();
  };
  return (
    <View style={[s.box, { height }]}>
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls={false} surfaceType="textureView" playsInline />
      {broken ? <Text style={s.msg}>This video can’t be played on this phone.</Text> : (
        <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={playing ? 'Pause' : 'Play'} style={s.play}><PlayIcon playing={playing} /></Pressable>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  box: { backgroundColor: '#2A0614', borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  play: { position: 'absolute', right: 12, bottom: 12, width: 54, height: 54, borderRadius: 27, backgroundColor: '#E6246E', alignItems: 'center', justifyContent: 'center' },
  msg: { color: '#FFE3EE', fontFamily: fonts.bodyBold, padding: 24, textAlign: 'center' },
});
