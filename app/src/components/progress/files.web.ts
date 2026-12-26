import type { Clip } from '../../lib/progress';

// Browser preview only (npm run web): videos last until the page is reloaded. The real app uses files.ts.
const kept = new Map<string, string>();
export const uriFor = (name: string) => kept.get(name) ?? '';
export async function keepVideo(uri: string, id: string, _middle: number): Promise<{ file: string; thumb: string | null }> { kept.set(id, uri); return { file: id, thumb: null }; }
export function removeFiles(c: Pick<Clip, 'file' | 'thumb'>) { kept.delete(c.file); }
export function discard(_uri: string) {}
export async function copyToPhotos(_files: string[]): Promise<'ok' | 'denied'> { return 'ok'; }
