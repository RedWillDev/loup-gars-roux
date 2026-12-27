import type { RoleId } from './roles';

/** Where the media live: '/media' on the site, a relative folder in the offline preview. */
const M: string =
  (typeof window !== 'undefined' && (window as unknown as { LG_MEDIA?: string }).LG_MEDIA) || '/media';
function file(path: string) {
  const files =
    typeof window === 'undefined'
      ? undefined
      : (window as Window & { lgFile?: Record<string, string> }).lgFile;
  return files?.[path] ?? path;
}
export const promo = (name: string) => file(M + '/promo/' + name);
/** Vertical role art: full portrait, light thumbnail for lists, and the reveal video. */
export const portrait = (role: RoleId) => file(`${M}/portrait/${role}.webp`);
export const thumb = (role: RoleId) => file(`${M}/thumb/${role}.webp`);
export const video = (role: RoleId) => file(`${M}/video/${role}.mp4`);
export const cardBack = file(`${M}/back.webp`);

/** Vertical position of the face in each portrait, in percent: used to crop round avatars and banners. */
export const faceY: Record<RoleId, number> = {
  witch: 22,
  cupid: 30,
  wolf: 30,
  whitewolf: 20,
  infect: 24,
  villager: 24,
  hunter: 22,
  girl: 48,
  protector: 29,
  bear: 28,
  fox: 34,
  elder: 33,
  angel: 29,
  piper: 31,
  wild: 56,
  sisters: 26,
  knight: 22,
  idiot: 28,
  scapegoat: 33,
  thief: 30,
  judge: 34,
  servant: 26,
  puppeteer: 28,
  monkey: 32,
  colossus: 24,
  seer: 26,
  actor: 34,
};
