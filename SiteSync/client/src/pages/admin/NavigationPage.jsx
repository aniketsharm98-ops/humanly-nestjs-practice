import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Edit3, Menu as MenuIcon, Plus, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { validateNavOrAssetUrl, validateText } from '../../utils/validation';
import EmptyState from '../../components/common/EmptyState';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Modal from '../../components/common/Modal';

export default function NavigationPage() {
  const toast = useToast();
  const [menus, setMenus] = useState([]);
  const [selectedMenuId, setSelectedMenuId] = useState(null);
  const [loading, setLoading] = useState(true);

  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [menuForm, setMenuForm] = useState({ name: '', location: 'header' });
  const [menuErrors, setMenuErrors] = useState({});
  const [savingMenu, setSavingMenu] = useState(false);

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState({ label: '', url: '', target: '_self' });
  const [itemErrors, setItemErrors] = useState({});
  const [savingItem, setSavingItem] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadMenus = () => {
    setLoading(true);
    api
      .get('/admin/menus')
      .then((data) => {
        setMenus(data);
        if (data.length > 0 && !data.some((m) => m.id === selectedMenuId)) {
          setSelectedMenuId(data[0].id);
        }
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    api
      .get('/admin/menus')
      .then((data) => {
        if (!active) return;
        setMenus(data);
        if (data.length > 0) {
          setSelectedMenuId((prev) =>
            prev && data.some((m) => m.id === prev) ? prev : data[0].id
          );
        }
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

  const activeMenu = menus.find((m) => m.id === selectedMenuId) || null;

  const handleCreateMenu = async (e) => {
    e.preventDefault();
    const errors = {};
    const nameErr = validateText(menuForm.name, { label: 'Menu name', required: true, max: 100 });
    if (nameErr) errors.name = nameErr;
    setMenuErrors(errors);
    if (Object.keys(errors).length > 0 || savingMenu) return;

    setSavingMenu(true);
    try {
      const created = await api.post('/admin/menus', {
        name: menuForm.name.trim(),
        location: menuForm.location,
      });
      setMenus((prev) => [...prev, created]);
      setSelectedMenuId(created.id);
      setMenuModalOpen(false);
      setMenuForm({ name: '', location: 'header' });
      toast.success(`Created menu "${created.name}".`);
    } catch (err) {
      setMenuErrors({ form: err.message });
      toast.error(err.message);
    } finally {
      setSavingMenu(false);
    }
  };

  const openAddItem = () => {
    setEditingItem(null);
    setItemForm({ label: '', url: '/', target: '_self' });
    setItemErrors({});
    setItemModalOpen(true);
  };

  const openEditItem = (item) => {
    setEditingItem(item);
    setItemForm({ label: item.label, url: item.url, target: item.target || '_self' });
    setItemErrors({});
    setItemModalOpen(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    if (!activeMenu) return;
    const errors = {};
    const labelErr = validateText(itemForm.label, { label: 'Link label', required: true, max: 100 });
    if (labelErr) errors.label = labelErr;
    const urlErr = validateNavOrAssetUrl(itemForm.url, {
      label: 'Destination URL',
      required: true,
      max: 300,
    });
    if (urlErr) errors.url = urlErr;
    setItemErrors(errors);
    if (Object.keys(errors).length > 0 || savingItem) return;

    setSavingItem(true);
    try {
      const payload = {
        label: itemForm.label.trim(),
        url: itemForm.url.trim(),
        target: itemForm.target,
      };
      if (editingItem) {
        const updated = await api.put(`/admin/menu-items/${editingItem.id}`, payload);
        setMenus((prev) =>
          prev.map((m) =>
            m.id === activeMenu.id
              ? { ...m, items: m.items.map((it) => (it.id === updated.id ? updated : it)) }
              : m
          )
        );
        toast.success(`Updated "${updated.label}".`);
      } else {
        const created = await api.post(`/admin/menus/${activeMenu.id}/items`, payload);
        setMenus((prev) =>
          prev.map((m) =>
            m.id === activeMenu.id ? { ...m, items: [...m.items, created] } : m
          )
        );
        toast.success(`Added "${created.label}" to menu.`);
      }
      setItemModalOpen(false);
    } catch (err) {
      setItemErrors({ form: err.message });
      toast.error(err.message);
    } finally {
      setSavingItem(false);
    }
  };

  const handleMoveItem = async (index, direction) => {
    if (!activeMenu) return;
    const items = [...activeMenu.items];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;

    [items[index], items[targetIndex]] = [items[targetIndex], items[index]];
    const orderedIds = items.map((i) => i.id);

    setMenus((prev) =>
      prev.map((m) => (m.id === activeMenu.id ? { ...m, items } : m))
    );

    try {
      const updatedMenu = await api.put(`/admin/menus/${activeMenu.id}/reorder`, { orderedIds });
      setMenus((prev) =>
        prev.map((m) => (m.id === activeMenu.id ? updatedMenu : m))
      );
      toast.success('Menu order saved.');
    } catch (err) {
      toast.error(err.message);
      loadMenus();
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'menu') {
        await api.del(`/admin/menus/${deleteTarget.item.id}`);
        const remaining = menus.filter((m) => m.id !== deleteTarget.item.id);
        setMenus(remaining);
        setSelectedMenuId(remaining[0]?.id || null);
        toast.success(`Deleted menu "${deleteTarget.item.name}".`);
      } else {
        await api.del(`/admin/menu-items/${deleteTarget.item.id}`);
        setMenus((prev) =>
          prev.map((m) =>
            m.id === activeMenu.id
              ? { ...m, items: m.items.filter((i) => i.id !== deleteTarget.item.id) }
              : m
          )
        );
        toast.success(`Removed "${deleteTarget.item.label}".`);
      }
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
          <h2>Navigation Management</h2>
          <p className="page-header-sub">
            Create menus, manage links, and reorder navigation items reflected live on your website.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setMenuErrors({});
            setMenuModalOpen(true);
          }}
        >
          <Plus size={16} />
          <span>Create Menu</span>
        </button>
      </div>

      {loading ? (
        <div className="loading-state">
          <div className="spinner" />
          <span>Loading navigation menus...</span>
        </div>
      ) : menus.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={MenuIcon}
            title="No navigation menus yet"
            description="Create a Header or Footer menu to power your public site navigation."
            action={
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setMenuModalOpen(true)}
              >
                Create First Menu
              </button>
            }
          />
        </div>
      ) : (
        <div className="menu-builder-grid">
          <div className="card" style={{ height: 'fit-content' }}>
            <div className="card-header">
              <h3 style={{ margin: 0, fontSize: '1rem' }}>Menus</h3>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {menus.map((menu) => (
                <div
                  key={menu.id}
                  className="menu-item-row"
                  style={{
                    cursor: 'pointer',
                    borderColor:
                      menu.id === selectedMenuId ? 'var(--brand-indigo)' : 'var(--border-color)',
                    background:
                      menu.id === selectedMenuId ? 'var(--brand-soft)' : 'var(--bg-subtle)',
                  }}
                  onClick={() => setSelectedMenuId(menu.id)}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{menu.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Location: {menu.location} • {menu.items.length} items
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    aria-label={`Delete menu ${menu.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteTarget({ kind: 'menu', item: menu });
                    }}
                    title="Delete menu"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{activeMenu?.name}</h3>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Location: {activeMenu?.location}
                </span>
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={openAddItem}>
                <Plus size={15} />
                <span>Add Menu Item</span>
              </button>
            </div>
            <div className="card-body">
              {activeMenu?.items.length === 0 ? (
                <EmptyState
                  icon={MenuIcon}
                  title="No links in this menu"
                  description="Add navigation items like Home, About, Blog, or external links."
                  action={
                    <button type="button" className="btn btn-primary btn-sm" onClick={openAddItem}>
                      Add Menu Item
                    </button>
                  }
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {activeMenu?.items.map((item, idx) => (
                    <div key={item.id} className="menu-item-row">
                      <div>
                        <div style={{ fontWeight: 600 }}>{item.label}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          <code>{item.url}</code> • {item.target === '_blank' ? 'New Tab' : 'Same Tab'}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={idx === 0}
                          onClick={() => handleMoveItem(idx, -1)}
                          title="Move Up"
                          aria-label={`Move ${item.label} up`}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={idx === activeMenu.items.length - 1}
                          onClick={() => handleMoveItem(idx, 1)}
                          title="Move Down"
                          aria-label={`Move ${item.label} down`}
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditItem(item)}
                          title="Edit Item"
                          aria-label={`Edit ${item.label}`}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => setDeleteTarget({ kind: 'item', item })}
                          title="Remove Item"
                          aria-label={`Remove ${item.label}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <Modal
        isOpen={menuModalOpen}
        onClose={() => setMenuModalOpen(false)}
        title="Create Navigation Menu"
        size="sm"
      >
        <form onSubmit={handleCreateMenu} className="form-grid" noValidate>
          {menuErrors.form && (
            <div className="alert alert-error" role="alert">
              <span>{menuErrors.form}</span>
            </div>
          )}
          <div className="form-group">
            <label className="form-label" htmlFor="menu-name">
              Menu Name *
            </label>
            <input
              id="menu-name"
              className={`form-control ${menuErrors.name ? 'is-invalid' : ''}`}
              placeholder="e.g., Main Header"
              maxLength={100}
              value={menuForm.name}
              onChange={(e) => {
                setMenuForm((p) => ({ ...p, name: e.target.value }));
                if (menuErrors.name) setMenuErrors((er) => ({ ...er, name: '' }));
              }}
              required
            />
            {menuErrors.name && (
              <span className="form-error" role="alert">
                {menuErrors.name}
              </span>
            )}
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="menu-location">
              Display Location
            </label>
            <select
              id="menu-location"
              className="form-control"
              value={menuForm.location}
              onChange={(e) => setMenuForm((p) => ({ ...p, location: e.target.value }))}
            >
              <option value="header">Header Navigation</option>
              <option value="footer">Footer Links</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setMenuModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={savingMenu}>
              {savingMenu ? 'Creating...' : 'Create Menu'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItem ? 'Edit Menu Item' : 'Add Menu Item'}
        size="sm"
      >
        <form onSubmit={handleSaveItem} className="form-grid" noValidate>
          {itemErrors.form && (
            <div className="alert alert-error" role="alert">
              <span>{itemErrors.form}</span>
            </div>
          )}
          <div className="form-group">
            <label className="form-label" htmlFor="menu-item-label">
              Link Label *
            </label>
            <input
              id="menu-item-label"
              className={`form-control ${itemErrors.label ? 'is-invalid' : ''}`}
              placeholder="e.g., About Us"
              maxLength={100}
              value={itemForm.label}
              onChange={(e) => {
                setItemForm((p) => ({ ...p, label: e.target.value }));
                if (itemErrors.label) setItemErrors((er) => ({ ...er, label: '' }));
              }}
              required
            />
            {itemErrors.label && (
              <span className="form-error" role="alert">
                {itemErrors.label}
              </span>
            )}
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="menu-item-url">
              Destination URL *
            </label>
            <input
              id="menu-item-url"
              className={`form-control ${itemErrors.url ? 'is-invalid' : ''}`}
              placeholder="e.g., /page/about or https://example.com"
              maxLength={300}
              value={itemForm.url}
              onChange={(e) => {
                setItemForm((p) => ({ ...p, url: e.target.value }));
                if (itemErrors.url) setItemErrors((er) => ({ ...er, url: '' }));
              }}
              required
            />
            {itemErrors.url ? (
              <span className="form-error" role="alert">
                {itemErrors.url}
              </span>
            ) : (
              <span className="form-hint">
                Use internal path (`/page/slug`, `/blog`) or full `https://` URL.
              </span>
            )}
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="menu-item-target">
              Open In
            </label>
            <select
              id="menu-item-target"
              className="form-control"
              value={itemForm.target}
              onChange={(e) => setItemForm((p) => ({ ...p, target: e.target.value }))}
            >
              <option value="_self">Same Tab (_self)</option>
              <option value="_blank">New Tab (_blank)</option>
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setItemModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={savingItem}>
              {savingItem ? 'Saving...' : 'Save Item'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title={deleteTarget?.kind === 'menu' ? 'Delete Menu' : 'Remove Menu Item'}
        message={
          deleteTarget?.kind === 'menu'
            ? `Delete menu "${deleteTarget?.item?.name}" and all its items?`
            : `Remove "${deleteTarget?.item?.label}" from this menu?`
        }
      />
    </>
  );
}
