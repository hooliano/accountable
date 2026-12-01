import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, errorMessage } from "../api.js";

function ProfileCard({ user }) {
  const [failedUrl, setFailedUrl] = useState(null);
  return (
    <article className="panel profile-card">
      <div className="profile-cover" />
      {user.avatarUrl && user.avatarUrl !== failedUrl ? (
        <img
          className="avatar"
          src={user.avatarUrl}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(user.avatarUrl)}
        />
      ) : (
        <div className="avatar avatar-fallback">
          {(user.displayName || user.username).slice(0, 2).toUpperCase()}
        </div>
      )}
      <h1>{user.displayName || user.username}</h1>
      <p className="muted">@{user.username}</p>
      <p className="description profile-bio">
        {user.bio || "A little progress, every day."}
      </p>
      {user.location && <p>{user.location}</p>}
      {user.website && /^https?:\/\//i.test(user.website) && (
        <a href={user.website} target="_blank" rel="noopener noreferrer">
          {user.website}
        </a>
      )}
      <p className="muted member-since">
        Member since{" "}
        {new Date(user.createdAt).toLocaleDateString(undefined, {
          month: "long",
          year: "numeric",
        })}
      </p>
    </article>
  );
}

export default function Profile({ user, onUpdate }) {
  const initial = () =>
    Object.fromEntries(
      ["displayName", "avatarUrl", "bio", "location", "website"].map((key) => [
        key,
        user[key] || "",
      ]),
    );
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const dirty = Object.keys(draft).some(
    (key) => draft[key] !== (user[key] || ""),
  );
  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.patch("/auth/profile", draft);
      onUpdate(data.user);
      setDraft(
        Object.fromEntries(
          Object.keys(draft).map((key) => [key, data.user[key] || ""]),
        ),
      );
      setNotice("Profile saved.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }
  function field(key) {
    return {
      value: draft[key],
      onChange: (event) => {
        setDraft({ ...draft, [key]: event.target.value });
        setNotice("");
      },
    };
  }
  return (
    <section>
      <div className="project-header">
        <div>
          <p className="eyebrow">YOUR ACCOUNT</p>
          <h1>Edit profile</h1>
          <p className="muted">Make your public profile feel like you.</p>
        </div>
        <Link
          className="nav-button"
          to={`/u/${encodeURIComponent(user.username)}`}
        >
          View public profile ↗
        </Link>
      </div>
      <div className="profile-layout">
        <form className="panel stack" onSubmit={save}>
          <h2>Public details</h2>
          <p className="muted">
            These details are visible to anyone with your profile link.
          </p>
          <fieldset className="stack" disabled={saving}>
            <label>
              Display name
              <input
                maxLength={60}
                placeholder={user.username}
                {...field("displayName")}
              />
            </label>
            <label>
              Profile image URL
              <input
                type="url"
                maxLength={2048}
                placeholder="https://example.com/photo.jpg"
                {...field("avatarUrl")}
              />
              <small>
                Use an HTTPS image link. Leave blank to use your initials.
              </small>
            </label>
            <label>
              Bio
              <textarea
                rows={4}
                maxLength={500}
                placeholder="What are you working toward?"
                {...field("bio")}
              />
              <small>{draft.bio.length}/500</small>
            </label>
            <label>
              Location
              <input
                maxLength={100}
                placeholder="City or region"
                {...field("location")}
              />
            </label>
            <label>
              Website
              <input
                type="url"
                maxLength={2048}
                placeholder="https://"
                {...field("website")}
              />
            </label>
            <div className="actions">
              <button disabled={!dirty}>
                {saving ? "Saving…" : "Save changes"}
              </button>
              <button
                type="button"
                className="secondary"
                disabled={!dirty}
                onClick={() => {
                  setDraft(initial());
                  setError("");
                  setNotice("");
                }}
              >
                Reset
              </button>
            </div>
          </fieldset>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <p className="success" role="status">
            {notice}
          </p>
        </form>
        <div className="stack">
          <p className="eyebrow">LIVE PREVIEW</p>
          <ProfileCard user={{ ...user, ...draft }} />
          <p className="muted">Your email and account role stay private.</p>
        </div>
      </div>
    </section>
  );
}

export function PublicProfile() {
  const { username } = useParams();
  const [result, setResult] = useState(null);
  useEffect(() => {
    let active = true;
    api
      .get(`/auth/profiles/${encodeURIComponent(username)}`)
      .then(({ data }) => {
        if (active) setResult({ username, user: data.user });
      })
      .catch((err) => {
        if (active) setResult({ username, error: errorMessage(err) });
      });
    return () => {
      active = false;
    };
  }, [username]);
  return (
    <section className="public-profile">
      <Link className="back-link" to="/">
        ← Accountable
      </Link>
      {result?.username !== username ? (
        <p role="status">Loading profile…</p>
      ) : result.error ? (
        <p className="error" role="alert">
          {result.error}
        </p>
      ) : (
        <ProfileCard user={result.user} />
      )}
    </section>
  );
}
