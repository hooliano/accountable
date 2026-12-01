import { Link } from "react-router-dom";

export default function Navbar({ user, onLogout }) {
  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        Accountable
      </Link>
      <div className="actions">
        {user ? (
          <>
            <Link to="/friends">Friends</Link>
            <Link to="/notifications">Notifications</Link>
            <Link to="/profile">{user.displayName || user.username}</Link>
            <button className="secondary" onClick={onLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register" className="nav-button">
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
