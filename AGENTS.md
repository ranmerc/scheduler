1. Don't install or uninstall anything without approval. If you think a package would be a good fit then suggest and seek approval, avoid reinventing the wheel.
2. Always clean up after yourselves, any files you create, any servers you start and so on should be cleaned up after you are done with them. For this create a CLEANUP.md file at the file root and list all the things you have created/mutated and when you are done go over these and perform cleanup. Delete CLEANUP.md file once empty.
3. Try to use available components from installed UI libraries as much as possible without inventing your own or rewriting from scratch.
4. When working on UIs first build the draft design in doop then ask the user for approval don't implement until user provides explicit permission after design review.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
