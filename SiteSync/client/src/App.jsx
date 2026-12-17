import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';

import PublicLayout from './components/public/PublicLayout';
import HomePage from './pages/public/HomePage';
import DynamicPage from './pages/public/DynamicPage';
import BlogListPage from './pages/public/BlogListPage';
import BlogPostPage from './pages/public/BlogPostPage';
import FaqsPage from './pages/public/FaqsPage';
import NotFoundPage from './pages/public/NotFoundPage';

import AdminLayout from './components/admin/AdminLayout';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import DashboardPage from './pages/admin/DashboardPage';
import PagesListPage from './pages/admin/PagesListPage';
import PageEditorPage from './pages/admin/PageEditorPage';
import PostsListPage from './pages/admin/PostsListPage';
import PostEditorPage from './pages/admin/PostEditorPage';
import CategoriesPage from './pages/admin/CategoriesPage';
import MediaLibraryPage from './pages/admin/MediaLibraryPage';
import NavigationPage from './pages/admin/NavigationPage';
import SeoManagementPage from './pages/admin/SeoManagementPage';
import SettingsPage from './pages/admin/SettingsPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import EmptyState from './components/common/EmptyState';
import { ShieldAlert } from 'lucide-react';

function RequireAdmin({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-state" style={{ minHeight: '100vh' }}>
        <div className="spinner" />
        <span>Verifying session...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
}

function RequireRole({ allowedRoles, children }) {
  const { user } = useAuth();
  if (!user || !allowedRoles.includes(user.role)) {
    return (
      <div className="card">
        <EmptyState
          icon={ShieldAlert}
          title="Access Restricted"
          description="Your current account role does not have permission to view or manage this section."
        />
      </div>
    );
  }
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Website */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/page/:slug" element={<DynamicPage />} />
                <Route path="/blog" element={<BlogListPage />} />
                <Route path="/blog/:slug" element={<BlogPostPage />} />
                <Route path="/faqs" element={<FaqsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              {/* Admin Auth */}
              <Route path="/admin/login" element={<AdminLoginPage />} />

              {/* Protected Admin Panel */}
              <Route
                path="/admin"
                element={
                  <RequireAdmin>
                    <AdminLayout />
                  </RequireAdmin>
                }
              >
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="pages" element={<PagesListPage />} />
                <Route path="pages/new" element={<PageEditorPage />} />
                <Route path="pages/:id/edit" element={<PageEditorPage />} />
                <Route path="posts" element={<PostsListPage />} />
                <Route path="posts/new" element={<PostEditorPage />} />
                <Route path="posts/:id/edit" element={<PostEditorPage />} />
                <Route path="categories" element={<CategoriesPage />} />
                <Route path="media" element={<MediaLibraryPage />} />
                <Route
                  path="navigation"
                  element={
                    <RequireRole allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
                      <NavigationPage />
                    </RequireRole>
                  }
                />
                <Route path="seo" element={<SeoManagementPage />} />
                <Route
                  path="settings"
                  element={
                    <RequireRole allowedRoles={['SUPER_ADMIN', 'ADMIN']}>
                      <SettingsPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="users"
                  element={
                    <RequireRole allowedRoles={['SUPER_ADMIN']}>
                      <AdminUsersPage />
                    </RequireRole>
                  }
                />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
