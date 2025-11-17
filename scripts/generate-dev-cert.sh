#!/usr/bin/env bash
set -euo pipefail

# Generate self-signed certificate for development
# Output: certs/dev.crt and certs/dev.key

DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$DIR/.." && pwd)"
CERT_DIR="$ROOT/certs"

mkdir -p "$CERT_DIR"

SUBJ="/C=JP/ST=Tokyo/L=Chiyoda/O=CreativeHack/OU=Dev/CN=localhost"

echo "Generating self-signed certificate for CN=localhost ..."
openssl req -x509 -newkey rsa:2048 -nodes \
  -keyout "$CERT_DIR/dev.key" \
  -out "$CERT_DIR/dev.crt" \
  -days 365 \
  -subj "$SUBJ"

echo "Generated:"
echo "  $CERT_DIR/dev.crt"
echo "  $CERT_DIR/dev.key"
echo "You can now run: docker-compose up -d"
