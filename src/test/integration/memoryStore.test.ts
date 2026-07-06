import { describe, it, expect, beforeEach } from 'vitest';
import { MemoryStore } from '../../data/memoryStore';

describe('MemoryStore (data layer integration)', () => {
  let store: MemoryStore;

  beforeEach(() => {
    store = new MemoryStore({ user: { id: 'u1', email: 'u1@test.dev' } });
  });

  it('creates a project with a unique slug and lists it', async () => {
    const a = await store.createProject({ name: 'My Project' });
    const b = await store.createProject({ name: 'My Project' });
    expect(a.slug).toBe('my-project');
    expect(b.slug).toBe('my-project-2');

    const projects = await store.listProjects();
    expect(projects).toHaveLength(2);
  });

  it('resolves a project by id or slug', async () => {
    const p = await store.createProject({ name: 'Alpha' });
    expect((await store.getProject(p.id))?.id).toBe(p.id);
    expect((await store.getProject('alpha'))?.id).toBe(p.id);
    expect(await store.getProject('nope')).toBeNull();
  });

  it('assigns sequential positions to stories within a status', async () => {
    const p = await store.createProject({ name: 'Board' });
    const s1 = await store.createStory({ project_id: p.id, title: 'One' });
    const s2 = await store.createStory({ project_id: p.id, title: 'Two' });
    const s3 = await store.createStory({
      project_id: p.id,
      title: 'Three',
      status: 'done',
    });
    expect(s1.position).toBe(0);
    expect(s2.position).toBe(1);
    expect(s3.position).toBe(0); // first in the 'done' column
  });

  it('updates and deletes stories', async () => {
    const p = await store.createProject({ name: 'X' });
    const s = await store.createStory({ project_id: p.id, title: 'Do it' });
    const updated = await store.updateStory(s.id, { status: 'done', points: 5 });
    expect(updated.status).toBe('done');
    expect(updated.points).toBe(5);

    await store.deleteStory(s.id);
    expect(await store.listStories(p.id)).toHaveLength(0);
  });

  it('returns cloned data so internal state cannot be mutated by reference', async () => {
    const p = await store.createProject({ name: 'Immutable' });
    await store.createStory({ project_id: p.id, title: 'Original' });
    const stories = await store.listStories(p.id);
    stories[0].title = 'Hacked';
    const again = await store.listStories(p.id);
    expect(again[0].title).toBe('Original');
  });

  it('manages sprints and closes them', async () => {
    const p = await store.createProject({ name: 'Sprints' });
    const sprint = await store.createSprint({ project_id: p.id, name: 'S1' });
    expect(sprint.closed).toBe(false);
    const closed = await store.closeSprint(sprint.id);
    expect(closed.closed).toBe(true);
  });

  it('creates and updates issues', async () => {
    const p = await store.createProject({ name: 'Issues' });
    const issue = await store.createIssue({
      project_id: p.id,
      title: 'Broken',
      type: 'bug',
      priority: 'high',
    });
    expect(issue.status).toBe('open');
    const closed = await store.updateIssue(issue.id, { status: 'closed' });
    expect(closed.status).toBe('closed');
  });

  it('rejects empty required fields', async () => {
    const p = await store.createProject({ name: 'Guard' });
    await expect(store.createProject({ name: '   ' })).rejects.toThrow(/required/);
    await expect(
      store.createStory({ project_id: p.id, title: '' }),
    ).rejects.toThrow(/required/);
  });

  it('cascades project deletion to its stories, sprints and issues', async () => {
    const p = await store.createProject({ name: 'Cascade' });
    await store.createStory({ project_id: p.id, title: 's' });
    await store.createSprint({ project_id: p.id, name: 'sp' });
    await store.createIssue({ project_id: p.id, title: 'i' });

    await store.deleteProject(p.id);
    expect(await store.listStories(p.id)).toHaveLength(0);
    expect(await store.listSprints(p.id)).toHaveLength(0);
    expect(await store.listIssues(p.id)).toHaveLength(0);
  });

  it('enforces auth on sign up and project creation', async () => {
    const anon = new MemoryStore({ user: null });
    await expect(anon.createProject({ name: 'X' })).rejects.toThrow(
      /Not authenticated/,
    );
    await expect(anon.signUp('a@b.dev', '123')).rejects.toThrow(/6 characters/);
    const user = await anon.signUp('a@b.dev', 'longenough');
    expect(user.email).toBe('a@b.dev');
  });
});
