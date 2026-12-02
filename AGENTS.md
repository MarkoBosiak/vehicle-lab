# Vehicle Lab coding instructions

This is a beginner-friendly 2D vehicle-building game starter.

- Use JavaScript, Vite, Phaser, and the existing Matter physics system.
- Change only the code needed for the requested feature. Do not rewrite unrelated files.
- Keep code small, readable, and easy for a beginner to adjust.
- Keep adjustable game values in `src/config.js` and part properties in the existing parts module.
- Use the existing vehicle-design format. Store design data, not live physics objects.
- Preserve the working buggy, driving controls, reset behavior, and camera.
- Implement only the requested feature. Leave unrelated scaffolding unchanged.
- Do not add a dependency unless the feature needs it; explain why first.
- Do not introduce paid services, API credentials, or accounts for local features.
- Never commit secrets, local environment files, or generated build output.
- Run `npm run build` after code changes. Play-test changes to controls and physics when browser access is available.
- Explain what changed and how the student can test it in a few simple sentences.
- Never access the D drive.

## GitHub workflow

- Before coding, check GitHub for updates to the current branch.
- If upstream changes exist, integrate them safely without losing local work. Preserve uncommitted changes with a reviewable approach such as a temporary stash or commit, resolve conflicts carefully, and verify the worktree afterward.
- After the requested changes are complete and both tests and the build pass, commit and push the completed changes to GitHub.
- Never force-push, commit secrets, local environment files, or generated build output.
- Verify that each push succeeded by checking the remote branch and report any blocker clearly.
