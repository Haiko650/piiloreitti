# Haiko’s Path of Pearls 3.5.0

## Play and package

Open `pathle-2.html` on a static server in the GitHub project. The private playtest and the ZIP use `index.html` for this same entry point. The original mobile edition keeps its separate entry point and version manifest in GitHub.

Run `node --test tests/ocean2.test.cjs tests/straits.test.cjs tests/swim-plan.test.cjs tests/coast33.test.cjs tests/channels34.test.cjs tests/audio35.test.cjs` to check campaign parity, orientation, current and lock rules, the ticket and 365 days of daily dives. The expedition tests replay the 40 new boards, test long taps in both orientations and verify all 161 collectibles. Run `node scripts/pack-crazygames.cjs` with Node 18 or newer, zip and unzip installed. An optional output filename must be new. The packer copies only the files in the browser entry point and the images it needs, then verifies the archive.

For Basic Launch, use the standard ZIP with `index.html` at its root. The game has no ad calls, remote scripts, analytics or purchases in this build. The art includes Haiko’s own character sheet adapted for transparent game sprites, a new rock tile, custom costumes and the animated pearl merchant. The seven local MP3 files in the sound manifest travel with the ZIP. Serve the files over HTTP or HTTPS so the browser can load the audio.

## Sound

The first tap or key press enables playback when Sound is on. Open Menu, Settings, Sound mix to balance Music, Waves, Effects and Haiko or listen to the pearl run, whirlpool, victory and voice. Zero silences one channel. The main switch remembers all four levels. Sound stops in the background and during an SDK video. A missing track does not prevent play.

The score follows Coral Coast, Tropical Islands and Open Ocean. Medal dives use the vault theme and liftoff uses space. New areas may set the music key to reuse a theme. Only the current music, water and short effects bank need to stay decoded. The effects bank contains 18 game sounds and six wordless reactions from the selected Haiko B performance. The client plays pickups on actual moves and cancels pending cues on a dive change.

### Audio source record

All seven tracks in `shore/audio` were made for this game from original generated audio in the December 2026 sound sessions. Music edits are `reef.mp3`, `islands.mp3`, `deep.mp3`, `vault.mp3` and `space.mp3`. The water bed `sea.mp3` layers surf and underwater motion. `fx35.mp3` combines edited water and reward sounds, pitched pearl notes, a warmer victory chord and the selected Haiko B takes. The swim effects use the same water source. The encoded cue boundaries in `js/pearl-audio.js` include silence guards. The packer includes only the named production tracks. No third-party sample pack or streaming audio is used.

## Controls

Draw from the fin, then release to swim. Plan shows the projected total and a ring marks the landing. A completed route within the gold target glows gold. The fin, collected pearls and actual moves stay unchanged during planning. This also applies to older saves with live swim enabled.

A red tail prevents the whole route from playing. Drag from the ring or an earlier step to correct it, retrace to the ring while still drawing, or tap the original fin to clear the draft. A paused or reloaded invalid plan stays editable. A tap along a row or column can cross pearls, keys and an unfinished exit. A current or portal ends a straight tap on the landing. Reversing an ordinary step edits the line. Returning from a pickup or moving to advance a patrol or tide still counts.

Tap Haiko or the purple shirt, or press C. Use Fin colours, Outfits or Pose. Three fin colours are available at the start. Bonus reef stars unlock the other four. A badge on the shirt opens a page with new outfits. Viewing a page marks its earned outfits as seen. Use the arrows or selector to browse. By level cycles through earned costumes. Classic hides them. Choosing one pins it across dives. Eight poses include four individual character illustrations from Haiko’s character sheet. Apparel fits the pose and the fin independently follows the route.

The rocket in Haiko’s thought bubble points to his dream. Select the bubble or the game logo for the story and ticket balance. Map and Hideout open from the board. The question mark shows the controls and a visual guide. R restarts and M opens the adventure map. The map shows completed dives across 17 chapters through Coral Coast, Tropical Islands and Open Ocean. The scenery fades between seas behind one continuous route.

Corals, islets and rocks block movement. Enter a current or ride a turtle to travel an extra tile per chevron in one move. Dive 5 introduces one chevron, dive 10 two and dive 26 three. Collect a key to unlock the gate from dive 14 and catch a turtle from dive 18. Crabs from dive 22 and jellyfish from dive 31 block their tile and the next position marked with a warning triangle. They move with each step.

The first 100 dives have named layouts. Dives 10, 20, 30, 40 and 50 combine familiar rules and grant a permanent Coast medal on any clear. Each of these five dives has illustrated terrain and an open chest in place of the red X. The medal peeks out of the chest and rises when all items have been collected. On arrival, the game records the result first and then shows a short celebration. Tap anywhere, press Enter or Escape, or wait for the results. Reduced motion and low graphics give a static reveal. Replays show the prize without awarding it a second time. Tap the medal on the result screen to pin it to the Hideout button. Change or remove the pin in Hideout under Medals. Daily outfits and the ticket economy stay independent.

Dive 51 introduces whirlpool pairs. Enter either spiral in one move. Release there or drag to the glowing ring to keep drawing from the other spiral. The wake breaks at the jump. Currents join the puzzle from dive 56. Dive 60 also needs a key and a way around a crab.

Dive 61 introduces tides that change with moves. The check or cross predicts the next step, including steps in an unfinished plan. Moves 1, 4, 5, 8 and 9 are open and the same four-step cycle repeats. When a crossing fails, the message gives the next open move. Draw from the ring, move away and back, then cross on green. Dive 66 adds patrols to this lesson. Both mechanics appear together on 16 dives starting at 70. The 32 whirlpool courses include 17 compulsory crossings and 15 shortcuts. The 34 tide courses include 19 compulsory crossings and 15 shortcuts. On each optional crossing, the longer route can still finish, but goes over the gold limit. Haiko demonstrates each mechanic on its first lesson. Replay the example from the question mark on any board containing the tile.

Select the gold Daily Challenge button or press D to start or resume today’s challenge. Each of the three beads lights up for a completed dive. Back or D returns to the previous puzzle. Completed daily challenges can be replayed for a better score. The pause menu keeps adventure, challenges, settings and instructions.

The Challenges menu includes Bonus reefs and Expeditions. Each of the eight expedition types has five levels. Its first lesson is always open. Each win in a type unlocks its next crossing. Tides and jellyfish advance on player moves. To let the tide change without cancelling the step, tap out and back.

Haiko’s Hideout groups the 161 rewards into Journey, Medals, Trails and Outfits. Each collection puts earned items first. Tap an owned trail or costume to equip it. New finds appear with a burst of light on the result screen. The first launch opens a short skippable story. Replay it with the logo and Watch intro.

### Following a drawn route

An aqua line previews a draft. The dashed line shows the remaining swim. Straightaways accelerate and turns slow down and bank. The reduced-motion setting disables banking, wake effects and transitions. If you pause or leave the tab, the route continues from the last completed move when you return. Rotation or a change to the size of the game keeps the same sequence of tiles. Restart clears both the route and the current attempt. After a swipe, a stationary touch on Pause or a pending swim’s Continue button also works if the browser omits the click. Scrolling or cancelling the touch discards it.

## Daily wardrobe

The three daily puzzles award one permanent outfit on the first successful finish of Hard after Easy and Medium. A repeat can improve the score. There are 104 outfits. A player can collect them all without ads. The order follows the original collection. On upgrade, the campaign wardrobe is retained as a fixed starting count and past daily completions also count. Later campaign progress only affects the adventure rewards. The Luminous Pearl still requires seven completed days.

## Optional CrazyGames build

For SDK testing after Basic Launch, use `node scripts/pack-crazygames.cjs --full` and test the resulting separate ZIP in CrazyGames Preview. Only this build includes the official SDK v3. A video request requires the CrazyGames environment. The game stays playable without it. A Full Launch still needs platform checks and approval.

After finishing all three dives, open Today’s results for an optional video to get the next named outfit once that day. Both choices have the same weight. Only `adFinished` grants the item. The atomic update checks the day, reward ID and prior claim. Cancellation or an error never removes the daily prize. The second placement is the transition after a first win on every fifth adventure dive, when choosing Next dive after at least four minutes of active play in the session. A three-minute cooldown applies after a shown video. SDK limits also apply. No ad is attached to navigation, retries or ongoing play.

Verify both placements with the CrazyGames preview tools and a test ad. Check muted audio, denial, missing inventory, game data and user account requirements on the platform before any monetized release. Full Launch and revenue are not enabled by a ZIP alone.

## Progress

Campaign IDs, earned rewards and previous grades carry over. Personal move records are retained on unchanged layouts. An unfinished route on a redesigned board restarts at the same dive. The game reads the same IndexedDB schema on the same origin. It uses atomic updates and keeps the existing backup slots. Unfinished routes are stored by mode and board in local storage. Daily runs expire at local midnight. Use Challenges to resume an expedition or bonus reef. Daily has a separate shortcut. Changing browser, site origin, profile or embedded storage partition can start a separate game. If persistent storage fails a visible message indicates that progress is session-only.

Ink trades training and adventure pearls for coins. Blue pays one per pearl, silver two and gold three. Improving the best price pays the difference. Existing saves include any unpaid training sales from recorded best scores. After 1,000 dives Haiko reaches Launch Lagoon and spends 7,000 coins on the Moon ticket. The rocket is waiting there. Rocket No. 7 is a souvenir. There is no separate building requirement.

The two former matching-game trophies remain in their original slots. They now unlock after selling 25 and 100 distinct adventure pearls. Old matching-game records still unlock the same rewards.

Every fifth campaign dive unlocks a separate bonus reef. Each of the 133 gated bonus reefs requires the key to reach X. Earn a single star per bonus reef to unlock new fin colours. Daily dives use the local calendar day. Players can improve their score without earning the same day twice.

## Level verification

Edit the first 100 dives in `js/coast33.js`. The optional fifth chart value adds the largest attainable gold margin to the shortest solution. Tests check every move count up to the grading limit. This only changes the target displayed on the board. The verification tests replay every chart and traverse all reachable states in both directions to catch accidental dead ends. In 3.4 only layouts 51 through 100 change revision. Routes in progress on those layouts restart on their original dive. Earlier saves keep all completed dives, medals and coins. The map shows a previous medal without assigning the old move count to a new layout. Real best moves for the new charts live in `extensions.ocean2.coast33`. The shared classic ledger stores a grade-equivalent score in its original units. The number of pearls per dive stays fixed, so a replay can only pay a positive difference.

For the other 900 levels and bonus reefs, run `node scripts/build-charts.cjs` to regenerate `js/chart-levels.js`. The deterministic builder preserves campaign move targets and checks routes before shipping. The game loads the saved layouts directly. The verification suite disconnects every gate to test that the exit becomes unreachable. It also checks traversable water and replays solutions through currents and patrols. The 1,000 adventure dives include 250 gated exits, 505 rides including 171 turtles, 95 crab encounters and 96 jellyfish patrols. The 200 bonus reefs include 133 rides.

## Before distribution

Preview the package on the target platform. Check persistence after a reload and the first minute of play on real touch hardware. Test small landscape and portrait views, a keyboard-only session, muted sound and reduced motion. The submission artwork and video previews are separate from the game build. Screenshots from version 2.0 show an earlier interface.
