# Install

The skill is a folder with a `SKILL.md`: `plugins/sentinel/skills/security-assurance/`.

## Claude Code (tested)

```
/plugin marketplace add osJerome/sentinel
/plugin install sentinel@sentinel
```

## GitHub Copilot CLI, Gemini CLI, OpenCode

All three read skills from `~/.agents/skills` (user) or `.agents/skills` (project), per their docs. Not tested here yet.

```
git clone --depth 1 https://github.com/osJerome/sentinel /tmp/sentinel
mkdir -p ~/.agents/skills && cp -r /tmp/sentinel/plugins/sentinel/skills/security-assurance ~/.agents/skills/
```

## Codex, Cursor and others

Copy the same folder into the agent's skills folder. Not tested here yet.
