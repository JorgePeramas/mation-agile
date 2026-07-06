import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useAsync } from '../hooks/useAsync';
import { Board } from '../components/board/Board';
import { NewStoryForm } from '../components/board/NewStoryForm';
import { StoryDialog } from '../components/board/StoryDialog';
import { BacklogPanel } from '../components/backlog/BacklogPanel';
import { IssuesPanel } from '../components/issues/IssuesPanel';
import { sprintStats } from '../domain/sprint';
import type { UserStory } from '../types';

type Tab = 'board' | 'backlog' | 'issues';

/** A project's workspace: board, backlog/sprints and issues. */
export function ProjectPage() {
  const { slug } = useParams<{ slug: string }>();
  const { store } = useStore();
  const [tab, setTab] = useState<Tab>('board');
  const [openStory, setOpenStory] = useState<UserStory | null>(null);

  const project = useAsync(() => store.getProject(slug ?? ''), [store, slug]);
  const projectId = project.data?.id;

  const stories = useAsync(
    () => (projectId ? store.listStories(projectId) : Promise.resolve([])),
    [store, projectId],
  );
  const sprints = useAsync(
    () => (projectId ? store.listSprints(projectId) : Promise.resolve([])),
    [store, projectId],
  );
  const issues = useAsync(
    () => (projectId ? store.listIssues(projectId) : Promise.resolve([])),
    [store, projectId],
  );
  const members = useAsync(
    () => (projectId ? store.listMembers(projectId) : Promise.resolve([])),
    [store, projectId],
  );

  const allStories = stories.data ?? [];
  const memberList = members.data ?? [];

  const overall = useMemo(() => sprintStats(allStories), [allStories]);

  if (project.loading) return <p className="content-pad">Loading project…</p>;
  if (!project.data) {
    return (
      <div className="content-pad">
        <p>Project not found.</p>
        <Link to="/">← Back to projects</Link>
      </div>
    );
  }

  const p = project.data;

  async function persistMoves(changed: UserStory[]) {
    await Promise.all(
      changed.map((s) =>
        store.updateStory(s.id, { status: s.status, position: s.position }),
      ),
    );
    stories.reload();
  }

  return (
    <div className="project-page">
      <div className="project-header">
        <div>
          <Link to="/" className="back-link">
            ← Projects
          </Link>
          <h1>{p.name}</h1>
          {p.description && <p className="muted">{p.description}</p>}
        </div>
        <div className="project-stats">
          <div className="stat">
            <strong>{overall.completedPoints}</strong>
            <span>/ {overall.totalPoints} pts done</span>
          </div>
          <div className="stat">
            <strong>{overall.storyCount}</strong>
            <span>stories</span>
          </div>
        </div>
      </div>

      <nav className="tabs" role="tablist">
        {(['board', 'backlog', 'issues'] as Tab[]).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? 'tab active' : 'tab'}
            onClick={() => setTab(t)}
          >
            {t === 'board' ? 'Board' : t === 'backlog' ? 'Backlog & Sprints' : 'Issues'}
          </button>
        ))}
      </nav>

      {tab === 'board' && (
        <div className="tab-panel">
          <NewStoryForm
            members={memberList}
            onCreate={async (input) => {
              await store.createStory({ ...input, project_id: p.id });
              stories.reload();
            }}
          />
          {stories.loading && stories.data === null ? (
            <p>Loading stories…</p>
          ) : (
            <Board
              stories={allStories}
              members={memberList}
              onPersist={persistMoves}
              onOpenStory={setOpenStory}
            />
          )}
        </div>
      )}

      {tab === 'backlog' && (
        <div className="tab-panel">
          <BacklogPanel
            sprints={sprints.data ?? []}
            stories={allStories}
            onCreateSprint={async (input) => {
              await store.createSprint({ ...input, project_id: p.id });
              sprints.reload();
            }}
            onCloseSprint={async (id) => {
              await store.closeSprint(id);
              sprints.reload();
            }}
            onAssignStory={async (storyId, sprintId) => {
              await store.updateStory(storyId, { sprint_id: sprintId });
              stories.reload();
            }}
          />
        </div>
      )}

      {tab === 'issues' && (
        <div className="tab-panel">
          <IssuesPanel
            issues={issues.data ?? []}
            onCreate={async (input) => {
              await store.createIssue({ ...input, project_id: p.id });
              issues.reload();
            }}
            onUpdate={async (id, patch) => {
              await store.updateIssue(id, patch);
              issues.reload();
            }}
          />
        </div>
      )}

      {openStory && (
        <StoryDialog
          story={openStory}
          members={memberList}
          onSave={async (id, patch) => {
            await store.updateStory(id, patch);
            stories.reload();
          }}
          onDelete={async (id) => {
            await store.deleteStory(id);
            stories.reload();
          }}
          onClose={() => setOpenStory(null)}
        />
      )}
    </div>
  );
}
