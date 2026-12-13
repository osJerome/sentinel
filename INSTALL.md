# Install

The skill is a folder with a `SKILL.md`: `plugins/sentinel/skills/security-assurance/`.

## Claude Code (tested)

```
/plugin marketplace add osJerome/sentinel
/plugin install sentinel@sentinel
```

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

## OpenCode

Its docs say it reads `~/.agents/skills`, so the Copilot commands above should work. Not tested yet.

## Codex, Cursor and others

Copy the same folder into the agent's skills folder. Not tested yet.
