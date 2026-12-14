# Pathle Visual Standard 1.0 — DEV 1.5.66

## Accepted design reference

The approved 2.5D Ocean Journey style is bright, warm, playful and layered:
reef turquoise (#2ed4e4), deep navy (#042f68), ice-blue rims (#a7f6fb),
and warm reward gold (#fff2b3). Haiko must remain an independent asset,
never baked into a background. These decisions apply to Daily Challenge
and Treasure Hunt equally.

## Implementation completed

- Both playable boards now render **one continuous water texture** on the
  board instead of an independent glossy 3D tile per cell. Every logical
  tile remains an independent input/control and receives a faint grid edge.
- Current, visited, mistake, obstacle, goal and treasure cues remain distinct.
  All terrain art is still selected through the existing visual-assets
  environment registry, so future Space artwork can replace the ocean.
- The enlarged water background is cropped to hide the original single-tile bevel.
- Both modes use the same red pirate-map X: Treasure Hunt's replaceable SVG
  goal matches Daily Challenge's existing illustrated goal.
- Treasure Hunt's previously dark empty areas use softly blended reef
  artwork, particularly around small tutorial boards.
- Treasure Hunt navigation, counters, instruction ribbon and buttons now
  use the same Ocean Journey blue/gold palette, rounded corners and shadows
  as Daily Challenge.
- Daily and Treasure Hunt results cards share the same ocean presentation.
  The change is CSS-only; all game rules and save data remain unchanged.
- Reduced-motion and narrow-screen accommodations were retained.
- Browser tests verify that the board has the water artwork and that ordinary
  cells no longer repeat the image, at both 390px and 320px widths.

## Connected reef and beach terrain (DEV 1.5.67)

- The new visual-assets renderer groups 4-connected cells with the same
  coral or beach terrain into one drawing region.
- It removes interior seams, draws only the exposed outside edges, and
  places occasional coral branches or shells across each landmass.
- The landscape overlay is decorative and pointer-events:none; every
  underlying tile remains the same accessible playable cell.
- Daily and Treasure Hunt invoke the same grouping function. A ResizeObserver
  updates outlines when mobile dimensions change.
- Custom visualTerrain beach tiles render as connected sandy shores when
  present. The game generator does not invent new blocked tiles or beaches.

## Explicit non-goals

- Replacing all existing world/area map illustration assets is not needed:
  their unique geography and navigation remain unchanged.
- Android real-device validation, commercial launch, Apple/Google store
  packaging, privacy, monetization and localization have separate release
  gates; do not mark them complete based on these graphic changes.

## Acceptance checklist

1. Daily Easy/Medium/Hard boards remain fully visible on a 320px phone.
2. Treasure tutorial and Coral Coast boards have the same continuous water.
3. Goal, fin, pearls and coral are clear with adequate visual separation.
4. Daily visited/current/wrong state differences are apparent.
5. The map and area image scroll positions remain unchanged.
6. Buttons, result dialogs and the guide have usable keyboard focus.
7. Reduced-motion mode disables purely decorative transitions.
8. Manual Android and tablet review before merging to main.
