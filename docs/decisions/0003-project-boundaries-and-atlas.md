# 0003 — Preserve individual projects and share the studio shell

- **Status:** accepted for the second project, [issue #6](https://github.com/yrt1026/prompt-studio/issues/6)
- **Date:** 2026-12-18

## Context

The first project, FORMA AUDIO, teaches relationships between a prompt and a small product page. Increasing its complexity would make it a worse introductory example. The second project, ATLAS, must work as a commercial analytics interface even when the studio tools are not visible. A chart needs different controls, states and inspection targets from a pair of earbuds.

## Decision

- Keep the projects in one application and repository. The archive and navigation belong to the shell. Each project owns its rendering, prompt vocabulary, settings schema and defaults. Preserve the three existing FORMA fragment URLs and its original browser storage key. ATLAS uses its own routes and versioned settings; resetting one project must not reset the other.
- Keep [the three views](0002-three-views-one-configuration.md). Start from a functioning preview, then annotate that same interface. The diagram and workbench need stable component IDs and inspection behavior, not a second illustrative dashboard or a model call. Reference views used for comparison are read-only.
- Keep the business data and the visual settings separate. The ATLAS shop is fictional and uses a fixed reporting window. Totals, trends and order details come from local example orders, never from supposed live services. Period and channel determine the report; a day chosen on the plot narrows the ledger, not the period totals. A refund remains discoverable in the ledger but does not count as sales.
- Use D3 shape primitives for addressable SVG paths and TanStack Table for headless table behavior. Keep chart composition, keyboard interaction, themes and inspectors under project control. Ship fonts and icons locally with license notices. No external requests are required to view a project.

## Trade-offs

We deliberately avoid a universal page schema, plug-in runtime and server migration. A rule that applies only to a chart stays in ATLAS. Promote capabilities to shared modules as the same behavior is required across projects. The browser stores choices on the current origin only. Changing the host, port or browser does not transfer settings.

## Acceptance path

Open the archive, inspect the original product with a previously saved setting, then open ATLAS. Filter by period and channel, select a day, and inspect an order. Locate the trend line in the diagram, adjust it in the workbench, compare saved settings and inspect the result in fullscreen. Revisit FORMA, reload and confirm the original preference remains intact. Repeat the critical path at narrow width and with persistence unavailable.
