#!/usr/bin/env sh
# Overwrites the jsonbin record with an empty DB.
set -eu

[ -f .env.local ] && . ./.env.local

: "${JSONBIN_API_KEY:?JSONBIN_API_KEY must be set}"
: "${JSONBIN_BIN_ID:?JSONBIN_BIN_ID must be set}"

curl -fsS -X PUT "https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}" \
  -H "Content-Type: application/json" \
  -H "X-Access-Key: ${JSONBIN_API_KEY}" \
  -d '{"reset": []}'
