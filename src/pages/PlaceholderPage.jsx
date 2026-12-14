import { Link } from 'react-router-dom';

export default function PlaceholderPage({ title, description }) {
  return (
    <div className="card card-ruled">
      <div className="card-header">
        <h1>{title}</h1>
        <span className="badge">Next Step</span>
      </div>
      <div className="empty-state">
        <h3>{title} is queued for the next build step</h3>
        <p>{description}</p>
        <Link to="/" className="btn btn-primary">
          Back to Landing Page
        </Link>
      </div>
    </div>
  );
}
