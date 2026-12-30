# Finishing an iPad game

What stands between a game that works and one in the App Store. Learned from taking a children's game that far in December 2026. Apple changes its rules and the names of its buttons, so look up anything marked † again before relying on it.

**Nothing goes to Apple, and no page goes public, without the owner's yes.** Accounts, bank and tax forms, legal answers and the send button are theirs. Prepare everything else, and give them a short list in the right order.

## Is the game finished?

- [ ] Every level plays from start to end in a test, and on the oldest iPad you support
- [ ] A child has played it while you only watched, and what stopped them is fixed
- [ ] A loading screen, and a Try again button when something doesn't load
- [ ] Pause, sound on and off, and undo
- [ ] It carries on properly, sound and all, after going to the home screen, switching apps, locking the iPad, a phone call's worth of waiting, and losing graphics memory
- [ ] What it saves survives an update, and has a limit
- [ ] Its own app icon and launch picture, in place of the template's
- [ ] It fits both iPad shapes (4:3 and the longer Pro), upright, and small windows
- [ ] VoiceOver finds the buttons, and their outlines sit where they're drawn
- [ ] Frame time measured on a real iPad with the fullest scene, and battery measured unplugged

## Game Mode†

It gives the game first call on the processor while it fills the screen. The template has it on; an older game needs these in `Info.plist`:

- `LSApplicationCategoryType` = `public.app-category.games`
- `LSSupportsGameMode` = true, and `GCSupportsGameMode` = true for older systems

Pick Games as the main category in App Store Connect as well. It only shows on a real iPad: open the game full screen, then look in Control Center.

## What Apple wants inside the app

The template has all of these. Copy them into an older game:

- **Privacy manifest:** `PrivacyInfo.xcprivacy`, in the app's resources. Keep it, the policy and the answers in App Store Connect saying the same thing.
- **Encryption:** `ITSAppUsesNonExemptEncryption` = false, if the game has none of its own. Without it, every build waits for an answer.
- **The privacy policy in the game**, as well as on a website: `src/pages/privacy.html` is used for both.
- **Licences** of the libraries and fonts it ships.
- **A grown-ups' page** behind a sum (`src/view/corner.ts`). In a children's game, anything that sells, or leads out of the game, has to be behind one.

Check the rights to every picture, sound and piece of music, including what was made with AI: does the service allow use in a paid app? Write down where each came from.

## The Kids category†

- Choosing Made for Kids can't be undone once a version is approved, and every later version has to keep to its rules. The owner decides.
- There are only three age bands to pick from: 5 and under, 6 to 8, and 9 to 11. For a game that spans two, such as ages 3 to 8, pick the one for the youngest and give the full range in the description.
- No links out of the game and no buying, except behind a parental gate. No tracking adverts or analytics.
- "For kids" and "for children" in the name or description are for games in that category only.
- Where the game will be sold, look up the laws on children's privacy too. Collecting nothing answers most of them.

## Selling the full game

Free to try, with one payment that opens the rest, suits families better than a subscription. Say in the shop that there isn't one.

1. Copy `selling/Store.swift` to `ios/App/App/`, and `selling/store.ts` and `selling/shop.ts` to `src/view/`. Put the product ID in the first, and add the file to the Xcode project.
2. In `CapacitorView.swift`, give `GameViewController`:
   ```swift
   override func capacitorDidLoad() {
       bridge?.registerPluginInstance(StorePlugin())
   }
   ```
3. Keep the list of what's free in one place in `src/sim`, and put padlocks on the rest.
4. Open the shop (`createShop`) from its own button and from a tap on a padlock. Give it a picture of everything that's for sale. It shows the price as Apple gives it, never typed in, with Buy and **Restore purchase**.
5. Handle what goes wrong: no internet, buying called off, a parent asked with Ask to Buy whose yes comes later, a refund, bought on another iPad, and Screen Time that forbids buying. `shop.ts` has words for these.

- A refund or a slow answer must never lock something in the middle of a level. Look at the purchase when a level is chosen.
- In test builds on an iPad everything is open, and the simulator only pretends to buy. The App Store build has neither. Check that a Release build compiles.
- Somebody who asked a parent and opens the shop again still reads that a parent was asked. The store remembers it, because the shop may be made again for each room.
- Two answers can cross: a slow price must not wipe out what Restore just said.
- Write a `role="status"` line only when its words change. Written on every frame, VoiceOver reads it out over and over. Say "Asking…" for each try, or it keeps quiet when the answer is the same as last time.
- Test in a browser with `?shop=locked`, `?shop=blocked` and `?shop=ask` (a parent has to say yes), and send `parent-says-yes` for a late yes.
- Name the purchase for what it does ("Opens every level"), not how many there are, so an update doesn't make it wrong.

## The owner's list, in order†

1. **App Store Connect, Business:** accept the Paid Apps agreement, then bank and tax forms. First, as Apple may take days, and nothing can be sold or tried without it. Free games without a purchase can skip this.
2. **EU trader status:** everybody has to answer. A trader's address, phone number and email are shown in EU stores.
3. **developer.apple.com, Identifiers:** register the app ID.
4. **App Store Connect, Apps:** create the app with that ID.
5. **In-App Purchases:** a non-consumable, with exactly the product ID in `Store.swift`. It can't be changed later. It goes to review together with the first version.
6. **Website:** put up the privacy policy and the support page, with an email address that somebody reads.
7. **TestFlight:** try the build there before it goes to review.

Give them every value to paste, from `docs/store/listing.md`.

## Screenshots and words†

- One to ten screenshots for the 13-inch iPad, 2752 by 2064, without transparency. A picture that looks solid can still have an alpha channel, so save it as RGB. Take them from the tests, with the prettiest result each level can give.
- Make it clear in the pictures and the description which parts have to be paid for.
- The description may only promise what is in this version.
- The purchase needs a picture of the shop for the reviewer, in a size the store takes for screenshots. The pictures from the tests are too small.

## The build

`bun run release 1.0.0` cuts the version. `bun run store` makes the App Store build and opens it in Xcode, without sending anything. To send the same code a second time, use `bun run store 1`, as Apple takes every build number only once. It stops while the privacy or support page still has a `[FILL IN: …]` in it.

In TestFlight, on a real iPad, try what can't be tried any other way:

- [ ] A sandbox purchase, a restore after deleting the game, and a purchase without the internet
- [ ] A resized window, and turning the iPad while it's in one
- [ ] The Game Mode button in Control Center
- [ ] The first start after installing: how long it takes, and whether there is sound

## Launch small

Send the levels that are finished, and add more as free updates. Each one gives families a reason to come back.
