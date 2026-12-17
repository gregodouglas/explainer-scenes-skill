# Designing a looping diagram

## Start from the question
The title is the question or claim the picture answers. Write the steps as a numbered list first, each as "who does what to whom". If a step has no "to whom", it belongs in a box's second line, not on an arrow.

Check facts before drawing. Arrow direction is a claim: draw who starts the exchange, and don't invent a call to make the layout neater.

## Patterns

| The reader wants to know | Layout | Motion |
|---|---|---|
| What happens, in what order | A straight run of steps: `d.flow`. Through zones or branching: numbered links between boxes (pattern 1) | `sequence` |
| How options differ | Four: 2x2 panels (pattern 2). Three: columns side by side (pattern 5). Identical layout in each, one line of text each | `send` or `cycle`, different in each panel; one shared event at the same time in every panel shows the difference |
| Who sends what to whom, in order (protocol, login, API call) | Parties across the top, lifelines, messages down the page with `d.lanes` (pattern 4); `group` for a phase | `sequence` over the messages |
| What sits on what | Layers with items and the links between them: `d.tiers`. One full-width box per layer: pattern 3 | `sequence` over the links (`d.tiers` does it), or `cycle` on the links that cross layers |
| How it gets out of hand, and the fix | Two panels, before on top | Many dots, then few |
| Who may pass | Links crossing a zone edge at a gate | Allowed dots pass; a refused one stops with `send(t, {to: .4, stay: true})` |
| What happens when, and who does what (roadmap, migration, rollout) | Phases down the page as bands, one column per team or track, built with `d.matrix` (pattern 6); options by feature and before/after are the same shape | A dot walks a timeline beside the bands; each phase pulses as it arrives |
| A loop that never ends (reconcile, OODA, CI) | Three to five boxes in a ring | One dot going round with `sequence` |

## Limits
- 5 to 12 objects, at most 9 numbered steps. Beyond that, make two pictures.
- Labels of one to three words. Box text: a name and up to five words.
- One colour per zone or panel, plus the accent for step numbers and the moving dot.
- Text 20px or larger at 1200 wide. Newsletters show it at about 600px, where 20 becomes 10.

## Size and loop
- 1200 wide. Height 1200 to 1500 suits newsletters and phones; 1200x675 suits slides.
- Allow about 1.2 seconds per step: 4 to 9 seconds. Simple traffic: 3 to 4.
- The first frame is the whole picture, because some mail apps show only that frame. Nothing may depend on motion to be understood.

## Spacing
- Place any row or column of similar objects with `d.grid` (`references/components.md`), and fit zones with `zone({ around })`. The rest of this section is for the few objects placed one by one.
- Columns for 1200 wide: two at 320 and 880, three at 220, 600 and 980.
- Three panels side by side are only 350px wide: put step badges on the links and the words in a numbered key under each panel (`d.badge` plus left-aligned `d.text`, as in pattern 5). A labelled dot (`send(t, { label })`) can carry a short value along the arrow.
- Link with a numbered label: leave 190 to 230px between box edges. Vertical: 150 or more.
- Zones: 30px or more around contents, and keep the top 60px free for the zone title. Stacked zones need 120px or more between them if a labelled link crosses the gap.
- Put link labels in the gaps between objects and zones, not on an edge: move them with `labelAt`, a fraction of the link's length from its start.
- A long link needs a clear path. Leave an empty gutter (80px or more) between columns and route it there with `bend` and `bendAt`, or move the two ends closer. Don't let it cross a zone's title.
- Fill the canvas evenly. If one side of a zone is empty, move objects in or narrow it. `check` reports zones under half full or lopsided, with the size to use. The picture is centred across the canvas and, with `size: [1200, 'fit']`, the height fits it, so neither needs working out.
