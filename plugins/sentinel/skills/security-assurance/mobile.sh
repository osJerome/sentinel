#!/usr/bin/env bash
# Drive an Android emulator or an iOS simulator for sentinel:verify. Emulators and simulators only: a physical
# phone is refused. Evidence only; it never installs, uninstalls, clears data or taps anything destructive.
#
#   mobile.sh devices
#   mobile.sh android shot <out.png> | ui <out.xml> | launch <package> | url <https-or-app-url> | log | audit <package>
#   mobile.sh ios     shot <out.png> | launch <bundle id> | url <url> | log | audit <bundle id>
#
# `log` prints secret-looking strings found in the recent device log, masked.
# `audit` reports build flags that matter for security (debuggable, backup, cleartext traffic, ATS exceptions).
# Exit 2: refused or could not run. Not a pass: say "not run".
set -uo pipefail
ADB=${ADB:-$(command -v adb || echo "$HOME/Library/Android/sdk/platform-tools/adb")}
SECRET='(AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|xox[abpr]-[A-Za-z0-9-]{10,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}|[Bb]earer [A-Za-z0-9._~+/=-]{20,}|(password|passwd|secret|api_?key|access_?token|refresh_?token|id_?token|client_?secret)"?[=:] ?"?[A-Za-z0-9._~+/=!@#$%^&*-]{8,})'
die() { echo "mobile: $*" >&2; exit 2; }
mask() { sed -E "s/((password|passwd|secret|api_?key|access_?token|refresh_?token|id_?token|client_?secret)\"?[=:] ?\"?)[A-Za-z0-9._~+\/=!@#\$%^&*-]+/\1<masked>/Ig; s/([Bb]earer )[A-Za-z0-9._~+\/=-]{20,}/\1<masked>/g; s/(AKIA|sk-|gh[pousr]_|xox[abpr]-|eyJ)[A-Za-z0-9_.-]+/\1<masked>/g" | cut -c1-220; }
safe_name() { [[ $1 =~ ^[A-Za-z0-9._-]+$ ]] || die "not a valid package or bundle id: $1"; }
safe_url() { [[ $1 =~ ^(https?|[a-z][a-z0-9+.-]*)://[A-Za-z0-9._~:/?#@!\$\&\'\(\)\*+,\;=%-]+$ ]] || die "not a plain url: $1"; }

android_serial() { # the one emulator, or refuse
  [ -x "$ADB" ] || die "adb not found (set ADB=...)"
  local list emus phys
  list=$("$ADB" devices 2>/dev/null | awk 'NR>1 && $2=="device"{print $1}')
  emus=$(grep -E '^emulator-[0-9]+$' <<<"$list" || true); phys=$(grep -vE '^emulator-[0-9]+$' <<<"$list" || true)
  [ -n "$phys" ] && echo "mobile: ignoring physical device(s): $(tr '\n' ' ' <<<"$phys")" >&2
  [ -n "$emus" ] || die "no emulator running. Physical devices are never used. Start one emulator first."
  [ "$(wc -l <<<"$emus" | tr -d ' ')" = 1 ] || die "more than one emulator running; keep one (CPU and memory)"
  local q; q=$("$ADB" -s "$emus" shell getprop ro.kernel.qemu 2>/dev/null | tr -d '\r'); [ "$q" = 1 ] || q=$("$ADB" -s "$emus" shell getprop ro.boot.qemu 2>/dev/null | tr -d '\r')
  [ "$q" = 1 ] || die "$emus does not report being an emulator"
  echo "$emus"
}
a() { "$ADB" -s "$SER" "$@"; }

case "${1:-}" in
  devices)
    echo "android:"; "$ADB" devices 2>/dev/null | awk 'NR>1 && $1!=""{print "  " $1 ($1 ~ /^emulator-/ ? " (emulator, usable)" : " (physical, refused)")}'
    echo "ios simulators (booted):"; xcrun simctl list devices booted 2>/dev/null | grep -E '\(Booted\)' | sed 's/^ */  /'
    exit 0 ;;
  android)
    SER=$(android_serial) || exit 2
    case "${2:-}" in
      shot) [ -n "${3:-}" ] || die "out.png needed"; a exec-out screencap -p > "$3" && echo "saved $3 ($(wc -c <"$3" | tr -d ' ') bytes) from $SER" ;;
      ui) [ -n "${3:-}" ] || die "out.xml needed"; a shell uiautomator dump /sdcard/sentinel-ui.xml >/dev/null 2>&1 && a exec-out cat /sdcard/sentinel-ui.xml > "$3" && a shell rm -f /sdcard/sentinel-ui.xml && echo "saved $3: $(grep -o 'text="[^"]\+"' "$3" | wc -l | tr -d ' ') text nodes" ;;
      launch) safe_name "${3:-}"; a shell monkey -p "$3" -c android.intent.category.LAUNCHER 1 2>&1 | tail -1 ;;
      url) safe_url "${3:-}"; a shell am start -W -a android.intent.action.VIEW -d "$3" 2>&1 | grep -E 'Status|Activity|Error' | head -3 ;;
      log) hits=$(a logcat -d -t 3000 2>/dev/null | grep -aEi "$SECRET" | grep -vEi '(=|: ?)(null|false|true|none|undefined)\b' | mask | head -20); [ -z "$hits" ] && echo "log: no secret-looking strings in the last 3000 lines" || { echo "log: secret-looking strings found (masked):"; echo "$hits"; } ;;
      audit) safe_name "${3:-}"; d=$(a shell dumpsys package "$3" 2>/dev/null); [ -n "$d" ] && grep -q "Package \[$3\]" <<<"$d" || die "package $3 is not installed"
        flags=$(grep -m1 -E '^\s*pkgFlags=\[' <<<"$d" | sed -E 's/^ *//')
        echo "package: $3"; echo "  flags: ${flags:-unknown}"
        grep -qE '^\s*pkgFlags=\[.*\bDEBUGGABLE\b' <<<"$d" && echo "  FINDING debuggable build: anyone with a cable can attach a debugger and read app data" || echo "  ok not debuggable"
        grep -qE '^\s*pkgFlags=\[.*\bALLOW_BACKUP\b' <<<"$d" && echo "  CHECK allowBackup is on: app data can be copied out with adb backup on older Android" || echo "  ok backup off"
        grep -qE '^\s*pkgFlags=\[.*\bUSES_CLEARTEXT_TRAFFIC\b' <<<"$d" && echo "  FINDING cleartext http traffic allowed" || echo "  ok no cleartext flag in the build (a network security config in the repo can still allow it: read res/xml/network_security_config.xml)" ;;
      *) die "android: shot | ui | launch | url | log | audit" ;;
    esac ;;
  ios)
    command -v xcrun >/dev/null || die "xcrun not found"
    UDID=$(xcrun simctl list devices booted | grep -oE '[0-9A-F]{8}(-[0-9A-F]{4}){3}-[0-9A-F]{12}' | head -1); [ -n "$UDID" ] || die "no booted iOS simulator. Start one first."
    case "${2:-}" in
      shot) [ -n "${3:-}" ] || die "out.png needed"; xcrun simctl io "$UDID" screenshot "$3" 2>&1 | tail -1; echo "saved $3 from simulator $UDID" ;;
      launch) safe_name "${3:-}"; xcrun simctl launch "$UDID" "$3" 2>&1 | tail -1 ;;
      url) safe_url "${3:-}"; xcrun simctl openurl "$UDID" "$3" 2>&1 | tail -1; echo "opened $3" ;;
      log) hits=$(xcrun simctl spawn "$UDID" log show --last 5m --style compact 2>/dev/null | grep -aEi "$SECRET" | grep -vEi '(=|: ?)(null|false|true|none|undefined)\b' | mask | head -20); [ -z "$hits" ] && echo "log: no secret-looking strings in the last 5 minutes" || { echo "log: secret-looking strings found (masked):"; echo "$hits"; } ;;
      audit) safe_name "${3:-}"; app=$(xcrun simctl get_app_container "$UDID" "$3" app 2>/dev/null) || die "app $3 is not installed in this simulator"
        plist="$app/Info.plist"; [ -f "$plist" ] || die "no Info.plist in $app"
        echo "app: $3"
        ats=$(plutil -extract NSAppTransportSecurity json -o - "$plist" 2>/dev/null || true)
        if grep -q '"NSAllowsArbitraryLoads"[[:space:]]*:[[:space:]]*true' <<<"$ats"; then echo "  FINDING App Transport Security is off: plain http allowed to any host"
        elif [ -n "$ats" ]; then echo "  CHECK ATS has exceptions: $ats" | cut -c1-200; else echo "  ok ATS default (https only)"; fi ;;
      *) die "ios: shot | launch | url | log | audit" ;;
    esac ;;
  *) die "usage: mobile.sh devices | android <cmd> | ios <cmd>" ;;
esac
