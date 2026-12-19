#!/usr/bin/env bash
# Runs `pnpm verify` on every commit in a range, so that any commit can be bisected to.
# Usage: scripts/verify-commits.sh [base]   (no base: the whole history)
set -euo pipefail

# Wrapped in a function so bash has read the whole script before checkouts replace this file.
main() {
	local base="${1:-}" range=HEAD start
	if [[ -n "$base" ]] && git merge-base --is-ancestor "$base" HEAD 2>/dev/null; then
		range="$base..HEAD"
	fi
	start="$(git symbolic-ref --quiet --short HEAD || git rev-parse HEAD)"
	trap "git checkout --quiet '$start'" EXIT

	for commit in $(git rev-list --reverse "$range"); do
		git log -1 --format='=== %h %s' "$commit"
		git checkout --quiet "$commit"
		# Output left over from a newer commit may not be ignored by an older one.
		rm -rf .svelte-kit build test-results src/lib/paraglide project.inlang/cache
		pnpm install --frozen-lockfile
		# Each commit may pin a different Playwright, which needs its own browser.
		if [[ -x node_modules/.bin/playwright ]]; then
			pnpm exec playwright install ${CI:+--with-deps} chromium
		fi
		pnpm verify
	done
}

main "$@"
