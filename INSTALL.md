# Install

The skill is a folder with a `SKILL.md`: `plugins/sentinel/skills/security-assurance/`.

## Claude Code (tested)

```
/plugin marketplace add osJerome/sentinel
/plugin install sentinel@sentinel
```

## Codex (tested)

Codex lists the skill for the model afterwards (`codex debug prompt-input`).

```
codex plugin marketplace add osJerome/sentinel
codex plugin add sentinel@sentinel
```

Copying the folder into `~/.agents/skills` also works.

## Gemini CLI (tested)

Answer `y` at the prompt. `gemini skills list` then shows `security-assurance`.

```
gemini skills install https://github.com/osJerome/sentinel --path plugins/sentinel/skills/security-assurance
```

## GitHub Copilot CLI (tested)

`copilot skill list` then shows it under personal skills. Do not use `copilot skill add <url>`: it fetches only `SKILL.md` and leaves out the scripts.

```
git clone --depth 1 https://github.com/osJerome/sentinel /tmp/sentinel
mkdir -p ~/.agents/skills && cp -r /tmp/sentinel/plugins/sentinel/skills/security-assurance ~/.agents/skills/
```

## OpenCode (tested)

Same commands as Copilot: `opencode debug skill` then lists `security-assurance`.

## Cursor

Cursor reads `~/.cursor/skills` (personal) and `.cursor/skills` (project). That path comes from Cursor's own code; it was not run end to end, which needs a Cursor login.

```
git clone --depth 1 https://github.com/osJerome/sentinel /tmp/sentinel
mkdir -p ~/.cursor/skills && cp -r /tmp/sentinel/plugins/sentinel/skills/security-assurance ~/.cursor/skills/
```

## Jev (optional, any agent)

Get a key from TypeSafe and make it visible to your agent:

```
export TYPESAFE_API_KEY=your-key        # in ~/.zshrc or ~/.bashrc, then restart the agent
```

In Claude Code you can instead add it under `"env"` in `~/.claude/settings.json`. Never commit the key.

Check it works from a repo with staged changes:

```
python3 ~/.claude/plugins/cache/sentinel/sentinel/*/skills/security-assurance/jev_triage.py --staged
```

(For other agents, run `jev_triage.py` from wherever you copied the skill folder.)
