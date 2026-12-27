# Frontend Design Guide

The executable contract lives in `client/src/design/spec.ts`; `tools/rules/design.ts` and `tools/rules/accessibility.ts` enforce tokens, fonts, colors, radii, line weights, shadows, breakpoints, type/layout geometry, motion, ARIA, headings, and voice. This guide keeps only the intent tests cannot decide.

## Design thesis

Restroom Radar is an **as-built drawing** of a campus: drafting paper, graphite linework, ruled title blocks, and monospace annotations for the things a person checks at the door. It is a wayfinding record, not a SaaS dashboard.

1. **Keep the structure.** Navigation, routes, flows, and data stay put. Redesign the sheet, not the building.
2. **Draft the components.** Cards are ruled panels with square corners. Page headers are title blocks. Dividers use the line-weight scale.
3. **Mapúa red accents.** The brand and action accent is Mapúa red; the separate fault tone stays reserved for closures, faults, and reports.
4. **Annotate real data.** Missing information reads `Unknown` (or `—` while loading); never invent a value.
5. **Speed comes first.** No drafting detail may slow someone looking for the nearest open restroom.

Not this: rounded cards, pills, gradients, glassmorphism, blurred shadows, floating navbars, or decorative CAD kitsch that adds no information.

## Voice

- Plain, specific, campus-grounded. Write like a student giving directions, not a marketing team.
- Short sentences with concrete nouns: building, floor, stall, door, bidet, soap.
- A little dry humor is allowed ("More poop is better", "what you're walking into"). Don't force it.
- Empty states explain the next action, not just "No results."
- When a rule is machine-checkable, move it into `client/src/design/spec.ts` or `tools/rules/` instead of adding prose here.
