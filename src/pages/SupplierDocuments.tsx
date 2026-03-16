import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileText, Upload, CheckCircle2, XCircle, Clock, MessageSquare, AlertCircle, Loader2, Save, PartyPopper, ExternalLink } from 'lucide-react';
import { SupplierDocument, SupplierProfile } from '../types';
import { cn } from '../lib/utils';
import { useAuth } from '../AuthContext';

export default function SupplierDocuments() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<SupplierProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [expandedDoc, setExpandedDoc] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.email) {
      fetch(`/api/suppliers/email/${user.email}`)
        .then(res => res.json())
        .then(data => {
          setProfile(data);
          setIsLoading(false);
        });
    }
  }, [user]);

  const handleUpload = async (docId: string, file: File) => {
    if (!file || !profile) return;
    
    setUploading(docId);
    setError(null);

    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64Data = e.target?.result as string;
        const fileName = `${profile.id}_${docId}_${Date.now()}_${file.name}`;
        
        const response = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName, fileData: base64Data })
        });

        if (response.ok) {
          const { url } = await response.json();
          const updatedDocs = profile.documents.map(d => 
            d.id === docId 
              ? { 
                  ...d, 
                  status: 'pending' as const, 
                  uploadedAt: new Date().toISOString().split('T')[0], 
                  url: url,
                  observations: 'Documento cargado, pendiente de revisión administrativa.' 
                }
              : d
          );
          
          // Save immediately to server
          await fetch(`/api/suppliers/${profile.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ documents: updatedDocs })
          });

          setProfile({ ...profile, documents: updatedDocs });
        } else {
          setError('Error al subir el archivo. Por favor intenta de nuevo.');
        }
        setUploading(null);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error('Upload error:', err);
      setError('Error al procesar el archivo.');
      setUploading(null);
    }
  };

  const handleObservationChange = (docId: string, value: string) => {
    if (!profile) return;
    const updatedDocs = profile.documents.map(d => 
      d.id === docId ? { ...d, observations: value } : d
    );
    setProfile({ ...profile, documents: updatedDocs });
  };

  const handleSaveAll = async () => {
    if (!profile) return;
    
    // Check if all documents are uploaded
    const missingDocs = profile.documents.filter(d => !d.uploadedAt);
    if (missingDocs.length > 0) {
      setError(`Debes cargar todos los documentos obligatorios (${missingDocs.length} pendiente${missingDocs.length > 1 ? 's' : ''}).`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      const response = await fetch(`/api/suppliers/${profile.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documents: profile.documents })
      });
      if (response.ok) {
        setShowSuccess(true);
      }
    } catch (error) {
      console.error('Error saving documents:', error);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  const missingDocsCount = profile?.documents.filter(d => !d.uploadedAt).length || 0;
  const totalDocsCount = profile?.documents.length || 0;
  const progress = totalDocsCount > 0 ? ((totalDocsCount - missingDocsCount) / totalDocsCount) * 100 : 0;

  return (
    <div className="space-y-8 pb-20">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Documentación</h1>
          <p className="text-gray-500">Carga los documentos requeridos para tu aprobación</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="bg-indigo-50 px-4 py-2 rounded-xl border border-indigo-100">
            <p className="text-xs text-indigo-600 font-semibold uppercase tracking-wider">ID Registro</p>
            <p className="text-sm font-bold text-indigo-900 font-mono">{profile?.registrationId}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Progreso de Carga</p>
            <div className="flex items-center gap-3">
              <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  className="h-full bg-indigo-600"
                />
              </div>
              <span className="text-xs font-bold text-indigo-600">{Math.round(progress)}%</span>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-3 text-red-700"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p className="text-sm font-bold">{error}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 gap-4">
        {profile?.documents.map((doc) => {
          const isExpanded = expandedDoc === doc.id;
          
          return (
            <div 
              key={doc.id}
              className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
            >
              <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "p-3 rounded-xl",
                    doc.uploadedAt ? 'bg-indigo-50 text-indigo-600' : 'bg-gray-50 text-gray-400'
                  )}>
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-gray-900">{doc.name}</h3>
                      <span className="text-[10px] font-bold text-red-500 bg-red-50 px-1.5 py-0.5 rounded uppercase tracking-wider">Obligatorio</span>
                    </div>
                    <p className="text-xs text-gray-500">Formato requerido: PDF</p>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  {doc.uploadedAt ? (
                    <div className="flex items-center gap-2">
                      {doc.status === 'approved' && (
                        <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
                          <CheckCircle2 className="w-3 h-3" /> Aprobado
                        </span>
                      )}
                      {doc.status === 'pending' && (
                        <span className="flex items-center gap-1 text-xs font-medium text-amber-600 bg-amber-50 px-2 py-1 rounded-full">
                          <Clock className="w-3 h-3" /> Pendiente
                        </span>
                      )}
                      {doc.status === 'rejected' && (
                        <span className="flex items-center gap-1 text-xs font-medium text-red-600 bg-red-50 px-2 py-1 rounded-full">
                          <XCircle className="w-3 h-3" /> Rechazado
                        </span>
                      )}
                      <span className="text-xs text-gray-400">Subido el {doc.uploadedAt}</span>
                    </div>
                  ) : (
                    <span className="flex items-center gap-1 text-xs font-medium text-gray-400 bg-gray-50 px-2 py-1 rounded-full">
                      <AlertCircle className="w-3 h-3" /> No cargado
                    </span>
                  )}

                  <div className="flex items-center gap-2">
                    {doc.uploadedAt && doc.url && doc.url !== '#' && (
                      <a 
                        href={doc.url} 
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
                        title="Vista previa"
                      >
                        <ExternalLink className="w-5 h-5" />
                      </a>
                    )}
                    <button 
                      onClick={() => setExpandedDoc(isExpanded ? null : doc.id)}
                      className={cn(
                        "p-2 rounded-lg transition-colors",
                        doc.observations ? "text-indigo-600 bg-indigo-50" : "text-gray-400 hover:text-indigo-600 hover:bg-indigo-50"
                      )}
                    >
                      <MessageSquare className="w-5 h-5" />
                    </button>
                    <label className="cursor-pointer">
                      <input 
                        type="file" 
                        className="hidden" 
                        accept=".pdf"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleUpload(doc.id, file);
                        }}
                      />
                      <div className={cn(
                        "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all",
                        uploading === doc.id 
                          ? "bg-gray-100 text-gray-400" 
                          : "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                      )}>
                        {uploading === doc.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                        {uploading === doc.id ? 'Subiendo...' : (doc.uploadedAt ? 'Actualizar' : 'Cargar')}
                      </div>
                    </label>
                  </div>
                </div>
              </div>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="border-t border-gray-100 bg-gray-50/50"
                  >
                    <div className="p-5">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-white rounded-lg border border-gray-200">
                          <MessageSquare className="w-4 h-4 text-indigo-600" />
                        </div>
                        <div className="flex-1">
                          <h4 className="text-sm font-semibold text-gray-900 mb-2">Observaciones</h4>
                          <textarea
                            value={doc.observations || ''}
                            onChange={(e) => handleObservationChange(doc.id, e.target.value)}
                            placeholder="Añade una observación o comentario sobre este documento..."
                            className="w-full p-3 text-sm text-gray-600 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all min-h-[80px] resize-none"
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end pt-6">
        <button
          onClick={handleSaveAll}
          disabled={isSaving}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl font-bold shadow-lg shadow-indigo-100 transition-all active:scale-[0.98] disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          Guardar Cambios y Finalizar
        </button>
      </div>

      <AnimatePresence>
        {showSuccess && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[32px] p-8 max-w-md w-full text-center shadow-2xl"
            >
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <PartyPopper className="w-10 h-10 text-emerald-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">¡Documentación Guardada!</h2>
              <p className="text-gray-600 mb-8">
                Muchas gracias por el cargue de tu documentación. Esta será validada por nuestro equipo administrativo próximamente. Te notificaremos cualquier actualización.
              </p>
              <button
                onClick={() => setShowSuccess(false)}
                className="w-full bg-gray-900 text-white py-4 rounded-2xl font-bold hover:bg-gray-800 transition-colors"
              >
                Entendido
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
