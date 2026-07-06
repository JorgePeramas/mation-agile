import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { useAsync } from '../hooks/useAsync';

/** Landing page: list and create projects. */
export function ProjectsPage() {
  const { store } = useStore();
  const { data: projects, loading, error, reload } = useAsync(
    () => store.listProjects(),
    [store],
  );

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Project name is required');
      return;
    }
    setCreating(true);
    setFormError(null);
    try {
      await store.createProject({ name: name.trim(), description });
      setName('');
      setDescription('');
      reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create project');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="projects-page">
      <div className="page-header">
        <h1>Projects</h1>
      </div>

      <form className="new-project-form card" onSubmit={handleCreate}>
        <h2>New project</h2>
        <label className="field">
          <span>Name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Website Relaunch"
          />
        </label>
        <label className="field">
          <span>Description</span>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional"
          />
        </label>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <button type="submit" className="btn btn-primary" disabled={creating}>
          {creating ? 'Creating…' : 'Create project'}
        </button>
      </form>

      {loading && <p>Loading projects…</p>}
      {error && <p className="form-error">{error}</p>}

      <ul className="project-grid">
        {projects?.map((p) => (
          <li key={p.id} className="project-card card" data-testid="project-card">
            <Link to={`/projects/${p.slug}`}>
              <h3>{p.name}</h3>
              {p.description && <p className="muted">{p.description}</p>}
              <span className="project-slug">/{p.slug}</span>
            </Link>
          </li>
        ))}
        {projects && projects.length === 0 && !loading && (
          <li className="muted">No projects yet — create your first one above.</li>
        )}
      </ul>
    </div>
  );
}
