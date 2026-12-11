import { Link, NavLink } from 'react-router-dom';
import './Header.css';

export default function Header() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="site-brand" to="/">
          <img src="/Codeforces.svg" alt="" width="22" height="22" /> CF Recommender
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <NavLink to="/" end>Problems</NavLink>
          <NavLink to="/stats">Accuracy</NavLink>
          <NavLink to="/stats2">Stats</NavLink>
          <NavLink to="/notes">Notes</NavLink>
        </nav>
      </div>
    </header>
  );
}
