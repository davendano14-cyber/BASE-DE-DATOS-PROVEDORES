import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext';
import Layout from './Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import SupplierProfile from './pages/SupplierProfile';
import SupplierDocuments from './pages/SupplierDocuments';
import AdminDashboard from './pages/AdminDashboard';

function PrivateRoute({ children, role }: { children: React.ReactNode, role?: 'admin' | 'supplier' }) {
  const { user, isLoading } = useAuth();

  if (isLoading) return <div className="min-h-screen flex items-center justify-center">Cargando...</div>;
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/supplier/profile'} />;

  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          {/* Supplier Routes */}
          <Route path="/supplier/profile" element={
            <PrivateRoute role="supplier">
              <SupplierProfile />
            </PrivateRoute>
          } />
          <Route path="/supplier/documents" element={
            <PrivateRoute role="supplier">
              <SupplierDocuments />
            </PrivateRoute>
          } />

          {/* Admin Routes */}
          <Route path="/admin" element={
            <PrivateRoute role="admin">
              <AdminDashboard />
            </PrivateRoute>
          } />
          <Route path="/admin/suppliers" element={
            <PrivateRoute role="admin">
              <AdminDashboard />
            </PrivateRoute>
          } />

          <Route path="/" element={<Navigate to="/login" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
