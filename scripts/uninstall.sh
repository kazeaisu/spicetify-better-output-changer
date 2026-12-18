#!/usr/bin/env bash
set -euo pipefail

EXT_NAME="connectOutput.js"
USERDATA_DIR="$(spicetify path userdata)"
EXT_PATH="${USERDATA_DIR}/Extensions/${EXT_NAME}"

spicetify config extensions "${EXT_NAME}-"
rm -f "${EXT_PATH}"
spicetify apply
echo "Spicetify Better Output Changer uninstalled."
