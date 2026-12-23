# Phase 6 — social and AI
- [x] Tables, RLS and aggregate functions (friends, feed, partners, duo, ranking rewards, coach).
- [x] Username gate and privacy settings.
- [x] Friends, invites, ranking, activity feed, partner and duo challenge.
- [x] Weekly ranking rewards in the weekly summary.
- [x] AI coach (consent, chat, task suggestions, weekly review, comeback plan, limits).
- [x] Social push notifications and settings toggles.
- [x] Phase 5 migration applied and 5-minute notification schedule created.

# Phase 7A — one-off tasks and agenda
- [x] Database: `unica` type, scheduled date and time, single completion, late = 50% XP and coins.
- [x] Streak count: one-offs count only on their date; overdue never counts later; early completion counts on its date.
- [x] Reminders for one-offs fire only on the scheduled date and never once completed.
- [x] Task form: "Única" type with date, optional time and "Lembrar-me"; Postpone (tomorrow, next Monday, pick a date).
- [x] Today: "Agendadas para hoje" and "Atrasadas" sections.
- [x] Agenda page (/agenda): Hoje, Amanhã, Semana, Mês, with "+ Agendar".
- [x] Navigation: Agenda after Hoje; Coach moved under Mais on phones.
- [x] Tests for states, XP, daily count and agenda days.

# Notifications — engagement types
- [x] Database: 4 new switches, last access, new types, 3-a-day cap with priority, comeback-only after 2 days away.
- [x] Texts (pt-PT/en, 4 variants, plurals), settings switches, last-access tracking on app open.
- [x] Simulated every type against the database with a test account; rule and text tests.
- [ ] Save VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT. Blocker: user must enter them in the secure form.
- [ ] Test "Enviar notificação de teste" on the published app. Blocker: the keys, a publish, and a real device.
