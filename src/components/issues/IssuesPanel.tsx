import { useState, type FormEvent } from 'react';
import type { Issue, IssueStatus, IssueType, Priority } from '../../types';
import type { IssuePatch, NewIssueInput } from '../../data/store';

const TYPES: IssueType[] = ['bug', 'question', 'enhancement'];
const PRIORITIES: Priority[] = ['low', 'normal', 'high', 'critical'];
const STATUSES: IssueStatus[] = ['open', 'in_progress', 'closed'];

interface IssuesPanelProps {
  issues: Issue[];
  onCreate: (input: Omit<NewIssueInput, 'project_id'>) => Promise<void>;
  onUpdate: (id: string, patch: IssuePatch) => Promise<void>;
}

/** Bug/issue tracker for a project. */
export function IssuesPanel({ issues, onCreate, onUpdate }: IssuesPanelProps) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<IssueType>('bug');
  const [priority, setPriority] = useState<Priority>('normal');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    setError(null);
    try {
      await onCreate({ title: title.trim(), type, priority });
      setTitle('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create issue');
    }
  }

  return (
    <div className="issues-panel">
      <form className="new-issue-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Report an issue…"
          aria-label="Issue title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <select
          aria-label="Issue type"
          value={type}
          onChange={(e) => setType(e.target.value as IssueType)}
        >
          {TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          aria-label="Issue priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value as Priority)}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <button type="submit" className="btn btn-primary">
          Add issue
        </button>
        {error && <p className="form-error" role="alert">{error}</p>}
      </form>

      <table className="issues-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Type</th>
            <th>Priority</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {issues.length === 0 && (
            <tr>
              <td colSpan={4} className="empty-cell">
                No issues yet.
              </td>
            </tr>
          )}
          {issues.map((issue) => (
            <tr key={issue.id} data-testid="issue-row">
              <td>{issue.title}</td>
              <td>
                <span className={`tag tag-${issue.type}`}>{issue.type}</span>
              </td>
              <td>
                <span className={`tag priority-${issue.priority}`}>
                  {issue.priority}
                </span>
              </td>
              <td>
                <select
                  aria-label={`Status for ${issue.title}`}
                  value={issue.status}
                  onChange={(e) =>
                    onUpdate(issue.id, { status: e.target.value as IssueStatus })
                  }
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
