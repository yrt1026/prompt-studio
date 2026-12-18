# 0004 — Share the reference, not the workbench

- **Status:** accepted for [issue #8](https://github.com/yrt1026/prompt-studio/issues/8)
- **Date:** 2026-12-18
- **Extends:** [project boundaries](0003-project-boundaries-and-atlas.md)

## Why

A person comparing three dashboards may want only the colors of one chart. Asking for the whole dashboard in a new project also imports its business vocabulary, layout and behavior. Sending a URL to a local editor has a second problem: another browser has different settings, and an AI assistant might not reach that site at all.

The purpose of comparison is discovery. A person may recognize a preference only after seeing alternatives, or rule out all of them. No particular palette is a user requirement. A portable reference is one way to communicate that judgment, not a prerequisite for making it. The complete projects give each choice context.

## Boundaries

- Make each workbench fit its subject. FORMA retains its product-page controls; ATLAS can have layers, chart-specific tools and a side-by-side visual comparison. Share navigation and handoff conventions, not a mandatory panel layout or a universal editor schema.
- Curate entries for individual components **and** design decisions such as palettes and linked interactions. A specimen should use the same underlying visuals and behavior as the source, not a static crop or a second business-data source. Keep a way back to the source project. The library is not a package registry for installing those components.
- Separate the identity of the entry (`PS-ATLAS-CHART-001`) from the version of the reference contract (`v1`), the preset and the user's overrides. Do not assign a new identity to every adjustment. Do not repurpose an issued ID or silently reinterpret an existing version when defaults change incompatibly.
- The fragment carries validated design choices. Never include private notes, project snapshots, business records, browsing history or credentials in a shared link. A reader must be able to open the fragment from a clean session without applying it to their own saved work. Invalid or unsupported combinations must fail visibly rather than substitute an unrelated design.
- The link requires access to a compatible static build. Also offer a standalone prompt, a palette-only description, human-readable Markdown, machine-readable JSON and visual evidence. A PNG records a still, not the interaction contract. Describe interactions in words. A scoped instruction is not a promise of identical output from any particular model.

## Alternatives and costs

[Storybook's URL args](https://storybook.js.org/docs/writing-stories/args) and [static builds](https://storybook.js.org/docs/sharing/publish-storybook) are useful precedents. A second component explorer would duplicate the existing routes, renderers and project navigation without providing the domain-specific instructions. Retain the React/Vite shell and use a local, MIT-licensed dependency for PNG capture rather than adding a screenshot server. Browser font and SVG support can affect captured pixels. Test actual exports, not just the presence of download controls.

Hand-curating each item costs more than listing every selectable node, but keeps the library about reusable ideas. Multi-item collections, an infinite canvas and code generation are separate decisions, not dependencies of this step.

## Acceptance path

Compare the same ATLAS trend across presets and describe a difference in ordinary language. For the optional handoff, pick any preset, change the line, then send the reference to a second, clean browser. Compare the rendered path, colors, parameters and text. Ensure the palette-only instruction does not request a dashboard. Open the files without the app and check that the image, scope and specs agree. Return to the original project and verify its settings and snapshots are undisturbed. Repeat for a FORMA reference and test narrow screens and denied storage.
