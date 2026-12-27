/**
 * Test account used by the dev-only login shortcuts (OTP 000000 / "use test account").
 *
 * Kept out of git: put the real values in `src/config/devLogin.local.ts` (git-ignored), e.g.
 *   export const DEV_LOGIN = { email: 'you@example.com', password: '…' };
 * Metro picks that file up automatically when it exists (see metro.config.js).
 */
export const DEV_LOGIN: { email: string; password: string } | null = null;
