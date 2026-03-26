# /today Skill - Setup Guide

This skill syncs your daily tasks from Google Drive and generates organized markdown files.

## What it does

When you run `/today`, it will:
1. Connect to your Google Drive
2. Fetch tasks from your designated document
3. Generate 3 markdown files:
   - `today.md` - Overdue tasks, tasks due today, and in-progress ideas
   - `this-week.md` - All tasks for the current week
   - `next-week.md` - All tasks for next week

## Setup Instructions

### 1. Install Node.js Dependencies

```bash
cd ~/.cursor-tutor/projects/Task\ OS/.claude/skills/today/scripts
npm install
```

### 2. Set Up Google Drive API Credentials

#### Option A: Using OAuth 2.0 (Recommended for personal use)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Google Docs API**:
   - Go to "APIs & Services" > "Library"
   - Search for "Google Docs API"
   - Click "Enable"
4. Create OAuth 2.0 credentials:
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Choose "Desktop app" as application type
   - Download the credentials JSON file
5. Save the downloaded file as:
   ```
   ~/.claude/skills/today/credentials.json
   ```

#### Option B: Find Your Existing Credentials

If you've already connected Google Drive to Claude Code:
```bash
# Look for existing credentials
find ~ -name "*google*credentials*.json" 2>/dev/null

# Copy to skill directory
cp /path/to/your/credentials.json ~/.claude/skills/today/credentials.json
```

### 3. Set Your Google Drive Document ID

Get your document ID from the Google Drive URL:
```
https://docs.google.com/document/d/YOUR_DOCUMENT_ID_HERE/edit
                                 ^^^^^^^^^^^^^^^^^^^^^^^^
```

Set it as an environment variable:

```bash
# Add to your ~/.zshrc or ~/.bashrc
export GOOGLE_DRIVE_TASKS_DOC_ID='your-actual-document-id'

# Or set it temporarily
export GOOGLE_DRIVE_TASKS_DOC_ID='1abc123xyz456'
```

### 4. Prepare Your Google Drive Document

Format your Google Drive document with tasks like this:

```
Overdue Tasks:
- [ ] task-name (due: 2026-03-20)
- [x] completed-task (due: 2026-03-19)

Today's Tasks:
- [ ] check-in-on-abel-students (due: 2026-03-26)
- [ ] claude-code-office-hours (due: 2026-03-26)

This Week:
- [ ] launch-business-fundamentals-course (due: 2026-03-28)

Ideas:
- discovery-habit-assessment
- ghost-project
- just-now-possible-podcast
```

**Important format rules:**
- Use `- [ ]` for incomplete tasks
- Use `- [x]` for completed tasks
- Include due dates as `(due: YYYY-MM-DD)`
- Ideas are simple list items (no checkboxes needed)

### 5. Test the Skill

First test run (will prompt for Google authentication):
```bash
cd ~/.cursor-tutor/projects/Task\ OS/.claude/skills/today/scripts
npm start
```

You'll see a browser window open for Google authentication on first run. After authentication, the skill will:
- Save your token at `~/.claude/skills/today/token.json`
- Generate the three markdown files
- Display a summary

### 6. Use the Skill in Claude Code

Now you can simply run:
```
/today
```

Or ask Claude:
```
Pull my tasks from Google Drive for today
```

## Output Example

```
✅ Google Drive: 12 new cards found
✅ Daily Files Generated:
  - today.md: 4 overdue tasks, 4 due today, 4 in-progress ideas
  - this-week.md: 14 tasks across 8 days
  - next-week.md: 4 tasks across 7 days
```

## Troubleshooting

### "Credentials file not found"
Make sure `~/.claude/skills/today/credentials.json` exists and contains valid OAuth credentials.

### "GOOGLE_DRIVE_TASKS_DOC_ID environment variable not set"
Add the export command to your shell configuration file (`~/.zshrc` or `~/.bashrc`).

### "Permission denied"
Make sure you have Node.js installed and the dependencies are installed:
```bash
node --version  # Should be v18 or higher
cd ~/.cursor-tutor/projects/Task\ OS/.claude/skills/today/scripts
npm install
```

### "Cannot find module 'googleapis'"
Install the required Node.js packages:
```bash
cd ~/.cursor-tutor/projects/Task\ OS/.claude/skills/today/scripts
npm install
```

## File Locations

- **Skill definition**: `.claude/skills/today/SKILL.md`
- **TypeScript script**: `.claude/skills/today/scripts/sync_tasks.ts`
- **Package.json**: `.claude/skills/today/scripts/package.json`
- **Credentials**: `~/.claude/skills/today/credentials.json`
- **Token (auto-generated)**: `~/.claude/skills/today/token.json`
- **Output files**: `/Users/mayaelor/.cursor-tutor/projects/Task OS/Tasks/`

## Customization

To modify task categories or output format, edit:
- `sync_tasks.ts` - Task parsing and file generation logic (TypeScript)
- `SKILL.md` - Skill description and behavior

## Security Notes

- Your Google credentials are stored locally at `~/.claude/skills/today/`
- The token file contains your access/refresh tokens
- Never commit these files to git or share publicly
- Add to `.gitignore`: `credentials.json`, `token.json`
