# web-undo-history

Structural-sharing undo/redo stack with transaction grouping, patch caps, and snapshots for JSON-like state.
Written in TypeScript for browser-first web applications and edge runtimes, it runs locally and its test suite is fully testable offline.

## Problem

Storing whole snapshots per keystroke wastes memory. This history stores leaf patches, groups transactions into single undo steps, and caps retained history.

## Quickstart

1. Install:

```bash
npm install
```

2. Track state:

```ts
import { UndoHistory } from 'web-undo-history';

const history = new UndoHistory({ text: '' });
history.transact((draft) => ({ ...draft, text: 'hello' }));
history.undo();
```

3. Run checks:

```bash
npm run lint && npm test && npm run build
```

## Architecture

`diffObjects` emits leaf patches for plain objects (arrays patch whole when changed). Undo applies inverted patches in reverse order, preserving structural sharing for untouched branches. Oversized transactions fall back to a whole-value patch.

## Usage

```ts
const patches = history.commit(nextState);
const undone = history.undo();
const redone = history.redo();
```

Exports are `UndoHistory`, `diffObjects`, `applyPatches`, `applyPatch`, and `invertPatches`.

## License

Apache-2.0. See [LICENSE](LICENSE).
