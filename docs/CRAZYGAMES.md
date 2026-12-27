# Pathle 2.0.0 · Ocean Journey

## Play and package

Open `pathle-2.html` on a static server in the GitHub project. The private playtest and the ZIP use `index.html` for this same entry point. The original mobile edition keeps its separate entry point and version manifest in GitHub.

Run `node --test tests/ocean2.test.cjs` to check campaign parity, orientation, current and lock rules, the ticket and 365 days of daily dives. Run `node scripts/pack-crazygames.cjs` with Node 18 or newer, zip and unzip installed. An optional output filename must be new. The packer copies only the files in the browser entry point and the images it needs, then verifies the archive.

For Basic Launch, use the contents of the resulting ZIP with `index.html` at the root. All art is from this project's existing Pathle assets. Sounds are generated at runtime. There are no purchases, ad requests, remote scripts or analytics. This build has no Full Launch SDK integration.

## Controls

Drag the fin, select an adjacent tile or use the arrow keys. Collect all pearls and finish on the red X. Use Z to undo, H for a single recommended step, R to restart and M to open Water World. Menu contains audio, reduced motion, the story, Daily dives and Pearl Pairs. The map offers chapter jumps, ten dives per page, and the three training boards.

## Progress

Existing campaign IDs, board layouts and score thresholds are unchanged. Pathle 2 reads the same IndexedDB schema on the same origin. It uses atomic updates and keeps the existing backup slots. The latest unfinished route also uses local storage. Changing browser, site origin, profile or embedded storage partition can start a separate game. If persistent storage fails a visible message indicates that progress is session-only.

The first training pearl pays one to three coins based on the best recorded training result. Additional training levels teach the rules. A better campaign result pays only the difference. The Moon ticket requires 1,000 campaign clears and at least 7,000 earned coins. In the Hideout, rocket construction advances every ten dives.

Every fifth campaign dive unlocks a separate bonus reef. Currents cost one move including the extra tile. Collecting a key opens the gate. Undo returns the player, pearls and key to the preceding state. Earn a single star per bonus reef to unlock new fin colours. Daily dives use the local calendar day. Players can improve their score without earning the same day twice.

## Before distribution

Preview the package on the target platform. Check persistence after a reload and the first minute of play on real touch hardware. Test small landscape and portrait views, a keyboard-only session, muted sound and reduced motion. The submission artwork and video previews are separate from the game build.
