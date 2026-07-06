import type { SupabaseClient } from '@supabase/supabase-js';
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

/** Throws on a Supabase error, otherwise returns the (non-null) data. */
function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/**
 * {@link DataStore} backed by Supabase (Postgres + Auth). Table/column names
 * match `supabase/schema.sql`. Row-level security is expected to scope reads
 * and writes to the current user's projects.
 */
export class SupabaseStore implements DataStore {
  constructor(private readonly sb: SupabaseClient) {}

  // --- auth ---
  async getCurrentUser(): Promise<AuthUser | null> {
    const { data } = await this.sb.auth.getUser();
    const u = data.user;
    return u ? { id: u.id, email: u.email ?? '' } : null;
  }

  async signIn(email: string, password: string): Promise<AuthUser> {
    const { data, error } = await this.sb.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw new Error(error.message);
    return { id: data.user.id, email: data.user.email ?? '' };
  }

  async signUp(email: string, password: string): Promise<AuthUser> {
    const { data, error } = await this.sb.auth.signUp({ email, password });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Check your email to confirm your account');
    return { id: data.user.id, email: data.user.email ?? '' };
  }

  async signOut(): Promise<void> {
    await this.sb.auth.signOut();
  }

  // --- projects ---
  async listProjects(): Promise<Project[]> {
    return unwrap(
      await this.sb.from('projects').select('*').order('created_at', {
        ascending: false,
      }),
    );
  }

  async getProject(idOrSlug: string): Promise<Project | null> {
    const { data, error } = await this.sb
      .from('projects')
      .select('*')
      .or(`id.eq.${idOrSlug},slug.eq.${idOrSlug}`)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  }

  async createProject(input: NewProjectInput): Promise<Project> {
    const { data: userData } = await this.sb.auth.getUser();
    const owner = userData.user;
    if (!owner) throw new Error('Not authenticated');

    const existing = unwrap<{ slug: string }[]>(
      await this.sb.from('projects').select('slug'),
    );
    const slug = uniqueSlug(
      input.name,
      existing.map((p) => p.slug),
    );

    const project = unwrap<Project>(
      await this.sb
        .from('projects')
        .insert({
          name: input.name.trim(),
          slug,
          description: input.description?.trim() || null,
          owner_id: owner.id,
        })
        .select()
        .single(),
    );

    // The project owner is automatically a member.
    await this.sb
      .from('memberships')
      .insert({ project_id: project.id, user_id: owner.id, role: 'owner' });

    return project;
  }

  async deleteProject(id: string): Promise<void> {
    const { error } = await this.sb.from('projects').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  // --- members ---
  async listMembers(projectId: string): Promise<Profile[]> {
    const rows = unwrap<{ profiles: Profile | Profile[] | null }[]>(
      await this.sb
        .from('memberships')
        .select('profiles(*)')
        .eq('project_id', projectId),
    );
    // Depending on the join cardinality supabase-js may type the relation as an
    // object or an array; normalise to a flat Profile[].
    return rows.flatMap((r) =>
      Array.isArray(r.profiles) ? r.profiles : r.profiles ? [r.profiles] : [],
    );
  }

  // --- stories ---
  async listStories(projectId: string): Promise<UserStory[]> {
    return unwrap(
      await this.sb
        .from('user_stories')
        .select('*')
        .eq('project_id', projectId)
        .order('position', { ascending: true }),
    );
  }

  async createStory(input: NewStoryInput): Promise<UserStory> {
    const status = input.status ?? 'new';
    const { count } = await this.sb
      .from('user_stories')
      .select('id', { count: 'exact', head: true })
      .eq('project_id', input.project_id)
      .eq('status', status);

    return unwrap(
      await this.sb
        .from('user_stories')
        .insert({
          project_id: input.project_id,
          title: input.title.trim(),
          description: input.description?.trim() || null,
          status,
          points: input.points ?? null,
          position: count ?? 0,
          sprint_id: input.sprint_id ?? null,
          assignee_id: input.assignee_id ?? null,
        })
        .select()
        .single(),
    );
  }

  async updateStory(id: string, patch: StoryPatch): Promise<UserStory> {
    return unwrap(
      await this.sb
        .from('user_stories')
        .update(patch)
        .eq('id', id)
        .select()
        .single(),
    );
  }

  async deleteStory(id: string): Promise<void> {
    const { error } = await this.sb.from('user_stories').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  // --- sprints ---
  async listSprints(projectId: string): Promise<Sprint[]> {
    return unwrap(
      await this.sb
        .from('sprints')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: true }),
    );
  }

  async createSprint(input: NewSprintInput): Promise<Sprint> {
    return unwrap(
      await this.sb
        .from('sprints')
        .insert({
          project_id: input.project_id,
          name: input.name.trim(),
          start_date: input.start_date ?? null,
          end_date: input.end_date ?? null,
        })
        .select()
        .single(),
    );
  }

  async closeSprint(id: string): Promise<Sprint> {
    return unwrap(
      await this.sb
        .from('sprints')
        .update({ closed: true })
        .eq('id', id)
        .select()
        .single(),
    );
  }

  // --- issues ---
  async listIssues(projectId: string): Promise<Issue[]> {
    return unwrap(
      await this.sb
        .from('issues')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false }),
    );
  }

  async createIssue(input: NewIssueInput): Promise<Issue> {
    return unwrap(
      await this.sb
        .from('issues')
        .insert({
          project_id: input.project_id,
          title: input.title.trim(),
          description: input.description?.trim() || null,
          type: input.type ?? 'bug',
          priority: input.priority ?? 'normal',
          assignee_id: input.assignee_id ?? null,
        })
        .select()
        .single(),
    );
  }

  async updateIssue(id: string, patch: IssuePatch): Promise<Issue> {
    return unwrap(
      await this.sb
        .from('issues')
        .update(patch)
        .eq('id', id)
        .select()
        .single(),
    );
  }
}
