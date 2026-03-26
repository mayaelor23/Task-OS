# Prompt for Building /today Skill

I want to create a custom skill called "/today" to manage my daily tasks by syncing them from Google Drive.

**Core Workflow:**
Every time I run `/today`, the skill should:
1. Connect to Google Drive (using existing connection/credentials)
2. Find today's document by date (format: YYYY-MM-DD or specify your format)
3. Pull all tasks from that Google Drive document
4. Generate/overwrite local markdown files with the synced tasks

**Google Drive Integration:**
- Use the existing Google Drive connection (credentials are already configured)
- Locate today's task document in Google Drive
- Parse all tasks from the document including:
  * Overdue tasks
  * Tasks due today
  * In-progress ideas
  * Tasks for this week
  * Tasks for next week

**File Generation:**
Create/overwrite these files in `/Users/mayaelor/.cursor-tutor/projects/Task OS/Tasks`:

1. **today.md** - with structure:
   ```markdown
   # Overdue
   - [ ] task-name-with-dashes (due: YYYY-MM-DD)

   # Due Today
   - [ ] task-name (due: YYYY-MM-DD)
   - [x] completed-task (due: YYYY-MM-DD)

   # In Progress Ideas
   - idea-name
   - another-idea
   ```

2. **this-week.md** - all tasks for current week

3. **next-week.md** - all tasks for next week

**Format Requirements:**
- Use `- [ ]` for unchecked checkboxes (clickable checkboxes)
- Use `- [x]` for completed tasks
- Task names should be clickable links (if they reference other files)
- Include due dates in format: (due: YYYY-MM-DD)

**Output Display:**
```
✅ Google Drive: X new cards found (or "No new cards found")
✅ Daily Files Generated:
- today.md: X overdue tasks, X due today, X in-progress ideas
- this-week.md: X tasks across X days
- next-week.md: X tasks across X days
```

**Important Notes:**
- Google Drive is the single source of truth
- Local markdown files are VIEW ONLY (generated fresh each time)
- Do NOT read from existing local markdown files
- The skill should use existing Google Drive authentication (not create new connection)

Please create this skill with complete implementation.
