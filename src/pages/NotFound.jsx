import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="index-card">
      <span className="index-card-tab">404</span>
      <div className="card-header">
        <h1>Page not found</h1>
        <span className="stamp">Unknown route</span>
      </div>
      <div className="empty-state">
        <p>We could not find that page in the SkillSwap timebank.</p>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/home" className="btn btn-primary">
            Go to SkillSwap home
          </Link>
          <Link to="/" className="btn">
            About SkillSwap
          </Link>
        </div>
      </div>
    </div>
  );
}
