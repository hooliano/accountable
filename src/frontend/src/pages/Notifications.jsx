import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorMessage } from "../api.js";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let active = true;

    api
      .get("/notifications")
      .then(({ data }) => {
        if (active) {
          setNotifications(data.notifications);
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

  async function markAsRead(notificationId) {
    setBusyId(notificationId);
    setError("");

    try {
      await api.patch(`/notifications/${notificationId}/read`);

      setNotifications((current) =>
        current.map((notification) =>
          notification.id === notificationId
            ? { ...notification, readAt: new Date().toISOString() }
            : notification
        )
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="notifications-page">
      <h1>Notifications</h1>
      <p>Your latest task updates and reminders.</p>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p role="status">Loading notifications…</p>
      ) : notifications.length === 0 ? (
        !error && <p>No notifications yet.</p>
      ) : (
        <ul className="notification-list">
          {notifications.map((notification) => (
            <li
              key={notification.id}
              className={`notification-card ${
                notification.readAt ? "" : "notification-unread"
              }`}
            >
              <p>{notification.message}</p>

              <p className="muted">
                {new Date(notification.createdAt).toLocaleString()}
                {" · "}
                {notification.readAt ? "Read" : "Unread"}
              </p>

              <div className="actions">
                <Link to={`/projects/${notification.task.projectId}`}>
                  View project
                </Link>

                {!notification.readAt && (
                  <button
                    className="secondary"
                    disabled={busyId !== null}
                    onClick={() => markAsRead(notification.id)}
                  >
                    {busyId === notification.id
                      ? "Saving..."
                      : "Mark as read"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}