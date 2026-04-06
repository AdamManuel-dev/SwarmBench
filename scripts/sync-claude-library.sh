#!/usr/bin/env bash
# sync-claude-library.sh
#
# Copies all agents and skills from ~/.claude into the project's
# agents/ and skills/ directories for use as debate participants.
#
# Usage:
#   npm run sync              # default: sync from ~/.claude
#   CLAUDE_DIR=/path npm run sync  # sync from a custom directory
#
# Both directories are gitignored — this is intentional. You bring
# your own agents and skills; the project just reads them at runtime.

set -euo pipefail

CLAUDE_DIR="${CLAUDE_DIR:-$HOME/.claude}"
AGENTS_SRC="$CLAUDE_DIR/agents"
SKILLS_SRC="$CLAUDE_DIR/skills"

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
AGENTS_DST="$PROJECT_ROOT/agents"
SKILLS_DST="$PROJECT_ROOT/skills"

# ── helpers ──────────────────────────────────────────────────────────────────

green()  { printf '\033[32m%s\033[0m\n' "$*"; }
yellow() { printf '\033[33m%s\033[0m\n' "$*"; }
dim()    { printf '\033[2m%s\033[0m\n'  "$*"; }
bold()   { printf '\033[1m%s\033[0m\n'  "$*"; }

count_items() {
  local dir="$1"
  find "$dir" -maxdepth 1 -mindepth 1 | wc -l | tr -d ' '
}

# ── preflight ─────────────────────────────────────────────────────────────────

bold "SwarmBench · Claude Library Sync"
echo ""

if [[ ! -d "$AGENTS_SRC" && ! -d "$SKILLS_SRC" ]]; then
  echo "ERROR: Neither $AGENTS_SRC nor $SKILLS_SRC exists."
  echo "Set CLAUDE_DIR to your .claude directory and try again."
  exit 1
fi

mkdir -p "$AGENTS_DST" "$SKILLS_DST"

# ── agents ────────────────────────────────────────────────────────────────────

if [[ -d "$AGENTS_SRC" ]]; then
  agent_count=0
  while IFS= read -r -d '' file; do
    filename="$(basename "$file")"
    cp "$file" "$AGENTS_DST/$filename"
    dim "  agent  →  agents/$filename"
    (( agent_count++ )) || true
  done < <(find "$AGENTS_SRC" -maxdepth 1 -name "*.md" -print0 | sort -z)
  green "✓ Synced $agent_count agent(s) → agents/"
else
  yellow "⚠ No agents directory found at $AGENTS_SRC — skipping"
fi

echo ""

# ── skills ────────────────────────────────────────────────────────────────────

if [[ -d "$SKILLS_SRC" ]]; then
  skill_count=0
  while IFS= read -r -d '' item; do
    name="$(basename "$item")"

    # Skip loose non-markdown files at the top level (quickstart notes, etc.)
    if [[ -f "$item" && "$item" != *.md ]]; then
      continue
    fi

    if [[ -d "$item" ]]; then
      # Skill packaged as a directory — copy the whole thing
      rm -rf "$SKILLS_DST/$name"
      cp -r "$item" "$SKILLS_DST/$name"
      dim "  skill  →  skills/$name/"
    else
      cp "$item" "$SKILLS_DST/$name"
      dim "  skill  →  skills/$name"
    fi
    (( skill_count++ )) || true
  done < <(find "$SKILLS_SRC" -maxdepth 1 -mindepth 1 -print0 | sort -z)
  green "✓ Synced $skill_count skill(s) → skills/"
else
  yellow "⚠ No skills directory found at $SKILLS_SRC — skipping"
fi

echo ""
bold "Done. agents/ and skills/ are ready for the debate."
echo ""
dim "Tip: agents/*.md and skills/**/*.md are gitignored."
dim "     Commit your own agents/skills alongside the project if you want"
dim "     to share them — or keep them private in ~/.claude."
