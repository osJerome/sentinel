# Security assurance: project file

Known issues: docs/security/issues.csv
Open items: docs/security/still_open.csv
Audit log: docs/security/AUDIT_LOG.md
Decided, do not re-raise: docs/security/DECISIONS.md
Dependency audit: `npm audit --omit=dev` (must pass when a lockfile changes)
Do not edit: backend/ from a frontend session; report findings to the owner
Owned domains: app.example.com
Local URL: http://localhost:3000
Local data: test
Staging hosts: staging.example.com
Mobile id: com.example.app
Mobile install: npx expo run:android --no-bundler

## Outside view
Production host: app.example.com. Scanning needs the owner's approval.

## Examples per row (optional)
- Row 1: PR #123 (missing policy on a mutation)
