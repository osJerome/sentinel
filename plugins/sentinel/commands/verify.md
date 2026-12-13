---
description: Run what you changed against your local app (HTTP, browser, Android emulator, iOS simulator) and check normal use, edge cases and access, with evidence.
argument-hint: "[local base URL] [PR|base]"
---

Use the security-assurance skill in **Verify** mode on: $ARGUMENTS. Loopback addresses only. Read requests only unless the owner has confirmed the local data is test data. Send HTTP cases only through `probe.py` (never curl). Run every changed HTML page in the browser too, and changed mobile screens through `mobile.sh` on one emulator or simulator. Never commit, and stop only servers you started.
