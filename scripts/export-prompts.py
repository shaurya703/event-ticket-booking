#!/usr/bin/env python3
"""Copy a Claude Code session transcript into prompts/, redacting personal data.

Claude Code saves every session as a JSON Lines file under
~/.claude/projects/<project>/<session-id>.jsonl. This script copies one such
file without changing the conversation, applying only the redactions the
assessment brief allows: personal information and local file paths.

    python3 scripts/export-prompts.py <session.jsonl> prompts/<name>.jsonl \\
        [--redact-term TERM ...] [--redact-regex PATTERN ...]

What is redacted, in every string of every record:
  * the home directory and the account name inside it  -> <user>
  * email addresses, except documentation addresses     -> <redacted-email>
  * the index of the user's private cross-project notes -> a marker saying so
  * any term given with --redact-term (names of unrelated private projects)
                                                        -> <redacted>
  * any text matching a --redact-regex pattern (for example the output of a
    command that listed unrelated local folders)        -> <redacted>

Nothing is summarised, reordered or removed: the output has one record per
input record, in the same order.
"""

import json
import re
import sys
from pathlib import Path

HOME = Path.home()
USER = HOME.name

EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
# Addresses that are test fixtures or public, not personal.
PUBLIC_EMAIL_DOMAINS = ("example.com", "anthropic.com", "b.co")

# Claude Code injects an index of the user's private notes (about unrelated
# projects) into every session, one "- [Title](file.md) — summary" line each.
NOTES_INDEX_LINE = re.compile(r"- \[[^\]\n]+\]\([a-z0-9-]+\.md\) — [^\n\\\\]*")
NOTES_MARKER = "- [redacted: personal note about an unrelated project]"


def redact_email(match: re.Match) -> str:
    address = match.group(0)
    return address if address.lower().endswith(PUBLIC_EMAIL_DOMAINS) else "<redacted-email>"


def redact_text(text: str, terms: list[re.Pattern]) -> str:
    text = NOTES_INDEX_LINE.sub(NOTES_MARKER, text)
    text = EMAIL.sub(redact_email, text)
    text = text.replace(str(HOME), "/Users/<user>").replace(USER, "<user>")
    for term in terms:
        text = term.sub("<redacted>", text)
    return text


def redact(value, terms: list[re.Pattern]):
    """Applies redact_text to every string inside a JSON value, keys included."""
    if isinstance(value, str):
        return redact_text(value, terms)
    if isinstance(value, list):
        return [redact(item, terms) for item in value]
    if isinstance(value, dict):
        return {redact_text(key, terms): redact(item, terms) for key, item in value.items()}
    return value


def main() -> None:
    arguments = sys.argv[1:]
    terms: list[re.Pattern] = []
    while "--redact-term" in arguments:
        position = arguments.index("--redact-term")
        terms.append(re.compile(re.escape(arguments[position + 1]), re.IGNORECASE))
        del arguments[position : position + 2]
    while "--redact-regex" in arguments:
        position = arguments.index("--redact-regex")
        terms.append(re.compile(arguments[position + 1], re.DOTALL))
        del arguments[position : position + 2]
    if len(arguments) != 2:
        sys.exit(__doc__)
    source, target = Path(arguments[0]), Path(arguments[1])

    records = 0
    with source.open(encoding="utf-8") as lines, target.open("w", encoding="utf-8") as out:
        for line in lines:
            if not line.strip():
                continue
            record = redact(json.loads(line), terms)
            out.write(json.dumps(record, ensure_ascii=False, separators=(",", ":")) + "\n")
            records += 1
    print(f"Wrote {records} records to {target}")


if __name__ == "__main__":
    main()
