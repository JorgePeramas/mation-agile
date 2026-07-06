import { useState, type FormEvent } from 'react';
import type { Sprint, UserStory } from '../../types';
import { STATUS_LABELS } from '../../types';
import { sprintStats } from '../../domain/sprint';
import type { NewSprintInput } from '../../data/store';

interface BacklogPanelProps {
  sprints: Sprint[];
  stories: UserStory[];
  onCreateSprint: (input: Omit<NewSprintInput, 'project_id'>) => Promise<void>;
  onCloseSprint: (id: string) => Promise<void>;
  onAssignStory: (storyId: string, sprintId: string | null) => Promise<void>;
}

/** Backlog + sprint planning view. */
export function BacklogPanel({
  sprints,
  stories,
  onCreateSprint,
  onCloseSprint,
  onAssignStory,
}: BacklogPanelProps) {
  const [name, setName] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [error, setError] = useState<string | null>(null);

  const backlog = stories.filter((s) => !s.sprint_id && s.status !== 'archived');

  async function handleCreateSprint(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Sprint name is required');
      return;
    }
    setError(null);
    try {
      await onCreateSprint({
        name: name.trim(),
        start_date: start || null,
        end_date: end || null,
      });
      setName('');
      setStart('');
      setEnd('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create sprint');
    }
  }

  return (
    <div className="backlog-panel">
      <section className="sprints">
        <h3>Sprints</h3>
        <form className="new-sprint-form" onSubmit={handleCreateSprint}>
          <input
            type="text"
            placeholder="Sprint name"
            aria-label="Sprint name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            type="date"
            aria-label="Sprint start date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
          <input
            type="date"
            aria-label="Sprint end date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            Create sprint
          </button>
          {error && <p className="form-error" role="alert">{error}</p>}
        </form>

        {sprints.map((sprint) => {
          const sprintStories = stories.filter((s) => s.sprint_id === sprint.id);
          const stats = sprintStats(sprintStories);
          return (
            <article key={sprint.id} className="sprint-card" data-testid="sprint-card">
              <header>
                <h4>
                  {sprint.name}
                  {sprint.closed && <span className="tag">closed</span>}
                </h4>
                {!sprint.closed && (
                  <button
                    className="btn btn-ghost"
                    onClick={() => onCloseSprint(sprint.id)}
                  >
                    Close sprint
                  </button>
                )}
              </header>
              <p className="sprint-progress">
                {stats.completedPoints}/{stats.totalPoints} pts ·{' '}
                {Math.round(stats.completionRatio * 100)}% complete ·{' '}
                {stats.storyCount} stories
              </p>
              <ul className="sprint-story-list">
                {sprintStories.map((s) => (
                  <li key={s.id}>
                    <span>{s.title}</span>
                    <span className="muted">{STATUS_LABELS[s.status]}</span>
                    <button
                      className="btn btn-tiny"
                      onClick={() => onAssignStory(s.id, null)}
                    >
                      → backlog
                    </button>
                  </li>
                ))}
                {sprintStories.length === 0 && <li className="muted">Empty sprint</li>}
              </ul>
            </article>
          );
        })}
      </section>

      <section className="backlog">
        <h3>Backlog ({backlog.length})</h3>
        <ul className="backlog-list">
          {backlog.map((s) => (
            <li key={s.id} data-testid="backlog-item">
              <span>{s.title}</span>
              <span className="points-badge">{s.points ?? '–'}</span>
              {sprints.filter((sp) => !sp.closed).length > 0 && (
                <select
                  aria-label={`Assign ${s.title} to sprint`}
                  defaultValue=""
                  onChange={(e) =>
                    e.target.value && onAssignStory(s.id, e.target.value)
                  }
                >
                  <option value="">Move to sprint…</option>
                  {sprints
                    .filter((sp) => !sp.closed)
                    .map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.name}
                      </option>
                    ))}
                </select>
              )}
            </li>
          ))}
          {backlog.length === 0 && <li className="muted">Backlog is empty</li>}
        </ul>
      </section>
    </div>
  );
}
