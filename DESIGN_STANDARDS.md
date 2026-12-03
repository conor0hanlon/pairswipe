# Design and interaction standards

Version 1.0 | 2026-12-02 | Standing project standard

Apply to every new feature, UI change, optimization, review and handoff. This supplements existing project requirements; it is not authority to redesign or remove functionality.

## Non-negotiables

- Preserve all existing features, workflows, integrations, data, controls, supported platforms, offline behavior and approved visual identity. Baseline before changing anything; no silent regressions.
- Every animation must serve feedback, spatial context or meaningful state change. Frequent actions, keyboard shortcuts and filters respond immediately; never gate state updates or input on motion. Preserve scroll, focus, selection and camera context unless deliberately changing them.
- Prefer native controls, accessibility semantics and gestures. No new framework or dependency solely for polish.

## Motion and interaction

- Custom UI defaults: press/release 100–160 ms, tooltip transitions 125–200 ms, dropdown/popover 150–250 ms, ordinarily under 300 ms. Native transitions and authored game animations are exceptions. Use strong ease-out (e.g. cubic-bezier(0.23,1,0.32,1)) for immediate feedback, ease-in-out for repositioning; avoid sluggish ease-in.
- Where suitable, compress custom buttons to scale 0.97 on press without shifting layout or hit targets. Popovers start near scale 0.95, anchored to trigger; center modals. No scale-from-zero or duplicated native feedback.
- Make gestures interruptible/reversible with retargetable transitions or springs; preserve cancellation, thresholds and momentum. For custom web drag, handle capture/cancel/lost capture and ignore extra contacts only for single-pointer interactions. Preserve deliberate multitouch; calibrate flick velocity and boundary damping to actual platform units.
- Delay first hover tooltip if useful, show adjacent tooltips immediately; essential controls must not depend on hover. Gate hover effects to fine hover-capable pointers. Toasts must not block input or hide important errors; handle stacking, announcements and hidden-tab timers. Haptics only where meaningful.
- Respect reduced motion, VoiceOver/screen readers, keyboard/focus, contrast, scalable text and accessible touch targets. Remove unnecessary spatial travel while retaining clear state indicators.

## Performance and craft

- Profile before structural optimization. Measure input latency, frame/render time, CPU/memory and startup on representative devices/load. Aim for refresh-rate-appropriate motion; do not guarantee frame rate or GPU acceleration without measurement.
- Web: prefer transform/opacity where compositor-friendly; avoid animating layout, unnecessary blur, per-frame ancestor CSS variables and global transition rules. CSS animation is not automatically off-main-thread. Use display-synced rendering for custom animation where appropriate.
- Native: scope animation transactions to affected controls; don't translate CSS literally. Avoid unrelated view invalidation, repeated sorting/decoding, refresh races, and unnecessary redraws. Preserve cached/last-known-good data, progress/error/retry states.
- Games: distinguish menus/UI from gameplay animation, physics and art. Never delay input for polish or change simulation, collision, balance, co-op, control mapping, authored animation/hit windows or level content without separate approval. Preserve essential telegraphs under reduced motion; offer alternatives to decorative shake/flashes when appropriate.
- Maintain coherent typography, spacing, iconography, colors and hierarchy. Ship strong defaults. Inspect actual screens at normal speed and 2–5x slowed where feasible; test light/dark, representative screen sizes and target input modes. Learn from excellent applications and articulate why each detail works rather than copying fashion.

## Mandatory verification

1. Inventory existing features, canonical build/source paths, baseline behaviors and representative screenshots/recordings before runtime edits.
2. Use isolated branches/PRs under existing project rules; keep polish separate from backend, functionality and migrations.
3. Run required existing checks and add focused regression coverage. Test repeated actions, cancellation, navigation, focus, background/resume, errors/offline, reduced motion and supported devices/input modes. Compare actual visuals and measured performance to baseline. Source checks alone do not establish visual/device approval.
4. PR/handoff must state purpose, features preserved, exact tests and results, before/after evidence where applicable, measurements or reason not measured, residual risks and untested conditions. Reviewers must reject feature loss or unexplained regressions.
5. Preserve approval/merge/deployment rules. Never claim unperformed tests, builds, visual reviews or deployments. Documentation-only changes do not require runtime edits; report checks not run.

## References

Based on the supplied Emil Kowalski notes and [his essays](https://emilkowal.ski/). See [Apple HIG motion](https://developer.apple.com/design/human-interface-guidelines/motion), [SwiftUI animations](https://developer.apple.com/documentation/swiftui/animations), [web animation performance](https://web.dev/articles/animations-guide) and [WCAG](https://www.w3.org/WAI/standards-guidelines/wcag/). Timing values are illustrative defaults, not overriding platform or accessibility requirements.

## Project-specific application

Preserve iOS/tvOS pairing, connection, synchronization, remote/focus navigation, existing swipe thresholds and failure/reconnect states. Swipe follows the finger, reverses/cancels naturally and never waits for animation.
