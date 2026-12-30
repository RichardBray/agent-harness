# App Store page

Drafts to paste into App Store Connect. What each part is for, and the order to do it in, is in the `ipad-game` skill's `finishing.md`.

## App
- **Name (30 at most):** __TITLE__
- **Subtitle (30 at most):**
- **Bundle ID:** `__APP_ID__`, registered first at developer.apple.com under Identifiers. **SKU:** `__SLUG__`
- **Main category:** Games. Game Mode needs it, and `Info.plist` says the same
- **Made for Kids:** decide before the first version, and pick one band: 5 and under, 6 to 8, or 9 to 11. It can't be undone once Apple has approved the game
- **Price:**

## Description
What the player does, in the first two lines. Then what is free and what has to be paid for.

## Keywords (100 at most, commas without spaces)

## Addresses
- **Privacy policy:** `src/pages/privacy.html`, on your website
- **Support:** `docs/store/support.html`, on your website, with an email address that somebody reads

## Privacy answers
Data collected: none. Tracking: no. Change this, `PrivacyInfo.xcprivacy` and the policy together if that stops being true.

## Age rating answers
None or no to everything the game doesn't have: violence, horror, gambling, contests, web access, chat, adverts.

## Encryption
Already answered in `Info.plist` (`ITSAppUsesNonExemptEncryption` is off): the game has none of its own.

## Notes for the reviewer
No account is needed. The privacy policy is in the game too: the Grown-ups button, then a sum.

## Screenshots
In `docs/store/screenshots`: one to ten, 2752 by 2064 for the 13-inch iPad, without transparency. Show the game being played.

## Sending a build
`bun run release 1.0.0`, then `bun run store`, which opens the build in Xcode and sends nothing. There, press Distribute App, then App Store Connect. Try it in TestFlight before sending it for review.
