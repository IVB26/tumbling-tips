import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { getThumbnailAsync } from 'expo-video-thumbnails';
import { extOf, type Clip } from '../../lib/progress';

/** Videos live in the app's own private folder. Nothing in this file, or this feature, sends anything over the internet. */
const folder = () => { const d = new Directory(Paths.document, 'tumble-progress'); if (!d.exists) d.create({ intermediates: true, idempotent: true }); return d; };

export const uriFor = (name: string) => new File(folder(), name).uri;

/** Copies a new video into the private folder and makes its still picture. The original is left until the save has worked. `middle` is where to take the picture, in ms. */
export async function keepVideo(uri: string, id: string, middle: number): Promise<{ file: string; thumb: string | null }> {
  const file = `${id}.${extOf(uri)}`, dest = new File(folder(), file);
  await new File(uri).copy(dest);
  try {
    const t = await getThumbnailAsync(dest.uri, { time: Math.max(0, Math.round(middle)), quality: 0.7 });
    const thumb = `${id}.jpg`;
    await new File(t.uri).move(new File(folder(), thumb));
    return { file, thumb };
  } catch { return { file, thumb: null }; }   // the video is safe; the screen shows a drawing instead
}
export function removeFiles(c: Pick<Clip, 'file' | 'thumb'>) {
  for (const name of [c.file, c.thumb]) if (name) { const f = new File(folder(), name); try { if (f.exists) f.delete(); } catch { /* already gone */ } }
}
/** Deletes a video that was filmed or chosen but not saved. */
export function discard(uri: string) { try { const f = new File(uri); if (f.exists) f.delete(); } catch { /* temporary file, the phone clears it */ } }

/** Copies videos into the phone's Photos. Only asks to ADD to Photos, never to look through them. */
export async function copyToPhotos(files: string[]): Promise<'ok' | 'denied'> {
  if (Platform.OS === 'ios' || Number(Platform.Version) < 33) {   // newer Android phones need no permission to add
    const p = await requestPermissionsAsync(true, []);
    if (!p.granted) return 'denied';
  }
  for (const f of files) await Asset.create(uriFor(f));
  return 'ok';
}
