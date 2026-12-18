# 0005 — Discover a visual choice before asking for its name

- **Status:** proposed in [project 03](https://github.com/yrt1026/prompt-studio/issues/10)
- **Builds on:** [project boundaries](0003-project-boundaries-and-atlas.md) and [portable references](0004-portable-visual-references.md)

## The question

A visitor can point to a row at the top of a page, but may not know the words “navigation bar”. They may also be unsure whether they like its shape, how much of the picture shows through, or the picture itself. A list of professional terms assumes the answer to both questions. A complete theme switch changes too many things at once to tell them apart.

## Decision

Use one fictional electric grand tourer, VELA GT, as a shared subject. Show the finished page first. Keep product interactions, such as looking at the other side of the car, separate from changing the way the page presents the car. No sign-up, pretend order, real vehicle specification or inference request is needed.

- **Discover.** A visitor can start with a finished example or look for a familiar phrase in the library. A VELA entry points back to a specific part of the real composition, not a disconnected engineering sheet.
- **Name.** In the diagram the person can select what they see, or go in the other direction by selecting a description. Keep the number, name, effect and wording together. These are authored associations, not a claim about how an AI model inferred the interface.
- **Compare.** In the workbench, keep the subject and other choices stable. Change how text and image share the opening, the background behind the navigation, the lettering, the image tone, the story layout or the arrangement of figures. Effects may be combined but a preference is never inferred from a visit. Seeing what to avoid counts as a useful result.
- **Express.** Offer a short sentence about one part as well as a description of the current combination. The user should not need to know a color code or a framework to ask for a different treatment. Technical exports for existing v1 specimens remain available, with their original identities and defaults.

## Boundaries and trade-offs

Retain the React/Vite shell and reuse the same showroom scenes in the page and the exploration tools. A separate, validated local state keeps experiments from changing FORMA or ATLAS. Use a small set of local, licensed views of the same vehicle instead of a live 3D runtime. This gives up arbitrary camera motion in exchange for art-directed framing and an offline-capable static build without a new client dependency. See [image credits and modifications](../../public/vela/CREDITS.txt); the application license does not replace third-party rights.

The existing works remain available for comparison. We are not standardizing every older workbench, building a component marketplace, or promising an exact recreation across models.

## Acceptance

Find the navigation by everyday words. Point to that part in the opening image. Compare a clear background with a blurred panel without changing the car, say which quality changed, copy the wording and see it on the complete page. Repeat with a different part, narrow screen and keyboard. Reopen the page and reset only VELA; prior work must remain untouched. With storage refused, changes can survive navigation within the running app but not a reload.

## Reference choices

The Polestar 5 introduction moves from a grand tourer to individual design and construction decisions.[11] The Lucid Air page pairs a short set of figures with features and a later, more detailed comparison.[12] These suggest two different ways to read the same car: linger on the shape, or scan a few numbers. They are design references only. No manufacturer images, text, logos, specifications or source code are included.

The source for the vehicle views is Car Concept, modeled and textured by Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH, under CC BY 4.0. Logos and trademarks are excluded.[13][14] Attribute the adapted work, link its license and identify the modifications; no endorsement is implied.[15]

## Sources

[11] https://www.polestar.com/us/polestar-5
[12] https://lucidmotors.com/air
[13] https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/6927e3f720516e33929f0361d564a2c075f4b3d2/Models/CarConcept/metadata.json
[14] https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/6927e3f720516e33929f0361d564a2c075f4b3d2/Models/CarConcept/LICENSE.md
[15] https://creativecommons.org/licenses/by/4.0
