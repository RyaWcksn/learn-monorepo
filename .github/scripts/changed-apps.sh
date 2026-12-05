#!/usr/bin/env bash
# Prints a JSON array of the apps whose Docker image must be rebuilt between two commits.
#   usage: changed-apps.sh <base-sha> [head-sha]
# - No usable base (first push, unknown or zero SHA): every app.
# - Shared inputs changed (packages/, lockfile, root config): every app.
# - Otherwise: only apps with changes under apps/<app>/ (that includes its Dockerfile).
set -euo pipefail

ALL_APPS=(api web admin)
SHARED='^(packages/|bun\.lock$|package\.json$|tsconfig\.base\.json$|\.dockerignore$)'

base="${1:-}"
head="${2:-HEAD}"

json() { local IFS=,; local quoted=(); for a in "$@"; do quoted+=("\"$a\""); done; echo "[${quoted[*]}]"; }

if [[ -z "$base" || "$base" =~ ^0+$ ]] || ! git cat-file -e "${base}^{commit}" 2>/dev/null; then
  json "${ALL_APPS[@]}"
  exit 0
fi

# Three dots: compare against the merge base, so force-pushes and PRs behave.
files="$(git diff --name-only "${base}...${head}")"

if grep -qE "$SHARED" <<<"$files"; then
  json "${ALL_APPS[@]}"
  exit 0
fi

changed=()
for app in "${ALL_APPS[@]}"; do
  if grep -q "^apps/${app}/" <<<"$files"; then changed+=("$app"); fi
done
json "${changed[@]+"${changed[@]}"}"
