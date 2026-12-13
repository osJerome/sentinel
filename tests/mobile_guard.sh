#!/usr/bin/env bash
# mobile.sh: physical phones refused, one emulator at a time, names and urls validated, secrets masked. No device needed.
set -u
m="$(cd "$(dirname "$0")/.." && pwd)/plugins/sentinel/skills/security-assurance/mobile.sh"; t=$(mktemp -d); fail=0
ck() { [ "$1" = "$2" ] || { echo "FAIL $3: want $2, got $1"; fail=1; }; }
# fake adb: devices come from $FAKE_DEVICES, every other call is logged so we can see what ran
cat > "$t/adb" <<'SH'
#!/usr/bin/env bash
echo "$*" >> "$FAKE_LOG"
case "$1" in devices) echo "List of devices attached"; printf '%b' "$FAKE_DEVICES"; exit 0;; esac
[ "$1" = -s ] && shift 2
case "$1 $2 $3" in
  "shell getprop ro.kernel.qemu") echo "${FAKE_QEMU:-1}";;
  "shell getprop ro.boot.qemu") echo "${FAKE_QEMU:-1}";;
  "logcat -d -t") printf 'D/app: login password=hunter2hunter2 ok\nD/app: AKIAIOSFODNN7EXAMPLE seen\nD/app: fine\nI/a11y: password: false scrollable: false\nV/x: AttributionSource { token = android.os.BinderProxy@1a509d5, deviceId = 0 }\nD/h: Authorization: Bearer abcdefghijklmnopqrstuvwx\n';;
  "shell dumpsys package") printf '  Package [com.fake.app] (abc):\n    flags=0x0\n    pkgFlags=[ HAS_CODE DEBUGGABLE ALLOW_BACKUP ]\n';;
esac
SH
chmod +x "$t/adb"; export ADB="$t/adb" FAKE_LOG="$t/log"; : > "$t/log"
run() { "$m" "$@" >"$t/out" 2>&1; echo $?; }
export FAKE_DEVICES='R58M12345\tdevice\n' FAKE_QEMU=1; ck "$(run android shot "$t/x.png")" 2 "physical phone only"
grep -q 'ignoring physical device' "$t/out" || { echo "FAIL the phone was never seen by the guard"; fail=1; }
export FAKE_DEVICES='R58M12345\tdevice\nemulator-5554\tdevice\n'; ck "$(run android log)" 0 "emulator next to a phone"
grep -q 'R58M12345' "$t/log" && { grep 'R58M12345' "$t/log" | grep -v '^devices' && { echo "FAIL a call reached the physical phone"; fail=1; }; }
export FAKE_DEVICES='emulator-5554\tdevice\nemulator-5556\tdevice\n'; ck "$(run android log)" 2 "two emulators"
export FAKE_DEVICES='emulator-5554\tdevice\n' FAKE_QEMU=0; ck "$(run android log)" 2 "serial says emulator but it is not"
export FAKE_QEMU=1 FAKE_DEVICES='emulator-5554\tdevice\n'
ck "$(run android launch 'com.x;rm -rf /')" 2 "bad package"
ck "$(run android url 'https://a.com/x; reboot')" 2 "bad url"
ck "$(run android url 'javascript:alert(1)')" 2 "not a url"
ck "$(run android log)" 0 "log runs"
grep -q 'hunter2hunter2\|AKIAIOSFODNN7' "$t/out" && { echo "FAIL secret printed"; cat "$t/out"; fail=1; }
grep -q 'masked' "$t/out" || { echo "FAIL nothing was masked"; fail=1; }
grep -q 'BinderProxy\|scrollable' "$t/out" && { echo "FAIL system noise was reported as a secret"; cat "$t/out"; fail=1; }
grep -q 'abcdefghijklmnopqrstuvwx' "$t/out" && { echo "FAIL bearer token printed"; fail=1; }
ck "$(run android audit com.fake.app)" 0 "audit runs"
grep -q 'FINDING debuggable' "$t/out" && grep -q 'CHECK allowBackup' "$t/out" || { echo "FAIL audit missed a flag"; cat "$t/out"; fail=1; }
ck "$(run android nope)" 2 "unknown command"
cd / && rm -rf "$t"; [ $fail = 0 ] && echo "mobile guard: ok"; exit $fail
