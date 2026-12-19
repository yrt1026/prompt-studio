# 0001 — Demo scope and worker boundary

- **Status:** accepted for the first prototype
- **Date:** 2026-12-18

## Decision

The first Prompt Studio prototype is a workbench for iterating on frontend-generation prompts. It keeps the page layout and visual style as separate axes:

1. A shared product-showcase layout provides stable content and element IDs.
2. Style presets provide visual tokens such as color, typography posture, density, radius, and shadow.
3. Page controls such as device frame and hero alignment remain independently adjustable.
4. Prompt blocks are generated from the current configuration and can be manually corrected before a run.

The demo uses a deterministic local adapter. The `WorkerAdapter` interface separates the UI from model integrations; the UI must not depend directly on a model SDK or secret.

## Why

This keeps the first artifact useful without pretending that local fixture output is a real model result. It also lets us compare style changes against one shared layout and preserve the exact assembled prompt that would be sent to a worker.

## Consequences

- The current preview is intentionally a local fixture and is labelled as such.
- A future real worker must return a stable run ID and may add assets, metadata, element inventory, and prompt mappings.
- Layout and style controls should not be merged into one opaque prompt string in the data model, even though they are assembled into a worker prompt at the boundary.
