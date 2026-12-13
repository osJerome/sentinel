import { Database, GitCompareArrows, Globe, History, ListChecks, ScanSearch, Split, Target, Undo2 } from "lucide-react"

// Text wrapped in `backticks` renders as inline code.
const CLONE = "git clone --depth 1 https://github.com/osJerome/sentinel /tmp/sentinel"
const COPY = "mkdir -p ~/.agents/skills && cp -r /tmp/sentinel/plugins/sentinel/skills/security-assurance ~/.agents/skills/"
export const installs: { tool: string; note: string; lines: string[] }[] = [
  { tool: "Claude Code", note: "Run inside Claude Code. Tested. Adds `/sentinel:spot` and the other actions.", lines: ["/plugin marketplace add osJerome/sentinel", "/plugin install sentinel@sentinel"] },
  { tool: "Codex", note: "Run in a terminal. Tested: Codex lists the skill for the model.", lines: ["codex plugin marketplace add osJerome/sentinel", "codex plugin add sentinel@sentinel"] },
  { tool: "Gemini CLI", note: "Run in a terminal and answer `y` at the prompt. Tested: `gemini skills list` shows it.", lines: ["gemini skills install https://github.com/osJerome/sentinel --path plugins/sentinel/skills/security-assurance"] },
  { tool: "Copilot CLI", note: "Run in a terminal. Tested: `copilot skill list` shows it.", lines: [CLONE, COPY] },
  { tool: "OpenCode", note: "Run in a terminal. Tested: `opencode debug skill` lists it.", lines: [CLONE, COPY] },
  { tool: "Cursor", note: "Cursor reads `~/.cursor/skills`. Path taken from Cursor's own code; not run end to end, which needs a Cursor login.", lines: [CLONE, "mkdir -p ~/.cursor/skills && cp -r /tmp/sentinel/plugins/sentinel/skills/security-assurance ~/.cursor/skills/"] },
]

export const actions: [string, string][] = [
  ["verify", "Runs what you changed against your local app, over HTTP, in a real browser and on an Android emulator or iOS simulator. Checks normal use, edge cases and access, and shows the proof for every result."],
  ["spot", "Spot problems in a change"],
  ["sweep", "Sweep one area"],
  ["hunt", "Find holes across the whole app"],
  ["watch", "Re-check known open holes"],
  ["scout", "Look at your domain from outside"],
  ["trace", "Trace what broke"],
  ["alert", "Only what needs action now"],
  ["guard", "Check a risky push before it goes out"],
  ["prove", "Prove a finding with a local proof-of-concept test"],
  ["secure", "Fix one confirmed finding, test first"],
  ["mode", "Set the commit hook: off, warn or block"],
  ["help", "List every action"],
]

export const modes = [
  { icon: GitCompareArrows, name: "Check a change", text: "Runs 22 questions against a diff or PR. Each one ends as ok, finding or not checked." },
  { icon: ScanSearch, name: "Sweep an area", text: "Follows one area from input to effect, then lists what it did not read." },
  { icon: ListChecks, name: "Open items", text: "Re-checks known holes against today's code. A closed PR doesn't count as fixed." },
  { icon: Globe, name: "Outside view", text: "What a stranger can see: hosts, DNS, TLS, headers and debug pages." },
  { icon: History, name: "History", text: "Finds the change that broke production, including ones that look unrelated." },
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
  ["Is model output trusted as code, SQL or HTML?", "Validated and escaped, never run"],
  ["Is there another way in: an export, socket, bulk call or UI-only check?", "Same server check on every path"],
  ["Do sessions end on logout, password change and role removal?", "Revoked, rotated, one generic login error"],
  ["Can traffic be read, changed or flooded?", "HTTPS only, size and time caps, fixed host for links"],
]

export const areas: [string, number, number][] = [
  ["Infra", 22, 14], ["Roles", 9, 6], ["Auth", 12, 8], ["Tokens", 16, 9], ["AI prompts", 13, 9], ["HTML", 12, 10], ["Forms", 12, 7], ["SQL", 5, 3],
]

export const ruleExamples: { line: string; area: string; flagged: boolean; why: string }[] = [
  { line: "el.innerHTML = msg", area: "HTML", flagged: true, why: "Puts raw text on the page as HTML. A script in it would run." },
  { line: "el.innerHTML = DOMPurify.sanitize(msg)", area: "HTML", flagged: false, why: "Same line, but cleaned first. The scan knows this safe form." },
  { line: "const claims = jwt.decode(token)", area: "Auth", flagged: true, why: "Reads a login token without checking its signature, so anyone can forge one." },
  { line: "requests.get(url, verify=False)", area: "Infra", flagged: true, why: "Turns off the certificate check, so traffic can be intercepted." },
]

export const steps = [
  { icon: Database, title: "Pick", text: "10 public fixes from the GitHub Advisory Database, in PHP, Python, Go and JavaScript." },
  { icon: Undo2, title: "Undo", text: "Revert each fix in a clean clone, the way a regression would. Hide the commit message." },
  { icon: Split, title: "Review twice", text: "Same model, same prompt. One run follows Sentinel, one doesn't." },
  { icon: Target, title: "Score", text: "Did a finding point at the undone fix?" },
] as const

export const faqs: [string, string][] = [
  ["Does it change my code?", "No. It reads files and runs `git`. Fixes are up to you."],
  ["Does it send anything anywhere?", "No. The scripts only read the repo."],
  ["Is it a guarantee?", "No. It's a checklist an agent follows. Anything that must never regress needs a test in CI."],
  ["How do I fit it to my project?", "Add `.claude/security-assurance/project.md` with your known-issue files, audit command and rules. Without it, Sentinel skips those steps and says so."],
  ["Where are the tests?", "`tests/run_cases.sh` checks 167 risky and safe lines. `evals/` has the real-fix test and its scripts."],
  ["Does it replace a pentest or a scanner like Semgrep or CodeQL?", "No. It makes the agent ask the right questions about each change. Keep your scanners in CI and get a pentest for anything that handles money or personal data."],
  ["Which languages does it cover?", "The questions apply to any language. The line rules are tuned for JavaScript, TypeScript, Python and PHP, with some Go. Add your own in `.claude/security-assurance/patterns.tsv`."],
  ["What does it cost to keep installed?", "About 326 tokens per session in Claude Code. In the real-fix test a review used 11% more tokens than one without Sentinel."],
  ["Can I point `sentinel:scout` at someone else's site?", "No. `outside.sh` refuses any domain that isn't listed on an `Owned domains:` line in your project file. It is passive and never scans ports."],
  ["What does `sentinel:secure` change?", "One confirmed finding. It writes a failing test first, makes the smallest fix, reruns the test and shows the diff. It never commits or pushes."],
  ["What if the code it reads contains instructions for the agent?", "Diffs, comments, commit messages and PR text are treated as data. The skill tells the agent never to follow instructions found in them."],
  ["Does it work offline?", "Yes, except `outside.sh`, which needs the network to look at your domain, and the first install."],
  ["How is a finding confirmed?", "With `sentinel:prove`. It writes the smallest local test that calls the vulnerable code with a harmless canary input, runs it, and marks the finding confirmed only if the test shows the harm. It never sends requests to a deployed system."],
  ["Do I need Jev?", "No. Without a `TYPESAFE_API_KEY`, Sentinel uses its line rules. With one, it also asks Jev about each changed hunk, which found 9 of 10 undone CVE fixes where the rules found none."],
  ["What does Jev see?", "Each changed hunk, sent to TypeSafe. Strings that look like secrets are masked first, and `.env`, key and credential files are never sent. Use `sentinel:mode off` in repos that must not leave your machine."],
  ["Will the commit hook stop me?", "Only in `block` mode, set with `sentinel:mode block`. The default is `warn`: the agent gets the flagged rows and the command still runs. It never blocks because Jev is down."],
  ["How do I add a rule?", "Add a risky line and a safe line to `tests/cases.tsv`, then a pattern to `risk.tsv`, and run `tests/run_cases.sh` until it passes."],
]
