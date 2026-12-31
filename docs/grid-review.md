# When an AI reviewer should say “keep it”

[中文](grid-review.zh-CN.md) · [Watch the demo](media/ui-guardian.mp4)

A reviewer sees a hand-written CSS grid next to a shared Grid component. A seemingly helpful change would swap the div for Grid with three columns. In this example that change would break a sidebar.

## Two snippets, one candidate, different decisions

The [fixtures](../packages/reviewer/fixtures.ts) describe a panel with `160px 1fr 2fr` and a set of options with `repeat(3, 1fr)`. The [component](../packages/demo-ui/src/index.tsx#L37) takes a number of columns and emits equal tracks with `minmax(0, 1fr)`. The type tells us what we can pass. Reading the implementation tells us why the sidebar cannot be preserved by a column count alone.

The [scanner](../packages/reviewer/scan.ts) parses complete JSX files but limits findings to relevant changed lines. The reviewer asks a read-only MCP tool for a candidate and checks the indexed prop names. A hard layout constraint overrides even a well-formed model recommendation. Dynamic tracks, missing evidence and unsupported CSS go to a human. Nothing is rewritten.

## A regression hiding in a negative rule

“Not repeat” does not mean “unequal”. The old rule treated `1fr 1fr` and `var(--tracks)` like the fixed sidebar. The [regression tests](../packages/reviewer/review.test.ts) now separate recognized equal tracks, known incompatible tracks and unknowns. Try `npm run review`: CustomTracks gets KEEP while Options gets VERIFY. The saved model run on the homepage instead suggests REUSE for Options. That difference is intentional: the offline scanner does not approve a replacement on syntax alone.

Even equal tracks need testing. Long unbreakable content can behave differently with a zero minimum. Test narrow screens, gap and overflow before accepting the suggestion. Six synthetic changes make this distinction easy to reproduce; they cannot estimate a production false-positive rate.
