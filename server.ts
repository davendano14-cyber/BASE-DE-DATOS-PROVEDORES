import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs-extra";

const DATA_DIR = path.join(process.cwd(), 'data');
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
const SUPPLIERS_FILE = path.join(DATA_DIR, 'suppliers.json');
const ADMINS_FILE = path.join(DATA_DIR, 'admins.json');

// Ensure data directory and files exist
async function ensureDataFiles() {
  await fs.ensureDir(DATA_DIR);
  await fs.ensureDir(UPLOADS_DIR);
  if (!await fs.pathExists(SUPPLIERS_FILE)) {
    await fs.writeJson(SUPPLIERS_FILE, [
      {
        id: "1",
        registrationId: "REG-A1B2C3",
        email: "proveedor@ejemplo.com",
        companyName: "Suministros Globales S.A.S",
        nit: "900.123.456-7",
        country: "Colombia",
        city: "Bogotá",
        contactPerson: "Juan Pérez",
        phone: "+57 300 123 4567",
        legalRepresentative: "María García",
        economicActivity: "6201 - Actividades de desarrollo de sistemas informáticos",
        productCategory: "Tecnología y Hardware",
        status: "pending",
        logoUrl: "https://picsum.photos/seed/company/200/200",
        createdAt: new Date().toISOString(),
        documents: [
          { id: "d1", name: "Cámara de Comercio", type: "pdf", status: "pending", url: "#", uploadedAt: new Date().toISOString(), observations: "Documento cargado, pendiente de revisión administrativa." },
          { id: "d2", name: "RUT", type: "pdf", status: "approved", url: "#", uploadedAt: new Date().toISOString(), observations: "Documento correcto" }
        ]
      }
    ]);
  }
  if (!await fs.pathExists(ADMINS_FILE)) {
    await fs.writeJson(ADMINS_FILE, [
      { id: "admin-master", email: "Esteban@company.com", password: "12345", role: "admin", isMaster: true }
    ]);
  }
}

async function startServer() {
  await ensureDataFiles();
  
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));
  app.use('/uploads', express.static(UPLOADS_DIR));

  const getSuppliers = async () => await fs.readJson(SUPPLIERS_FILE);
  const saveSuppliers = async (suppliers: any[]) => await fs.writeJson(SUPPLIERS_FILE, suppliers);
  const getAdmins = async () => await fs.readJson(ADMINS_FILE);
  const saveAdmins = async (admins: any[]) => await fs.writeJson(ADMINS_FILE, admins);

  const generateRegistrationId = () => {
    return 'REG-' + Math.random().toString(36).substr(2, 6).toUpperCase();
  };

  // API Routes
  app.post("/api/upload", async (req, res) => {
    try {
      const { fileName, fileData } = req.body;
      if (!fileName || !fileData) {
        return res.status(400).json({ error: "Missing file data" });
      }

      // fileData is expected to be a base64 string
      const base64Data = fileData.replace(/^data:.*;base64,/, "");
      const filePath = path.join(UPLOADS_DIR, fileName);
      
      await fs.writeFile(filePath, base64Data, 'base64');
      
      const fileUrl = `/uploads/${fileName}`;
      res.json({ url: fileUrl });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Failed to upload file" });
    }
  });
  app.post("/api/auth/check", async (req, res) => {
    const { email, password, role } = req.body;
    
    if (role === 'admin') {
      const admins = await getAdmins();
      const admin = admins.find((a: any) => a.email.toLowerCase() === email.toLowerCase());
      if (!admin) return res.status(404).json({ error: "Administrador no encontrado" });
      
      if (admin.password && admin.password !== password) {
        return res.status(401).json({ error: "Contraseña incorrecta" });
      }
      
      return res.json({ exists: true, user: admin });
    } else {
      const suppliers = await getSuppliers();
      const supplier = suppliers.find((s: any) => s.email.toLowerCase() === email.toLowerCase());
      if (!supplier) return res.status(404).json({ error: "Proveedor no encontrado" });
      return res.json({ exists: true, user: supplier });
    }
  });

  app.post("/api/admins", async (req, res) => {
    const { email, password, creatorEmail } = req.body;
    const admins = await getAdmins();
    
    const creator = admins.find((a: any) => a.email.toLowerCase() === creatorEmail?.toLowerCase());
    if (!creator || !creator.isMaster) {
      return res.status(403).json({ error: "Solo el administrador principal puede crear otros administradores" });
    }

    if (admins.find((a: any) => a.email.toLowerCase() === email.toLowerCase())) {
      return res.status(400).json({ error: "El administrador ya existe" });
    }
    
    const newAdmin = { 
      id: Math.random().toString(36).substr(2, 9), 
      email, 
      password: password || "12345",
      role: 'admin', 
      isMaster: false 
    };
    admins.push(newAdmin);
    await saveAdmins(admins);
    res.status(201).json(newAdmin);
  });

  app.get("/api/ciiu", (req, res) => {
    const CIIU_CODES = [
      { code: '0111', description: 'Cultivo de cereales (excepto arroz), legumbres y semillas oleaginosas' },
      { code: '1011', description: 'Procesamiento y conservación de carne y productos cárnicos' },
      { code: '4610', description: 'Comercio al por mayor a cambio de una retribución o por contrata' },
      { code: '4649', description: 'Comercio al por mayor de otros enseres domésticos' },
      { code: '4711', description: 'Comercio al por menor en establecimientos no especializados' },
      { code: '6201', description: 'Actividades de desarrollo de sistemas informáticos' },
      { code: '6202', description: 'Actividades de consultoría informática' },
      { code: '7020', description: 'Actividades de consultoría de gestión' },
      { code: '8211', description: 'Actividades combinadas de servicios administrativos de oficina' },
      { code: '9511', description: 'Mantenimiento y reparación de computadores y de equipo periférico' }
    ];
    res.json(CIIU_CODES);
  });

  app.get("/api/suppliers", async (req, res) => {
    res.json(await getSuppliers());
  });

  app.get("/api/suppliers/email/:email", async (req, res) => {
    const suppliers = await getSuppliers();
    const supplier = suppliers.find((s: any) => s.email === req.params.email);
    if (supplier) res.json(supplier);
    else res.status(404).json({ error: "Supplier not found" });
  });

  app.get("/api/suppliers/:id", async (req, res) => {
    const suppliers = await getSuppliers();
    const supplier = suppliers.find((s: any) => s.id === req.params.id);
    if (supplier) res.json(supplier);
    else res.status(404).json({ error: "Supplier not found" });
  });

  app.post("/api/suppliers", async (req, res) => {
    const suppliers = await getSuppliers();
    const existing = suppliers.find((s: any) => s.email.toLowerCase() === req.body.email.toLowerCase());
    if (existing) {
      return res.status(400).json({ error: "El proveedor ya existe" });
    }

    const newSupplier = {
      ...req.body,
      id: Math.random().toString(36).substr(2, 9),
      registrationId: generateRegistrationId(),
      status: "pending",
      documents: [
        { id: "1", name: "Cámara de Comercio", status: "pending", uploadedAt: "", observations: "Pendiente de carga" },
        { id: "2", name: "RUT", status: "pending", uploadedAt: "", observations: "Pendiente de carga" },
        { id: "3", name: "Certificación Bancaria", status: "pending", uploadedAt: "", observations: "Pendiente de carga" },
        { id: "4", name: "Referencia Comercial 1", status: "pending", uploadedAt: "", observations: "Pendiente de carga" },
        { id: "5", name: "Referencia Comercial 2", status: "pending", uploadedAt: "", observations: "Pendiente de carga" },
        { id: "6", name: "Cédula Representante Legal", status: "pending", uploadedAt: "", observations: "Pendiente de carga" },
        { id: "7", name: "Estados Financieros", status: "pending", uploadedAt: "", observations: "Pendiente de carga" }
      ],
      createdAt: new Date().toISOString()
    };
    suppliers.push(newSupplier);
    await saveSuppliers(suppliers);
    res.status(201).json(newSupplier);
  });

  app.patch("/api/suppliers/:id", async (req, res) => {
    const suppliers = await getSuppliers();
    const index = suppliers.findIndex((s: any) => s.id === req.params.id);
    if (index !== -1) {
      suppliers[index] = { ...suppliers[index], ...req.body };
      await saveSuppliers(suppliers);
      res.json(suppliers[index]);
    } else {
      res.status(404).json({ error: "Supplier not found" });
    }
  });

  app.delete("/api/suppliers/:id", async (req, res) => {
    const suppliers = await getSuppliers();
    const index = suppliers.findIndex((s: any) => s.id === req.params.id);
    if (index !== -1) {
      const deleted = suppliers.splice(index, 1);
      await saveSuppliers(suppliers);
      res.json(deleted[0]);
    } else {
      res.status(404).json({ error: "Supplier not found" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
