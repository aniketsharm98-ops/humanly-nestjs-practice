export default function StatusBadge({ status }) {
  const isPublished = status === 'PUBLISHED';
  return (
    <span className={`badge ${isPublished ? 'badge-published' : 'badge-draft'}`}>
      {isPublished ? 'Published' : 'Draft'}
    </span>
  );
}
