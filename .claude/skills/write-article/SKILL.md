---
name: write-article
description: Write or edit an article for ysee.dev in Ysée's style (simple English, simple words, no contractions, no dashes or special characters). Use when asked to write, draft, rewrite, translate or proofread a post in posts/.
---

# Writing an article for ysee.dev

Articles are Markdown files in `posts/`. Each one is shown as a chat conversation: the reader asks a question (`prompt`) and the article is the answer, written by Ysée in the first person.

## Language rules

These rules apply to everything the reader sees: the body, and the `title`, `prompt` and `summary` fields.

1. **Simple English.** Write for a reader whose first language is not English. Short sentences, one idea per sentence. Prefer the active voice.
2. **Simple words.** Pick the common word: "use" not "leverage", "help" not "facilitate", "start" not "commence", "about" not "regarding", "a lot of" not "numerous", "show" not "demonstrate". Avoid idioms and slang ("on board", "the fun part", "a no brainer").
3. **No contractions.** Write "I am", "it is", "do not", "I have", "we are", "that is", "what is". Possessives are fine ("Swissquote's office").
4. **No dashes and no hyphens.** No em dash (—), no en dash (–), no hyphen between words (-). Rewrite the sentence instead:
   - "co-organizer" becomes "one of the organizers" or "organizer"
   - "open-source" becomes "open source"
   - "in-browser" becomes "in the browser"
   - "a two-hour talk" becomes "a talk of two hours"
   - Exception: real names that contain a hyphen, like `android-ceiling`. They are listed in `ALLOWED_HYPHENATED` in `scripts/check-style.mjs`.
5. **No special characters.** No semicolons (;), no ellipsis (…), no curly quotes (“ ” ‘ ’), no « », no ·, no &, no emojis. Use a period, a comma or "and". Use straight quotes (" and ').
6. **Lists are fine.** Markdown list bullets (`- item`) are syntax, not dashes. Each list item is a short sentence or a short phrase, with no semicolon at the end.

Code blocks, inline code and URLs are not checked: keep code as it is.

## Content rules

- Write in the first person ("I"), as Ysée. Do not use gendered words for Ysée.
- **Only write facts that Ysée gave you** or that you read from a source they pointed to. Do not invent dates, numbers, employers, roles or events. If a detail is missing, ask, or leave it out. At the end, tell Ysée which sentences rely on your own assumptions.
- Keep it short: most articles are 200 to 500 words. Use `##` headings for sections of more than one paragraph.
- Link to the project, the meetup or the slides when there is a URL.

## File format

Create the file with `npm run new -- "Title"` (it creates `posts/YYYY-MM-DD-slug.md` as a draft), or by hand:

```markdown
---
title: Short title
prompt: The question the reader asks, ending with a question mark?
summary: One simple sentence for the home page, sharing and the RSS feed.
topic: Thread name in the sidebar (reuse an existing one when it fits)
date: YYYY-MM-DD
tags: [a, few, tags]
---

The answer, in Markdown.
```

- `topic` groups posts into threads in the sidebar. Check existing topics with `grep -h '^topic:' posts/*.md | sort -u` and reuse one when it fits.
- `draft: true` hides the post from the build (it is still shown with `npm run dev`). Remove it to publish.

## Before you finish

1. Run `npm run check-style -- posts/<file>.md`. It lists every contraction, dash, hyphen and special character with its line number. Fix all of them by rewriting the sentence, then run it again until it prints `OK`.
2. Read the article once more for long sentences and difficult words: the checker cannot see those.
3. Check that the page builds: `npm run build`.
