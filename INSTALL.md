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
