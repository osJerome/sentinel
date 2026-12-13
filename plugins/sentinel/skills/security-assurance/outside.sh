#!/usr/bin/env bash
# What a stranger can see about a domain you own. Passive and read-only: DNS, mail records,
# certificate-log subdomains, dangling CNAMEs, TLS expiry, security headers and a few debug paths.
# No port scans, no logins, no payloads. The domain name is sent to crt.sh, a public certificate-log search.
#
# Usage: outside.sh <domain> [--i-own-this]
#        outside.sh --headers-from <file>     (offline header check, used by the tests)
# The domain must be listed on an "Owned domains:" line in .claude/security-assurance/project.md,
# or you must pass --i-own-this. Check only what you own or are allowed to test.
set -uo pipefail

findings=()
add() { findings+=("$1|$2"); } # severity|text

check_headers() { # reads response headers on stdin
  local h; h=$(tr -d '\r' | tr 'A-Z' 'a-z')
  grep -q '^strict-transport-security:' <<<"$h" || add MEDIUM "No Strict-Transport-Security header: browsers may fall back to plain HTTP."
  grep -q '^content-security-policy:' <<<"$h" || add MEDIUM "No Content-Security-Policy header: an injected script has nothing to stop it."
  grep -qE '^x-frame-options:|^content-security-policy:.*frame-ancestors' <<<"$h" || add MEDIUM "No X-Frame-Options or frame-ancestors: the site can be framed (clickjacking)."
  grep -q '^x-content-type-options: *nosniff' <<<"$h" || add LOW "No X-Content-Type-Options: nosniff."
  local leak; leak=$(grep -E '^(server|x-powered-by):.*[0-9]' <<<"$h" | head -2 | tr '\n' ' ')
  [ -n "$leak" ] && add LOW "Software version shown in headers: $leak"
  return 0
}

report() {
  local all c sev; all=$(printf '%s\n' "${findings[@]+"${findings[@]}"}")
  c() { grep -c "^$1|" <<<"$all"; }
  echo "== Summary: $(c HIGH) high, $(c MEDIUM) medium, $(c LOW) low"
  for sev in HIGH MEDIUM LOW; do grep "^$sev|" <<<"$all" | sed "s/^$sev|/[$sev] /"; done
  return 0
}

if [ "${1:-}" = "--headers-from" ]; then check_headers < "$2"; report; exit 0; fi

domain=${1:-}; [ -n "$domain" ] || { echo "usage: outside.sh <domain> [--i-own-this]" >&2; exit 2; }
domain=$(tr A-Z a-z <<<"$domain")
[[ $domain =~ ^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$ ]] || { echo "not a domain name: $domain" >&2; exit 2; }
owned=0
[ "${2:-}" = "--i-own-this" ] && owned=1
proj=$(git rev-parse --show-toplevel 2>/dev/null)/.claude/security-assurance/project.md
# exact match against the listed names only: a listed subdomain does not authorize its parent
[ -f "$proj" ] && grep -iE '^owned domains:' "$proj" | cut -d: -f2- | tr 'A-Z,' 'a-z ' | tr -s ' \t' '\n' | grep -qxF -- "$domain" && owned=1
[ $owned = 1 ] || { echo "refused: $domain is not listed as owned. Add it to an 'Owned domains:' line in .claude/security-assurance/project.md, or pass --i-own-this if you own it." >&2; exit 3; }
[ "${OUTSIDE_GATE_ONLY:-}" = 1 ] && { echo "allowed: $domain"; exit 0; } # used by tests/outside_guard.sh
for tool in dig curl openssl; do command -v $tool >/dev/null || { echo "needs $tool" >&2; exit 2; }; done

q() { dig +time=3 +tries=1 "$@" 2>/dev/null | grep -v '^;;'; } # dig prints errors on stdout; drop them
dns=1; dig +time=3 +tries=1 +short "$domain" NS >/dev/null 2>&1 || dns=0
echo "== DNS for $domain"
if [ $dns = 0 ]; then
  echo "DNS is not reachable from here: DNS, SPF, DMARC and dangling-CNAME checks were not run."
  add LOW "Not checked: DNS was unreachable, so mail records and dangling CNAMEs are unknown."
else
  for t in A AAAA CNAME MX NS; do r=$(q +short "$domain" $t | tr '\n' ' '); [ -n "$r" ] && echo "$t: $r"; done
  spf=$(q +short "$domain" TXT | grep -i 'v=spf1')
  [ -n "$spf" ] || add MEDIUM "No SPF record: anyone can send mail that claims to be from $domain."
  dmarc=$(q +short "_dmarc.$domain" TXT | tr -d '"')
  if [ -z "$dmarc" ]; then add MEDIUM "No DMARC record: spoofed mail from $domain is not rejected."
  elif grep -qi 'p=none' <<<"$dmarc"; then add LOW "DMARC is p=none: spoofed mail is reported but still delivered."; fi
fi

echo "== Subdomains from certificate logs (crt.sh)"
subs=$(curl -s --max-time 25 "https://crt.sh/?q=%25.$domain&output=json" 2>/dev/null \
  | python3 -c 'import sys,json,re
try: d=json.load(sys.stdin)
except Exception: sys.exit()
dom=sys.argv[1]; ok=re.compile(r"^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$")
names={n.strip().lower() for e in d for n in e.get("name_value","").split("\n")}
print("\n".join(sorted(n for n in names if ok.match(n) and (n==dom or n.endswith("."+dom)))))' "$domain" 2>/dev/null)
if [ -z "$subs" ]; then echo "(none found, or crt.sh did not answer)"
else
  echo "$(wc -l <<<"$subs" | tr -d ' ') names"; head -40 <<<"$subs" | sed 's/^/  /'
  [ $dns = 1 ] && while read -r s; do # dangling CNAME: points at a name that no longer exists, so someone else could claim it
    c=$(q +short "$s" CNAME | head -1); [ -z "$c" ] && continue
    dig +time=3 +tries=1 +noall +comments "$c" 2>/dev/null | grep -q NXDOMAIN && add HIGH "Dangling CNAME: $s points to $c, which does not exist. Someone could claim it (subdomain takeover)."
  done < <(head -40 <<<"$subs")
fi

echo "== HTTPS"
code=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' --max-time 10 "http://$domain/")
[[ $code == 30[1278]\ https://* ]] || add MEDIUM "http://$domain does not redirect to HTTPS (got: $code)."
hdrs=$(curl -sI --max-time 10 "https://$domain/")
if [ -z "$hdrs" ]; then add MEDIUM "https://$domain did not answer."
else check_headers <<<"$hdrs"; fi
end=$(echo | openssl s_client -connect "$domain:443" -servername "$domain" 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)
if [ -n "$end" ]; then
  ends=$(date -j -f '%b %e %T %Y %Z' "$end" +%s 2>/dev/null || date -d "$end" +%s 2>/dev/null)
fi
if [ -n "${ends:-}" ]; then
  left=$(( (ends - $(date +%s)) / 86400 ))
  echo "certificate ends in $left days"
  if [ $left -lt 7 ]; then add HIGH "TLS certificate ends in $left days."; elif [ $left -lt 30 ]; then add LOW "TLS certificate ends in $left days."; fi
fi

echo "== Debug and leftover paths"
for p in /.git/HEAD /.env /server-status /phpinfo.php /actuator/env; do
  body=$(curl -s --max-time 8 -w '\n%{http_code}' "https://$domain$p"); st=${body##*$'\n'}; body=${body%$'\n'*}
  [ "$st" = 200 ] || continue
  case $p in
    /.git/HEAD) grep -q '^ref:' <<<"$body" && add HIGH "$p is public: the source code history can be downloaded.";;
    /.env) grep -qE '^[A-Z_]+=' <<<"$body" && add HIGH "$p is public: it may hold secrets.";;
    *) add MEDIUM "$p answers 200: check it is not a debug page.";;
  esac
done

report
