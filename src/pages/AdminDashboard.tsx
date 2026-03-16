import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Building2, Users, FileCheck, AlertCircle, Search, Filter, ChevronRight, CheckCircle2, XCircle, Clock, MessageSquare, Save, X, Loader2, ShieldCheck, UserPlus, Trash2, Download, ExternalLink, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SupplierProfile, SupplierDocument, SupplierStatus } from '../types';
import { cn } from '../lib/utils';
import { useAuth } from '../AuthContext';

export default function AdminDashboard() {
  const { user, register } = useAuth();
  const location = useLocation();
  const [suppliers, setSuppliers] = useState<SupplierProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierProfile | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAdminForm, setShowAdminForm] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [adminRegisterStatus, setAdminRegisterStatus] = useState<{type: 'success' | 'error', message: string} | null>(null);
  const [isAdminRegistering, setIsAdminRegistering] = useState(false);
  const [supplierToDelete, setSupplierToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetch('/api/suppliers')
      .then(res => res.json())
      .then(data => {
        setSuppliers(data);
        setIsLoading(false);
      });
  }, []);

  const handleUpdateSupplier = async (updatedSupplier: SupplierProfile) => {
    setIsSaving(true);
    try {
      const response = await fetch(`/api/suppliers/${updatedSupplier.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSupplier)
      });
      if (response.ok) {
        const data = await response.json();
        setSuppliers(prev => prev.map(s => s.id === data.id ? data : s));
        setSelectedSupplier(null);
      }
    } catch (error) {
      console.error('Error updating supplier:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDocStatusChange = (docId: string, status: SupplierDocument['status']) => {
    if (!selectedSupplier) return;
    const updatedDocs = selectedSupplier.documents.map(d => 
      d.id === docId ? { ...d, status } : d
    );
    
    // Calculate overall status
    let overallStatus: SupplierStatus = 'pending';
    const hasRejected = updatedDocs.some(d => d.status === 'rejected');
    const allApproved = updatedDocs.every(d => d.status === 'approved');
    
    if (hasRejected) {
      overallStatus = 'rejected';
    } else if (allApproved) {
      overallStatus = 'approved';
    }
    
    setSelectedSupplier({ ...selectedSupplier, documents: updatedDocs, status: overallStatus });
  };

  const handleDeleteSupplier = async () => {
    if (!supplierToDelete) return;
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/suppliers/${supplierToDelete}`, { method: 'DELETE' });
      if (response.ok) {
        setSuppliers(prev => prev.filter(s => s.id !== supplierToDelete));
        setSupplierToDelete(null);
      }
    } catch (error) {
      console.error('Error deleting supplier:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDocObservationChange = (docId: string, observations: string) => {
    if (!selectedSupplier) return;
    const updatedDocs = selectedSupplier.documents.map(d => 
      d.id === docId ? { ...d, observations } : d
    );
    setSelectedSupplier({ ...selectedSupplier, documents: updatedDocs });
  };

  const handleRegisterAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAdminRegistering(true);
    setAdminRegisterStatus(null);
    try {
      await register(newAdminEmail, 'admin', { password: newAdminPassword }, user?.email);
      setAdminRegisterStatus({ type: 'success', message: 'Administrador creado correctamente' });
      setNewAdminEmail('');
      setNewAdminPassword('');
      setTimeout(() => setShowAdminForm(false), 2000);
    } catch (error: any) {
      setAdminRegisterStatus({ type: 'error', message: error.message || 'Error al crear administrador' });
    } finally {
      setIsAdminRegistering(false);
    }
  };

  const filteredSuppliers = suppliers.filter(s => 
    s.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.nit.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.registrationId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = [
    { name: 'Total Proveedores', value: suppliers.length, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { name: 'Pendientes', value: suppliers.filter(s => s.status === 'pending').length, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    { name: 'Aprobados', value: suppliers.filter(s => s.status === 'approved').length, icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { name: 'Rechazados', value: suppliers.filter(s => s.status === 'rejected').length, icon: XCircle, color: 'text-red-600', bg: 'bg-red-50' },
  ];

  const isSuppliersView = location.pathname === '/admin/suppliers';

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {isSuppliersView ? 'Portal de Proveedores' : 'Panel Administrativo'}
        </h1>
        <p className="text-gray-500">
          {isSuppliersView 
            ? 'Gestión y aprobación de proveedores registrados' 
            : 'Resumen general de la plataforma'}
        </p>
      </div>

      {!isSuppliersView && (
        <>
          {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.name} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className={cn("p-3 rounded-xl", stat.bg)}>
                <stat.icon className={cn("w-6 h-6", stat.color)} />
              </div>
            </div>
            <p className="text-sm font-medium text-gray-500">{stat.name}</p>
            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
          </div>
        ))}
      </div>

          {/* Master Admin Section */}
          {user?.isMaster && (
            <div className="bg-indigo-900 rounded-[32px] p-8 text-white shadow-xl shadow-indigo-100 relative overflow-hidden">
              <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="bg-white/10 p-4 rounded-2xl backdrop-blur-md">
                    <ShieldCheck className="w-8 h-8 text-indigo-200" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Gestión de Administradores</h2>
                    <p className="text-indigo-200 text-sm">Como administrador principal, puedes crear nuevos perfiles administrativos.</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowAdminForm(!showAdminForm)}
                  className="bg-white text-indigo-900 px-6 py-3 rounded-2xl font-bold hover:bg-indigo-50 transition-all flex items-center gap-2"
                >
                  <UserPlus className="w-5 h-5" />
                  {showAdminForm ? 'Cerrar Formulario' : 'Crear Nuevo Administrador'}
                </button>
              </div>

              <AnimatePresence>
                {showAdminForm && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <form onSubmit={handleRegisterAdmin} className="mt-8 pt-8 border-t border-white/10 grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-indigo-200 uppercase">Correo Electrónico</label>
                        <input 
                          type="email"
                          required
                          value={newAdminEmail}
                          onChange={(e) => setNewAdminEmail(e.target.value)}
                          placeholder="admin@company.com"
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 outline-none focus:ring-2 focus:ring-white/20"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-indigo-200 uppercase">Contraseña</label>
                        <input 
                          type="password"
                          required
                          value={newAdminPassword}
                          onChange={(e) => setNewAdminPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 outline-none focus:ring-2 focus:ring-white/20"
                        />
                      </div>
                      <div className="flex items-end">
                        <button 
                          type="submit"
                          disabled={isAdminRegistering}
                          className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          {isAdminRegistering ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                          Confirmar Creación
                        </button>
                      </div>
                      {adminRegisterStatus && (
                        <div className={cn(
                          "col-span-full p-4 rounded-xl text-sm font-medium flex items-center gap-2",
                          adminRegisterStatus.type === 'success' ? "bg-emerald-500/20 text-emerald-200" : "bg-red-500/20 text-red-200"
                        )}>
                          {adminRegisterStatus.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                          {adminRegisterStatus.message}
                        </div>
                      )}
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Decorative background elements */}
              <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-64 h-64 bg-white/5 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl" />
            </div>
          )}

          {/* Recent Suppliers Section */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-600" />
                Proveedores Recientes
              </h2>
              <button 
                onClick={() => window.location.pathname = '/admin/suppliers'}
                className="text-indigo-600 text-sm font-bold hover:underline flex items-center gap-1"
              >
                Ver todos <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-gray-50 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    <th className="px-6 py-3">Empresa</th>
                    <th className="px-6 py-3">NIT</th>
                    <th className="px-6 py-3">Estado</th>
                    <th className="px-6 py-3">Fecha</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {suppliers.slice(0, 5).map((supplier) => (
                    <tr key={supplier.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-sm font-semibold text-gray-900">{supplier.companyName}</p>
                        <p className="text-[10px] text-gray-400 font-mono">{supplier.registrationId}</p>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">{supplier.nit}</td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                          supplier.status === 'approved' ? "bg-emerald-50 text-emerald-700" :
                          supplier.status === 'rejected' ? "bg-red-50 text-red-700" :
                          "bg-amber-50 text-amber-700"
                        )}>
                          {supplier.status === 'approved' ? 'Aprobado' : 
                           supplier.status === 'rejected' ? 'Rechazado' : 'Pendiente'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-400">
                        {new Date(supplier.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                  {suppliers.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-10 text-center text-gray-400 text-sm italic">
                        No hay proveedores registrados aún.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {isSuppliersView && (
    <>
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por empresa o NIT..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-gray-50 text-gray-600 rounded-xl hover:bg-gray-100 transition-all">
            <Filter className="w-5 h-5" />
            Filtros
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[800px]">
            <thead>
              <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <th className="px-6 py-4">Empresa</th>
                <th className="px-6 py-4">NIT</th>
                <th className="px-6 py-4">Categoría</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-gray-500">Cargando proveedores...</td>
                </tr>
              ) : filteredSuppliers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-gray-500">No se encontraron proveedores</td>
                </tr>
              ) : filteredSuppliers.map((supplier) => (
                <tr key={supplier.id} className="hover:bg-gray-50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 font-bold flex-shrink-0">
                        {supplier.companyName.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{supplier.companyName}</p>
                        <p className="text-[10px] text-gray-400 font-mono">{supplier.registrationId}</p>
                        <p className="text-xs text-gray-500">{supplier.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{supplier.nit}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{supplier.productCategory}</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium",
                      supplier.status === 'approved' ? "bg-emerald-50 text-emerald-700" :
                      supplier.status === 'rejected' ? "bg-red-50 text-red-700" :
                      "bg-amber-50 text-amber-700"
                    )}>
                      {supplier.status === 'approved' ? 'Aprobado' : 
                       supplier.status === 'rejected' ? 'Rechazado' : 'Pendiente'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setSelectedSupplier(supplier)}
                        className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                        title="Ver detalles"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => setSupplierToDelete(supplier.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                        title="Eliminar proveedor"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedSupplier && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[32px] shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{selectedSupplier.companyName}</h2>
                  <p className="text-sm text-gray-500">ID Registro: {selectedSupplier.registrationId}</p>
                </div>
                <button 
                  onClick={() => setSelectedSupplier(null)}
                  className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <X className="w-6 h-6 text-gray-400" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Información General</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-gray-500">NIT</p>
                        <p className="font-semibold">{selectedSupplier.nit}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Ciudad</p>
                        <p className="font-semibold">{selectedSupplier.city}, {selectedSupplier.country}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Contacto</p>
                        <p className="font-semibold">{selectedSupplier.contactPerson}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Teléfono</p>
                        <p className="font-semibold">{selectedSupplier.phone}</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Estado de Aprobación General</h3>
                    <div className="flex gap-2">
                      <div className={cn(
                        "flex-1 py-3 rounded-xl text-center font-bold border transition-all flex items-center justify-center gap-2",
                        selectedSupplier.status === 'approved' ? "bg-emerald-600 border-emerald-600 text-white" :
                        selectedSupplier.status === 'rejected' ? "bg-red-600 border-red-600 text-white" :
                        "bg-amber-600 border-amber-600 text-white"
                      )}>
                        {selectedSupplier.status === 'approved' ? <CheckCircle2 className="w-4 h-4" /> : 
                         selectedSupplier.status === 'rejected' ? <XCircle className="w-4 h-4" /> : 
                         <Clock className="w-4 h-4" />}
                        {selectedSupplier.status === 'approved' ? 'Aprobado Global' : 
                         selectedSupplier.status === 'rejected' ? 'Rechazado Global' : 'Pendiente Global'}
                      </div>
                    </div>
                    <p className="text-[10px] text-gray-400 italic">
                      * El estado global se actualiza automáticamente: si un documento es rechazado, el perfil se rechaza.
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Documentación y Observaciones</h3>
                  <div className="space-y-3">
                    {selectedSupplier.documents.map((doc) => (
                      <div key={doc.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <FileCheck className="w-5 h-5 text-indigo-600" />
                            <div className="flex flex-col">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-gray-900">{doc.name}</span>
                                {doc.uploadedAt && (
                                  <span className="text-[8px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded uppercase tracking-wider">Cargado</span>
                                )}
                              </div>
                              {!doc.uploadedAt && (
                                <span className="text-[10px] font-bold text-red-500 uppercase tracking-wider">Documento Faltante</span>
                              )}
                            </div>
                            {doc.uploadedAt && (
                              <div className="flex gap-2">
                                <a 
                                  href={doc.url && doc.url !== '#' ? doc.url : undefined} 
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={cn(
                                    "p-1.5 rounded-lg transition-all flex items-center gap-1 text-[10px] font-bold",
                                    doc.url && doc.url !== '#' 
                                      ? "text-indigo-600 hover:bg-indigo-50" 
                                      : "text-gray-300 cursor-not-allowed"
                                  )}
                                  onClick={(e) => {
                                    if (!doc.url || doc.url === '#') {
                                      e.preventDefault();
                                      alert('Este documento es un registro de prueba y no tiene un archivo físico asociado.');
                                    }
                                  }}
                                >
                                  <FileText className="w-3 h-3" />
                                  Ver PDF
                                </a>
                                <a 
                                  href={doc.url && doc.url !== '#' ? doc.url : undefined} 
                                  download={doc.name}
                                  className={cn(
                                    "p-1.5 rounded-lg transition-all flex items-center gap-1 text-[10px] font-bold",
                                    doc.url && doc.url !== '#' 
                                      ? "text-emerald-600 hover:bg-emerald-50" 
                                      : "text-gray-300 cursor-not-allowed"
                                  )}
                                  onClick={(e) => {
                                    if (!doc.url || doc.url === '#') {
                                      e.preventDefault();
                                    }
                                  }}
                                >
                                  <Download className="w-3 h-3" />
                                  Descargar
                                </a>
                              </div>
                            )}
                          </div>
                          <div className="flex gap-2">
                            {['pending', 'approved', 'rejected'].map((s) => (
                              <button
                                key={s}
                                onClick={() => handleDocStatusChange(doc.id, s as any)}
                                disabled={!doc.uploadedAt}
                                className={cn(
                                  "px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all uppercase tracking-wider",
                                  doc.status === s
                                    ? s === 'approved' ? "bg-emerald-600 border-emerald-600 text-white shadow-sm" :
                                      s === 'rejected' ? "bg-red-600 border-red-600 text-white shadow-sm" :
                                      "bg-amber-500 border-amber-500 text-white shadow-sm"
                                    : "bg-white border-gray-200 text-gray-400 hover:border-gray-300 hover:text-gray-600",
                                  !doc.uploadedAt && "opacity-30 cursor-not-allowed"
                                )}
                              >
                                {s === 'approved' ? 'Aprobado' : s === 'rejected' ? 'Rechazado' : 'Pendiente'}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <MessageSquare className="w-4 h-4 text-gray-400 mt-1" />
                          <textarea
                            value={doc.observations || ''}
                            onChange={(e) => handleDocObservationChange(doc.id, e.target.value)}
                            placeholder="Añadir observación administrativa..."
                            className="flex-1 p-3 text-xs bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none min-h-[60px] resize-none"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                <button
                  onClick={() => setSelectedSupplier(null)}
                  className="px-6 py-3 text-sm font-bold text-gray-600 hover:bg-gray-100 rounded-2xl transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => handleUpdateSupplier(selectedSupplier)}
                  disabled={isSaving}
                  className="flex items-center gap-2 bg-gray-900 text-white px-8 py-3 rounded-2xl font-bold hover:bg-gray-800 transition-all disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Guardar Cambios
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {supplierToDelete && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[32px] p-8 max-w-md w-full text-center shadow-2xl"
            >
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="w-10 h-10 text-red-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">¿Eliminar Proveedor?</h2>
              <p className="text-gray-600 mb-8">
                Esta acción es irreversible. Se eliminará toda la información y documentos asociados a este proveedor.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setSupplierToDelete(null)}
                  className="flex-1 px-6 py-4 text-sm font-bold text-gray-600 hover:bg-gray-100 rounded-2xl transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleDeleteSupplier}
                  disabled={isDeleting}
                  className="flex-1 bg-red-600 text-white py-4 rounded-2xl font-bold hover:bg-red-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isDeleting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Trash2 className="w-5 h-5" />}
                  Eliminar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )}
    </div>
  );
}


