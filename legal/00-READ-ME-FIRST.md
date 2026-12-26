# Legal drafts: read this first

These are **drafts written for you to finish, not legal advice**. They describe what the app does today, checked against the code. Have a lawyer read them before they go public, because they cover children.

## What is here
| File | What it is |
|---|---|
| `privacy-policy.md` | The privacy policy both stores require. |
| `challenge-rules.md` | The official rules for the Christmas Strength Challenge. Apple requires rules for competitions. |
| `terms-of-use.md` | Short terms of use, including the training safety warning. |
| `store-privacy-answers.md` | Ready answers for the Apple and Google privacy forms, plus audience and age-rating notes. |

## Published pages
These are live on the WordPress site (www.tumbletips.com). The files here are the source text; if you change one, update the page in WordPress too and bump `CONSENT_VERSION` in `app/src/AuthContext.tsx`.

| Page | Web address | Source |
|---|---|---|
| Privacy Policy | https://www.tumbletips.com/privacy-policy/ | `privacy-policy.md` |
| Terms of Use | https://www.tumbletips.com/terms/ | `terms-of-use.md` |
| Challenge Rules | https://www.tumbletips.com/challenge-rules/ | `challenge-rules.md` |
| Support | https://www.tumbletips.com/support/ | `support.md` |
| How to delete your account (for Google Play) | https://www.tumbletips.com/delete-account/ | `delete-account.md` |

The app reads these from the `EXPO_PUBLIC_*_URL` values in `app/eas.json` (see `LINKS` in `app/src/config.ts`).

Filled in on 15 November 2026: business name Tayah's Tumble Tips (no ABN), contact support@tumbletips.com, Queensland law, data kept until 12 months after the Challenge ends, 14-day prize claim period. The Challenge Rules list only the Elf Strength badge as a prize, matching the app while `PRIZES_CONFIRMED` is off; add the other prizes to the rules page before you switch it on.

## To do before the skill videos are released
"My Tumble Progress in Videos" uses the camera, microphone and photos. The files here already describe it, but the **live pages do not yet**. Do these together, before the new app version goes out:
1. Copy the new text from `privacy-policy.md` and `delete-account.md` to the WordPress pages, with a new effective date on the policy (here too).
2. Set `CONSENT_VERSION` in `app/src/AuthContext.tsx` to that same date.
3. Re-check both store privacy forms against `store-privacy-answers.md`, and paste the new `app-review-notes.md`.

## Decisions only you can make
1. **Can you deliver every prize?** The design promises: $50 and $25 vouchers, 20% off, a free skill unlock (day 12), personal video feedback (day 18) and a free breakdown video (day 24). Today **paid content is switched off**, so vouchers and skill unlocks **cannot be used yet**. Either change the prizes, or say clearly when and how they can be redeemed.
   In the app, everything except the **Elf Strength badge** (day 6) is hidden until you confirm: the prizes list, the prize stars on days 12, 18 and 24, and the competition prizes. To show them, set `EXPO_PUBLIC_PRIZES_CONFIRMED` to `true` in `app/eas.json` (the `PRIZES_CONFIRMED` switch in `app/src/config.ts`).
2. **Is a permit needed?** A competition where the winner is decided by points earned (skill) is usually treated differently from one decided by chance, but rules differ by state. Ask a lawyer before you launch.
3. **Is "adults only" the right audience?** The documents assume accounts are for adults and children take part under a parent. That choice decides which store rules apply.

## What I changed in the code for the policy to be true
The server used to keep the email address from an unfinished sign-in until that person asked for another code. It now **deletes expired sign-in codes and sessions every hour** (with a test). Without this change, the policy statement in section 8 would be false.

## Added for App Store review
- **First release shows only real content.** The paid shop (guides, bundles, coach products) is hidden, because almost all of it is unfinished and Apple rejects "coming soon" content. The switch is `FULL_CATALOGUE` in `app/src/config.ts`. Show it again only when the paid content is real.
- **A production build now refuses to start without real links** to your Privacy Policy, Terms, Challenge Rules and a support address (`EXPO_PUBLIC_PRIVACY_URL`, `EXPO_PUBLIC_TERMS_URL`, `EXPO_PUBLIC_RULES_URL`, `EXPO_PUBLIC_SUPPORT_URL` in `app/eas.json`). They are set to your live pages on tumbletips.com; run `npm run check-release` in the `app` folder to check.
- **Reviewer mode.** The demo account sees the Challenge as if it were 5 December. Real users are unaffected, and demo data never appears on the real leaderboard.
- **Reporting names.** Any leaderboard entry can be reported. Admins get an email, and can rename the entry with the admin tools (`GET /admin/reports`, `POST /admin/athletes/:id/rename`). **There is no admin web page yet**, so renaming needs those tools; ask me and I will build a small page.
- `app-review-notes.md` is ready to paste into App Store Connect.

## Not covered yet
- **Paid content.** When you switch on purchases, update the Terms (section 7), the store answers, and add refund and tax wording.
- **New data.** If you add analytics, crash reports, ads, push notifications or photos, the privacy policy and both store forms must change first.
