# Physix 3D architecture

Physix 3D is a Vite + React application. The UI keeps the vintage field-book styling, while learning state and browser persistence live outside the page components.

## Folder map

- `src/fieldbook/` contains the application shell, routes, lesson pages, notebook, and presentation-specific styles.
- `src/learning/` contains experiment modes, challenge rules, question data, mistake-book state, and the mandatory reflection step.
- `src/components/textbook/` contains the PDF textbook reader and its reusable reader controls.
- `src/components/` contains shared UI and experiment selection components.
- `src/config/` contains environment-derived configuration. Deployment values use `VITE_*` variables.
- `src/lib/storage/` contains safe browser-storage helpers.
- `src/lib/api/` contains the typed HTTP boundary used by future server-backed features.

## Challenge lifecycle

Opening an experiment creates a lightweight lab session, not a quiz lock. Explore, Inspect, and Walkthrough remain available. Selecting Challenge creates a run and locks navigation and the other modes. Answers are graded only after the final submission. The results screen requires a written learning reflection. The lock is released only after that reflection is saved.

The mistake book stores missed concepts, not every click. A later challenge for the same experiment focuses on unresolved concepts. Results and explanations are shown together at the end so the student is tested before seeing the answer.

## State and persistence

`src/learning/journal.ts` is the single business-state boundary for lab sessions, challenge runs, points, and mistakes. `reflection.ts` stores completed reflections separately so they remain available in Notebook after a lab is closed. `useLabNote.ts` handles free-form notebook notes. All new storage paths use `safeStorage.ts`, which converts blocked or malformed browser storage into a recoverable UI state.

## API boundary

Use `apiRequest<T>()` from `src/lib/api/client.ts` for future HTTP calls. It provides JSON encoding, response parsing, network errors, HTTP status errors, and an `ApiError` with status and response details. Components should call feature-level services rather than calling `fetch` directly.

## Error handling

The lab has a WebGL error boundary and the textbook catches PDF loading/rendering failures. Storage helpers return safe fallbacks, while the API client throws typed errors for a feature to present. Keep user-facing recovery actions close to the failed feature and avoid silently dropping student work.
