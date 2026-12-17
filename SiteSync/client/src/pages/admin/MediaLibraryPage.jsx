import { useEffect, useState } from 'react';
import { Copy, Edit3, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { api, resolveAssetUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatBytes, formatDate } from '../../utils/formatters';
import { validateImageFile, validateText } from '../../utils/validation';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Modal from '../../components/common/Modal';
import SafeImage from '../../components/common/SafeImage';

export default function MediaLibraryPage() {
  const toast = useToast();
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [altText, setAltText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [editAlt, setEditAlt] = useState('');
  const [editAltError, setEditAltError] = useState('');
  const [savingAlt, setSavingAlt] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get('/admin/media')
      .then((items) => {
        if (active) setMedia(items);
      })
      .catch((err) => {
        if (active) toast.error(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFileUpload = async (files) => {
    const file = files?.[0];
    if (!file || uploading) return;

    setUploadError('');
    const fileErr = validateImageFile(file);
    if (fileErr) {
      setUploadError(fileErr);
      toast.error(fileErr);
      return;
    }

    const altErr = validateText(altText, { label: 'Alt text', required: false, max: 255 });
    if (altErr) {
      setUploadError(altErr);
      toast.error(altErr);
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('altText', altText.trim() || file.name);
      const uploaded = await api.upload('/admin/media', formData);
      setMedia((prev) => [uploaded, ...prev]);
      setAltText('');
      toast.success(`Uploaded "${uploaded.originalName}".`);
    } catch (err) {
      setUploadError(err.message);
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleCopyUrl = async (url) => {
    try {
      await navigator.clipboard.writeText(resolveAssetUrl(url));
      toast.success('Image URL copied to clipboard.');
    } catch {
      toast.info(`URL: ${url}`);
    }
  };

  const handleSaveAlt = async (e) => {
    e.preventDefault();
    if (!editTarget || savingAlt) return;
    const altErr = validateText(editAlt, { label: 'Alt text', required: false, max: 255 });
    if (altErr) {
      setEditAltError(altErr);
      return;
    }
    setSavingAlt(true);
    try {
      const updated = await api.patch(`/admin/media/${editTarget.id}`, {
        altText: editAlt.trim() || null,
      });
      setMedia((prev) => prev.map((m) => (m.id === editTarget.id ? updated : m)));
      toast.success('Media alt text updated.');
      setEditTarget(null);
    } catch (err) {
      setEditAltError(err.message);
      toast.error(err.message);
    } finally {
      setSavingAlt(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.del(`/admin/media/${deleteTarget.id}`);
      setMedia((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      toast.success(`Deleted "${deleteTarget.originalName}".`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-header-row">
        <div>
          <h2>Media Library</h2>
          <p className="page-header-sub">
            Upload images, manage alt text, and store reusable media references in PostgreSQL.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          {uploadError && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: 14 }}>
              <span>{uploadError}</span>
            </div>
          )}
          <div
            className="upload-dropzone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileUpload(e.dataTransfer.files);
            }}
          >
            <Upload size={28} color="var(--brand-indigo)" />
            <div style={{ fontWeight: 700, fontSize: '1rem' }}>
              Drop an image here or click to upload
            </div>
            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              Supports JPG, PNG, WebP, GIF, and SVG up to 8MB.
            </div>
            <div className="upload-controls-row">
              <input
                aria-label="Image alt text"
                className="form-control"
                placeholder="Optional alt text..."
                maxLength={255}
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
              />
              <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
                <Upload size={16} />
                <span>{uploading ? 'Uploading...' : 'Choose Image'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                  hidden
                  disabled={uploading}
                  onChange={(e) => {
                    handleFileUpload(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 style={{ margin: 0, fontSize: '1.02rem' }}>Uploaded Assets ({media.length})</h3>
        </div>
        <div className="card-body">
          {loading ? (
            <div className="loading-state">
              <div className="spinner" />
              <span>Loading media library...</span>
            </div>
          ) : media.length === 0 ? (
            <EmptyState
              icon={ImageIcon}
              title="Media library is empty"
              description="Upload your first image above to attach it to blog posts or website settings."
            />
          ) : (
            <div className="media-grid">
              {media.map((item) => (
                <div key={item.id} className="media-card">
                  <div className="media-thumb">
                    <SafeImage
                      src={resolveAssetUrl(item.url)}
                      alt={item.altText || item.originalName}
                    />
                  </div>
                  <div className="media-meta">
                    <div className="media-name" title={item.originalName}>
                      {item.originalName}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {formatBytes(item.size)} • {formatDate(item.createdAt)}
                    </div>
                    <div
                      style={{
                        fontSize: '0.78rem',
                        color: 'var(--text-secondary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Alt: {item.altText || 'None'}
                    </div>
                    <div className="media-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        title="Copy URL"
                        aria-label={`Copy URL for ${item.originalName}`}
                        onClick={() => handleCopyUrl(item.url)}
                      >
                        <Copy size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        title="Edit Alt Text"
                        aria-label={`Edit alt text for ${item.originalName}`}
                        onClick={() => {
                          setEditTarget(item);
                          setEditAlt(item.altText || '');
                          setEditAltError('');
                        }}
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        style={{ marginLeft: 'auto' }}
                        title="Delete Media"
                        aria-label={`Delete ${item.originalName}`}
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Media Details"
        size="sm"
      >
        <form onSubmit={handleSaveAlt} className="form-grid" noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="media-edit-alt">
              Alt Text
            </label>
            <input
              id="media-edit-alt"
              className={`form-control ${editAltError ? 'is-invalid' : ''}`}
              maxLength={255}
              value={editAlt}
              onChange={(e) => {
                setEditAlt(e.target.value);
                if (editAltError) setEditAltError('');
              }}
              placeholder="Descriptive text for accessibility & SEO"
            />
            {editAltError && (
              <span className="form-error" role="alert">
                {editAltError}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setEditTarget(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={savingAlt}>
              {savingAlt ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Media File"
        message={`Delete "${deleteTarget?.originalName}" from the server and database?`}
      />
    </>
  );
}
