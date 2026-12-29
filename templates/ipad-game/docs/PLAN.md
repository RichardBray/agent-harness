# __TITLE__: build plan

**Status:** Phase 0, the starter, is in place: grey boxes you can drag, on an iPad app shell.

## Every phase must pass
- `bun run check`: types, lint, formatting, unused and duplicated code, pinned versions, no JavaScript files
- End-to-end tests land with the feature, in the same pull request: each plays the way a player would (drag, miss, flick, second finger). One full playthrough grows each phase
- WebKit first, Chrome second. The iPad simulator shows the app works, not how fast it is: frame rate, touch and sound are checked on a real iPad
- Another model reviews it before merging, in as many rounds as `CLAUDE.md` allows, with every test passing on the final commit

## Phases
**1.** What comes first, and how we'll know it works.

**Last. The App Store.** Work through the `ipad-game` skill's `finishing.md`. `docs/store/listing.md` has the drafts to paste, and `bun run store` makes the build. Before that: a real icon, and nothing left to fill in on the privacy and support pages.
