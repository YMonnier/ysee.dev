# ysee.dev

Personal static site: every article is shown as a chat conversation. Custom Node generator (`scripts/build.mjs`), only dependency `marked`. See README.md for structure and deployment.

- Articles live in `posts/` and are written in English.
- To write, edit or proofread an article, follow the `write-article` skill (`.claude/skills/write-article/SKILL.md`): simple English, no contractions, no dashes or special characters. Check with `npm run check-style`.
- Commands: `npm run dev` (live reload on :4321), `npm run build`, `npm run new -- "Title"`, `npm run check-style`.
