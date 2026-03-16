export type SupplierStatus = 'pending' | 'approved' | 'rejected' | 'incomplete';

export interface SupplierDocument {
  id: string;
  name: string;
  type: string;
  status: 'pending' | 'approved' | 'rejected';
  url: string;
  comment?: string;
  observations?: string;
  uploadedAt: string;
}

export interface SupplierProfile {
  id: string;
  email: string;
  companyName: string;
  nit: string;
  country: string;
  city: string;
  contactPerson: string;
  phone: string;
  legalRepresentative: string;
  economicActivity: string;
  productCategory: string;
  logoUrl?: string;
  status: SupplierStatus;
  documents: SupplierDocument[];
  createdAt: string;
}

export type UserRole = 'admin' | 'supplier';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  supplierId?: string;
  isMaster?: boolean;
}
