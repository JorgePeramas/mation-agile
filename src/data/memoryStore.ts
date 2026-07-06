import type {
  Issue,
  Profile,
  Project,
  Sprint,
  UserStory,
} from '../types';
import { uniqueSlug } from '../domain/slug';
import type {
  AuthUser,
  DataStore,
  IssuePatch,
  NewIssueInput,
  NewProjectInput,
  NewSprintInput,
  NewStoryInput,
  StoryPatch,
} from './store';

let counter = 0;
function id(prefix: string): string {
  counter += 1;
  return `${prefix}_${counter}_${Math.random().toString(36).slice(2, 8)}`;
}

export interface MemorySeed {
  user?: AuthUser | null;
  profiles?: Profile[];
  projects?: Project[];
  stories?: UserStory[];
  sprints?: Sprint[];
  issues?: Issue[];
}

/**
 * A fully in-memory {@link DataStore}. Used as the demo backend when no
 * Supabase credentials are configured, and as a deterministic fixture in
 * integration tests. All methods return cloned data so callers can never
 * mutate internal state by reference.
 */
export class MemoryStore implements DataStore {
  private user: AuthUser | null;
  private profiles: Profile[];
  private projects: Project[];
  private stories: UserStory[];
  private sprints: Sprint[];
  private issues: Issue[];

  constructor(seed: MemorySeed = {}) {
    // Distinguish "not provided" (default demo user) from an explicit `null`
    // (start signed out) — `??` would collapse both.
    this.user =
      'user' in seed ? seed.user ?? null : { id: 'demo-user', email: 'demo@mation.dev' };
    this.profiles = seed.profiles
      ? [...seed.profiles]
      : [
          {
            id: this.user?.id ?? 'demo-user',
            email: this.user?.email ?? 'demo@mation.dev',
            full_name: 'Demo User',
            avatar_url: null,
          },
        ];
    this.projects = seed.projects ? [...seed.projects] : [];
    this.stories = seed.stories ? [...seed.stories] : [];
    this.sprints = seed.sprints ? [...seed.sprints] : [];
    this.issues = seed.issues ? [...seed.issues] : [];
  }

  private requireUser(): AuthUser {
    if (!this.user) throw new Error('Not authenticated');
    return this.user;
  }

  // --- auth ---
  async getCurrentUser(): Promise<AuthUser | null> {
    return this.user;
  }

  async signIn(email: string, _password: string): Promise<AuthUser> {
    void _password;
    if (!email.includes('@')) throw new Error('Invalid email address');
    this.user = { id: id('user'), email };
    this.ensureProfile(this.user);
    return this.user;
  }

  async signUp(email: string, password: string): Promise<AuthUser> {
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }
    return this.signIn(email, password);
  }

  async signOut(): Promise<void> {
    this.user = null;
  }

  private ensureProfile(user: AuthUser): void {
    if (!this.profiles.some((p) => p.id === user.id)) {
      this.profiles.push({
        id: user.id,
        email: user.email,
        full_name: null,
        avatar_url: null,
      });
    }
  }

  // --- projects ---
  async listProjects(): Promise<Project[]> {
    return this.projects
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((p) => ({ ...p }));
  }

  async getProject(idOrSlug: string): Promise<Project | null> {
    const found = this.projects.find(
      (p) => p.id === idOrSlug || p.slug === idOrSlug,
    );
    return found ? { ...found } : null;
  }

  async createProject(input: NewProjectInput): Promise<Project> {
    const user = this.requireUser();
    const name = input.name.trim();
    if (!name) throw new Error('Project name is required');
    const slug = uniqueSlug(
      name,
      this.projects.map((p) => p.slug),
    );
    const project: Project = {
      id: id('proj'),
      name,
      slug,
      description: input.description?.trim() || null,
      owner_id: user.id,
      created_at: new Date().toISOString(),
    };
    this.projects.push(project);
    return { ...project };
  }

  async deleteProject(projectId: string): Promise<void> {
    this.projects = this.projects.filter((p) => p.id !== projectId);
    this.stories = this.stories.filter((s) => s.project_id !== projectId);
    this.sprints = this.sprints.filter((s) => s.project_id !== projectId);
    this.issues = this.issues.filter((i) => i.project_id !== projectId);
  }

  // --- members ---
  async listMembers(_projectId: string): Promise<Profile[]> {
    void _projectId;
    return this.profiles.map((p) => ({ ...p }));
  }

  // --- stories ---
  async listStories(projectId: string): Promise<UserStory[]> {
    return this.stories
      .filter((s) => s.project_id === projectId)
      .map((s) => ({ ...s }));
  }

  async createStory(input: NewStoryInput): Promise<UserStory> {
    const title = input.title.trim();
    if (!title) throw new Error('Story title is required');
    const status = input.status ?? 'new';
    const position = this.stories.filter(
      (s) => s.project_id === input.project_id && s.status === status,
    ).length;
    const story: UserStory = {
      id: id('story'),
      project_id: input.project_id,
      sprint_id: input.sprint_id ?? null,
      title,
      description: input.description?.trim() || null,
      status,
      points: input.points ?? null,
      position,
      assignee_id: input.assignee_id ?? null,
      created_at: new Date().toISOString(),
    };
    this.stories.push(story);
    return { ...story };
  }

  async updateStory(storyId: string, patch: StoryPatch): Promise<UserStory> {
    const story = this.stories.find((s) => s.id === storyId);
    if (!story) throw new Error(`Story ${storyId} not found`);
    Object.assign(story, patch);
    return { ...story };
  }

  async deleteStory(storyId: string): Promise<void> {
    this.stories = this.stories.filter((s) => s.id !== storyId);
  }

  // --- sprints ---
  async listSprints(projectId: string): Promise<Sprint[]> {
    return this.sprints
      .filter((s) => s.project_id === projectId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((s) => ({ ...s }));
  }

  async createSprint(input: NewSprintInput): Promise<Sprint> {
    const name = input.name.trim();
    if (!name) throw new Error('Sprint name is required');
    const sprint: Sprint = {
      id: id('sprint'),
      project_id: input.project_id,
      name,
      start_date: input.start_date ?? null,
      end_date: input.end_date ?? null,
      closed: false,
      created_at: new Date().toISOString(),
    };
    this.sprints.push(sprint);
    return { ...sprint };
  }

  async closeSprint(sprintId: string): Promise<Sprint> {
    const sprint = this.sprints.find((s) => s.id === sprintId);
    if (!sprint) throw new Error(`Sprint ${sprintId} not found`);
    sprint.closed = true;
    return { ...sprint };
  }

  // --- issues ---
  async listIssues(projectId: string): Promise<Issue[]> {
    return this.issues
      .filter((i) => i.project_id === projectId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((i) => ({ ...i }));
  }

  async createIssue(input: NewIssueInput): Promise<Issue> {
    const title = input.title.trim();
    if (!title) throw new Error('Issue title is required');
    const issue: Issue = {
      id: id('issue'),
      project_id: input.project_id,
      title,
      description: input.description?.trim() || null,
      type: input.type ?? 'bug',
      priority: input.priority ?? 'normal',
      status: 'open',
      assignee_id: input.assignee_id ?? null,
      created_at: new Date().toISOString(),
    };
    this.issues.push(issue);
    return { ...issue };
  }

  async updateIssue(issueId: string, patch: IssuePatch): Promise<Issue> {
    const issue = this.issues.find((i) => i.id === issueId);
    if (!issue) throw new Error(`Issue ${issueId} not found`);
    Object.assign(issue, patch);
    return { ...issue };
  }
}
