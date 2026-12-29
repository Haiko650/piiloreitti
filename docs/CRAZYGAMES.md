# Pathle 3.0.0 · Ocean Journey

## Play and package

Open `pathle-2.html` on a static server in the GitHub project. The private playtest and the ZIP use `index.html` for this same entry point. The original mobile edition keeps its separate entry point and version manifest in GitHub.

Run `node --test tests/ocean2.test.cjs tests/straits.test.cjs` to check campaign parity, orientation, current and lock rules, the ticket and 365 days of daily dives. The expedition tests replay the 40 new boards, test long taps in both orientations and verify all 156 collectibles. Run `node scripts/pack-crazygames.cjs` with Node 18 or newer, zip and unzip installed. An optional output filename must be new. The packer copies only the files in the browser entry point and the images it needs, then verifies the archive.

For Basic Launch, use the contents of the resulting ZIP with `index.html` at the root. The project uses original Pathle art, an island and creature sprite sheet, custom vector costumes and an animated port merchant. Sounds are generated at runtime. There are no purchases, ad requests, remote scripts or analytics. This build has no Full Launch SDK integration.

## Controls

Draw from the fin and release to swim. A tap on any tile along the same row or column travels through pearls, keys and an unfinished exit. Walls, locked passages, jumps, a fragile crossing and the actual finish stop a straight tap. Reverse a stroke to correct ordinary steps. Once the route reaches a new pearl, doubling back keeps it. Restart begins a fresh attempt. Live mode swims as you drag.

Tap Haiko, the purple shirt or press C. Use Fin colours, Outfits or Pose. Three fin colours are available at the start. Bonus reef stars unlock the other four. Adventure dives 2, 6, 12, 25 and every multiple of ten through 1,000 unlock 104 outfits. The original eight rewards keep their IDs. The other 96 use 24 designs in four collections. A badge on the shirt opens a page with new outfits. Viewing a page marks its earned outfits as seen. Use the arrows or dive selector to browse. By level borrows a costume for the current area. Classic shows the original character. Choosing a collected outfit pins it across dives. Cruise, Look left, Rise and Dive orient Haiko and the outfit together. The fin always follows the swim.

The rocket in Haiko’s thought bubble points to his dream. Select the bubble or the Pathle logo for the story and ticket balance. Map and Hideout open from the board. The question mark shows the controls and a visual guide. R restarts and M opens the adventure map. The map shows completed dives across 17 chapters through Coral Coast, Tropical Islands and Open Ocean. The scenery fades between seas behind one continuous route.

Corals, islets and beaches block movement. Enter a current or ride a turtle to travel an extra tile per chevron in one move. Dive 3 introduces one chevron, dive 7 two, and dive 10 three. Dive 4 requires a key to reach X through a gate. Turtles first appear in dive 5. Crabs from dive 8 and jellyfish from dive 11 block both their tile and the next position marked with a red cross. They move with each step.

Select the gold Daily button or press D to start or resume today’s challenge. Each of the three beads lights up for a completed dive. Back or D returns to the previous puzzle. Completed daily challenges can be replayed for a better score. The pause menu keeps adventure, challenges, settings and instructions.

The Challenges menu includes Bonus reefs and Expeditions. Each of the eight expedition types has five levels. Its first lesson is always open. Each win in a type unlocks its next crossing. Tides and jellyfish advance on player moves. To let the tide change without cancelling the step, tap out and back.

The Hideout features six display slots. Select an earned collectible, then tap a spot to place it or tap the same spot again to clear it. Use Wear on accessories or wake colours. Locked rewards list the conditions for earning them. The story is available from How to play.

### Following a drawn route

The dashed line shows the remaining swim. If you pause or leave the tab, the route continues from the last completed move when you return. Rotation or a change to the size of the game keeps the same sequence of tiles. Restart clears both the route and the current attempt. After a swipe, a stationary touch on Pause or a pending swim’s Continue button also works if the browser omits the click. Scrolling or cancelling the touch discards it.

## Progress

Existing campaign IDs, optimal move counts, best scores and earned rewards carry over. An unfinished route on a redesigned board restarts at the same dive. Pathle reads the same IndexedDB schema on the same origin. It uses atomic updates and keeps the existing backup slots. Unfinished routes are stored by mode and board in local storage. Daily runs expire at local midnight. Use Challenges to resume an expedition or bonus reef. Daily has a separate shortcut. Changing browser, site origin, profile or embedded storage partition can start a separate game. If persistent storage fails a visible message indicates that progress is session-only.

Ink trades training and adventure pearls for coins. Blue pays one per pearl, silver two and gold three. Improving the best price pays the difference. Existing saves include any unpaid training sales from recorded best scores. After 1,000 dives Haiko reaches Launch Lagoon and spends 7,000 coins on the Moon ticket. The rocket is waiting there. Rocket No. 7 is a souvenir. There is no separate building requirement.

The two former matching-game trophies remain in their original slots. They now unlock after selling 25 and 100 distinct adventure pearls. Old matching-game records still unlock the same rewards.

Every fifth campaign dive unlocks a separate bonus reef. Each of the 133 gated bonus reefs requires the key to reach X. Earn a single star per bonus reef to unlock new fin colours. Daily dives use the local calendar day. Players can improve their score without earning the same day twice.

## Level verification

Run `node scripts/build-charts.cjs` to regenerate `js/chart-levels.js` when editing levels. The deterministic builder preserves campaign move targets and checks routes before shipping. The game loads the saved layouts directly. The verification suite disconnects every gate to test that the exit becomes unreachable. It also checks traversable water and replays solutions through currents and patrols. The 1,000 adventure dives include 250 gated exits, 499 rides including 166 turtles, 83 crab encounters and 83 jellyfish patrols. The 200 bonus reefs include 133 rides.

## Before distribution

Preview the package on the target platform. Check persistence after a reload and the first minute of play on real touch hardware. Test small landscape and portrait views, a keyboard-only session, muted sound and reduced motion. The submission artwork and video previews are separate from the game build. Screenshots from version 2.0 show an earlier interface.
