#!/usr/bin/env bash
# outside.sh refuses domains that are not listed exactly, and rejects names that could be read as options.
set -u
o="$(cd "$(dirname "$0")/.." && pwd)/plugins/sentinel/skills/security-assurance/outside.sh"; t=$(mktemp -d); fail=0
cd "$t" && git init -q && mkdir -p .claude/security-assurance
printf 'Owned domains: api.example.com, Shop.Example.org\n' > .claude/security-assurance/project.md
expect() { OUTSIDE_GATE_ONLY=1 "$o" "$2" >/dev/null 2>&1; rc=$?; [ "$rc" = "$1" ] || { echo "FAIL $2: want $1, got $rc"; fail=1; }; }
expect 3 example.com         # parent of a listed subdomain is not authorized
expect 3 xapi.example.com    # no partial matches
expect 3 apixexample.com     # dots are not wildcards
expect 2 -x.example.com      # leading dash would reach dig and openssl as an option
expect 2 'a.com;rm'
expect 0 api.example.com     # listed: allowed
expect 0 shop.example.org    # case-insensitive match
cd / && rm -rf "$t"; [ $fail = 0 ] && echo "outside guard: ok"; exit $fail
