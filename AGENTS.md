<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Your Real Game architecture
- All UI copy lives in src/i18n/locales/{pt-PT,en}.json; add every new key to both files. Why: the app is bilingual by requirement.
- XP, level, streak and perfect-day bonus are computed only in DB functions (toggle_task, sync_streak); the client mirrors formulas in src/lib/game.ts for display only. Why: prevents client manipulation.
- profiles has column-level UPDATE grants (nome, avatar, idioma, minimo_streak, fuso_horario, onboarded); task_completions/daily_summaries are read-only to clients. Why: game stats must be server-owned.
- Signed-in screens live under src/routes/_authenticated/_app (shared nav + task dialog provider). Why: one shell for Today/Profile/Settings.
