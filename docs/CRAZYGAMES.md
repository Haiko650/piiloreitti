# Pathle 3.2.0 · Ocean Journey

## Play and package

Open `pathle-2.html` on a static server in the GitHub project. The private playtest and the ZIP use `index.html` for this same entry point. The original mobile edition keeps its separate entry point and version manifest in GitHub.

Run `node --test tests/ocean2.test.cjs tests/straits.test.cjs tests/swim-plan.test.cjs` to check campaign parity, orientation, current and lock rules, the ticket and 365 days of daily dives. The expedition tests replay the 40 new boards, test long taps in both orientations and verify all 156 collectibles. Run `node scripts/pack-crazygames.cjs` with Node 18 or newer, zip and unzip installed. An optional output filename must be new. The packer copies only the files in the browser entry point and the images it needs, then verifies the archive.

For Basic Launch, use the standard ZIP with `index.html` at its root. The game has no ad calls, remote scripts, analytics or purchases in this build. The art includes Haiko’s own character sheet adapted for transparent game sprites, a new rock tile, custom costumes and the animated pearl merchant. Sounds are generated at runtime.

## Controls

Draw from the fin, then release to swim. Plan shows the projected total and a ring marks the landing. A completed route within the gold target glows gold. The fin, collected pearls and actual moves stay unchanged during planning. This also applies to older saves with live swim enabled.

A red tail prevents the whole route from playing. Drag from the ring or an earlier step to correct it, retrace to the ring while still drawing, or tap the original fin to clear the draft. A paused or reloaded invalid plan stays editable. A tap along a row or column can cross pearls, keys and an unfinished exit. A current or portal ends a straight tap on the landing. Reversing an ordinary step edits the line. Returning from a pickup or moving to advance a patrol or tide still counts.

Tap Haiko or the purple shirt, or press C. Use Fin colours, Outfits or Pose. Three fin colours are available at the start. Bonus reef stars unlock the other four. A badge on the shirt opens a page with new outfits. Viewing a page marks its earned outfits as seen. Use the arrows or selector to browse. By level cycles through earned costumes. Classic hides them. Choosing one pins it across dives. Eight poses include four individual character illustrations from Haiko’s character sheet. Apparel fits the pose and the fin independently follows the route.

The rocket in Haiko’s thought bubble points to his dream. Select the bubble or the Pathle logo for the story and ticket balance. Map and Hideout open from the board. The question mark shows the controls and a visual guide. R restarts and M opens the adventure map. The map shows completed dives across 17 chapters through Coral Coast, Tropical Islands and Open Ocean. The scenery fades between seas behind one continuous route.

Corals, islets and rocks block movement. Enter a current or ride a turtle to travel an extra tile per chevron in one move. Dive 3 introduces one chevron, dive 7 two, and dive 10 three. Dive 4 requires a key to reach X through a gate. Turtles first appear in dive 5. Crabs from dive 8 and jellyfish from dive 11 block both their tile and the next position marked with a warning triangle. They move with each step.

Select the gold Daily Challenge button or press D to start or resume today’s challenge. Each of the three beads lights up for a completed dive. Back or D returns to the previous puzzle. Completed daily challenges can be replayed for a better score. The pause menu keeps adventure, challenges, settings and instructions.

The Challenges menu includes Bonus reefs and Expeditions. Each of the eight expedition types has five levels. Its first lesson is always open. Each win in a type unlocks its next crossing. Tides and jellyfish advance on player moves. To let the tide change without cancelling the step, tap out and back.

Haiko’s Hideout groups the 156 rewards into Journey, Medals, Trails and Outfits. Each collection puts earned items first. Tap an owned trail or costume to equip it. New finds appear with a burst of light on the result screen. The first launch opens a short skippable story. Replay it with the logo and Watch intro.

### Following a drawn route

An aqua line previews a draft. The dashed line shows the remaining swim. Straightaways accelerate and turns slow down and bank. The reduced-motion setting disables banking, wake effects and transitions. If you pause or leave the tab, the route continues from the last completed move when you return. Rotation or a change to the size of the game keeps the same sequence of tiles. Restart clears both the route and the current attempt. After a swipe, a stationary touch on Pause or a pending swim’s Continue button also works if the browser omits the click. Scrolling or cancelling the touch discards it.

## Daily wardrobe

The three daily puzzles award one permanent outfit on the first successful finish of Hard after Easy and Medium. A repeat can improve the score. There are 104 outfits. A player can collect them all without ads. The order follows the original collection. On upgrade, the campaign wardrobe is retained as a fixed starting count and past daily completions also count. Later campaign progress only affects the adventure rewards. The Luminous Pearl still requires seven completed days.

## Optional CrazyGames build

For SDK testing after Basic Launch, use `node scripts/pack-crazygames.cjs --full` and test the resulting separate ZIP in CrazyGames Preview. Only this build includes the official SDK v3. A video request requires the CrazyGames environment. The game stays playable without it. A Full Launch still needs platform checks and approval.

After finishing all three dives, open Today’s results for an optional video to get the next named outfit once that day. Both choices have the same weight. Only `adFinished` grants the item. The atomic update checks the day, reward ID and prior claim. Cancellation or an error never removes the daily prize. The second placement is the transition after a first win on every fifth adventure dive, when choosing Next dive after at least four minutes of active play in the session. A three-minute cooldown applies after a shown video. SDK limits also apply. No ad is attached to navigation, retries or ongoing play.

Verify both placements with the CrazyGames preview tools and a test ad. Check muted audio, denial, missing inventory, game data and user account requirements on the platform before any monetized release. Full Launch and revenue are not enabled by a ZIP alone.

## Progress

Existing campaign IDs, optimal move counts, best scores and earned rewards carry over. An unfinished route on a redesigned board restarts at the same dive. Pathle reads the same IndexedDB schema on the same origin. It uses atomic updates and keeps the existing backup slots. Unfinished routes are stored by mode and board in local storage. Daily runs expire at local midnight. Use Challenges to resume an expedition or bonus reef. Daily has a separate shortcut. Changing browser, site origin, profile or embedded storage partition can start a separate game. If persistent storage fails a visible message indicates that progress is session-only.

Ink trades training and adventure pearls for coins. Blue pays one per pearl, silver two and gold three. Improving the best price pays the difference. Existing saves include any unpaid training sales from recorded best scores. After 1,000 dives Haiko reaches Launch Lagoon and spends 7,000 coins on the Moon ticket. The rocket is waiting there. Rocket No. 7 is a souvenir. There is no separate building requirement.

The two former matching-game trophies remain in their original slots. They now unlock after selling 25 and 100 distinct adventure pearls. Old matching-game records still unlock the same rewards.

Every fifth campaign dive unlocks a separate bonus reef. Each of the 133 gated bonus reefs requires the key to reach X. Earn a single star per bonus reef to unlock new fin colours. Daily dives use the local calendar day. Players can improve their score without earning the same day twice.

## Level verification

Run `node scripts/build-charts.cjs` to regenerate `js/chart-levels.js` when editing levels. The deterministic builder preserves campaign move targets and checks routes before shipping. The game loads the saved layouts directly. The verification suite disconnects every gate to test that the exit becomes unreachable. It also checks traversable water and replays solutions through currents and patrols. The 1,000 adventure dives include 250 gated exits, 499 rides including 166 turtles, 83 crab encounters and 83 jellyfish patrols. The 200 bonus reefs include 133 rides.

## Before distribution

Preview the package on the target platform. Check persistence after a reload and the first minute of play on real touch hardware. Test small landscape and portrait views, a keyboard-only session, muted sound and reduced motion. The submission artwork and video previews are separate from the game build. Screenshots from version 2.0 show an earlier interface.
