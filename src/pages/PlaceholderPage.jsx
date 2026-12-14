import { Link } from 'react-router-dom';

export default function PlaceholderPage({ title, description }) {
  return (
    <div className="index-card">
      <span className="index-card-tab">Next step</span>
      <div className="card-header">
        <h1>{title}</h1>
        <span className="stamp">Queued</span>
      </div>
      <div className="empty-state">
        <h3>{title} is queued for the next build step</h3>
        <p>{description}</p>
        <Link to="/" className="btn btn-primary">
          Back to landing page
        </Link>
      </div>
    </div>
  );
}
