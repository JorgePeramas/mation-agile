import type {
  Issue,
  IssueStatus,
  Priority,
  IssueType,
  Profile,
  Project,
  Sprint,
  StoryStatus,
  UserStory,
} from '../types';

export interface AuthUser {
  id: string;
  email: string;
}

export interface NewProjectInput {
  name: string;
  description?: string | null;
}

export interface NewStoryInput {
  project_id: string;
  title: string;
  description?: string | null;
  points?: number | null;
  status?: StoryStatus;
  sprint_id?: string | null;
  assignee_id?: string | null;
}

export interface StoryPatch {
  status?: StoryStatus;
  position?: number;
  title?: string;
  description?: string | null;
  points?: number | null;
  sprint_id?: string | null;
  assignee_id?: string | null;
}

export interface NewSprintInput {
  project_id: string;
  name: string;
  start_date?: string | null;
  end_date?: string | null;
}

export interface NewIssueInput {
  project_id: string;
  title: string;
  description?: string | null;
  type?: IssueType;
  priority?: Priority;
  assignee_id?: string | null;
}

export interface IssuePatch {
  status?: IssueStatus;
  priority?: Priority;
  type?: IssueType;
  title?: string;
  description?: string | null;
  assignee_id?: string | null;
}

/**
 * The full persistence + auth surface the UI depends on. Both the Supabase and
 * in-memory implementations satisfy this contract, which keeps the React layer
 * unaware of the backend and lets integration tests run without a network.
 */
export interface DataStore {
  // --- auth ---
  getCurrentUser(): Promise<AuthUser | null>;
  signIn(email: string, password: string): Promise<AuthUser>;
  signUp(email: string, password: string): Promise<AuthUser>;
  signOut(): Promise<void>;

  // --- projects ---
  listProjects(): Promise<Project[]>;
  getProject(idOrSlug: string): Promise<Project | null>;
  createProject(input: NewProjectInput): Promise<Project>;
  deleteProject(id: string): Promise<void>;

  // --- members / profiles ---
  listMembers(projectId: string): Promise<Profile[]>;

  // --- stories ---
  listStories(projectId: string): Promise<UserStory[]>;
  createStory(input: NewStoryInput): Promise<UserStory>;
  updateStory(id: string, patch: StoryPatch): Promise<UserStory>;
  deleteStory(id: string): Promise<void>;

  // --- sprints ---
  listSprints(projectId: string): Promise<Sprint[]>;
  createSprint(input: NewSprintInput): Promise<Sprint>;
  closeSprint(id: string): Promise<Sprint>;

  // --- issues ---
  listIssues(projectId: string): Promise<Issue[]>;
  createIssue(input: NewIssueInput): Promise<Issue>;
  updateIssue(id: string, patch: IssuePatch): Promise<Issue>;
}
