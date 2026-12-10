#!/usr/bin/env bash
# Generates the RS256 key pair auth signs with and every other service
# verifies with (see shared/jwt_contract.md). Run once before first `docker
# compose up`; the keys are git-ignored.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p secrets
if [ -f secrets/jwt_private.pem ]; then
  echo "secrets/jwt_private.pem already exists — not overwriting."
  exit 0
fi
openssl genrsa -out secrets/jwt_private.pem 2048
openssl rsa -in secrets/jwt_private.pem -pubout -out secrets/jwt_public.pem
echo "Generated secrets/jwt_private.pem and secrets/jwt_public.pem"
