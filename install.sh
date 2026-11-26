#!/usr/bin/env bash
# ErgoDesign Installer Wrapper for Linux & macOS (delegates to cross-platform install.mjs)

set -euo pipefail
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if command -v node >/dev/null 2>&1; then
  exec node "$REPO_DIR/install.mjs" "$@"
fi

echo "Error: Node.js 22+ is required for ErgoDesign CLI scripts and installer." >&2
echo "Install Node.js from https://nodejs.org/ and re-run: node \"$REPO_DIR/install.mjs\" --all" >&2
exit 1
