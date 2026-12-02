// The landing page FAQ — the single source for both the visible <details> and
// the FAQPage JSON-LD, so what a search engine quotes is what a visitor reads.
//
// Every answer was checked against the app repo (main, 2026-12-01):
// - password: Host/Sources/UnlockEnrolmentStore.swift (login keychain);
//   phone drops it after enrolment (faceid-unlock-design.md §3); 30 s
//   single-use challenge, signature checked by the Mac (§4)
// - away: local subnets only (§7); no ReMoKey server
// - sleep: no wake, no FileVault/login window after restart (§9) — the limits
//   line tests/pages.test.mjs pins
// - need: macOS 14.0 / iOS 18.0 floors (config.mjs); Accessibility is
//   required for input injection; unlock needs passcode + enrolled biometry
//   (Phone/Sources/BiometryReadiness.swift). Touch ID deliberately NOT
//   claimed: the code asks for generic biometrics, but it is untested on a
//   Touch ID phone.

import { priceLabel, MAC_MIN_OS, IOS_MIN_OS } from '../config.mjs';

export const FAQ = [
  {
    id: 'password',
    q: 'Where is my Mac password kept?',
    a: 'On the Mac, in its keychain. You type it on your iPhone once, at setup; the phone sends it to the Mac and doesn’t keep it. Each time you unlock, Face ID signs a one-time challenge that expires in 30 seconds, the Mac checks the signature, and the Mac types the password itself.',
  },
  {
    id: 'away',
    q: 'Does it work away from home?',
    a: 'No. Your iPhone and your Mac have to be on the same network. The Mac refuses an unlock from any address outside it, and there is no ReMoKey server to go through.',
  },
  {
    id: 'sleep',
    q: 'Can it wake a sleeping Mac?',
    a: 'No. A sleeping Mac isn’t listening. ReMoKey unlocks a Mac that is locked and awake. After a restart, macOS needs the password typed at the Mac once.',
  },
  {
    id: 'mirror',
    q: 'Does it mirror my screen?',
    a: 'No — there is no screen mirroring. ReMoKey sends input: the pointer, keystrokes and media keys. You watch the Mac itself.',
  },
  {
    id: 'subscription',
    q: 'Is there a subscription?',
    a: `No. The iPhone app is ${priceLabel()}, once. The Mac app is free and updates itself.`,
  },
  {
    id: 'need',
    q: 'What do I need?',
    a: `An iPhone on iOS ${IOS_MIN_OS} or later and a Mac on macOS ${MAC_MIN_OS} or later, on the same network. The Mac app asks for Accessibility permission — macOS requires it before any app can move the pointer. Unlock also needs a passcode and Face ID set up on the iPhone; the trackpad, keyboard and remote work without it.`,
  },
];

/** schema.org FAQPage built from the same entries the page renders. */
export const faqPageLd = (faq = FAQ) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
});
