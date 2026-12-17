import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';

export default function NotFoundPage() {
  return (
    <div className="article-wrap">
      <EmptyState
        icon={Compass}
        title="404 — Page Not Found"
        description="The page you are looking for does not exist or has been moved."
        action={
          <div style={{ display: 'flex', gap: 10 }}>
            <Link to="/" className="btn btn-primary">
              Go Home
            </Link>
            <Link to="/blog" className="btn btn-secondary">
              Browse Blog
            </Link>
          </div>
        }
      />
    </div>
  );
}
