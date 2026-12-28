# Pathle 2.9.0 · Ocean Journey

## Play and package

Open `pathle-2.html` on a static server in the GitHub project. The private playtest and the ZIP use `index.html` for this same entry point. The original mobile edition keeps its separate entry point and version manifest in GitHub.

Run `node --test tests/ocean2.test.cjs tests/straits.test.cjs` to check campaign parity, orientation, current and lock rules, the ticket and 365 days of daily dives. The expedition tests replay the 40 new boards, test long taps in both orientations and verify all 60 collectibles. Run `node scripts/pack-crazygames.cjs` with Node 18 or newer, zip and unzip installed. An optional output filename must be new. The packer copies only the files in the browser entry point and the images it needs, then verifies the archive.

For Basic Launch, use the contents of the resulting ZIP with `index.html` at the root. The project uses its original Pathle art with four newly generated backgrounds, custom vector symbols and an animated port merchant. Sounds are generated at runtime. There are no purchases, ad requests, remote scripts or analytics. This build has no Full Launch SDK integration.

## Controls

Draw from the fin and release to swim. A tap on any tile along the same row or column travels through pearls, keys and an unfinished exit. Walls, locked passages, jumps, a fragile crossing and the actual finish stop a straight tap. Reverse a stroke to correct ordinary steps. Once the route reaches a new pearl, doubling back keeps it. Use Undo to undo a pickup. Hold Undo to rewind several steps. Live mode swims as you drag.

Tap Haiko or press C to open the wardrobe. Switch between Fin colours and Outfits with the tabs or the left and right arrow keys. Three fin colours are available at the start. Bonus reef stars unlock the other four. Outfits unlock at adventure dives 2, 6, 12, 25, 50, 100, 200 and 500. A badge on Haiko opens the Outfits tab after an unlock. Only viewing that tab marks owned outfits as seen. Each card shows Haiko wearing the item. By level borrows a costume for the current area. Classic shows the original character. Choosing a collected outfit pins it across dives.

The rocket in Haiko’s thought bubble points to his dream. Select the bubble or the Pathle logo at any time for the story and ticket balance. Map, Hideout and Challenges open from the board. The question mark shows the controls and a visual guide to the eight expedition rules. Z undoes, H shows a hint, R restarts and M opens the adventure map. The map follows 17 chapters through Coral Coast, Tropical Islands and Open Ocean.

Select the gold Daily button or press D to start or resume today’s challenge. Each of the three beads lights up for a completed dive. Back or D returns to the previous puzzle. Completed daily challenges can be replayed for a better score. The pause menu keeps adventure, challenges, settings and instructions.

The Challenges menu includes Bonus reefs and Expeditions. Each of the eight expedition types has five levels. Its first lesson is always open. Each win in a type unlocks its next crossing. Tides and jellyfish advance on player moves. To let the tide change without cancelling the step, tap out and back. A hint is computed from the current state. Undo can reverse a spent crossing and restore both paired pearls.

The Hideout features six display slots. Select an earned collectible, then tap a spot to place it or tap the same spot again to clear it. Use Wear on accessories or wake colours. Locked rewards list the conditions for earning them. The story is available from How to play.

### Following a drawn route

The dashed line shows the remaining swim. If you pause or leave the tab, the route continues from the last completed move when you return. Rotation or a change to the size of the game keeps the same sequence of tiles. Undo stops the swim and reverses the most recent step. Restart clears both the route and the current attempt. After a swipe, a stationary touch on Pause or a pending swim’s Continue button also works if the browser omits the click. Scrolling or cancelling the touch discards it.

## Progress

Existing campaign IDs, board layouts and score thresholds are unchanged. Pathle 2 reads the same IndexedDB schema on the same origin. It uses atomic updates and keeps the existing backup slots. Unfinished routes are stored by mode and board in local storage. Daily runs expire at local midnight. Use Challenges to resume an expedition or bonus reef. Daily has a separate shortcut. Changing browser, site origin, profile or embedded storage partition can start a separate game. If persistent storage fails a visible message indicates that progress is session-only.

Ink trades training and adventure pearls for coins. Blue pays one per pearl, silver two and gold three. Improving the best price pays the difference. Existing saves include any unpaid training sales from recorded best scores. After 1,000 dives Haiko reaches Launch Lagoon and spends 7,000 coins on the Moon ticket. The rocket is waiting there. Rocket No. 7 is a souvenir. There is no separate building requirement.

The two former matching-game trophies remain in their original slots. They now unlock after selling 25 and 100 distinct adventure pearls. Old matching-game records still unlock the same rewards.

Every fifth campaign dive unlocks a separate bonus reef. Currents cost one move including the extra tile. Collecting a key opens the gate. Undo returns the player, pearls and key to the preceding state. Earn a single star per bonus reef to unlock new fin colours. Daily dives use the local calendar day. Players can improve their score without earning the same day twice.

## Before distribution

Preview the package on the target platform. Check persistence after a reload and the first minute of play on real touch hardware. Test small landscape and portrait views, a keyboard-only session, muted sound and reduced motion. The submission artwork and video previews are separate from the game build. Screenshots from version 2.0 show an earlier interface.
