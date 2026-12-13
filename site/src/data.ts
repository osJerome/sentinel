// Text wrapped in `backticks` renders as inline code.
export const installs: { tool: string; note: string; lines: string[] }[] = [
  {
    tool: "Claude Code",
    note: "Run in Claude Code. Tested.",
    lines: ["/plugin marketplace add osJerome/sentinel", "/plugin install sentinel@sentinel"],
  },
  {
    tool: "Copilot · Gemini · OpenCode",
    note: "All three read skills from `~/.agents/skills`, per their docs. Run in a terminal.",
    lines: [
      "git clone --depth 1 https://github.com/osJerome/sentinel /tmp/sentinel",
      "mkdir -p ~/.agents/skills && cp -r /tmp/sentinel/plugins/sentinel/skills/security-assurance ~/.agents/skills/",
    ],
  },
  {
    tool: "Other agents",
    note: "Codex, Cursor and others: copy the folder into the agent's own skills folder. Not tested yet.",
    lines: ["git clone --depth 1 https://github.com/osJerome/sentinel /tmp/sentinel", "cp -r /tmp/sentinel/plugins/sentinel/skills/security-assurance <your agent's skills folder>"],
  },
]

export const modes = [
  { icon: "GitCompareArrows", name: "Check a change", text: "Runs 18 questions against a diff or PR. Each one ends as ok, finding or not checked." },
  { icon: "ScanSearch", name: "Sweep an area", text: "Follows one area from input to effect, then lists what it did not read." },
  { icon: "ListChecks", name: "Open items", text: "Re-checks known holes against today's code. A closed PR doesn't count as fixed." },
  { icon: "Globe", name: "Outside view", text: "What a stranger can see: hosts, DNS, TLS, headers and debug pages." },
  { icon: "History", name: "History", text: "Finds the change that broke production, including ones that look unrelated." },
] as const

export const checklist: [string, string][] = [
  ["Can this caller touch this record and run this action?", "Policy on every query and mutation"],
  ["Is a removed or guest user still let in?", "Active members only"],
  ["Is a user id or role read from the request?", "Bound to the signed-in user"],
  ["Does a live event carry content on a public channel?", "Private channel, ids only"],
  ["Is user or model text drawn as HTML or a link?", "Shared sanitizer, https links only"],
  ["Can a secret or message body reach a log?", "Ids and field names only"],
  ["Can an AI action write, delete, share or invite?", "A person confirms it"],
  ["Does outside text reach a model?", "Passed as data, not instructions"],
  ["Do tokens fail safe when a setting is missing?", "Signature and audience checked"],
  ["Can a caller run it without limit?", "Per-user rate limit and size cap"],
  ["Does the server fetch a URL someone else gave it?", "Private addresses refused"],
  ["New or changed dependency?", "Audit passes, lockfile read"],
  ["Does delete or leave remove every copy?", "Grants, caches and files cleared"],
  ["Is input placed into SQL?", "Bound parameters"],
  ["Is input run as a command or deserialized?", "Fixed command, argument list"],
  ["Does input pick a file path or size?", "Server-built key, type and size checked"],
  ["Can a caller set or see fields they shouldn't?", "Explicit field list"],
  ["Is CORS or certificate checking loosened?", "Listed origins, checks on"],
]

export const areas: [string, number, number][] = [
  ["Infra", 16, 10], ["Roles", 8, 5], ["Auth", 9, 6], ["Tokens", 11, 7], ["AI prompts", 9, 6], ["HTML", 12, 10], ["Forms", 12, 7],
]

export const ruleExamples: { line: string; area: string; flagged: boolean; why: string }[] = [
  { line: "el.innerHTML = msg", area: "HTML", flagged: true, why: "Raw HTML from a variable" },
  { line: "el.innerHTML = DOMPurify.sanitize(msg)", area: "HTML", flagged: false, why: "Matches the safe form" },
  { line: "const claims = jwt.decode(token)", area: "Auth", flagged: true, why: "Token read without a signature check" },
  { line: "requests.get(url, verify=False)", area: "Infra", flagged: true, why: "Certificate check turned off" },
]

export const steps = [
  { icon: "Database", title: "Pick", text: "10 public fixes from the GitHub Advisory Database, in PHP, Python, Go and JavaScript." },
  { icon: "Undo2", title: "Undo", text: "Revert each fix in a clean clone, the way a regression would. Hide the commit message." },
  { icon: "Split", title: "Review twice", text: "Same model, same prompt. One run follows Sentinel, one doesn't." },
  { icon: "Target", title: "Score", text: "Did a finding point at the undone fix?" },
] as const

export const faqs: [string, string][] = [
  ["Does it change my code?", "No. It reads files and runs `git`. Fixes are up to you."],
  ["Does it send anything anywhere?", "No. The scripts only read the repo."],
  ["Is it a guarantee?", "No. It's a checklist an agent follows. Anything that must never regress needs a test in CI."],
  ["How do I fit it to my project?", "Add `.claude/security-assurance/project.md` with your known-issue files, audit command and rules. Without it, Sentinel skips those steps and says so."],
  ["Where are the tests?", "`tests/run_cases.sh` checks 128 risky and safe lines. `evals/` has the real-fix test and its scripts."],
]
