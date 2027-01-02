---
name: ipad-game
description: Design, build, speed up and test 3D iPad games made with three.js and Capacitor, above all for young children. Covers what makes an iPad slow, touch that small hands can manage, models, sound, saving, testing, installing, Game Mode, selling the full game and getting it into the App Store. Use when starting such a game, adding a scene or level to one, finishing or publishing one, or when one is slow, flickers, loads slowly, goes silent or is hard for a child to use.
---

# iPad games

Lessons from building a 3D game for children aged 3 to 6. The project's own `CLAUDE.md` and plan win over anything here.

**Starting a new game?** `~/agent-harness/bin/harness new ipad-game <dir> <title> <app id> <apple team id>` gives you a working one, with checks and tests. Don't start from an empty folder.

**Finishing one, or putting it in the App Store?** Read [finishing.md](finishing.md): Game Mode, what a finished game needs, selling the full game, Apple's paperwork and the first build.

## Work in this order

1. **Agree the stages in words first.** List what the player does in each scene, what can go wrong and how it ends. Get a yes before modelling anything.
2. **Get it playable with plain shapes**, then make it pretty. Players change the design more than you expect.
3. **Let a child play early, and only watch.** Note where they stop, what they tap that does nothing, and what they do instead. If they turn the plate and not the arrow beside it, make the plate turn.
4. **Measure on the oldest iPad you support** before and after any speed work.

## Speed

An iPad that struggles with a simple-looking game is usually drawing too much. Check these in order:

1. **Live shadows.** They draw the scene again for the light. Paint soft shade into the models instead. If one thing seems to float without a shadow, put a soft dark patch under that thing only.
2. **Things that pile up.** Count the worst case a player can make, such as every topping on one plate, not the tidy scene. Draw repeated things as one `InstancedMesh`, and a squeezed line as one rope instead of hundreds of blobs. Give each supply a limit, show how much is left, and never remove what the player already put down.
3. **What nobody can see.** With a camera that hardly moves, leave out the triangles that always face away when the models are built. Build the models again whenever the camera moves.
4. **Sharpness.** Cap the pixel ratio at 2. Lower it before you cut detail that people notice.
5. **Rooms that aren't on screen.** Keep one at a time, and free its geometry, materials and textures before the next one loads.

- Budget for the fullest scene: 100 draw calls, 100k triangles, 10 MB to download.
- Expect at most 60 frames a second inside the web view, even on a 120 Hz iPad. Leave room to spare: a hot iPad slows down.
- Add a hidden readout of frame time that works on the iPad, and a `bench` script that builds the fullest scenes and prints draw calls, triangles and time.
- Do no work for features the current scene doesn't use, above all in code that runs for each drop or sprinkle.

**Slow loading** is often the first draw, when the graphics code is prepared, and not the download. Time each step on the iPad, first launch after installing against the second, before choosing a fix. Draw everything once behind the loading screen, or load the next scene while the player is busy with this one.

**Going native** doesn't fix too many triangles or shadows. Rule those out first.

## Touch for small children

- One finger does everything. Ignore other fingers until it lifts. No double taps, long presses or pinches.
- Keep drags short and drop zones wide, at least 23 mm. Whatever is let go in the wrong place returns to its own spot, so nothing gets lost.
- Nothing important along the bottom edge: small wrists rest there. A tray of things to drag may sit there if a resting hand can't start anything.
- Make the tap area follow the shape that is drawn, by using the same mesh or outline with a small margin. Don't match it by hand.
- When a movement isn't obvious, show a big button in the middle of the screen, never over the thing they look at.
- Let taps and holding both work. Count quick taps, but don't let a wobbling finger count twice.
- A switched app, a pause or lost graphics memory ends every touch. Put back what was held, and don't drop it.
- Turn text selection off for the whole page (`user-select: none` on `*`) and in the app itself (`isTextInteractionEnabled = false`), as the template does. Turned off for the canvas and buttons only, a finger that stays down on anything else brings up the iPad's magnifying glass and its menu to copy or translate.
- A sideways start on a scrolling shelf may still turn into a lift.

## The button in the corner

One place on the screen, two buttons, and never both at once:

- **While playing: pause.** It opens carry on (a big triangle), home, and music on or off. Everything stops behind it.
- **On the title screen and the main menu: a cog**, called "Settings" for VoiceOver. Nothing is being played there, so there is nothing to pause. It opens the grown-ups' page, music on or off, and a cross to close it again, not a triangle.
- Show one or the other by the stage the game is in, each time it draws, so it's right however the player got there.
- At most three buttons in either. Test that each screen has its own button and not the other one.

## Feel

- Nothing jumps. Whatever changes place gets there with a spring, and nothing passes through a wall on the way.
- Keep every animation setting in one file, so the feel can be tuned in one place.
- No wrong answers, no fail screens, no countdowns to beat. A mistake should be funny and still playable.
- A timer rings once. Show progress as a ring that fills up, always in the same direction and colour.
- Undo gives back what was used.

## Drawing and models

- Keep the rules of the game apart from the drawing, in fixed steps with a seeded random number. Then a test can replay a session exactly.
- Build models from scripts, so one command makes them all again. Zip them: it can halve the download.
- Something that flickers as the camera moves is usually two surfaces in exactly the same place, not a shadow. Zoom in on a strip of frames to find them, then move one back by a hundredth or two in the model.
- When the iPad takes graphics memory back, `webglcontextlost` fires. End touches, then draw again on `webglcontextrestored`, and make again whatever was drawn into a texture.
- three.js's default soft shadows left everything unlit in the iPad simulator when we tried them.

## The iPad itself

- **Held upright:** a landscape-only app gets black bars. The template accepts every orientation and turns the game itself.
- **Sound** starts only after a touch lifts. After switching apps it can claim to play and be silent, so make a new `AudioContext` when the game comes back.
- **Saves** belong in Capacitor Preferences. iPadOS may clear ordinary web storage. Keep photos small, and limit how many.
- **The first install** needs a cable, Developer Mode and the developer trusted in Settings. Installing restarts the game, so ask before you update an iPad somebody is playing on. With several iPads, name the one you mean: `bun run ipad "Ada's iPad"`.
- **Windows:** iPadOS can put any app in a window, even one that asks for the full screen. Try every page at 640 by 480 and 800 by 400, and check that close and buy buttons stay in reach.

## Testing

- End-to-end tests in WebKit first, Chrome second. Play as a child would: miss, flick, let go halfway, add a second finger. Keep one test that plays each level to the end.
- Check that a new test fails without the fix.
- The simulator shows that the app works. It says nothing true about speed, touch, sound or battery.
- Measure battery on a real iPad, unplugged, with Apple's Power Profiler. It reads zero while charging.
- Look at the screen, not only the test results: take a strip of frames for every new animation, with a full, a half full and an almost empty container.
- Let another model review each pull request, within the limits in `CLAUDE.md`. Reviews never run out of small findings, so a limit is what gets the game to its players.
