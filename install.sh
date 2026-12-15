#!/usr/bin/env bash
set -euo pipefail

SRC_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_DIR="${HOME}/.gemini/config/plugins/caught-in-4k"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js >= 20 is required." >&2
  exit 1
fi

echo "Installing CaughtIn4K plugin to: ${TARGET_DIR}"
mkdir -p "${TARGET_DIR}"

cp -f "${SRC_DIR}/plugin.json" "${TARGET_DIR}/plugin.json"
cp -f "${SRC_DIR}/package.json" "${TARGET_DIR}/package.json"
cp -f "${SRC_DIR}/hooks.json" "${TARGET_DIR}/hooks.json"
cp -f "${SRC_DIR}/mcp_config.json" "${TARGET_DIR}/mcp_config.json"
cp -f "${SRC_DIR}/README.md" "${TARGET_DIR}/README.md"
cp -f "${SRC_DIR}/LICENSE" "${TARGET_DIR}/LICENSE"

for d in assets rules skills scripts src server ui; do
  rm -rf "${TARGET_DIR}/${d}"
  cp -R "${SRC_DIR}/${d}" "${TARGET_DIR}/${d}"
done

chmod +x "${TARGET_DIR}/scripts/hook.mjs" "${TARGET_DIR}/scripts/cli.mjs" "${TARGET_DIR}/server/mcp-server.mjs"

echo "Done! Enable 'CaughtIn4K' in Antigravity Customizations -> Plugins."
echo "Check status anytime: node \"${TARGET_DIR}/scripts/cli.mjs\" status"
