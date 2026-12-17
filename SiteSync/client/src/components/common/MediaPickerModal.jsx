import { useEffect, useState } from 'react';
import { Image as ImageIcon, Upload } from 'lucide-react';
import Modal from './Modal';
import EmptyState from './EmptyState';
import { api, resolveAssetUrl } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { validateImageFile } from '../../utils/validation';

export default function MediaPickerModal({ isOpen, onClose, onSelect }) {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (!isOpen) return undefined;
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
  }, [isOpen]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || uploading) return;
    const fileErr = validateImageFile(file);
    if (fileErr) {
      toast.error(fileErr);
      e.target.value = '';
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('altText', file.name);
      const uploaded = await api.upload('/admin/media', formData);
      toast.success('Image uploaded to Media Library.');
      setMedia((prev) => [uploaded, ...prev]);
      onSelect(uploaded);
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Select Image from Media Library" size="lg">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Click an existing image or upload a new one.
          </span>
          <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={16} />
            {uploading ? 'Uploading...' : 'Upload New Image'}
            <input type="file" accept="image/*" hidden onChange={handleUpload} disabled={uploading} />
          </label>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <span>Loading media library...</span>
          </div>
        ) : media.length === 0 ? (
          <EmptyState
            icon={ImageIcon}
            title="No images in Media Library"
            description="Upload an image above to use it in your posts and settings."
          />
        ) : (
          <div className="media-grid">
            {media.map((item) => (
              <button
                key={item.id}
                type="button"
                className="media-card"
                style={{ cursor: 'pointer', textAlign: 'left', padding: 0 }}
                onClick={() => {
                  onSelect(item);
                  onClose();
                }}
              >
                <div className="media-thumb">
                  <img src={resolveAssetUrl(item.url)} alt={item.altText || item.originalName} />
                </div>
                <div className="media-meta">
                  <span className="media-name">{item.originalName}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
