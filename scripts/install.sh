#!/usr/bin/env bash
set -euo pipefail

EXT_NAME="connectOutput.js"
USERDATA_DIR="$(spicetify path userdata)"
EXT_DIR="${USERDATA_DIR}/Extensions"
mkdir -p "${EXT_DIR}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOCAL_SRC="${SCRIPT_DIR}/../${EXT_NAME}"

if [[ -f "${LOCAL_SRC}" ]]; then
  cp "${LOCAL_SRC}" "${EXT_DIR}/${EXT_NAME}"
  echo "Copied ${EXT_NAME} to ${EXT_DIR}/${EXT_NAME}"
else
  echo "Error: ${LOCAL_SRC} not found. Run this script from a cloned repository." >&2
  exit 1
fi

spicetify config extensions "${EXT_NAME}"
spicetify apply
echo "Spicetify Better Output Changer installed successfully!"
