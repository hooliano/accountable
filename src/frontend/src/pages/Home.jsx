import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, dueLabel, errorMessage } from "../api.js";

export default function Home({ user }) {
  if (user) {
    return <Projects key={user.id} />;
  }

  return (
    <section>
      <h1>Welcome to Accountable</h1>
      <p>Track your goals. Bring your friends along.</p>
      <Link className="nav-button welcome-link" to="/register">
        Get started
      </Link>
    </section>
  );
}

function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    let active = true;
    api
      .get("/projects")
      .then(({ data }) => {
        if (active) {
          setProjects(data.projects);
        }
      })
      .catch((err) => {
        if (active) {
          setError(errorMessage(err));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function create(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const { data } = await api.post(
        "/projects",
        Object.fromEntries(new FormData(event.currentTarget)),
      );
      navigate(`/projects/${data.project.id}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <h1>Your projects</h1>
      <p className="muted">
        A little progress, together. Open a project to manage its missions.
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!loading && projects.length > 0 && (
        <ProgressSummary projects={projects} />
      )}
      <div className="project-layout">
        <div>
          {loading ? (
            <p role="status">Loading projects…</p>
          ) : projects.length ? (
            <div className="project-list">
              {projects.map((project) => (
                <Link
                  className="panel project-link"
                  to={`/projects/${project.id}`}
                  key={project.id}
                >
                  <h2>{project.name}</h2>
                  {project.description && (
                    <p className="description">{project.description}</p>
                  )}
                  <ProgressBar
                    label={`${project.name} progress`}
                    value={project.progress}
                  />
                  <p className="muted">
                    {project.completedCount} of {project.taskCount} missions
                    done · {project.progress}%
                    {project.overdueCount > 0 &&
                      ` · ${project.overdueCount} overdue`}{" "}
                    · Owner: {project.owner.username}
                  </p>
                  <small>{dueLabel(project.dueDate)}</small>
                </Link>
              ))}
            </div>
          ) : (
            !error && (
              <div className="panel empty">
                <h2>No projects yet</h2>
                <p>
                  Create your first project, or ask a friend to add you as a
                  collaborator.
                </p>
              </div>
            )
          )}
        </div>
        <form className="panel stack" onSubmit={create}>
          <h2>New project</h2>
          <label>
            Name
            <input name="name" maxLength={200} required />
          </label>
          <label>
            Description
            <textarea name="description" maxLength={10000} rows={3} />
          </label>
          <label>
            Due date
            <input name="dueDate" type="date" />
          </label>
          <button disabled={saving}>
            {saving ? "Creating…" : "Create project"}
          </button>
        </form>
      </div>
    </section>
  );
}

function ProgressBar({ label, value }) {
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <div className="progress-fill" style={{ width: `${value}%` }} />
    </div>
  );
}

function ProgressSummary({ projects }) {
  const total = projects.reduce((sum, p) => sum + p.taskCount, 0);
  const done = projects.reduce((sum, p) => sum + p.completedCount, 0);
  const inProgress = projects.reduce((sum, p) => sum + p.inProgressCount, 0);
  const overdue = projects.reduce((sum, p) => sum + p.overdueCount, 0);
  const percent = total ? Math.round((done / total) * 100) : 0;
  const finished = projects.filter(
    (p) => p.taskCount > 0 && p.completedCount === p.taskCount,
  ).length;

  return (
    <div className="panel progress-summary">
      <div>
        <span className="eyebrow">YOUR PROGRESS</span>
        <h2>
          {done} of {total} missions done · {percent}%
        </h2>
      </div>
      <ProgressBar label="Overall mission progress" value={percent} />
      <p className="muted">
        {inProgress} in progress · {finished} of {projects.length}{" "}
        {projects.length === 1 ? "project" : "projects"} complete
        {overdue > 0 && (
          <span className="overdue"> · {overdue} overdue</span>
        )}
      </p>
    </div>
  );
}