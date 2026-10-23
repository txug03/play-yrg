# Phase 4 pending activation

Cloud was confirmed paused after the compatible progression migration succeeded. Do not treat the phase as complete.

When the user requests Cloud resume and it becomes healthy:
1. Verify `drizzle/migrations/0001_phase4_progression.sql` schema exists; do not reapply it if present.
2. Apply `phase4-statistics.sql` through the migration tool, byte-for-byte.
3. Apply `phase4-period-xp.sql` through the migration tool, byte-for-byte.
4. Apply `phase4-catalog.sql` through the data tool; it is idempotent catalog data, not a migration.
5. Regenerate Cloud types; replace the temporary narrow RPC/table contracts with generated typed calls.
6. Run the isolated PostgreSQL tests, then authenticated end-to-end flows using real data and responsive screenshots. Do not use demo rows as verification.

Historical task scheduling cannot be reconstructed from current tasks after past edits/deletions. The reports disclose this limitation; observed daily schedule snapshots and XP delta recording begin with Phase 4.