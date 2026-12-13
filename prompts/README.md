# AI chat history

Every AI session used on this assessment is in this folder.

| File | Tool | What it covers |
|---|---|---|
| `claude-code-session-2026-12-13.jsonl` | Claude Code (model: Claude Fable 5.2) | The whole build: design, tests, implementation, browser checks and documentation |

## Format

Claude Code saves each session as a JSON Lines file, one record per line, under `~/.claude/projects/<project>/<session-id>.jsonl`. The file here is that file. Records with `"type": "user"` are my messages and the results of the tools the agent ran; records with `"type": "assistant"` are the model's replies and tool calls. The other record types are Claude Code's own bookkeeping and are left in place.

To read the conversation in order:

```bash
jq -r 'select(.type == "user" or .type == "assistant") | .message.content
       | if type == "string" then . else (map(.text // empty) | join("\n")) end' \
  prompts/claude-code-session-2026-12-13.jsonl | less
```

## Redactions

The history is not summarised, edited or reordered. As the brief allows, personal information and local file paths are redacted, by [`scripts/export-prompts.py`](../scripts/export-prompts.py):

- my home directory and account name are replaced with `<user>`;
- email addresses are replaced with `<redacted-email>` (test addresses such as `asha@example.com` are kept);
- the index of my private notes about unrelated projects, which Claude Code attaches to every session, is replaced with marker lines;
- the names of a few unrelated private projects mentioned in those notes are replaced with `<redacted>`;
- the output of one command that listed the unrelated folders next to this project is replaced with `<redacted>`.

The output has exactly one record for every record in the original, in the same order.
