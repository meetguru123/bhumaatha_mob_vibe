import { launchImageLibrary } from 'react-native-image-picker';
import { supabase } from './supabase';
import { MEDIA_BUCKET } from '../config/store';

/** Lets the user pick photos, shrinks them, and uploads to the public media bucket. Returns public URLs. */
export async function pickAndUploadPhotos(folder: string, limit: number): Promise<string[]> {
  const res = await launchImageLibrary({ mediaType: 'photo', selectionLimit: limit, quality: 0.8, maxWidth: 1600, maxHeight: 1600 });
  if (res.didCancel || !res.assets?.length) return [];
  if (res.errorCode) throw new Error(res.errorMessage ?? 'Could not open photos');

  const { data } = await supabase.auth.getUser();
  const owner = data.user?.id ?? 'anon';
  const urls: string[] = [];
  for (const asset of res.assets) {
    if (!asset.uri) continue;
    const type = asset.type ?? 'image/jpeg';
    const ext = type.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg';
    const path = `${folder}/${owner}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const body = await (await fetch(asset.uri)).arrayBuffer();
    const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, body, { contentType: type, upsert: false });
    if (error) throw new Error(error.message);
    urls.push(supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl);
  }
  return urls;
}
