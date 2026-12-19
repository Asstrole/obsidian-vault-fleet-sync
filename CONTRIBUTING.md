# Contributing to Vault Fleet Sync

Bug reports, feature suggestions, and pull requests are welcome.

## Development Setup

1. Clone the repository and install dependencies:
   ```bash
   npm ci
   ```
2. Run type-checking and the production bundle build:
   ```bash
   npm run build
   ```
3. Run ESLint (`eslint-plugin-obsidianmd` + TypeScript checks):
   ```bash
   npm run lint
   ```
4. Run the unit test suite:
   ```bash
   npm test
   ```

## Guidelines

- Keep all filesystem writes atomic and covered by rollback snapshot tests in `test/syncEngine.test.mjs`.
- Preserve secret scrubbing on `data.json` sync paths so credentials, tokens, and API keys are never copied across vaults silently.
- Avoid the CSS important flag in `styles.css`; scope selectors under `.vfs-matrix-root` or `.modal.vfs-modal-wide` and use native Obsidian CSS variables.
