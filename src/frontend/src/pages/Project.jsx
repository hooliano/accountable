import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, dueLabel, errorMessage } from "../api.js";

const columns = [
  ["TODO", "To do"],
  ["IN_PROGRESS", "In progress"],
  ["DONE", "Done"],
];

export default function Project() {
  const { projectId } = useParams();

  return <ProjectBoard key={projectId} projectId={projectId} />;
}

function ProjectBoard({ projectId }) {
  const [project, setProject] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [assignee, setAssignee] = useState("");
  const [dragging, setDragging] = useState(null);
  const [dropStatus, setDropStatus] = useState(null);
  const navigate = useNavigate();
  const path = `/projects/${projectId}`;
  useEffect(() => {
    let active = true;
    api
      .get(path)
      .then(({ data }) => {
        if (active) {
          setProject(data.project);
        }
      })
      .catch((err) => {
        if (active) {
          setError(errorMessage(err));
        }
      });

    return () => {
      active = false;
    };
  }, [path]);

  async function mutate(action, message) {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      await action();
      const { data } = await api.get(path);
      setProject(data.project);
      setNotice(message);

      return true;
    } catch (err) {
      setError(errorMessage(err));

      return false;
    } finally {
      setBusy(false);
    }
  }

  function moveTask(taskId, status, position) {
    if (busy || !project.canEdit) return;
    setDragging(null);
    setDropStatus(null);
    return mutate(
      () =>
        api.patch(`${path}/tasks/${taskId}`, {
          status,
          ...(position === undefined ? {} : { position }),
        }),
      "Mission moved.",
    );
  }

  async function saveTask(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    values.assigneeId = values.assigneeId ? Number(values.assigneeId) : null;
    const succeeded = await mutate(
      () => {
        if (editing.id) {
          return api.patch(`${path}/tasks/${editing.id}`, values);
        }

        return api.post(`${path}/tasks`, values);
      },
      editing.id ? "Mission saved." : "Mission added.",
    );

    if (succeeded) {
      setEditing(null);
    }
  }

  async function removeProject() {
    const confirmed = window.confirm(
      `Delete “${project.name}” and all of its missions? This cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await api.delete(path);
      navigate("/");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <section>
      <Link to="/" className="back-link">
        ← All projects
      </Link>
      {error && (
        <p className="error" role="alert">
          {error}{" "}
          <button
            className="secondary"
            onClick={() => window.location.reload()}
          >
            Reload
          </button>
        </p>
      )}
      {!project ? (
        !error && <p role="status">Loading project…</p>
      ) : (
        <>
          <header className="project-header">
            <div>
              <h1>{project.name}</h1>
              <p className="description">{project.description}</p>
              <p className="muted">
                Owner:{" "}
                <Link to={`/u/${encodeURIComponent(project.owner.username)}`}>
                  {project.owner.username}
                </Link>{" "}
                · {dueLabel(project.dueDate)}
              </p>
            </div>
            {project.canEdit && (
              <button disabled={busy} onClick={() => setEditing({})}>
                + Add mission
              </button>
            )}
          </header>
          {!project.canEdit && (
            <p className="permission-note">
              You have view-only access to this board.
            </p>
          )}
          <p className="notice" role="status">
            {notice}
          </p>
          {editing && (
            <form
              className="panel stack task-editor"
              key={editing.id ?? "new"}
              onSubmit={saveTask}
            >
              <h2>{editing.id ? "Edit mission" : "New mission"}</h2>
              <fieldset disabled={busy} className="stack">
                <label>
                  Title
                  <input
                    name="title"
                    maxLength={200}
                    defaultValue={editing.title ?? ""}
                    required
                    autoFocus
                  />
                </label>
                <label>
                  Description
                  <textarea
                    name="description"
                    maxLength={10000}
                    defaultValue={editing.description ?? ""}
                    rows={3}
                  />
                </label>
                <div className="form-row">
                  <label>
                    Status
                    <select
                      name="status"
                      defaultValue={editing.status ?? "TODO"}
                    >
                      {columns.map(([value, title]) => (
                        <option key={value} value={value}>
                          {title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Assignee
                    <select
                      name="assigneeId"
                      defaultValue={editing.assigneeId ?? ""}
                    >
                      <option value="">Unassigned</option>
                      <option value={project.ownerId}>
                        {project.owner.username}
                      </option>
                      {project.collaborators.map((c) => (
                        <option key={c.userId} value={c.userId}>
                          {c.user.username}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Due date
                    <input
                      type="date"
                      name="dueDate"
                      defaultValue={editing.dueDate?.slice(0, 10) ?? ""}
                    />
                  </label>
                </div>
                <div className="actions">
                  <button>{busy ? "Saving…" : "Save mission"}</button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setEditing(null)}
                  >
                    Cancel
                  </button>
                </div>
              </fieldset>
            </form>
          )}
          <div className="board-summary panel">
            <div>
              <span className="eyebrow">MISSION BOARD</span>
              <h2>
                {project.tasks.filter((task) => task.status === "DONE").length}{" "}
                of {project.tasks.length} complete
              </h2>
            </div>
            <progress
              aria-label="Mission completion"
              max={project.tasks.length || 1}
              value={
                project.tasks.filter((task) => task.status === "DONE").length
              }
            />
            <span className="muted">
              {
                project.tasks.filter((task) => task.status === "IN_PROGRESS")
                  .length
              }{" "}
              in progress
            </span>
          </div>
          <div className="board-toolbar">
            <label>
              Search missions
              <input
                type="search"
                placeholder="Search titles or descriptions…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
            <label>
              Assigned to
              <select
                value={assignee}
                onChange={(event) => setAssignee(event.target.value)}
              >
                <option value="">Everyone</option>
                <option value="unassigned">Unassigned</option>
                {[
                  project.owner,
                  ...project.collaborators.map((c) => c.user),
                ].map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.username}
                  </option>
                ))}
              </select>
            </label>
            {(search || assignee) && (
              <button
                className="secondary"
                onClick={() => {
                  setSearch("");
                  setAssignee("");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
          <p className="muted board-hint">
            {project.canEdit
              ? "Drag missions between columns, or use the status and arrow controls."
              : "View missions by status."}
          </p>
          <div className="board" aria-busy={busy}>
            {columns.map(([status, title]) => {
              const tasks = project.tasks.filter(
                (task) =>
                  task.status === status &&
                  (!search.trim() ||
                    `${task.title} ${task.description || ""}`
                      .toLowerCase()
                      .includes(search.trim().toLowerCase())) &&
                  (!assignee ||
                    (assignee === "unassigned"
                      ? !task.assigneeId
                      : task.assigneeId === Number(assignee))),
              );

              return (
                <section
                  className={`column column-${status.toLowerCase()} ${dropStatus === status ? "drop-target" : ""}`}
                  onDragOver={(event) => {
                    if (dragging && project.canEdit && !busy) {
                      event.preventDefault();
                      setDropStatus(status);
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (dragging) moveTask(dragging, status);
                  }}
                  key={status}
                  aria-label={title}
                >
                  <h2>
                    {title} <span className="count">{tasks.length}</span>
                  </h2>
                  {!tasks.length && (
                    <p className="empty-column">
                      {search || assignee
                        ? "No matching missions."
                        : "No missions here yet."}
                    </p>
                  )}
                  {project.canEdit && (
                    <button
                      className="column-add secondary"
                      disabled={busy}
                      onClick={() => setEditing({ status })}
                    >
                      + Add mission
                    </button>
                  )}
                  {tasks.map((task, index) => (
                    <article
                      className={`task-card ${dragging === task.id ? "dragging" : ""}`}
                      key={task.id}
                      draggable={project.canEdit && !busy && !editing}
                      onDragStart={(event) => {
                        event.dataTransfer.setData(
                          "text/plain",
                          String(task.id),
                        );
                        event.dataTransfer.effectAllowed = "move";
                        setDragging(task.id);
                      }}
                      onDragEnd={() => {
                        setDragging(null);
                        setDropStatus(null);
                      }}
                      onDrop={(event) => {
                        if (dragging) {
                          event.stopPropagation();
                          event.preventDefault();
                          if (dragging !== task.id)
                            moveTask(
                              dragging,
                              status,
                              project.tasks
                                .filter((t) => t.status === status)
                                .findIndex((t) => t.id === task.id),
                            );
                          else {
                            setDragging(null);
                            setDropStatus(null);
                          }
                        }
                      }}
                    >
                      <span className="mission-id">MISSION {task.id}</span>
                      <h3>{task.title}</h3>
                      {task.description && (
                        <p className="description">{task.description}</p>
                      )}
                      <p className="muted">
                        {task.assignee?.username ?? "Unassigned"} ·{" "}
                        {dueLabel(task.dueDate)}
                      </p>
                      {task.completedAt && (
                        <small className="success">
                          Completed {dueLabel(task.completedAt)}
                        </small>
                      )}
                      {project.canEdit && (
                        <>
                          <label className="task-status">
                            Status
                            <select
                              aria-label={`Status for ${task.title}`}
                              value={task.status}
                              disabled={busy}
                              onChange={(e) =>
                                mutate(
                                  () =>
                                    api.patch(`${path}/tasks/${task.id}`, {
                                      status: e.target.value,
                                    }),
                                  "Mission moved.",
                                )
                              }
                            >
                              {columns.map(([value, label]) => (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              ))}
                            </select>
                          </label>
                          <div className="actions task-actions">
                            <button
                              className="secondary"
                              disabled={busy}
                              onClick={() => setEditing(task)}
                            >
                              Edit
                            </button>
                            <button
                              className="secondary"
                              aria-label={`Move ${task.title} up`}
                              disabled={
                                busy || !!search || !!assignee || index === 0
                              }
                              onClick={() =>
                                mutate(
                                  () =>
                                    api.patch(`${path}/tasks/${task.id}`, {
                                      position:
                                        project.tasks
                                          .filter((t) => t.status === status)
                                          .findIndex((t) => t.id === task.id) -
                                        1,
                                    }),
                                  "Mission reordered.",
                                )
                              }
                            >
                              ↑
                            </button>
                            <button
                              className="secondary"
                              aria-label={`Move ${task.title} down`}
                              disabled={
                                busy ||
                                !!search ||
                                !!assignee ||
                                index === tasks.length - 1
                              }
                              onClick={() =>
                                mutate(
                                  () =>
                                    api.patch(`${path}/tasks/${task.id}`, {
                                      position:
                                        project.tasks
                                          .filter((t) => t.status === status)
                                          .findIndex((t) => t.id === task.id) +
                                        1,
                                    }),
                                  "Mission reordered.",
                                )
                              }
                            >
                              ↓
                            </button>
                            <button
                              className="danger-text"
                              disabled={busy}
                              onClick={() => {
                                if (window.confirm(`Delete “${task.title}”?`)) {
                                  mutate(
                                    () =>
                                      api.delete(`${path}/tasks/${task.id}`),
                                    "Mission deleted.",
                                  );
                                }
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </>
                      )}
                    </article>
                  ))}
                </section>
              );
            })}
          </div>
          <div className="settings-grid">
            <details className="panel" open>
              <summary>People · {project.collaborators.length + 1}</summary>
              <ul className="people-list">
                <li>
                  <span>{project.owner.username}</span>
                  <span className="badge">Owner</span>
                </li>
                {project.collaborators.map((c) => (
                  <li key={c.userId}>
                    <Link to={`/u/${encodeURIComponent(c.user.username)}`}>
                      {c.user.username}
                    </Link>
                    {project.canManage ? (
                      <div className="actions">
                        <select
                          aria-label={`Permission for ${c.user.username}`}
                          value={c.permission}
                          disabled={busy}
                          onChange={(e) =>
                            mutate(
                              () =>
                                api.post(`${path}/collaborators`, {
                                  username: c.user.username,
                                  permission: e.target.value,
                                }),
                              "Permission updated.",
                            )
                          }
                        >
                          <option value="VIEWER">Viewer</option>
                          <option value="EDITOR">Editor</option>
                        </select>
                        <button
                          className="danger-text"
                          disabled={busy}
                          onClick={() => {
                            if (
                              window.confirm(
                                `Remove ${c.user.username} from this project?`,
                              )
                            ) {
                              mutate(
                                () =>
                                  api.delete(
                                    `${path}/collaborators/${c.userId}`,
                                  ),
                                "Collaborator removed.",
                              );
                            }
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <span className="badge">
                        {c.permission === "EDITOR" ? "Editor" : "Viewer"}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {project.canManage && (
                <form
                  className="stack"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const values = Object.fromEntries(new FormData(form));

                    if (
                      await mutate(
                        () => api.post(`${path}/collaborators`, values),
                        "Collaborator saved.",
                      )
                    ) {
                      form.reset();
                    }
                  }}
                >
                  <label>
                    Invite by existing username
                    <input name="username" maxLength={200} required />
                  </label>
                  <label>
                    Permission
                    <select name="permission">
                      <option value="VIEWER">Viewer — can view missions</option>
                      <option value="EDITOR">
                        Editor — can manage missions
                      </option>
                    </select>
                  </label>
                  <button disabled={busy}>Add collaborator</button>
                </form>
              )}
            </details>
            {project.canManage && (
              <details className="panel">
                <summary>Project settings</summary>
                <form
                  className="stack settings-form"
                  key={project.updatedAt}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const values = Object.fromEntries(
                      new FormData(e.currentTarget),
                    );
                    mutate(() => api.patch(path, values), "Project saved.");
                  }}
                >
                  <label>
                    Name
                    <input
                      name="name"
                      maxLength={200}
                      defaultValue={project.name}
                      required
                    />
                  </label>
                  <label>
                    Description
                    <textarea
                      name="description"
                      maxLength={10000}
                      defaultValue={project.description ?? ""}
                      rows={3}
                    />
                  </label>
                  <label>
                    Due date
                    <input
                      type="date"
                      name="dueDate"
                      defaultValue={project.dueDate?.slice(0, 10) ?? ""}
                    />
                  </label>
                  <button disabled={busy}>Save project</button>
                </form>
                <button
                  className="danger-text delete-project"
                  disabled={busy}
                  onClick={removeProject}
                >
                  Delete project
                </button>
              </details>
            )}
          </div>
        </>
      )}
    </section>
  );
}
