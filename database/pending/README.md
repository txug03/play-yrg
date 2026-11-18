# Phase 5 pending activation
Lovable Cloud was paused when Phase 5 was built. When it is active again:
1. Apply `phase5-notifications.sql` through the migration tool, byte-for-byte, then delete this folder.
2. Create the managed HTTP schedule `send-due-notifications`: route `/api/public/jobs/send-due-notifications`, cron `*/5 * * * *`, body `{}`.
3. Request VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / VAPID_SUBJECT secrets if not yet saved.
