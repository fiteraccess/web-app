#!/usr/bin/env bash

#
# Copyright since 2025 Mifos Initiative
#
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
#

# Builds the zip to upload to Veracode static analysis from a committed revision.
#
# Only code that ships to the browser is included: src/ plus the root manifests. Local
# development tooling (proxy.conf*.js, scripts/), unit/e2e tests and node_modules are left out,
# because they never run in production and only add noise to the scan.
#
# Usage: scripts/veracode-package.sh [git-revision] [output.zip]
#   git-revision defaults to HEAD; the revision is recorded in the zip name and in
#   VERACODE_REVISION.txt so every scan can be traced back to a commit.

set -euo pipefail

rev="${1:-HEAD}"
sha="$(git rev-parse --short "$rev")"
out="${2:-mifos-webapp-${sha}.zip}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

git archive --format=tar "$rev" -- src package.json package-lock.json angular.json tsconfig.json |
  tar -x -C "$work"

find "$work/src" \( -name '*.spec.ts' -o -name '*.test.ts' -o -name 'test-setup.ts' -o -name 'test.ts' \) -delete

git log -1 --format='revision: %H%ncommitted: %cI%nsubject: %s' "$rev" > "$work/VERACODE_REVISION.txt"

rm -f "$out"
(cd "$work" && zip -qr - .) > "$out"
echo "Wrote $out from $(git rev-parse "$rev")"
