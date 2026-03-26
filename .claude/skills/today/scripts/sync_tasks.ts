#!/usr/bin/env node
/**
 * Sync tasks from Google Drive and generate daily markdown files.
 *
 * This script:
 * 1. Connects to Google Drive using existing credentials
 * 2. Fetches today's task document
 * 3. Parses and categorizes tasks
 * 4. Generates today.md, this-week.md, and next-week.md
 */

import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

// Configuration
const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];
const CREDENTIALS_FILE = path.join(os.homedir(), '.claude', 'skills', 'today', 'credentials.json');
const TOKEN_FILE = path.join(os.homedir(), '.claude', 'skills', 'today', 'token.json');
const OUTPUT_DIR = path.join(os.homedir(), '.cursor-tutor', 'projects', 'Task OS', 'Tasks');

// Get document ID from environment variable
const TASKS_DOC_ID = process.env.GOOGLE_DRIVE_TASKS_DOC_ID;

interface Task {
  name: string;
  dueDate?: string; // Format: YYYY-MM-DD
  completed: boolean;
}

class TaskManager {
  private task: Task;

  constructor(name: string, dueDate?: string, completed: boolean = false) {
    this.task = {
      name,
      dueDate,
      completed,
    };
  }

  toMarkdown(): string {
    const checkbox = this.task.completed ? '[x]' : '[ ]';
    if (this.task.dueDate) {
      return `- ${checkbox} ${this.task.name} (due: ${this.task.dueDate})`;
    }
    return `- ${this.task.name}`;
  }

  isOverdue(referenceDate: Date): boolean {
    if (!this.task.dueDate || this.task.completed) {
      return false;
    }
    try {
      const due = new Date(this.task.dueDate);
      return due < this.stripTime(referenceDate);
    } catch {
      return false;
    }
  }

  isDueToday(referenceDate: Date): boolean {
    if (!this.task.dueDate) {
      return false;
    }
    try {
      const due = new Date(this.task.dueDate);
      return this.isSameDay(due, referenceDate);
    } catch {
      return false;
    }
  }

  isThisWeek(referenceDate: Date): boolean {
    if (!this.task.dueDate) {
      return false;
    }
    try {
      const due = new Date(this.task.dueDate);
      const weekStart = this.getWeekStart(referenceDate);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      return due >= weekStart && due <= weekEnd;
    } catch {
      return false;
    }
  }

  isNextWeek(referenceDate: Date): boolean {
    if (!this.task.dueDate) {
      return false;
    }
    try {
      const due = new Date(this.task.dueDate);
      const nextWeekStart = new Date(referenceDate);
      nextWeekStart.setDate(nextWeekStart.getDate() + (7 - referenceDate.getDay()));
      const nextWeekEnd = new Date(nextWeekStart);
      nextWeekEnd.setDate(nextWeekEnd.getDate() + 6);
      return due >= nextWeekStart && due <= nextWeekEnd;
    } catch {
      return false;
    }
  }

  private stripTime(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  private isSameDay(date1: Date, date2: Date): boolean {
    return (
      date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getDate() === date2.getDate()
    );
  }

  private getWeekStart(date: Date): Date {
    const weekStart = new Date(date);
    weekStart.setDate(weekStart.getDate() - date.getDay());
    return this.stripTime(weekStart);
  }

  getTask(): Task {
    return this.task;
  }
}

async function authenticateGoogleDrive(): Promise<OAuth2Client> {
  let credentials;

  try {
    const credContent = await fs.readFile(CREDENTIALS_FILE, 'utf-8');
    credentials = JSON.parse(credContent);
  } catch {
    console.error(`❌ Error: Credentials file not found at ${CREDENTIALS_FILE}`);
    console.error('   Please download OAuth 2.0 credentials from Google Cloud Console');
    console.error('   and save as credentials.json in the skill directory.');
    process.exit(1);
  }

  const { client_secret, client_id, redirect_uris } = credentials.installed || credentials.web;
  const oAuth2Client = new google.auth.OAuth2(client_id, client_secret, redirect_uris[0]);

  // Check if we have a token
  try {
    const tokenContent = await fs.readFile(TOKEN_FILE, 'utf-8');
    const token = JSON.parse(tokenContent);
    oAuth2Client.setCredentials(token);
  } catch {
    console.error('❌ Error: Token file not found. Please run authentication flow first.');
    console.error('   You need to authorize this app with Google Drive.');
    process.exit(1);
  }

  return oAuth2Client;
}

async function fetchTasksFromDrive(): Promise<{ tasks: TaskManager[]; ideas: string[] }> {
  if (!TASKS_DOC_ID) {
    console.error('❌ Error: GOOGLE_DRIVE_TASKS_DOC_ID environment variable not set');
    console.error("   Set it with: export GOOGLE_DRIVE_TASKS_DOC_ID='your-document-id'");
    process.exit(1);
  }

  try {
    const auth = await authenticateGoogleDrive();
    const docs = google.docs({ version: 'v1', auth });

    // Fetch the document
    const response = await docs.documents.get({
      documentId: TASKS_DOC_ID,
    });

    const doc = response.data;
    const tasks: TaskManager[] = [];
    const ideas: string[] = [];

    const content = doc.body?.content || [];

    for (const element of content) {
      if (element.paragraph) {
        const paragraph = element.paragraph;
        const text = paragraph.elements
          ?.map((el) => el.textRun?.content || '')
          .join('')
          .trim();

        if (!text) continue;

        // Parse task lines
        // Expected format examples:
        // - [ ] task-name (due: 2026-03-26)
        // - [x] completed-task (due: 2026-03-25)
        // - idea-name (for ideas section)

        if (text.startsWith('- [')) {
          // It's a task with checkbox
          const completed = text.startsWith('- [x]');
          let taskText = text.substring(5).trim(); // Remove "- [x] " or "- [ ] "

          // Extract due date if present
          let dueDate: string | undefined;
          if (taskText.includes('(due: ')) {
            const start = taskText.indexOf('(due: ') + 6;
            const end = taskText.indexOf(')', start);
            dueDate = taskText.substring(start, end);
            taskText = taskText.substring(0, taskText.indexOf('(due:')).trim();
          }

          tasks.push(new TaskManager(taskText, dueDate, completed));
        } else if (text.startsWith('- ')) {
          // It's an idea or simple list item
          ideas.push(text.substring(2).trim());
        }
      }
    }

    return { tasks, ideas };
  } catch (error: any) {
    console.error(`❌ Google Drive API error: ${error.message}`);
    process.exit(1);
  }
}

function generateTodayMd(tasks: TaskManager[], ideas: string[], today: Date): string {
  const overdue = tasks.filter((t) => t.isOverdue(today));
  const dueToday = tasks.filter((t) => t.isDueToday(today));

  let content = '# Overdue\n';
  if (overdue.length > 0) {
    for (const task of overdue) {
      content += `${task.toMarkdown()}\n`;
    }
  } else {
    content += '_No overdue tasks_\n';
  }

  content += '\n# Due Today\n';
  if (dueToday.length > 0) {
    for (const task of dueToday) {
      content += `${task.toMarkdown()}\n`;
    }
  } else {
    content += '_No tasks due today_\n';
  }

  content += '\n# In Progress Ideas\n';
  if (ideas.length > 0) {
    for (const idea of ideas) {
      content += `- ${idea}\n`;
    }
  } else {
    content += '_No ideas in progress_\n';
  }

  return content;
}

function generateThisWeekMd(tasks: TaskManager[], today: Date): string {
  const thisWeek = tasks.filter((t) => t.isThisWeek(today));

  const dateStr = today.toISOString().split('T')[0];
  let content = `# This Week (${dateStr})\n\n`;

  if (thisWeek.length > 0) {
    // Group by date
    const byDate: Record<string, TaskManager[]> = {};
    for (const task of thisWeek) {
      const date = task.getTask().dueDate || 'No date';
      if (!byDate[date]) {
        byDate[date] = [];
      }
      byDate[date].push(task);
    }

    const sortedDates = Object.keys(byDate).sort();
    for (const date of sortedDates) {
      content += `## ${date}\n`;
      for (const task of byDate[date]) {
        content += `${task.toMarkdown()}\n`;
      }
      content += '\n';
    }
  } else {
    content += '_No tasks this week_\n';
  }

  return content;
}

function generateNextWeekMd(tasks: TaskManager[], today: Date): string {
  const nextWeek = tasks.filter((t) => t.isNextWeek(today));

  const nextWeekStart = new Date(today);
  nextWeekStart.setDate(nextWeekStart.getDate() + (7 - today.getDay()));
  const dateStr = nextWeekStart.toISOString().split('T')[0];

  let content = `# Next Week (${dateStr})\n\n`;

  if (nextWeek.length > 0) {
    // Group by date
    const byDate: Record<string, TaskManager[]> = {};
    for (const task of nextWeek) {
      const date = task.getTask().dueDate || 'No date';
      if (!byDate[date]) {
        byDate[date] = [];
      }
      byDate[date].push(task);
    }

    const sortedDates = Object.keys(byDate).sort();
    for (const date of sortedDates) {
      content += `## ${date}\n`;
      for (const task of byDate[date]) {
        content += `${task.toMarkdown()}\n`;
      }
      content += '\n';
    }
  } else {
    content += '_No tasks next week_\n';
  }

  return content;
}

async function main() {
  const today = new Date();

  console.log('🔄 Connecting to Google Drive...');

  // Fetch tasks from Google Drive
  const { tasks, ideas } = await fetchTasksFromDrive();

  const newCards = tasks.filter((t) => !t.getTask().completed).length;

  // Generate markdown files
  await fs.mkdir(OUTPUT_DIR, { recursive: true });

  // today.md
  const todayContent = generateTodayMd(tasks, ideas, today);
  const todayFile = path.join(OUTPUT_DIR, 'today.md');
  await fs.writeFile(todayFile, todayContent);

  const overdueCount = tasks.filter((t) => t.isOverdue(today)).length;
  const dueTodayCount = tasks.filter((t) => t.isDueToday(today)).length;
  const ideasCount = ideas.length;

  // this-week.md
  const thisWeekContent = generateThisWeekMd(tasks, today);
  const thisWeekFile = path.join(OUTPUT_DIR, 'this-week.md');
  await fs.writeFile(thisWeekFile, thisWeekContent);

  const thisWeekTasks = tasks.filter((t) => t.isThisWeek(today));
  const thisWeekDays = new Set(
    thisWeekTasks.map((t) => t.getTask().dueDate).filter((d): d is string => !!d)
  ).size;

  // next-week.md
  const nextWeekContent = generateNextWeekMd(tasks, today);
  const nextWeekFile = path.join(OUTPUT_DIR, 'next-week.md');
  await fs.writeFile(nextWeekFile, nextWeekContent);

  const nextWeekTasks = tasks.filter((t) => t.isNextWeek(today));
  const nextWeekDays = new Set(
    nextWeekTasks.map((t) => t.getTask().dueDate).filter((d): d is string => !!d)
  ).size;

  // Print summary
  console.log();
  if (newCards > 0) {
    console.log(`✅ Google Drive: ${newCards} new cards found`);
  } else {
    console.log('✅ Google Drive: No new cards found');
  }

  console.log('✅ Daily Files Generated:');
  console.log(
    `  - today.md: ${overdueCount} overdue tasks, ${dueTodayCount} due today, ${ideasCount} in-progress ideas`
  );
  console.log(`  - this-week.md: ${thisWeekTasks.length} tasks across ${thisWeekDays} days`);
  console.log(`  - next-week.md: ${nextWeekTasks.length} tasks across ${nextWeekDays} days`);
  console.log();
}

main().catch((error) => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
