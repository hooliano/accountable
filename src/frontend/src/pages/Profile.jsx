import { useState } from "react";
import { api, errorMessage } from "../api.js";

export default function Profile({ user, onUpdate }) {
  const [displayName, setDisplayName] = useState(user.displayName ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const { data } = await api.patch("/auth/me", {
        displayName,
        avatarUrl,
      });

      onUpdate(data.user);
      setDisplayName(data.user.displayName ?? "");
      setAvatarUrl(data.user.avatarUrl ?? "");
      setSuccess("Profile updated.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="auth-card">
      {user.avatarUrl && (
        <img
          key={user.avatarUrl}
          src={user.avatarUrl}
          alt="Profile picture"
          width={80}
          height={80}
          referrerPolicy="no-referrer"
          style={{ borderRadius: "50%", objectFit: "cover" }}
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      )}

      <h2>{user.displayName || user.username}</h2>
      <p>@{user.username}</p>
      <p>{user.email}</p>
      <p>Role: {user.role === "ADMIN" ? "Administrator" : "Member"}</p>
      <p>Member since {new Date(user.createdAt).toLocaleDateString()}</p>

      <form onSubmit={handleSubmit}>
        <label htmlFor="displayName">Display name</label>
        <input
          id="displayName"
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          maxLength={60}
          placeholder="Leave blank to use your username"
          disabled={saving}
        />

        <label htmlFor="avatarUrl">Profile picture URL</label>
        <input
          id="avatarUrl"
          type="url"
          value={avatarUrl}
          onChange={(event) => setAvatarUrl(event.target.value)}
          maxLength={2048}
          placeholder="https://example.com/photo.jpg"
          disabled={saving}
        />

        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save profile"}
        </button>
      </form>

      {error && <p className="error" role="alert">{error}</p>}
      {success && <p className="success" role="status">{success}</p>}
    </section>
  );
}