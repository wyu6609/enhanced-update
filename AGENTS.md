# Repository contribution and release instructions

- Work from an up-to-date feature branch or isolated worktree. Do not commit directly to `main` or force-push.
- Preserve existing vehicle geometry, model credits, narration, and UI refinements unless the task explicitly requires changes.
- Before pushing, install the locked dependencies with `npm ci` and run the complete `npm test` and `npm run build` commands.
- Do not disable, skip, or weaken tests merely to pass CI. When behavior legitimately changes, update the affected assertions with a clear justification and retain meaningful regression coverage.
- Open a pull request against `main`. Wait for the required `CI - test and build` check to succeed; update and retest against current `main` if necessary.
- Never bypass branch protection or deploy an unverified change. After an authorized merge, verify the Pages workflow succeeds and the live `revision.txt` equals the merged commit.
