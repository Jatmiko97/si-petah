import express from "express";
import path from "path";
import fs from "fs";
import AdmZip from "adm-zip";
import { createServer as createViteServer } from "vite";
import { Firestore } from "@google-cloud/firestore";

const app = express();
const PORT = 3000;

// Enable JSON parsing with a large size limit to support Base64 images (logos/bg)
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

const BACKUP_FILE_PATH = path.join(process.cwd(), "database_backup.json");

// Initialize Firestore
let db: Firestore | null = null;
try {
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(configPath)) {
    const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
    db = new Firestore({
      projectId: config.projectId,
      databaseId: config.firestoreDatabaseId || "(default)"
    });
    console.log("Firestore initialized successfully with Project ID:", config.projectId, "and Database ID:", config.firestoreDatabaseId);
  } else {
    console.warn("firebase-applet-config.json not found. Firestore will not be initialized.");
  }
} catch (err) {
  console.error("Failed to initialize Firestore:", err);
}

// API to get current backup data
app.get("/api/backup", async (req, res) => {
  try {
    if (db) {
      const settingsRef = db.collection("sipetah_config").doc("settings");
      const recordsRef = db.collection("sipetah_config").doc("data");
      
      const [settingsSnap, recordsSnap] = await Promise.all([
        settingsRef.get(),
        recordsRef.get()
      ]);
      
      let records: any[] = [];
      let customLogo: string | null = null;
      let customLogoKab: string | null = null;
      let customBackground: string | null = null;
      let signerName = "";
      let signerTitle = "";
      let signerNip = "";
      let updatedAt = new Date().toISOString();
      
      if (recordsSnap.exists) {
        const rData = recordsSnap.data();
        if (rData && Array.isArray(rData.records)) {
          records = rData.records;
        }
        if (rData && rData.updatedAt) {
          updatedAt = rData.updatedAt;
        }
      }
      
      if (settingsSnap.exists) {
        const sData = settingsSnap.data();
        if (sData) {
          customLogo = sData.customLogo || null;
          customLogoKab = sData.customLogoKab || null;
          customBackground = sData.customBackground || null;
          signerName = sData.signerName || "";
          signerTitle = sData.signerTitle || "";
          signerNip = sData.signerNip || "";
        }
      }
      
      // If either settings or records were found in Firestore, merge and return
      if (recordsSnap.exists || settingsSnap.exists) {
        return res.json({
          records,
          customLogo,
          customLogoKab,
          customBackground,
          signerName,
          signerTitle,
          signerNip,
          updatedAt
        });
      }
    }
    
    // Fallback to local database_backup.json if Firestore is empty or not initialized
    if (fs.existsSync(BACKUP_FILE_PATH)) {
      const data = fs.readFileSync(BACKUP_FILE_PATH, "utf-8");
      return res.json(JSON.parse(data));
    }
    return res.status(404).json({ error: "No backup found" });
  } catch (err) {
    console.error("Error reading backup from Firestore/local:", err);
    // If Firestore fails, fallback to local file copy
    try {
      if (fs.existsSync(BACKUP_FILE_PATH)) {
        const data = fs.readFileSync(BACKUP_FILE_PATH, "utf-8");
        return res.json(JSON.parse(data));
      }
    } catch (localErr) {
      console.error("Local backup fallback also failed:", localErr);
    }
    return res.status(500).json({ error: "Failed to read backup" });
  }
});

// API to save backup data
app.post("/api/backup", async (req, res) => {
  try {
    const backupData = req.body;
    // Basic validation
    if (!backupData || typeof backupData !== "object") {
      return res.status(400).json({ error: "Invalid backup data" });
    }
    
    const {
      records,
      customLogo,
      customLogoKab,
      customBackground,
      signerName,
      signerTitle,
      signerNip,
      updatedAt
    } = backupData;
    
    const timestamp = updatedAt || new Date().toISOString();
    
    // Save to Firestore if initialized
    if (db) {
      const settingsRef = db.collection("sipetah_config").doc("settings");
      const recordsRef = db.collection("sipetah_config").doc("data");
      
      await Promise.all([
        recordsRef.set({
          records: records || [],
          updatedAt: timestamp
        }),
        settingsRef.set({
          customLogo: customLogo || null,
          customLogoKab: customLogoKab || null,
          customBackground: customBackground || null,
          signerName: signerName || "",
          signerTitle: signerTitle || "",
          signerNip: signerNip || "",
          updatedAt: timestamp
        })
      ]);
      console.log("Successfully backed up to centralized Firestore database");
    }
    
    // Always write backup to a local file inside the container as a secondary cache/fallback
    fs.writeFileSync(BACKUP_FILE_PATH, JSON.stringify(backupData, null, 2), "utf-8");
    return res.json({ success: true, message: "Backup saved successfully to Firestore", updatedAt: timestamp });
  } catch (err) {
    console.error("Error saving backup to Firestore/local:", err);
    return res.status(500).json({ error: "Failed to save backup" });
  }
});

// API to export codebase as zip file
app.get("/api/export-zip", (req, res) => {
  try {
    const zip = new AdmZip();
    const rootDir = process.cwd();
    const allFiles = fs.readdirSync(rootDir);
    
    // Add all files and folders recursively, excluding unnecessary modules and build files
    for (const item of allFiles) {
      if (
        item === "node_modules" || 
        item === "dist" || 
        item === ".git" || 
        item === ".next" ||
        item.endsWith(".zip")
      ) {
        continue;
      }
      
      const fullPath = path.join(rootDir, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        zip.addLocalFolder(fullPath, item);
      } else {
        zip.addLocalFile(fullPath);
      }
    }
    
    const zipBuffer = zip.toBuffer();
    
    res.setHeader("Content-Disposition", "attachment; filename=si-petah-codebase.zip");
    res.setHeader("Content-Type", "application/zip");
    res.send(zipBuffer);
  } catch (err) {
    console.error("Error creating zip:", err);
    res.status(500).json({ error: "Gagal mengekspor kode dalam bentuk ZIP: " + String(err) });
  }
});

// Vite middleware setup or static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
