/**
 * Paid content (guides, drills, tips) is OFF for the first store release.
 *
 * Apple and Google require digital content to be sold through their own In-App Purchase systems.
 * Until that is connected, no screen may offer a purchase or a free "unlock" of paid content.
 *
 * DO NOT set this to true until the Buy / Unlock buttons call real In-App Purchases
 * (see OwnedContext.tsx, where unlocking is currently free and stored on the device).
 */
export const PURCHASES_ENABLED = process.env.EXPO_PUBLIC_PURCHASES_ENABLED === 'true';

/**
 * Prizes beyond the Elf Strength badge (vouchers, free skills, personal video feedback) are hidden until you
 * confirm you can deliver them. Paid content is switched off, so vouchers and skill unlocks cannot be used yet.
 * See legal/00-READ-ME-FIRST.md. Set EXPO_PUBLIC_PRIZES_CONFIRMED=true in eas.json when you are ready.
 */
export const PRIZES_CONFIRMED = process.env.EXPO_PUBLIC_PRIZES_CONFIRMED === 'true';

/**
 * Public web pages (published on tumbletips.com). Set in eas.json; the defaults are the live pages.
 * The privacy and account-deletion links are also the ones given to Apple and Google.
 */
export const LINKS = {
  privacy: process.env.EXPO_PUBLIC_PRIVACY_URL ?? 'https://www.tumbletips.com/privacy-policy/',
  terms: process.env.EXPO_PUBLIC_TERMS_URL ?? 'https://www.tumbletips.com/terms/',
  rules: process.env.EXPO_PUBLIC_RULES_URL ?? 'https://www.tumbletips.com/challenge-rules/',
  support: process.env.EXPO_PUBLIC_SUPPORT_URL ?? 'https://www.tumbletips.com/support/',
  deleteAccount: process.env.EXPO_PUBLIC_DELETE_ACCOUNT_URL ?? 'https://www.tumbletips.com/delete-account/',
};
