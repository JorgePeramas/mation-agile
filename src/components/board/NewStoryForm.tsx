import { useState, type FormEvent } from 'react';
import type { Profile, StoryStatus } from '../../types';
import { BOARD_COLUMNS, STATUS_LABELS } from '../../types';
import type { NewStoryInput } from '../../data/store';

interface NewStoryFormProps {
  members: Profile[];
  onCreate: (input: Omit<NewStoryInput, 'project_id'>) => Promise<void>;
}

/** Compact form to add a user story to the board. */
export function NewStoryForm({ members, onCreate }: NewStoryFormProps) {
  const [title, setTitle] = useState('');
  const [points, setPoints] = useState('');
  const [status, setStatus] = useState<StoryStatus>('new');
  const [assignee, setAssignee] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onCreate({
        title: title.trim(),
        points: points === '' ? null : Number(points),
        status,
        assignee_id: assignee || null,
      });
      setTitle('');
      setPoints('');
      setAssignee('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create story');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="new-story-form" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="New user story…"
        aria-label="Story title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <input
        type="number"
        min="0"
        placeholder="pts"
        aria-label="Story points"
        className="pts-input"
        value={points}
        onChange={(e) => setPoints(e.target.value)}
      />
      <select
        aria-label="Status"
        value={status}
        onChange={(e) => setStatus(e.target.value as StoryStatus)}
      >
        {BOARD_COLUMNS.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>
      <select
        aria-label="Assignee"
        value={assignee}
        onChange={(e) => setAssignee(e.target.value)}
      >
        <option value="">Unassigned</option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.full_name ?? m.email}
          </option>
        ))}
      </select>
      <button type="submit" className="btn btn-primary" disabled={busy}>
        {busy ? 'Adding…' : 'Add story'}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  );
}
