export const modes = [
  { name: "Check a change", text: "18 questions on a diff or PR. Every row answered ok, finding or not checked." },
  { name: "Sweep an area", text: "Read-only trace of one area from input to effect, with a list of what was not read." },
  { name: "Open items", text: "Re-check known holes in today's code. A closed PR is not a fixed hole." },
  { name: "Outside view", text: "What a stranger could see: hosts, DNS, TLS, headers, debug pages." },
  { name: "History", text: "Find the change that broke things, even an unrelated-looking one, and the debt behind it." },
]
export const checklist: [number, string, string][] = [
  [1, "May this caller touch this record and run this action?", "A policy on every query and mutation; ids re-checked against the owner"],
  [2, "Is a deactivated, removed or guest person still allowed?", "Active membership only"],
  [3, "Is a user id, sender or role taken from the request?", "Bound to the authenticated caller"],
  [4, "Does a live event carry content on a public channel?", "Private channel, ids only"],
  [5, "Is text from a person or model drawn as HTML or a link?", "Shared sanitizer; https links only; CSP kept"],
  [6, "Can a secret, token or message body reach a log?", "Ids and field names only"],
  [7, "Does an AI action write, delete, share or invite?", "The person confirms"],
  [8, "Does outside text reach a model?", "Marked as data, never instructions"],
  [9, "Are sign-in, tokens and secrets right, also when a setting is missing?", "Verified signature and audience; refuses when unset"],
  [10, "Can a caller run it without limit?", "Per-user rate limit and size cap"],
  [11, "Does the server fetch a URL someone else supplied?", "Private addresses refused"],
  [12, "New or changed dependency?", "Audit passes; read the lockfile diff"],
  [13, "Does delete or leave remove the copies too?", "Grants, caches, files cleared"],
  [14, "Is input placed into SQL?", "Bound parameters; names from a fixed list"],
  [15, "Is input run as a command or deserialized?", "Fixed command with an argument list"],
  [16, "Does input choose a file path, key or size?", "Server-built key; type and size checked"],
  [17, "Can a caller write or read fields they should not?", "Explicit field list in and out"],
  [18, "Is CORS, certificate checking or comparison loosened?", "Listed origins; checks on; constant-time compare"],
]
export const areas = ["Infra", "Roles", "Authentication", "Tokens", "AI prompts", "Unsafe HTML", "Forms"]
export const faqs: [string, string][] = [
  ["Does it change my code?", "No. It reads files and runs git commands, then reports. A fix is separate work."],
  ["Does it send anything anywhere?", "No. The scripts only read the repository. Claude itself sees what it reads, as in any session."],
  ["Is it a guarantee?", "No. It is instructions, not a lock. Anything that must never regress needs a test in CI."],
  ["How does it fit my project?", "Add .claude/security-assurance/project.md with your known-issue files, audit command and rules. Without it the skill says so and skips those steps."],
  ["What are the search scripts worth?", "A reading aid. In one test their matches landed near a past fix only a little more often than random lines. The 128 unsafe-line cases test the rules, not the whole review."],
]
