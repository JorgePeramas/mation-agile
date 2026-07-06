import { useState } from 'react';
import type { Profile, StoryStatus, UserStory } from '../../types';
import { STORY_STATUSES, STATUS_LABELS } from '../../types';
import type { StoryPatch } from '../../data/store';
import { Modal } from '../Modal';

interface StoryDialogProps {
  story: UserStory;
  members: Profile[];
  onSave: (id: string, patch: StoryPatch) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}

/** View and edit a single user story. */
export function StoryDialog({
  story,
  members,
  onSave,
  onDelete,
  onClose,
}: StoryDialogProps) {
  const [title, setTitle] = useState(story.title);
  const [description, setDescription] = useState(story.description ?? '');
  const [status, setStatus] = useState<StoryStatus>(story.status);
  const [points, setPoints] = useState(story.points?.toString() ?? '');
  const [assignee, setAssignee] = useState(story.assignee_id ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSave(story.id, {
        title: title.trim(),
        description: description.trim() || null,
        status,
        points: points === '' ? null : Number(points),
        assignee_id: assignee || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await onDelete(story.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
      setBusy(false);
    }
  }

  return (
    <Modal title="User story" onClose={onClose}>
      <label className="field">
        <span>Title</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="field">
        <span>Description</span>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>
      <div className="field-row">
        <label className="field">
          <span>Status</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as StoryStatus)}
          >
            {STORY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Points</span>
          <input
            type="number"
            min="0"
            value={points}
            onChange={(e) => setPoints(e.target.value)}
          />
        </label>
        <label className="field">
          <span>Assignee</span>
          <select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.full_name ?? m.email}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <footer className="dialog-actions">
        <button className="btn btn-danger" onClick={remove} disabled={busy}>
          Delete
        </button>
        <div className="spacer" />
        <button className="btn btn-ghost" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={save} disabled={busy}>
          Save
        </button>
      </footer>
    </Modal>
  );
}
