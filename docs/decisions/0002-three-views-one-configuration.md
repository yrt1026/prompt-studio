# 0002 — Three views, one local configuration

**Status:** Accepted for the FORMA AUDIO demo. Supplements [0001](0001-demo-scope-and-worker-boundary.md).

Use hash routes (`#map`, `#preview`, `#studio`) rather than hiding parts of one dashboard. The map teaches six stable prompt-to-element links, the preview is the interactive site, and only the workbench renders controls and comparison. These are views, not access levels. Native fullscreen is optional and requested only on a user gesture.

The configuration is authoritative. All views render the same product component. The device frame is a viewing aid in the workbench only. Manual wording replaces the prose of a block, not the generated parameter clause or product content. Regenerating each clause on every change prevents a saved text snapshot from pinning an old value.

Persist only the versioned, validated settings and selected element in browser storage. If storage fails, the in-memory session still works. The UI does not run a worker or persist histories; the independently tested adapter remains the integration boundary. This trades model execution and cross-device sync for a deterministic demo that works on a static host.
