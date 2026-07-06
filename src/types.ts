// Core domain types for Mation Agile.

export type Role = 'owner' | 'admin' | 'member' | 'viewer';

/** The status values a user story moves through on the Kanban board. */
export type StoryStatus =
  | 'new'
  | 'ready'
  | 'in_progress'
  | 'ready_for_test'
  | 'done'
  | 'archived';

export const STORY_STATUSES: StoryStatus[] = [
  'new',
  'ready',
  'in_progress',
  'ready_for_test',
  'done',
  'archived',
];

/** Board columns shown, in order. `archived` is intentionally hidden from the board. */
export const BOARD_COLUMNS: StoryStatus[] = [
  'new',
  'ready',
  'in_progress',
  'ready_for_test',
  'done',
];

export const STATUS_LABELS: Record<StoryStatus, string> = {
  new: 'New',
  ready: 'Ready',
  in_progress: 'In progress',
  ready_for_test: 'Ready for test',
  done: 'Done',
  archived: 'Archived',
};

export type IssueType = 'bug' | 'question' | 'enhancement';
export type Priority = 'low' | 'normal' | 'high' | 'critical';
export type IssueStatus = 'open' | 'in_progress' | 'closed';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
}

export interface Project {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  owner_id: string;
  created_at: string;
}

export interface Membership {
  id: string;
  project_id: string;
  user_id: string;
  role: Role;
}

export interface Sprint {
  id: string;
  project_id: string;
  name: string;
  start_date: string | null;
  end_date: string | null;
  closed: boolean;
  created_at: string;
}

export interface UserStory {
  id: string;
  project_id: string;
  sprint_id: string | null;
  title: string;
  description: string | null;
  status: StoryStatus;
  points: number | null;
  /** Ordering position within its status column / backlog. */
  position: number;
  assignee_id: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  story_id: string;
  title: string;
  done: boolean;
  position: number;
}

export interface Issue {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  type: IssueType;
  priority: Priority;
  status: IssueStatus;
  assignee_id: string | null;
  created_at: string;
}
