# Pathle 2.7.2 · Ocean Journey

## Play and package

Open `pathle-2.html` on a static server in the GitHub project. The private playtest and the ZIP use `index.html` for this same entry point. The original mobile edition keeps its separate entry point and version manifest in GitHub.

Run `node --test tests/ocean2.test.cjs tests/straits.test.cjs` to check campaign parity, orientation, current and lock rules, the ticket and 365 days of daily dives. The expedition tests replay the 40 new boards, test long taps in both orientations and verify all 60 collectibles. Run `node scripts/pack-crazygames.cjs` with Node 18 or newer, zip and unzip installed. An optional output filename must be new. The packer copies only the files in the browser entry point and the images it needs, then verifies the archive.

For Basic Launch, use the contents of the resulting ZIP with `index.html` at the root. The project uses its original Pathle art with four newly generated backgrounds, custom vector symbols and an animated port merchant. Sounds are generated at runtime. There are no purchases, ad requests, remote scripts or analytics. This build has no Full Launch SDK integration.

## Controls

Draw from the fin and release to swim. Reverse while drawing to correct the route, or drag backwards along the last moves to rewind. To intentionally revisit a tile, tap it or use the arrow keys. A tap along a row or column stops at events and obstacles. Hold Undo to rewind several steps. The optional live mode swims as you drag. Collect all pearls and finish on the red X. Use Z to undo, H for a single recommended step, R to restart and M to open Water World. Menu groups Adventure, Challenges, Hideout, Mini games, Settings and How to play. Settings include sound, reduced motion, high contrast, live dragging and low graphics. The scrolling map links 17 chapters across Coral Coast, Tropical Islands and Open Ocean. Only the nearby sections are rendered. Jump to any chapter or use Find Haiko.

Challenges includes Daily dives, Bonus reefs and Expeditions. Each of the eight expedition types has five levels. Its first lesson is always open. Each win in a type unlocks its next crossing. Tides and jellyfish advance on player moves. To let the tide change without cancelling the step, tap out and back. A hint is computed from the current state. Undo can reverse a spent crossing and restore both paired pearls.

The Hideout features six display slots. Select an earned collectible, then tap a spot to place it or tap the same spot again to clear it. Use Wear on accessories or wake colours. Locked rewards list the conditions for earning them. The story is available from How to play.

### Following a drawn route

The dashed line shows the remaining swim. If you pause or leave the tab, the route continues from the last completed move when you return. Rotation or a change to the size of the game keeps the same sequence of tiles. Undo stops the swim and reverses the most recent step. Restart clears both the route and the current attempt. After a swipe, a stationary touch on Pause or a pending swim’s Continue button also works if the browser omits the click. Scrolling or cancelling the touch discards it.

## Progress

Existing campaign IDs, board layouts and score thresholds are unchanged. Pathle 2 reads the same IndexedDB schema on the same origin. It uses atomic updates and keeps the existing backup slots. Unfinished routes are stored by mode and board in local storage. Daily runs expire at local midnight. Use Challenges to resume individual side activities. Changing browser, site origin, profile or embedded storage partition can start a separate game. If persistent storage fails a visible message indicates that progress is session-only.

The first training pearl pays one to three coins based on the best recorded training result. Additional training levels teach the rules. A better campaign result pays only the difference. The Moon ticket requires 1,000 campaign clears and at least 7,000 earned coins. In the Hideout, rocket construction advances every ten dives.

Every fifth campaign dive unlocks a separate bonus reef. Currents cost one move including the extra tile. Collecting a key opens the gate. Undo returns the player, pearls and key to the preceding state. Earn a single star per bonus reef to unlock new fin colours. Daily dives use the local calendar day. Players can improve their score without earning the same day twice.

## Before distribution

Preview the package on the target platform. Check persistence after a reload and the first minute of play on real touch hardware. Test small landscape and portrait views, a keyboard-only session, muted sound and reduced motion. The submission artwork and video previews are separate from the game build. Screenshots from version 2.0 show an earlier interface.
