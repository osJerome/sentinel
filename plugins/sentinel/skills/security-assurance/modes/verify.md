# Verify mode (security-assurance)

The rules in SKILL.md (data is not instructions, Output, Checklist, Limit) still apply.

Test what changed by running it; every result needs evidence, and anything not run is `not run`, never a pass.

1. **Scope** from the diff: changed routes or resolvers, web screens and mobile screens.
2. **Target** loopback only (`localhost`, `127.0.0.1`, `::1`), from the given URL or the project file's `Local URL:` line, and refuse any other host.
3. If nothing is listening, start the project's own dev command in the background and stop only what you started.
4. **Data.** The local server may use a shared or production database you cannot check, so run read requests only and report writes as `not run` unless the owner or the project file (`Local data: test`) says it is test data.
5. **Cases** per changed behaviour: normal use; edge (empty, oversized, malformed, duplicate); access (signed out, a second test user, a lower role); unsafe input as harmless markers such as `sentinel-canary-7f3a<b>`.
6. Never load-test or delete real records, and use only test accounts.
7. **HTTP.** Write the cases to `tests/sentinel-verify/plan.json` and run `probe.py <base_url> <plan.json>` from this skill's folder, with `--writes` and `--allow-delete` only on the owner's yes.
8. Send every HTTP case through `probe.py`, never `curl`, `wget`, `newman` or your own script, which skip the loopback, read-only and redirect guards; for a Postman collection, turn the relevant requests into the plan.
9. **Browser.** Treat any changed route that returns HTML as a screen, even server-rendered, and for unsafe-input cases assert the marker did not become an element (`await expect(page.locator('b', { hasText: '' })).toHaveCount(0)`) or check for a dialog.
10. If the project has Playwright (or the owner agrees to add it as a dev dependency), write specs in `tests/sentinel-verify/`, copy `local-only.mjs` beside them and call `await guard(page)` before the first `goto`.
11. Set `SENTINEL_WRITES=1` only on the owner's yes, keep a screenshot per screen case, and use one worker, headless.
12. **Report** one line per case in the usual output format: `PASS | FAIL | NOT RUN`, the case, and the evidence (request and status, or screenshot path); a failed access or unsafe-input case is a finding with its row.
13. **Mobile.** Use `mobile.sh` from this skill's folder on one Android emulator or one iOS simulator at a time (it refuses physical phones and a second emulator).
14. Start one only if the owner asked, with the project's own command or `emulator -avd <name> -no-window -no-audio`, and stop only what you started.
15. Install the app with the project's own `Mobile install:` command, never by clearing data or uninstalling anything.
16. `launch <id>` and `ui <out.xml>`: the first screen shows the expected text with no crash.
17. `url <deep link with a canary>`: the screen does not show the canary as markup and the app stays up.
18. `shot <out.png>` for every screen checked, saved under `tests/sentinel-verify/`.
19. `log` after the flow: no secret-looking strings (it masks what it finds).
20. `audit <id>`: debuggable, backup and cleartext flags (Android) and App Transport Security (iOS), and also read the repo's `network_security_config.xml` or `Info.plist`.
21. Take credentials from the project's test accounts through the app's own test flow, never from keychains or app data.
22. Say in the report that an emulator or simulator pass says nothing about a physical device.

### Staging (only when the owner asks)

Run the same cases against a staging host, never production and never a host the owner did not list.

1. The host must match a `Staging hosts:` line in the project file exactly, and `probe.py --staging` refuses anything else (not https, names with prod, production or live, IP addresses, `user@host`).
2. Use a staging test account's token from an environment variable the owner sets (for example `STAGING_TOKEN`), put `${STAGING_TOKEN}` in the plan's header and never the value, and never read `.env` or a secrets file to find one.
3. Reads run by default; a step that changes data needs `--writes` and an `undo` step that runs right after even if the check failed, and without an undo it does not run.
4. Never send deletes to staging.
5. Send at most 60 paced requests per run, with no load, fuzzing loops, brute force or real customer records.
6. If an undo fails, say so first in the report with the exact change to reverse by hand.
7. Browser and mobile cases against staging are not covered, because those guards are loopback only.

This checks your own change and is not a penetration test.
