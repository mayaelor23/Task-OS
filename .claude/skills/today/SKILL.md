---
name: today
description: Sync daily tasks from Google Drive and generate today.md, this-week.md, and next-week.md files. Use when the user wants to pull today's tasks or sync from Google Drive.
disable-model-invocation: false
allowed-tools: Bash, Write, Read
---

# Today's Task Sync

Connect to Google Drive, pull all tasks from today's document, and generate organized markdown files.

## Workflow

When invoked, this skill:

1. Connects to Google Drive using existing credentials
2. Finds today's task document (by date: YYYY-MM-DD)
3. Pulls all tasks and categorizes them by:
   - Overdue tasks
   - Tasks due today
   - In-progress ideas
   - Tasks for this week
   - Tasks for next week
4. Generates three markdown files in `/Users/mayaelor/.cursor-tutor/projects/Task OS/Tasks/`:
   - `today.md` (overdue + today + ideas)
   - `this-week.md` (all tasks this week)
   - `next-week.md` (all tasks next week)

## Usage

Run the TypeScript script to fetch and generate files:

```bash
cd ${CLAUDE_SKILL_DIR}/scripts && npm start
```

## Output Format

The script outputs a summary:
```
✅ Google Drive: X new cards found (or "No new cards found")
✅ Daily Files Generated:
- today.md: X overdue tasks, X due today, X in-progress ideas
- this-week.md: X tasks across X days
- next-week.md: X tasks across X days
```

## Important Notes

- Google Drive is the single source of truth
- Local markdown files are VIEW ONLY (regenerated each time)
- Uses existing Google Drive authentication
- All task names use dash-separated format with clickable links
- Checkboxes: `- [ ]` for incomplete, `- [x]` for complete
