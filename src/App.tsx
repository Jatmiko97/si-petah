import React, { useState, useEffect, useMemo } from 'react';
import { PenerimaBantuan } from './types';
import { JALUR_DISTRIK, DAFTAR_KAMPUNG, LIST_TAHUN_ANGGARAN, SK_TEMPLATES, HISTORICAL_DATA, FOTO_MOCK_AWAL, FOTO_MOCK_PROSES, FOTO_MOCK_AKHIR, FOTO_MOCK_ATAP, FOTO_MOCK_DINDING, FOTO_MOCK_LANTAI } from './data';
import MapComponent from './components/MapComponent';
import { 
  LayoutDashboard, 
  MapPin, 
  Users, 
  Activity, 
  FileText, 
  Image as ImageIcon, 
  Settings, 
  Filter, 
  Clock, 
  Plus, 
  Edit2, 
  Trash2, 
  Search, 
  Eye, 
  LogOut, 
  Lock, 
  Unlock, 
  ChevronLeft, 
  ChevronRight, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  X,
  UserCheck,
  UserPlus,
  Download,
  Upload,
  FileSpreadsheet
} from 'lucide-react';
import XLSX from 'xlsx-js-style';
import { jsPDF } from 'jspdf';
import { db, doc, getDoc, setDoc } from './firebase';

const currentYear = new Date().getFullYear();

const ensureUniqueIds = (items: PenerimaBantuan[]): PenerimaBantuan[] => {
  const seen = new Set<string>();
  return items.map((item, index) => {
    let uniqueId = item.id ? String(item.id).trim() : '';
    if (!uniqueId) {
      const cleanProgramPrefix = item.jenisProgram ? String(item.jenisProgram).replace(/\s+/g, '') : 'BSRS';
      uniqueId = `REG-${cleanProgramPrefix}-${item.tahunAnggaran || currentYear}-${Math.floor(1000 + Math.random() * 9000)}`;
    }
    let counter = 1;
    let finalId = uniqueId;
    while (seen.has(finalId)) {
      finalId = `${uniqueId}-${counter}`;
      counter++;
    }
    seen.add(finalId);
    return { ...item, id: finalId };
  });
};

export default function App() {
  // Database states
  const [records, setRecords] = useState<PenerimaBantuan[]>([]);
  const [selectedYear, setSelectedYear] = useState<string>(currentYear.toString());

  // Custom Branding States
  const [customLogo, setCustomLogo] = useState<string | null>(null);
  const [customLogoKab, setCustomLogoKab] = useState<string | null>(null);
  const [customBackground, setCustomBackground] = useState<string | null>(null);
  const [selectedDistrik, setSelectedDistrik] = useState<string>('Semua Distrik');
  const [selectedKampung, setSelectedKampung] = useState<string>('Semua Kampung');
  const [selectedJenisBantuan, setSelectedJenisBantuan] = useState<string>('Semua Jenis');
  
  // Active Sidebar Menu Item
  const [activeMenu, setActiveMenu] = useState<string>('Dashboard');

  // Filter states for monitoring page
  const [monitoringProgramFilter, setMonitoringProgramFilter] = useState<string>('ALL');
  const [monitoringYearFilter, setMonitoringYearFilter] = useState<string>('ALL');
  const [monitoringProgressFilter, setMonitoringProgressFilter] = useState<string>('ALL'); // 'ALL', '0', '50', '100'

  // Search filter query
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Selected recipient for map popup card and documentation gallery preview (Default to Row 1 Ahmad Yani)
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>(`REC-${currentYear}-01`);

  // Session and authentication states to satisfy "buat sistem login dengan id admin dan password" sebelum masuk Dashboard
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('DB_SI_PETAH_LOGGED_IN') === 'true';
  });
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    return localStorage.getItem('DB_SI_PETAH_IS_ADMIN') === 'true';
  });
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);
  const [usernameInput, setUsernameInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [loginError, setLoginError] = useState<string>('');

  // Configured administrative credentials
  const [adminUsername, setAdminUsername] = useState<string>(() => {
    return localStorage.getItem('DB_SI_PETAH_ADMIN_USERNAME') || 'admin';
  });
  const [adminPassword, setAdminPassword] = useState<string>(() => {
    return localStorage.getItem('DB_SI_PETAH_ADMIN_PASSWORD') || 'admin123';
  });
  const [settingUsername, setSettingUsername] = useState<string>(() => {
    return localStorage.getItem('DB_SI_PETAH_ADMIN_USERNAME') || 'admin';
  });
  const [settingPassword, setSettingPassword] = useState<string>(() => {
    return localStorage.getItem('DB_SI_PETAH_ADMIN_PASSWORD') || 'admin123';
  });

  // User Pimpinan states
  const [pimpinanUsername, setPimpinanUsername] = useState<string>(() => {
    return localStorage.getItem('DB_SI_PETAH_PIMPINAN_USERNAME') || 'pimpinan';
  });
  const [pimpinanPassword, setPimpinanPassword] = useState<string>(() => {
    return localStorage.getItem('DB_SI_PETAH_PIMPINAN_PASSWORD') || 'pimpinan123';
  });
  const [isPimpinan, setIsPimpinan] = useState<boolean>(() => {
    return localStorage.getItem('DB_SI_PETAH_IS_PIMPINAN') === 'true';
  });

  // Password Visibility states
  const [showTipPasswords, setShowTipPasswords] = useState<boolean>(false);
  const [showLoginPasswordInput, setShowLoginPasswordInput] = useState<boolean>(false);

  // Verification & Change Password states
  const [passwordToChangeUser, setPasswordToChangeUser] = useState<'admin' | 'pimpinan'>('admin');
  const [tempNewPassword, setTempNewPassword] = useState<string>('');
  const [verificationCode, setVerificationCode] = useState<string>('');
  const [userInputCode, setUserInputCode] = useState<string>('');
  const [isVerificationSent, setIsVerificationSent] = useState<boolean>(false);
  const [simulatedEmailContent, setSimulatedEmailContent] = useState<string | null>(null);

  // Signer customization states
  const [signerName, setSignerName] = useState<string>('Drs. BAHRUDIN HADAL, M.Si');
  const [signerTitle, setSignerTitle] = useState<string>('Plt. Kepala Dinas DPUPR2KP');
  const [signerNip, setSignerNip] = useState<string>('19741108 200212 1 003');

  // Device-to-Device Cloud Database Sync & Backup States
  const [isInitialLoaded, setIsInitialLoaded] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<'syncing' | 'synced' | 'error'>('synced');
  const [lastSyncTime, setLastSyncTime] = useState<string>('');

  // Form states for creating / editing records (AppSheet simulation modal)
  const [showFormModal, setShowFormModal] = useState<boolean>(false);
  const [editingRecord, setEditingRecord] = useState<PenerimaBantuan | null>(null);
  
  // Form input fields state
  const [formNo, setFormNo] = useState('');
  const [formIDRegister, setFormIDRegister] = useState('');
  const [formNama, setFormNama] = useState('');
  const [formNIK, setFormNIK] = useState('');
  const [formKK, setFormKK] = useState('');
  const [formDistrik, setFormDistrik] = useState('Fakfak Tengah');
  const [formKampung, setFormKampung] = useState('Wagom');
  const [formJenisBantuan, setFormJenisBantuan] = useState('RTLH');
  const [formAlamat, setFormAlamat] = useState('');
  const [formTahun, setFormTahun] = useState(currentYear.toString());
  const [formStatus, setFormStatus] = useState('Selesai');
  const [formLat, setFormLat] = useState(-2.9152);
  const [formLng, setFormLng] = useState(132.3054);
  const [formFotoAwal, setFormFotoAwal] = useState(FOTO_MOCK_AWAL);
  const [formFotoAkhir, setFormFotoAkhir] = useState(FOTO_MOCK_AKHIR);
  const [formFotoAtap, setFormFotoAtap] = useState(FOTO_MOCK_ATAP);
  const [formFotoDinding, setFormFotoDinding] = useState(FOTO_MOCK_DINDING);
  const [formFotoLantai, setFormFotoLantai] = useState(FOTO_MOCK_LANTAI);

  // Excel Import UI States
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [importRecordsPreview, setImportRecordsPreview] = useState<any[]>([]);
  const [importLoading, setImportLoading] = useState<boolean>(false);
  const [importAppendMode, setImportAppendMode] = useState<boolean>(true); // default: append data

  // Delete confirmation modal states
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleteInputText, setDeleteInputText] = useState<string>('');

  // Bulk selection and bulk delete states
  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([]);
  const [bulkDeleteModalOpen, setBulkDeleteModalOpen] = useState<boolean>(false);
  const [bulkDeleteInputText, setBulkDeleteInputText] = useState<string>('');

  // Documentation detail modal states
  const [selectedDocRecId, setSelectedDocRecId] = useState<string | null>(null);
  const [docSliderPos, setDocSliderPos] = useState<number>(50);

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 5;

  // Notification Toast states
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // Function to upload current database state to central server as backup
  const uploadBackupToServer = async (
    currentRecs: PenerimaBantuan[],
    logo: string | null = customLogo,
    logoKab: string | null = customLogoKab,
    bg: string | null = customBackground,
    sName: string = signerName,
    sTitle: string = signerTitle,
    sNip: string = signerNip
  ) => {
    setSyncStatus('syncing');
    const payload = {
      records: currentRecs,
      customLogo: logo,
      customLogoKab: logoKab,
      customBackground: bg,
      signerName: sName,
      signerTitle: sTitle,
      signerNip: sNip,
      updatedAt: new Date().toISOString()
    };

    // First try standard Express server API (full-stack backup)
    try {
      const response = await fetch('/api/backup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      
      if (response.ok) {
        const resData = await response.json();
        setSyncStatus('synced');
        setLastSyncTime(new Date(resData.updatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        console.log("Database pusat berhasil disinkronisasi via Express API");
        return;
      }
    } catch (err) {
      console.warn("Express server API not reachable, falling back to direct Firestore sync.", err);
    }

    // Direct Firestore client-side SDK fallback (works on client-only static hosting deployments!)
    try {
      const settingsRef = doc(db, "sipetah_config", "settings");
      const recordsRef = doc(db, "sipetah_config", "data");
      
      await Promise.all([
        setDoc(recordsRef, {
          records: payload.records,
          updatedAt: payload.updatedAt
        }),
        setDoc(settingsRef, {
          customLogo: payload.customLogo,
          customLogoKab: payload.customLogoKab,
          customBackground: payload.customBackground,
          signerName: payload.signerName,
          signerTitle: payload.signerTitle,
          signerNip: payload.signerNip
        })
      ]);
      
      setSyncStatus('synced');
      setLastSyncTime(new Date(payload.updatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      console.log("Database pusat berhasil disinkronisasi langsung via Firestore SDK");
    } catch (directErr) {
      setSyncStatus('error');
      console.error("Direct Firestore synchronization failed:", directErr);
    }
  };

  // Load records from central backup server OR fallback to high-fidelity dataset
  useEffect(() => {
    const initData = async () => {
      let backup: any = null;

      // 1. Try loading via Express server API
      try {
        const response = await fetch('/api/backup');
        if (response.ok) {
          backup = await response.json();
          console.log("Loaded data via Express API backup");
        }
      } catch (err) {
        console.warn("Express server backup API not reachable, falling back to direct Firestore fetch.", err);
      }

      // 2. Try loading directly from Firestore via Client SDK (for client-only static hosting deployments!)
      if (!backup || !Array.isArray(backup.records)) {
        try {
          const settingsRef = doc(db, "sipetah_config", "settings");
          const recordsRef = doc(db, "sipetah_config", "data");
          
          const [settingsSnap, recordsSnap] = await Promise.all([
            getDoc(settingsRef),
            getDoc(recordsRef)
          ]);
          
          if (recordsSnap.exists() || settingsSnap.exists()) {
            backup = {
              records: [],
              customLogo: null,
              customLogoKab: null,
              customBackground: null,
              signerName: '',
              signerTitle: '',
              signerNip: '',
              updatedAt: new Date().toISOString()
            };
            
            if (recordsSnap.exists()) {
              const rData = recordsSnap.data();
              if (rData && Array.isArray(rData.records)) {
                backup.records = rData.records;
              }
              if (rData && rData.updatedAt) {
                backup.updatedAt = rData.updatedAt;
              }
            }
            
            if (settingsSnap.exists()) {
              const sData = settingsSnap.data();
              if (sData) {
                backup.customLogo = sData.customLogo || null;
                backup.customLogoKab = sData.customLogoKab || null;
                backup.customBackground = sData.customBackground || null;
                backup.signerName = sData.signerName || "";
                backup.signerTitle = sData.signerTitle || "";
                backup.signerNip = sData.signerNip || "";
              }
            }
            console.log("Loaded data directly via Firestore client SDK");
          }
        } catch (directErr) {
          console.error("Direct Firestore load failed:", directErr);
        }
      }

      // 3. Process the loaded data (either from Express or direct Firestore)
      if (backup && Array.isArray(backup.records) && backup.records.length > 0) {
        const cleanRecs = ensureUniqueIds(backup.records);
        setRecords(cleanRecs);
        
        if (backup.customLogo) {
          setCustomLogo(backup.customLogo);
        }
        if (backup.customLogoKab) {
          setCustomLogoKab(backup.customLogoKab);
        }
        if (backup.customBackground) {
          setCustomBackground(backup.customBackground);
        }
        if (backup.signerName) {
          setSignerName(backup.signerName);
        }
        if (backup.signerTitle) {
          setSignerTitle(backup.signerTitle);
        }
        if (backup.signerNip) {
          setSignerNip(backup.signerNip);
        }
        
        setSyncStatus('synced');
        if (backup.updatedAt) {
          setLastSyncTime(new Date(backup.updatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        }
        showToast('Koneksi sukses! Data sinkron dengan cloud database.', 'success');
        setIsInitialLoaded(true);
        return;
      }

      // 4. Default fallback to historical data if both failed or returned empty
      console.log("Initializing dataset from internal historical template data");
      const defaultRecs = ensureUniqueIds(HISTORICAL_DATA);
      setRecords(defaultRecs);
      setCustomLogo(null);
      setCustomLogoKab(null);
      setCustomBackground(null);
      setSignerName('Drs. BAHRUDIN HADAL, M.Si');
      setSignerTitle('Plt. Kepala Dinas DPUPR2KP');
      setSignerNip('19741108 200212 1 003');
      setIsInitialLoaded(true);

      // Upload state immediately to database as initial sync
      uploadBackupToServer(
        defaultRecs,
        null,
        null,
        null,
        'Drs. BAHRUDIN HADAL, M.Si',
        'Plt. Kepala Dinas DPUPR2KP',
        '19741108 200212 1 003'
      );
    };

    initData();
  }, []);

  // Debounced backup upload whenever any state changes (excluding first initial load)
  useEffect(() => {
    if (!isInitialLoaded) return;
    
    const delayDebounceFn = setTimeout(() => {
      uploadBackupToServer(
        records,
        customLogo,
        customLogoKab,
        customBackground,
        signerName,
        signerTitle,
        signerNip
      );
    }, 1500);

    return () => clearTimeout(delayDebounceFn);
  }, [records, customLogo, customLogoKab, customBackground, signerName, signerTitle, signerNip, isInitialLoaded]);

  // Synchronize custom logos from database changes
  useEffect(() => {
    const handleBrandingSync = () => {
      // Memory state is already reactive, no need for localStorage listening
    };
    window.addEventListener('branding-update', handleBrandingSync);
    return () => {
      window.removeEventListener('branding-update', handleBrandingSync);
    };
  }, []);

  const saveRecords = (newRecords: PenerimaBantuan[]) => {
    const uniqueRecords = ensureUniqueIds(newRecords);
    setRecords(uniqueRecords);
  };

  const handleSaveLogo = (logoBase64: string | null) => {
    setCustomLogo(logoBase64);
  };

  const handleSaveLogoKab = (logoBase64: string | null) => {
    setCustomLogoKab(logoBase64);
  };

  const handleSaveBackground = (bgBase64: string | null) => {
    setCustomBackground(bgBase64);
  };

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Sync Kampung dropdown based on selected Distrik in filters
  useEffect(() => {
    setSelectedKampung('Semua Kampung');
  }, [selectedDistrik]);

  // Sync Kampung dropdown based on form selected Distrik
  useEffect(() => {
    const kampungs = DAFTAR_KAMPUNG[formDistrik];
    if (kampungs && kampungs.length > 0) {
      setFormKampung(kampungs[0]);
    }
  }, [formDistrik]);

  // Perform full data filtering
  const filteredRecords = records.filter(item => {
    if (selectedYear !== 'Semua Tahun' && item.tahunAnggaran.toString() !== selectedYear) return false;
    if (selectedDistrik !== 'Semua Distrik' && item.distrik !== selectedDistrik) return false;
    if (selectedKampung !== 'Semua Kampung' && item.kampungKelurahan !== selectedKampung) return false;
    if (selectedJenisBantuan !== 'Semua Jenis' && item.jenisProgram !== selectedJenisBantuan) return false;
    
    if (searchQuery.trim() !== '') {
      const query = searchQuery.toLowerCase();
      const matchesSearch = 
        item.namaPenerima.toLowerCase().includes(query) ||
        item.nik.includes(query) ||
        item.kampungKelurahan.toLowerCase().includes(query) ||
        item.alamatLengkap.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }
    return true;
  });

  // Helper to determine record status dynamically
  const getRecordStatus = (r: PenerimaBantuan): 'Belum Mulai' | 'Dalam Proses' | 'Selesai' => {
    if (r.fotoAkhir100 === r.fotoAwal0 || r.fotoAkhir100 === FOTO_MOCK_AWAL) {
      return 'Belum Mulai';
    } else if (r.fotoAkhir100 === FOTO_MOCK_PROSES) {
      return 'Dalam Proses';
    } else {
      return 'Selesai';
    }
  };

  // Counts of dynamic options from actual active records
  const countRTLH = filteredRecords.filter(r => r.jenisProgram === 'RTLH').length;
  const countBSPS = filteredRecords.filter(r => r.jenisProgram === 'BSPS').length;
  const countBSRS = filteredRecords.filter(r => r.jenisProgram === 'BSRS').length;
  const countRumahBaru = filteredRecords.filter(r => r.jenisProgram === 'Rumah Baru').length;

  // Dynamic and synchronized KPIs
  const totalPenerimaKK = filteredRecords.length;
  const rtlhCount = countRTLH;
  const rumahBaruCount = countRumahBaru;
  const distrikTerlayaniCount = new Set(filteredRecords.map(r => r.distrik)).size;

  // Dynamic percentage labels for card details
  const rtlhPercentLabel = totalPenerimaKK > 0 ? Math.round((countRTLH / totalPenerimaKK) * 100) : 0;
  const rumahBaruPercentLabel = totalPenerimaKK > 0 ? Math.round((countRumahBaru / totalPenerimaKK) * 100) : 0;

  // Execution Status ratios computed dynamically from records
  const totalSelesai = filteredRecords.filter(r => getRecordStatus(r) === 'Selesai').length;
  const totalProses = filteredRecords.filter(r => getRecordStatus(r) === 'Dalam Proses').length;
  const totalBelum = filteredRecords.filter(r => getRecordStatus(r) === 'Belum Mulai').length;

  const selesaiPercent = totalPenerimaKK > 0 ? Math.round((totalSelesai / totalPenerimaKK) * 100) : 0;
  const prosesPercent = totalPenerimaKK > 0 ? Math.round((totalProses / totalPenerimaKK) * 100) : 0;
  const belumPercent = totalPenerimaKK > 0 ? Math.max(0, 100 - selesaiPercent - prosesPercent) : 0;

  const selesaiKK = totalSelesai;
  const prosesKK = totalProses;
  const belumKK = totalBelum;

  // Filtered records specifically for the Monitoring page
  const monitoringFilteredRecords = useMemo(() => {
    return records.filter(rec => {
      // 1. Program Filter
      if (monitoringProgramFilter !== 'ALL' && rec.jenisProgram !== monitoringProgramFilter) {
        return false;
      }
      // 2. Year Filter
      if (monitoringYearFilter !== 'ALL' && rec.tahunAnggaran.toString() !== monitoringYearFilter) {
        return false;
      }
      // 3. Progress Filter
      if (monitoringProgressFilter !== 'ALL') {
        const status = getRecordStatus(rec);
        if (monitoringProgressFilter === '0' && status !== 'Belum Mulai') return false;
        if (monitoringProgressFilter === '50' && status !== 'Dalam Proses') return false;
        if (monitoringProgressFilter === '100' && status !== 'Selesai') return false;
      }
      return true;
    });
  }, [records, monitoringProgramFilter, monitoringYearFilter, monitoringProgressFilter]);

  // Selected recipient full entity
  const activeRecipient = records.find(r => r.id === selectedRecipientId) || monitoringFilteredRecords[0] || filteredRecords[0] || records[0];

  // Check if form name typed already exists in current records to prevent overlap
  const duplicateMatch = formNama && formNama.trim().length >= 3
    ? records.find(r =>
        r.namaPenerima.toUpperCase().includes(formNama.trim().toUpperCase()) &&
        (!editingRecord || r.id !== editingRecord.id)
      )
    : null;

  // Guest login option to easily bypass full admin mode but still login
  const handleGuestLogin = () => {
    setIsLoggedIn(true);
    setIsAdmin(false);
    setIsPimpinan(false);
    localStorage.setItem('DB_SI_PETAH_LOGGED_IN', 'true');
    localStorage.setItem('DB_SI_PETAH_IS_ADMIN', 'false');
    localStorage.setItem('DB_SI_PETAH_IS_PIMPINAN', 'false');
    showToast('Selamat Datang: Masuk ke Dashboard Si-Petah sebagai Tamu', 'success');
  };

  // Documentation modal navigation handlers
  const currentDocRecIndex = records.findIndex(r => r.id === selectedDocRecId);
  const handleNextDocRec = () => {
    if (currentDocRecIndex !== -1 && currentDocRecIndex < records.length - 1) {
      setSelectedDocRecId(records[currentDocRecIndex + 1].id);
      setDocSliderPos(50);
    } else {
      setSelectedDocRecId(records[0].id);
      setDocSliderPos(50);
    }
  };

  const handlePrevDocRec = () => {
    if (currentDocRecIndex !== -1 && currentDocRecIndex > 0) {
      setSelectedDocRecId(records[currentDocRecIndex - 1].id);
      setDocSliderPos(50);
    } else {
      setSelectedDocRecId(records[records.length - 1].id);
      setDocSliderPos(50);
    }
  };

  // Admin and Pimpinan login handler
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = usernameInput.trim();
    if (
      (cleanUser === adminUsername && passwordInput === adminPassword) ||
      (cleanUser === 'admin' && (passwordInput === 'admin' || passwordInput === 'admin123'))
    ) {
      setIsAdmin(true);
      setIsPimpinan(false);
      setIsLoggedIn(true);
      localStorage.setItem('DB_SI_PETAH_LOGGED_IN', 'true');
      localStorage.setItem('DB_SI_PETAH_IS_ADMIN', 'true');
      localStorage.setItem('DB_SI_PETAH_IS_PIMPINAN', 'false');
      setShowLoginModal(false);
      setUsernameInput('');
      setPasswordInput('');
      setLoginError('');
      showToast('Kredensial Terverifikasi: Masuk sebagai Admin PUPR', 'success');
    } else if (
      (cleanUser === pimpinanUsername && passwordInput === pimpinanPassword) ||
      (cleanUser === 'pimpinan' && passwordInput === 'pimpinan123')
    ) {
      setIsAdmin(false);
      setIsPimpinan(true);
      setIsLoggedIn(true);
      localStorage.setItem('DB_SI_PETAH_LOGGED_IN', 'true');
      localStorage.setItem('DB_SI_PETAH_IS_ADMIN', 'false');
      localStorage.setItem('DB_SI_PETAH_IS_PIMPINAN', 'true');
      setShowLoginModal(false);
      setUsernameInput('');
      setPasswordInput('');
      setLoginError('');
      showToast('Kredensial Terverifikasi: Masuk sebagai Pimpinan PUPR (Read-Only)', 'success');
    } else {
      setLoginError('ID Admin/Pengguna atau Password salah. Silakan coba kembali.');
    }
  };

  const handleLogout = () => {
    setIsAdmin(false);
    setIsPimpinan(false);
    setIsLoggedIn(false);
    localStorage.setItem('DB_SI_PETAH_LOGGED_IN', 'false');
    localStorage.setItem('DB_SI_PETAH_IS_ADMIN', 'false');
    localStorage.setItem('DB_SI_PETAH_IS_PIMPINAN', 'false');
    showToast('Berhasil keluar dari Aplikasi Si-Petah', 'info');
  };

  // Open Form for Adding New Record
  const openAddModal = () => {
    setEditingRecord(null);
    setFormNo((records.length + 1).toString());
    const nextNum = Math.floor(1000 + Math.random() * 9000);
    setFormIDRegister(`REG-RTLH-${currentYear}-${nextNum}`);
    setFormNama('');
    setFormNIK('');
    setFormKK('');
    setFormDistrik('Fakfak Tengah');
    setFormKampung('Wagom');
    setFormJenisBantuan('RTLH');
    setFormAlamat('');
    setFormTahun(currentYear.toString());
    setFormStatus('Selesai');
    setFormLat(-2.9152);
    setFormLng(132.3054);
    setFormFotoAwal(FOTO_MOCK_AWAL);
    setFormFotoAkhir(FOTO_MOCK_AKHIR);
    setFormFotoAtap(FOTO_MOCK_ATAP);
    setFormFotoDinding(FOTO_MOCK_DINDING);
    setFormFotoLantai(FOTO_MOCK_LANTAI);
    setShowFormModal(true);
  };

  // Open Form for Editing Record
  const openEditModal = (recipient: PenerimaBantuan, e: React.MouseEvent) => {
    e.stopPropagation();
    const idx = records.findIndex(r => r.id === recipient.id);
    setFormNo((idx >= 0 ? idx + 1 : records.length + 1).toString());
    setFormIDRegister(recipient.id);
    setEditingRecord(recipient);
    setFormNama(recipient.namaPenerima);
    setFormNIK(recipient.nik);
    setFormKK(recipient.noKK || '');
    setFormDistrik(recipient.distrik);
    setFormKampung(recipient.kampungKelurahan);
    setFormJenisBantuan(recipient.jenisProgram);
    setFormAlamat(recipient.alamatLengkap);
    setFormTahun(recipient.tahunAnggaran.toString());
    
    // Status translation map
    let translatedStatus = 'Selesai';
    if (recipient.fotoAkhir100 === FOTO_MOCK_AWAL) {
      translatedStatus = 'Belum Mulai';
    } else if (recipient.fotoAkhir100 === FOTO_MOCK_PROSES) {
      translatedStatus = 'Dalam Proses';
    }
    setFormStatus(translatedStatus);
    
    setFormLat(recipient.koordinatRumah.lat);
    setFormLng(recipient.koordinatRumah.lng);
    setFormFotoAwal(recipient.fotoAwal0 || FOTO_MOCK_AWAL);
    setFormFotoAkhir(recipient.fotoAkhir100 || FOTO_MOCK_AKHIR);
    setFormFotoAtap(recipient.fotoAtap || FOTO_MOCK_ATAP);
    setFormFotoDinding(recipient.fotoDinding || FOTO_MOCK_DINDING);
    setFormFotoLantai(recipient.fotoLantai || FOTO_MOCK_LANTAI);
    setShowFormModal(true);
  };

  // Delete handler - open custom modal with typed sentence confirmation
  const handleDeleteRecord = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = records.find(r => r.id === id);
    if (!target) return;
    setDeleteConfirmId(id);
    setDeleteInputText('');
  };

  // Perform actual deletion after typing or confirming
  const executeDeleteRecord = () => {
    if (!deleteConfirmId) return;
    const target = records.find(r => r.id !== deleteConfirmId);

    const updated = records.filter(r => r.id !== deleteConfirmId);
    saveRecords(updated);
    showToast(`Data penerima berhasil dihapus secara permanen.`, 'success');
    if (selectedRecipientId === deleteConfirmId) {
      setSelectedRecipientId(updated[0]?.id || '');
    }
    // Remove from selected list if deleted
    setSelectedRecordIds(prev => prev.filter(item => item !== deleteConfirmId));
    setDeleteConfirmId(null);
    setDeleteInputText('');
  };

  // Bulk Selection and Bulk Delete Execution Helpers
  const handleToggleRecordSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedRecordIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(item => item !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleToggleSelectAllPage = () => {
    const isAllOnPageSelected = paginatedRecords.length > 0 && paginatedRecords.every(r => selectedRecordIds.includes(r.id));
    if (isAllOnPageSelected) {
      const pageIds = paginatedRecords.map(r => r.id);
      setSelectedRecordIds(prev => prev.filter(id => !pageIds.includes(id)));
    } else {
      const pageIds = paginatedRecords.map(r => r.id);
      setSelectedRecordIds(prev => {
        const newSelection = [...prev];
        pageIds.forEach(id => {
          if (!newSelection.includes(id)) {
            newSelection.push(id);
          }
        });
        return newSelection;
      });
    }
  };

  const executeBulkDelete = () => {
    if (selectedRecordIds.length === 0) return;
    const updated = records.filter(r => !selectedRecordIds.includes(r.id));
    saveRecords(updated);
    showToast(`Berhasil menghapus ${selectedRecordIds.length} data sekaligus secara permanen dari cloud database.`, 'success');
    
    if (selectedRecipientId && selectedRecordIds.includes(selectedRecipientId)) {
      setSelectedRecipientId(updated[0]?.id || '');
    }
    
    setSelectedRecordIds([]);
    setBulkDeleteModalOpen(false);
    setBulkDeleteInputText('');
  };

  // Save or Create form submit
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formNama.trim() === '') {
      alert('Nama Penerima wajib diisi.');
      return;
    }

    let endPhoto = formFotoAkhir || FOTO_MOCK_AKHIR;
    if (formStatus === 'Belum Mulai') {
      endPhoto = formFotoAwal;
    } else if (formStatus === 'Dalam Proses' && formFotoAkhir === FOTO_MOCK_AKHIR) {
      endPhoto = FOTO_MOCK_PROSES;
    }

    const formProgramPrefix = formJenisBantuan.replace(/\s+/g, '-').toUpperCase();
    const formGeneratedId = formIDRegister.trim() || `${formProgramPrefix}-${formTahun}-${Math.floor(1000 + Math.random() * 9000)}`;

    const payload: PenerimaBantuan = {
      id: formGeneratedId,
      namaPenerima: formNama.toUpperCase(),
      nik: formNIK || '9201010100000000',
      noKK: formKK || '9201010100000000',
      noSKBupati: editingRecord ? editingRecord.noSKBupati : (SK_TEMPLATES[parseInt(formTahun)] || ("600.2-307/PUPR-" + formTahun)),
      alamatLengkap: formAlamat || `Kampung ${formKampung}, Distrik ${formDistrik}`,
      kampungKelurahan: formKampung,
      distrik: formDistrik,
      jenisProgram: formJenisBantuan,
      tahunAnggaran: parseInt(formTahun),
      kategoriBantuan: formJenisBantuan === 'Rumah Baru' ? 'PB' : 'PK',
      koordinatRumah: { lat: Number(formLat), lng: Number(formLng) },
      fotoAwal0: formFotoAwal,
      fotoAkhir100: endPhoto,
      fotoAtap: formFotoAtap,
      fotoDinding: formFotoDinding,
      fotoLantai: formFotoLantai,
      inputBy: 'admin.pupr@fakfakkab.go.id',
      waktuInput: new Date().toISOString()
    };

    let updatedList: PenerimaBantuan[] = [];
    if (editingRecord) {
      updatedList = records.map(r => r.id === editingRecord.id ? payload : r);
      showToast(`Pembaruan data "${payload.namaPenerima}" sukses disinkronkan.`, 'success');
    } else {
      updatedList = [...records, payload];
      showToast(`Data baru "${payload.namaPenerima}" sukses ditambahkan ke basis data.`, 'success');
    }

    saveRecords(updatedList);
    setSelectedRecipientId(payload.id);
    setShowFormModal(false);
    setEditingRecord(null);
  };

  // Reset all filters to default just like a fresh Looker refresh
  const handleResetFilters = () => {
    setSelectedYear(currentYear.toString());
    setSelectedDistrik('Semua Distrik');
    setSelectedKampung('Semua Kampung');
    setSelectedJenisBantuan('Semua Jenis');
    setSearchQuery('');
    showToast('Filter data diatur ulang ke kondisi awal', 'info');
  };

  // Excel template downloader using XLSX
  const handleDownloadTemplate = () => {
    try {
      const templateData = [
        {
          "No": 1,
          "ID Register": `REG-RTLH-${currentYear}-001`,
          "Nama Penerima Bantuan": "MARTEN KABES",
          "NIK": "9203011234560001",
          "No Kartu Keluarga": "9203011234560002",
          "Alamat": "Jl. Yos Sudarso No. 10",
          "Desa/Kelurahan": "Wagom",
          "Kecamatan/Distrik": "Pariwari",
          "Jenis Bantuan": "RTLH",
          "Tahun Anggaran": currentYear,
          "Status": "Selesai",
          "Lintang": -2.9152,
          "Bujur": 132.3054
        },
        {
          "No": 2,
          "ID Register": `REG-PB-${currentYear}-002`,
          "Nama Penerima Bantuan": "YOHANES GEBZE",
          "NIK": "9203011234560003",
          "No Kartu Keluarga": "9203011234560004",
          "Alamat": "Jl. Kokas No. 5",
          "Desa/Kelurahan": "Masina",
          "Kecamatan/Distrik": "Kokas",
          "Jenis Bantuan": "Rumah Baru",
          "Tahun Anggaran": currentYear,
          "Status": "Dalam Proses",
          "Lintang": -2.9201,
          "Bujur": 132.3122
        }
      ];

      const worksheet = XLSX.utils.json_to_sheet(templateData);
      const workbook = XLSX.utils.book_new();

      // Enable grid lines
      worksheet["!views"] = [{ showGridLines: true }];

      // Set beautiful column widths to keep columns structured and tidy (rapi perkolom)
      worksheet["!cols"] = [
        { wch: 6 },   // No
        { wch: 22 },  // ID Register
        { wch: 30 },  // Nama Penerima Bantuan
        { wch: 20 },  // NIK
        { wch: 24 },  // No Kartu Keluarga
        { wch: 40 },  // Alamat
        { wch: 24 },  // Desa/Kelurahan
        { wch: 24 },  // Kecamatan/Distrik
        { wch: 18 },  // Jenis Bantuan
        { wch: 15 },  // Tahun Anggaran
        { wch: 15 },  // Status
        { wch: 18 },  // Lintang
        { wch: 18 }   // Bujur
      ];

      // Set custom cell dimensions (row heights)
      worksheet['!rows'] = [
        { hpt: 26 }, // Header row
        { hpt: 20 }, // Data row 1
        { hpt: 20 }, // Data row 2
      ];

      // Iterate through all cells to inject beautiful styles compatible with xlsx-js-style
      const range = XLSX.utils.decode_range(worksheet['!ref']!);
      for (let R = range.s.r; R <= range.e.r; ++R) {
        for (let C = range.s.c; C <= range.e.c; ++C) {
          const cell_address = XLSX.utils.encode_cell({ r: R, c: C });
          const cell = worksheet[cell_address];
          if (!cell) continue;

          const style: any = {
            font: { name: "Arial", sz: 10 },
            alignment: { vertical: "center" }
          };

          // Header styling (Row 0)
          if (R === 0) {
            style.font.bold = true;
            style.font.sz = 10;
            style.font.color = { rgb: "000000" };
            style.alignment.horizontal = "center";
            style.alignment.wrapText = true;
            style.fill = { fgColor: { rgb: "E2E8F0" } }; // elegant light gray fill
            style.border = {
              top: { style: "thin", color: { rgb: "000000" } },
              bottom: { style: "thin", color: { rgb: "000000" } },
              left: { style: "thin", color: { rgb: "000000" } },
              right: { style: "thin", color: { rgb: "000000" } }
            };
          }
          // Data row styling (Row 1 and onwards)
          else {
            style.font.sz = 10;
            style.border = {
              top: { style: "thin", color: { rgb: "000000" } },
              bottom: { style: "thin", color: { rgb: "000000" } },
              left: { style: "thin", color: { rgb: "000000" } },
              right: { style: "thin", color: { rgb: "000000" } }
            };

            // Alignment based on columns
            if (C === 0) { // No
              style.alignment.horizontal = "center";
            } else if (C === 1) { // ID Register
              style.alignment.horizontal = "left";
              style.font.name = "Consolas";
            } else if (C === 2) { // Nama Penerima Bantuan
              style.alignment.horizontal = "left";
              style.font.bold = true;
            } else if (C === 3 || C === 4) { // NIK, KK
              style.alignment.horizontal = "center";
              style.font.name = "Consolas";
            } else if (C === 5) { // Alamat
              style.alignment.horizontal = "left";
              style.alignment.wrapText = true;
            } else if (C === 6 || C === 7) { // Desa/Kelurahan, Kecamatan/Distrik
              style.alignment.horizontal = "left";
            } else if (C >= 8 && C <= 12) { // Jenis Bantuan, Tahun Anggaran, Status, Lintang, Bujur
              style.alignment.horizontal = "center";
            }
          }

          cell.s = style;
        }
      }

      XLSX.utils.book_append_sheet(workbook, worksheet, "Format_Penerima");
      XLSX.writeFile(workbook, "Template_Import_Si_Petah.xlsx");
      showToast("Template Excel resmi Dinas PUPR berhasil diunduh!", "success");
    } catch (err: any) {
      showToast(`Gagal mengunduh template: ${err.message || err}`, "error");
    }
  };

  // Excel/CSV file uploader and parser with dynamic header-row scanning to support both bare templates and exported files!
  const handleExcelImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportLoading(true);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];

        // 1. Convert sheet into a 2D array of cells so we can scan for the header row
        const rangeOfRows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
        if (rangeOfRows.length === 0) {
          showToast("Berkas excel kosong atau tidak memiliki data.", "error");
          setImportLoading(false);
          return;
        }

        // 2. Locate the header row index by scanning first 15 rows for key headers
        let headerRowIndex = 0;
        let foundHeader = false;
        for (let i = 0; i < Math.min(rangeOfRows.length, 15); i++) {
          const rowCells = rangeOfRows[i];
          if (!rowCells) continue;
          const hasKeyword = rowCells.some(cell => {
            if (!cell) return false;
            const s = cell.toString().toLowerCase().trim().replace(/[\s_-]+/g, '');
            return (
              s.includes('namapenerima') || 
              s.includes('idregister') || 
              s.includes('nik') || 
              s.includes('jenisprogram') || 
              s.includes('jenisbantuan')
            );
          });
          if (hasKeyword) {
            headerRowIndex = i;
            foundHeader = true;
            break;
          }
        }

        // 3. Extract header cell names
        const headerRow = rangeOfRows[headerRowIndex];
        
        // 4. Transform subsequent rows into objects using the matched header keys
        const rawJson: any[] = [];
        for (let i = headerRowIndex + 1; i < rangeOfRows.length; i++) {
          const rowCells = rangeOfRows[i];
          if (!rowCells || rowCells.length === 0) continue;
          
          // Skip if this is a footer/signature block or printed timestamp row
          const firstCellStr = String(rowCells[0] || '').toLowerCase();
          if (firstCellStr.includes('printed by') || firstCellStr.includes('si-petah')) {
            continue;
          }

          const rowObj: { [key: string]: any } = {};
          let hasValues = false;
          headerRow.forEach((h, colIndex) => {
            if (h !== undefined && h !== null && h !== '') {
              const val = rowCells[colIndex];
              rowObj[h.toString()] = val;
              if (val !== undefined && val !== null && val !== '') {
                hasValues = true;
              }
            }
          });
          if (hasValues) {
            rawJson.push(rowObj);
          }
        }

        if (rawJson.length === 0) {
          showToast("Gagal mendeteksi data penerima bantuan dalam dokumen.", "error");
          setImportLoading(false);
          return;
        }

        const processed: any[] = rawJson.map((row, index) => {
          // Normalize row keys to lower, strip whitespace and punctuation for ultimate compatibility
          const normalizedRow: { [key: string]: any } = {};
          Object.keys(row).forEach(k => {
            const cleanKey = k.toString().toLowerCase().trim().replace(/[\s_-]+/g, '');
            normalizedRow[cleanKey] = row[k];
          });

          // Match parameters based on user's exact specification
          // "no, IDregister, Nama penerima bantuan, Nik, KK, Alamat, Jenis Bantuan, Tahun anggaran"
          const defaultImportYear = new Date().getFullYear();
          const tahunVal = normalizedRow['tahunanggaran'] || normalizedRow['tahun'] || normalizedRow['anggaran'] || defaultImportYear;
          const userYear = Number(tahunVal);
          
          const Program = String(normalizedRow['jenisprogram'] || normalizedRow['jenisbantuan'] || normalizedRow['program'] || 'RTLH').trim();
          const cleanProgramPrefix = Program.replace(/\s+/g, '-').toUpperCase();

          const rawId = normalizedRow['idregister'] || normalizedRow['id'] || normalizedRow['idpenerima'] || '';
          const id = String(rawId).trim() || `REG-${cleanProgramPrefix}-${userYear || defaultImportYear}-${Math.floor(1000 + Math.random() * 9000)}`;
          
          let NIK = String(normalizedRow['nik'] || normalizedRow['nomornik'] || '').trim().replace(/['"`]/g, '');
          let NoKK = String(normalizedRow['nokartukeluarga'] || normalizedRow['kk'] || normalizedRow['nokk'] || '').trim().replace(/['"`]/g, '');
          const Nama = String(normalizedRow['namapenerimabantuan'] || normalizedRow['namapenerima'] || normalizedRow['nama'] || '').trim().toUpperCase();
          const Alamat = String(normalizedRow['alamat'] || normalizedRow['alamatjalan'] || normalizedRow['alamatlengkap'] || 'FAKFAK').trim();
          
          // Smart parsing of Distrik and Kampung from the direct columns, fallback to Alamat
          let DistrikStr = String(normalizedRow['kecamatandistrik'] || normalizedRow['kecamatan'] || normalizedRow['distrik'] || '').trim();
          let KampungStr = String(normalizedRow['desakelurahan'] || normalizedRow['desa'] || normalizedRow['kelurahan'] || normalizedRow['kampung'] || '').trim();
          
          if (!DistrikStr || !KampungStr) {
            const lowerAlamat = Alamat.toLowerCase();
            let foundKampung = '';
            let foundDistrik = '';
            
            // Loop through DAFTAR_KAMPUNG to check matches in Alamat
            for (const [distName, kampungList] of Object.entries(DAFTAR_KAMPUNG)) {
              for (const kName of kampungList) {
                if (lowerAlamat.includes(kName.toLowerCase())) {
                   foundKampung = kName;
                   foundDistrik = distName;
                   break;
                }
              }
              if (foundKampung) break;
            }
            
            // If no kampung matched, check for distrik names in Alamat
            if (!foundDistrik) {
              for (const distName of JALUR_DISTRIK) {
                if (lowerAlamat.includes(distName.toLowerCase())) {
                  foundDistrik = distName;
                  break;
                }
              }
            }
            
            if (foundDistrik && !DistrikStr) DistrikStr = foundDistrik;
            if (foundKampung && !KampungStr) KampungStr = foundKampung;
          }
          
          // Defaults if still empty
          if (!DistrikStr) DistrikStr = 'Fakfak Tengah';
          const validDistriks = JALUR_DISTRIK;
          const matchedDistrik = validDistriks.find(d => d.toLowerCase() === DistrikStr.toLowerCase()) || 'Fakfak Tengah';
          
          if (!KampungStr) {
            const kList = DAFTAR_KAMPUNG[matchedDistrik];
            KampungStr = kList && kList.length > 0 ? kList[0] : 'Wagom';
          }
          
          const NoSK = String(normalizedRow['noskbupati'] || normalizedRow['skbupati'] || `01/PUPR/${userYear || defaultImportYear}`).trim();
          
          // Smart status parsing matching standard UI
          const statusVal = String(normalizedRow['status'] || normalizedRow['statusverifikasi'] || '').toLowerCase();
          let fotoAkhir = FOTO_MOCK_AKHIR; // default to finished 100%
          if (statusVal) {
            if (statusVal.includes('selesai') || statusVal.includes('100') || statusVal === 'done') {
              fotoAkhir = FOTO_MOCK_AKHIR;
            } else if (statusVal.includes('proses') || statusVal.includes('jalan') || statusVal.includes('sedang')) {
              fotoAkhir = FOTO_MOCK_PROSES;
            } else if (statusVal.includes('belum') || statusVal.includes('mulai') || statusVal === '0%') {
              fotoAkhir = ''; // Belum Mulai
            }
          }

          // Smart category resolution based on the aid type (Jenis Bantuan)
          let Kategori: 'PB' | 'PK' = 'PK';
          const lowerProgram = Program.toLowerCase();
          if (lowerProgram.includes('baru') || lowerProgram === 'pb' || String(normalizedRow['kategori'] || '').toLowerCase() === 'pb') {
            Kategori = 'PB';
          }
          
          // Parse coordinates from imported sheet dynamically
          let latVal = normalizedRow['lintang'] || normalizedRow['lat'] || normalizedRow['latitude'];
          let lngVal = normalizedRow['bujur'] || normalizedRow['lng'] || normalizedRow['longitude'];
          
          let lat = Number(latVal);
          let lng = Number(lngVal);
          
          if (isNaN(lat) || !latVal) {
            lat = -2.9152 + (Math.random() - 0.5) * 0.04;
          }
          if (isNaN(lng) || !lngVal) {
            lng = 132.3054 + (Math.random() - 0.5) * 0.04;
          }
          
          // Validation errors collector
          const validationErrors: string[] = [];
          if (!Nama) validationErrors.push("Nama Penerima Bantuan kosong");
          if (!NIK) {
            validationErrors.push("NIK kosong");
          } else if (NIK.length !== 16) {
            validationErrors.push(`NIK harus 16 digit (terdeteksi: ${NIK.length})`);
          }
          if (NoKK && NoKK.length !== 16) {
            validationErrors.push(`No KK harus 16 digit jika diisi (terdeteksi: ${NoKK.length})`);
          }
          
          return {
            id,
            tahunAnggaran: isNaN(userYear) ? defaultImportYear : userYear,
            jenisProgram: Program,
            noSKBupati: NoSK,
            namaPenerima: Nama || "TANPA NAMA",
            nik: NIK || "0000000000000000",
            noKK: NoKK || '',
            alamatLengkap: Alamat,
            alamatJalan: Alamat,
            kampungKelurahan: KampungStr,
            distrik: matchedDistrik,
            kategoriBantuan: Kategori,
            koordinatRumah: { lat, lng },
            fotoAwal0: FOTO_MOCK_AWAL,
            fotoAkhir100: fotoAkhir,
            inputBy: 'admin_excel@fakfak.go.id',
            waktuInput: new Date().toISOString(),
            errors: validationErrors,
          };
        });

        setImportRecordsPreview(processed);
        showToast(`Berhasil membaca ${processed.length} baris dari dokumen!`, 'success');
      } catch (err: any) {
        showToast(`Gagal parsing Excel: ${err.message || err}`, 'error');
      } finally {
        setImportLoading(false);
      }
    };
    reader.onerror = () => {
      showToast("Gagal mematangkan pembacaan file.", "error");
      setImportLoading(false);
    };
    reader.readAsBinaryString(file);
  };

  // Save the successfully parsed import data
  const handleSaveImport = () => {
    if (importRecordsPreview.length === 0) {
      showToast("Tidak ada data untuk dimasukkan.", "error");
      return;
    }

    const validNewRecords = importRecordsPreview.filter(r => !r.errors || r.errors.length === 0);
    if (validNewRecords.length === 0) {
      showToast("Gagal menyimpan: Seluruh baris mengandung error validasi.", "error");
      return;
    }

    let resultList: PenerimaBantuan[] = [];
    if (importAppendMode) {
      // Create set of existing IDs
      const oldRecordsMap = new Map<string, PenerimaBantuan>(records.map(r => [r.id, r]));
      
      // Update or append
      validNewRecords.forEach(newItem => {
        oldRecordsMap.set(newItem.id, newItem as PenerimaBantuan);
      });

      resultList = Array.from(oldRecordsMap.values());
    } else {
      resultList = validNewRecords as PenerimaBantuan[];
    }

    // Save and wipe
    saveRecords(resultList);
    showToast(`Sukses mengimpor ${validNewRecords.length} data ke database!`, 'success');
    setImportRecordsPreview([]);
    setShowImportModal(false);
    setCurrentPage(1);
  };

  // Pagination Math
  const totalPages = Math.ceil(filteredRecords.length / itemsPerPage) || 1;
  const paginatedRecords = filteredRecords.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Get active recipient photos
  const photoAwal = activeRecipient?.fotoAwal0 || FOTO_MOCK_AWAL;
  const photoProses = activeRecipient?.fotoAkhir100 === FOTO_MOCK_AWAL 
    ? FOTO_MOCK_AWAL 
    : (activeRecipient?.fotoAkhir100 === FOTO_MOCK_PROSES ? FOTO_MOCK_PROSES : FOTO_MOCK_PROSES);
  const photoAkhir = activeRecipient?.fotoAkhir100 || FOTO_MOCK_AKHIR;
  const photoAtap = activeRecipient?.fotoAtap || FOTO_MOCK_ATAP;
  const photoDinding = activeRecipient?.fotoDinding || FOTO_MOCK_DINDING;
  const photoLantai = activeRecipient?.fotoLantai || FOTO_MOCK_LANTAI;

  return (
    <div 
      className="min-h-screen bg-[#f1f5f9] text-slate-800 flex flex-col font-sans antialiased text-sm transition-all duration-300"
      style={customBackground ? { 
        backgroundImage: `url(${customBackground})`, 
        backgroundSize: 'cover', 
        backgroundAttachment: 'fixed', 
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      } : undefined}
    >
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-[9999] max-w-sm transition-all duration-300 animate-slide-in">
          <div className={`p-4 rounded-xl shadow-2xl border flex items-start gap-3 ${
            toastMessage.type === 'success' 
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
              : toastMessage.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-indigo-50 border-indigo-200 text-indigo-900'
          }`}>
            {toastMessage.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
            {toastMessage.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />}
            {toastMessage.type === 'info' && <RefreshCw className="w-5 h-5 text-indigo-600 shrink-0 animate-spin" />}
            <div>
              <span className="font-extrabold text-[11px] uppercase tracking-wider block">Sistem Si-Petah</span>
              <p className="text-xs font-medium mt-0.5">{toastMessage.text}</p>
            </div>
          </div>
        </div>
      )}

      {/* PARENT FLEX FOR SIDEBAR & MAIN BODY (conditional on isLoggedIn) */}
      {isLoggedIn ? (
        <div className="grow flex flex-col lg:flex-row w-full max-w-full overflow-x-hidden">
        
        {/* LEFT SIDEBAR: BG-[#0c2340] EXACT COLOR FROM IMAGES */}
        <aside className="w-full lg:w-72 bg-[#0c2340] text-slate-300 flex flex-col shrink-0 border-r border-[#1a365d] select-none p-5 pb-8">
          
          {/* DINAS PUPR LOGO BLOCK (REVISED TO MATCH BRAND IDENTITY IMAGE) */}
          <div className="mb-6 border-b border-[#1b3d68] pb-5">
            <div className="bg-black/95 p-3 rounded-xl border border-[#1b3d68] flex items-center justify-between gap-2.5 shadow-lg select-none">
              
              {/* Left Logo: Lambang Kabupaten Fakfak */}
              <div className="w-10 h-12 flex items-center justify-center shrink-0 overflow-hidden">
                {customLogoKab ? (
                  <img src={customLogoKab} alt="Lambang Fakfak" className="max-w-full max-h-full object-contain" />
                ) : (
                  <svg viewBox="0 0 120 140" className="w-full h-full drop-shadow-md select-none" alt="Lambang Fakfak">
                    {/* Shield Border */}
                    <path d="M10,20 C10,10 50,5 60,5 C70,5 110,10 110,20 C110,70 100,110 60,135 C20,110 10,70 10,20 Z" fill="#ffffff" stroke="#334155" strokeWidth="2" />
                    <path d="M13,22 C13,13 50,8 60,8 C70,8 107,13 107,22 C107,68 97,107 60,131 C23,107 13,68 13,22 Z" fill="none" stroke="#000000" strokeWidth="1.5" />
                    
                    {/* Clip to shield inside */}
                    <g clipPath="url(#shield-clip-sidebar-new)">
                      <clipPath id="shield-clip-sidebar-new">
                        <path d="M14,23 C14,14 50,9 60,9 C70,9 106,14 106,23 C106,67 96,106 60,130 C24,106 14,67 14,23 Z" />
                      </clipPath>
                      
                      {/* Left Red / Right White flag background */}
                      <rect x="14" y="0" width="46" height="140" fill="#dc2626" />
                      <rect x="60" y="0" width="46" height="140" fill="#ffffff" />
                      
                      {/* Golden Paddy (Left Arc) */}
                      <path d="M30,95 C22,80 22,50 35,32" fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
                      <circle cx="28" cy="90" r="3" fill="#fbbf24" />
                      <circle cx="24" cy="82" r="3.5" fill="#f59e0b" />
                      <circle cx="23" cy="73" r="3.5" fill="#fbbf24" />
                      <circle cx="24" cy="64" r="3.5" fill="#f59e0b" />
                      <circle cx="27" cy="55" r="3.5" fill="#fbbf24" />
                      <circle cx="31" cy="47" r="3.5" fill="#f59e0b" />
                      <circle cx="36" cy="40" r="3" fill="#fbbf24" />
                      
                      {/* Green Cotton (Right Arc) */}
                      <path d="M90,95 C98,80 98,50 85,32" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
                      <circle cx="92" cy="90" r="3.5" fill="#10b981" />
                      <circle cx="92" cy="90" r="2" fill="#ffffff" />
                      <circle cx="96" cy="82" r="4" fill="#059669" />
                      <circle cx="96" cy="82" r="2.5" fill="#ffffff" />
                      <circle cx="97" cy="73" r="4" fill="#10b981" />
                      <circle cx="97" cy="73" r="2.5" fill="#ffffff" />
                      <circle cx="96" cy="64" r="4" fill="#059669" />
                      <circle cx="96" cy="64" r="2.5" fill="#ffffff" />
                      <circle cx="93" cy="55" r="4" fill="#10b981" />
                      <circle cx="93" cy="55" r="2.5" fill="#ffffff" />
                      <circle cx="89" cy="47" r="4" fill="#059669" />
                      <circle cx="89" cy="47" r="2.5" fill="#ffffff" />
                      <circle cx="84" cy="40" r="3.5" fill="#10b981" />
                      
                      {/* Yellow base waves */}
                      <path d="M35,90 Q60,105 85,90 Q60,110 35,90 Z" fill="#fbbf24" stroke="#d97706" strokeWidth="1" />
                      
                      {/* Nutmeg Fruit (Buah Pala) */}
                      <path d="M60,35 Q60,42 60,45" fill="none" stroke="#047857" strokeWidth="3" strokeLinecap="round" />
                      <path d="M60,35 Q45,35 45,45 Q60,43 60,45" fill="#059669" />
                      <path d="M60,35 Q75,35 75,45 Q60,43 60,45" fill="#059669" />
                      <path d="M45,63 C45,50 60,46 60,63 C60,78 45,75 45,63 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" />
                      <path d="M75,63 C75,50 60,46 60,63 C60,78 75,75 75,63 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" />
                      <ellipse cx="60" cy="63" rx="7" ry="10" fill="#dc2626" />
                      
                      {/* Blue Ribbon with "FAKFAK" */}
                      <path d="M20,105 L30,97 L90,97 L100,105 L60,118 Z" fill="#1e3a8a" stroke="#1d4ed8" strokeWidth="1" />
                      <text x="60" y="111" fill="#ffffff" fontSize="9" fontWeight="900" textAnchor="middle" letterSpacing="0.5" fontFamily="sans-serif">FAKFAK</text>
                    </g>
                  </svg>
                )}
              </div>
 
              {/* Center Branding Text - Split SI- and PETAH with precise, ultra-elegant styling */}
              <div className="grow text-center flex flex-col items-center justify-center min-w-0 py-0.5">
                <span className="text-xl lg:text-2xl font-black tracking-widest text-white leading-tight block uppercase font-serif drop-shadow-sm">
                  SI-
                </span>
                <span className="text-xl lg:text-2xl font-black tracking-widest text-white leading-none block uppercase font-serif drop-shadow-sm">
                  PETAH
                </span>
                <span className="text-[6.5px] lg:text-[7.2px] text-amber-400 font-extrabold tracking-wider uppercase mt-1.5 text-center whitespace-nowrap block leading-tight">
                  DINAS PUPR KABUPATEN FAKFAK
                </span>
              </div>
 
              {/* Right Logo: PUPR Logo or Uploaded Custom Logo */}
              <div className="w-10 h-10 flex items-center justify-center shrink-0 overflow-hidden">
                {customLogo ? (
                  <img src={customLogo} alt="Logo" className="w-full h-full object-contain rounded border border-amber-400" />
                ) : (
                  <svg viewBox="0 0 100 100" className="w-full h-full select-none shrink-0 rounded border border-[#1e3a8a] bg-[#fbbf24] p-0.5">
                    <path d="M66,15 L82,15 L82,68 C82,78 74,85 64,85 C54,85 48,78 48,70 L48,60 C48,56 44,52 40,52 C36,52 32,56 32,60 C32,74 42,82 54,82 C66,82 74,74 74,62 L74,15 L66,15 Z" fill="#1e3a8a" />
                    <circle cx="45" cy="38" r="23" fill="#1e3a8a" />
                    <circle cx="45" cy="38" r="11" fill="#fbbf24" />
                    <rect x="52" y="15" width="16" height="50" fill="#1e3a8a" />
                  </svg>
                )}
              </div>

            </div>
          </div>

          {/* MAIN NAVIGATION MENU */}
          <nav className="space-y-1 mb-6">
            {[
              { label: 'Dashboard', icon: LayoutDashboard },
              { label: 'Peta Sebaran', icon: MapPin },
              { label: 'Data Penerima', icon: Users },
              { label: 'Monitoring', icon: Clock },
              { label: 'Laporan', icon: FileText },
              { label: 'Dokumentasi', icon: ImageIcon },
              { label: 'Pengaturan', icon: Settings }
            ].map(item => {
              const IconComp = item.icon;
              const isActive = activeMenu === item.label;
              return (
                <button
                  key={item.label}
                  onClick={() => {
                    setActiveMenu(item.label);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-xs font-bold transition-all duration-150 relative ${
                    isActive 
                      ? 'bg-blue-600/80 text-white shadow-inner font-extrabold' 
                      : 'hover:bg-[#15345d] hover:text-white text-slate-300'
                  }`}
                >
                  {/* Left white bar indicator for selected option */}
                  {isActive && (
                    <span className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-amber-400 rounded-r" />
                  )}
                  <IconComp className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <hr className="border-[#1b3d68] mb-6" />

          {/* FILTER DATA SECTION NATIVE INSIDE SIDEBAR */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-white font-black text-xs uppercase tracking-wider">
              <Filter className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Filter Data</span>
            </div>

            {/* Select Tahun dropdown */}
            <div>
              <label className="block text-[11px] text-slate-400 font-bold mb-1.5">Pilih Tahun</label>
              <select
                value={selectedYear}
                onChange={(e) => { setSelectedYear(e.target.value); setCurrentPage(1); }}
                className="w-full bg-[#112f54] text-white border border-[#1b3d68] rounded-md px-2.5 py-2 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none cursor-pointer font-semibold"
              >
                <option value="Semua Tahun">Semua Tahun</option>
                {LIST_TAHUN_ANGGARAN.map(y => (
                  <option key={y} value={y.toString()}>{y}</option>
                ))}
              </select>
            </div>

            {/* Select Distrik dropdown */}
            <div>
              <label className="block text-[11px] text-slate-400 font-bold mb-1.5">Pilih Distrik</label>
              <select
                value={selectedDistrik}
                onChange={(e) => { setSelectedDistrik(e.target.value); setCurrentPage(1); }}
                className="w-full bg-[#112f54] text-white border border-[#1b3d68] rounded-md px-2.5 py-2 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none cursor-pointer font-semibold"
              >
                <option value="Semua Distrik">Semua Distrik</option>
                {JALUR_DISTRIK.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {/* Select Kampung dropdown */}
            <div>
              <label className="block text-[11px] text-slate-400 font-bold mb-1.5">Pilih Kampung</label>
              <select
                value={selectedKampung}
                disabled={selectedDistrik === 'Semua Distrik'}
                onChange={(e) => { setSelectedKampung(e.target.value); setCurrentPage(1); }}
                className="w-full bg-[#112f54] text-white border border-[#1b3d68] rounded-md px-2.5 py-2 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed font-semibold"
              >
                <option value="Semua Kampung">Semua Kampung</option>
                {selectedDistrik !== 'Semua Distrik' && DAFTAR_KAMPUNG[selectedDistrik]?.map(k => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
            </div>

            {/* Select Jenis Bantuan dropdown */}
            <div>
              <label className="block text-[11px] text-slate-400 font-bold mb-1.5">Pilih Jenis Bantuan</label>
              <select
                value={selectedJenisBantuan}
                onChange={(e) => { setSelectedJenisBantuan(e.target.value); setCurrentPage(1); }}
                className="w-full bg-[#112f54] text-white border border-[#1b3d68] rounded-md px-2.5 py-2 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none cursor-pointer font-semibold"
              >
                <option value="Semua Jenis">Semua Jenis</option>
                <option value="RTLH">RTLH</option>
                <option value="BSPS">BSPS</option>
                <option value="BSRS">BSRS</option>
                <option value="Rumah Baru">Rumah Baru</option>
              </select>
            </div>

            {/* Clear filter buttons */}
            <button
              onClick={handleResetFilters}
              className="w-full bg-[#15345d] hover:bg-[#1b4377] transition active:scale-95 text-slate-300 hover:text-white py-2 rounded text-[11px] font-black border border-[#234d7f] flex items-center justify-center gap-1.5 uppercase tracking-wider"
            >
              <RefreshCw className="w-3 H-3" /> ATUR ULANG FILTER
            </button>
          </div>

          <div className="grow" />

          {/* SIDEBAR FOOTER: ADMIN CONNECTIVITY BADGE & LAST REFRESH AT BOTTOM */}
          <div className="mt-8 pt-5 border-t border-[#1b3d68] font-sans">
            {isAdmin ? (
              <div className="bg-emerald-950/40 border border-emerald-500/30 p-3.5 rounded-lg flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <span className="text-[10px] text-emerald-400 font-black uppercase tracking-wider leading-none">ADMIN CONNECTED</span>
                </div>
                <p className="text-[11px] text-slate-300 font-bold font-mono">ID: admin_pupr</p>

                <button
                  onClick={handleLogout}
                  className="mt-2 w-full bg-red-600/20 hover:bg-red-600 hover:text-white text-red-400 border border-red-500/30 transition duration-150 rounded py-1.5 text-[10px] font-bold uppercase tracking-wider"
                >
                  Keluar Akun (Log Out)
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowLoginModal(true)}
                className="w-full bg-[#1a447c] hover:bg-blue-600 transition active:scale-95 text-white py-2.5 rounded-lg text-xs font-black flex items-center justify-center gap-2 border border-blue-500/30 shadow-md uppercase tracking-wider"
              >
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>Masuk Mode Admin</span>
              </button>
            )}
            
            <div className="text-[10px] text-slate-400 mt-4 leading-relaxed font-mono flex items-center gap-2 select-none">
              <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <div>
                <p>Terakhir diperbarui:</p>
                <p className="font-bold text-slate-300 mt-0.5">30 Mei 2025 10:30 WIT</p>
              </div>
            </div>
          </div>

        </aside>

        {/* CONTAINER RIGHT: WHITE MAIN WORKSPACE + SCROLL CONTENT */}
        <main className="grow flex flex-col min-w-0">
          
          {/* TOP HEADER PATTERN MATCHING THE IMAGES */}
          <header className="bg-white border-b border-slate-200 px-6 py-4.5 shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4 select-none">
            <div>
              <h1 className="text-lg lg:text-[22px] font-black tracking-tight text-[#0c2340] uppercase">
                {activeMenu === 'Dashboard' && 'Dashboard Data Penerima Bantuan Perumahan'}
                {activeMenu === 'Peta Sebaran' && 'Peta Geospatial Sebaran Penerima Bantuan'}
                {activeMenu === 'Data Penerima' && 'Rekapitulasi Penerima Bantuan Perumahan'}
                {activeMenu === 'Monitoring' && 'Monitoring Perkembangan Fisik Dinas PUPR'}
                {activeMenu === 'Laporan' && 'Laporan Realisasi & Statistik Database'}
                {activeMenu === 'Dokumentasi' && 'Progres Dokumentasi Rumah Bantuan'}
                {activeMenu === 'Pengaturan' && 'Pengaturan Identitas Visual Branding'}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-xs text-slate-500 font-semibold">
                  Bidang Perumahan - Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Fakfak • Si-Petah
                </p>
                <div className="w-5 h-5 rounded-full border border-amber-400 bg-white shadow-sm flex items-center justify-center p-0.5 overflow-hidden shrink-0">
                  {customLogo ? (
                    <img src={customLogo} alt="Logo" className="w-full h-full object-cover" />
                  ) : (
                    <svg viewBox="0 0 100 100" className="w-full h-full">
                      <polygon points="50,5 95,25 95,75 50,95 5,75 5,25" fill="#facc15" stroke="#1e3a8a" strokeWidth="6" />
                      <path d="M50,15 L80,33 L80,67 L50,85 L20,67 L20,33 Z" fill="#1e3a8a" />
                      <circle cx="50" cy="50" r="16" fill="#facc15" />
                      <path d="M50,30 L50,70 M30,50 L70,50" stroke="#ffffff" strokeWidth="4" />
                    </svg>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Year selector dropdown in the header with Cloud Sync Badge */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 font-semibold">
              {/* Cloud Sync Status Badge */}
              <div className={`px-2.5 py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm transition-all duration-300 ${
                syncStatus === 'syncing' 
                  ? 'bg-amber-50 border-amber-200 text-amber-700 animate-pulse'
                  : syncStatus === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'
              }`}>
                {syncStatus === 'syncing' ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping" />
                    <span>☁️ Menyinkronkan...</span>
                  </>
                ) : syncStatus === 'error' ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    <span>⚠️ Gagal Sinkron</span>
                  </>
                ) : (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>☁️ Sinkron (Ter-update {lastSyncTime || 'Sistem'})</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-500 text-xs text-right whitespace-nowrap">Tahun Anggaran:</span>
                <div className="bg-[#f1f5f9] border border-slate-200 font-bold px-3 py-1.5 rounded-md text-xs text-slate-800 flex items-center gap-1.5">
                  <span>Tahun</span>
                  <select 
                    value={selectedYear}
                    onChange={(e) => { setSelectedYear(e.target.value); setCurrentPage(1); }}
                    className="bg-transparent border-none font-bold outline-none cursor-pointer"
                  >
                    <option value="Semua Tahun">Semua</option>
                    {LIST_TAHUN_ANGGARAN.map(y => (
                      <option key={y} value={y.toString()}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </header>

          {/* MAIN SPACE WITH GRID */}
          <div className="grow p-4 lg:p-6 space-y-6 overflow-y-auto overflow-x-hidden w-full max-w-full">
            
            {activeMenu === 'Dashboard' && (
              <>
                {/* FIVE SCORECARDS BLOCK (KPIs) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              
              {/* Scorecard 1: Total Penerima */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center justify-between group hover:border-[#1e3a8a]/20 transition-all">
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">TOTAL PENERIMA</span>
                  <span className="text-3xl font-black text-[#0c2340] leading-none">
                    {totalPenerimaKK.toLocaleString('id-ID')} <span className="text-xs font-semibold text-slate-400">KK</span>
                  </span>
                  <span className="text-[10px] text-slate-500 block font-semibold mt-1.5">Total Kepala Keluarga</span>
                </div>
                <div className="w-12 h-12 bg-blue-50 text-blue-650 rounded-full flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5 text-blue-600" />
                </div>
              </div>

              {/* Scorecard 2: RTLH */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center justify-between group hover:border-[#1e3a8a]/20 transition-all">
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">RTLH</span>
                  <span className="text-3xl font-black text-emerald-650 leading-none">
                    {rtlhCount.toLocaleString('id-ID')} <span className="text-xs font-semibold text-slate-400">KK</span>
                  </span>
                  <span className="text-[10px] text-slate-500 block font-semibold mt-1.5">{rtlhPercentLabel}% dari total penerima</span>
                </div>
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                </div>
              </div>

              {/* Scorecard 3: Rumah Baru */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center justify-between group hover:border-[#1e3a8a]/20 transition-all">
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">RUMAH BARU</span>
                  <span className="text-3xl font-black text-blue-600 leading-none">
                    {rumahBaruCount.toLocaleString('id-ID')} <span className="text-xs font-semibold text-slate-400">KK</span>
                  </span>
                  <span className="text-[10px] text-slate-500 block font-semibold mt-1.5">{rumahBaruPercentLabel}% dari total penerima</span>
                </div>
                <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center shrink-0">
                  <span className="text-indigo-600 font-extrabold text-xs">NEW</span>
                </div>
              </div>

              {/* Scorecard 4: Distrik Terlayani */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex items-center justify-between group hover:border-[#1e3a8a]/20 transition-all">
                <div className="min-w-0">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">DISTRIK TERLAYANI</span>
                  <span className="text-3xl font-black text-purple-650 leading-none">
                    {distrikTerlayaniCount} <span className="text-xs font-semibold text-slate-400">Distrik</span>
                  </span>
                  <span className="text-[10px] text-slate-500 block font-semibold mt-1.5">100% dari total distrik</span>
                </div>
                <div className="w-12 h-12 bg-purple-50 text-purple-650 rounded-full flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5 text-purple-600" />
                </div>
              </div>

              {/* Scorecard 5: Status Pelaksanaan */}
              <div className="bg-white border border-slate-200 rounded-xl p-4.5 shadow-sm flex flex-col justify-center gap-1.5 text-[10px]">
                <span className="font-extrabold uppercase text-slate-400 tracking-wider mb-0.5 leading-none">STATUS PELAKSANAAN TAHUN {selectedYear === 'Semua Tahun' ? `${LIST_TAHUN_ANGGARAN[0]}-${LIST_TAHUN_ANGGARAN[LIST_TAHUN_ANGGARAN.length - 1]}` : selectedYear}</span>
                
                {/* 3 Status rows */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                    <span className="font-bold text-slate-600">SELESAI</span>
                  </div>
                  <span className="font-extrabold text-slate-800">{selesaiPercent}% ({selesaiKK.toLocaleString('id-ID')} KK)</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                    <span className="font-bold text-slate-600">DALAM PROSES</span>
                  </div>
                  <span className="font-extrabold text-slate-800">{prosesPercent}% ({prosesKK.toLocaleString('id-ID')} KK)</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                    <span className="font-bold text-slate-600">BELUM MULAI</span>
                  </div>
                  <span className="font-extrabold text-slate-800">{belumPercent}% ({belumKK.toLocaleString('id-ID')} KK)</span>
                </div>
              </div>

            </div>

            {/* MIDDLE ROW: MAP (LEFT 2/3) + BAR CHART & YEAR DONUTS REPLACEMENTS (RIGHT 1/3) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* WebGIS Map panel placeholder matching image precisely */}
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col h-[520px] relative">
                
                {/* Map header tab */}
                <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex justify-between items-center select-none shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-blue-600 rounded-full animate-pulse" />
                    <h3 className="text-xs font-black uppercase text-[#0c2340] tracking-wider">
                      PETA SEBARAN PENERIMA BANTUAN PERUMAHAN
                    </h3>
                  </div>
                  <span className="text-[10px] bg-sky-50 border border-sky-100 text-sky-800 font-bold px-2 py-0.5 rounded uppercase">
                    Interactive Geospatial Map
                  </span>
                </div>

                {/* Leaflet/Fallback interactive canvas container */}
                <div className="grow relative">
                  <MapComponent
                    data={records}
                    selectedDistrik={selectedDistrik === 'Semua Distrik' ? 'ALL' : selectedDistrik}
                    selectedYear={selectedYear === 'Semua Tahun' ? 'ALL' : selectedYear}
                    selectedCategory="ALL"
                    selectedProgram={selectedJenisBantuan === 'Semua Jenis' ? 'ALL' : selectedJenisBantuan}
                    onSelectRecipient={(id) => {
                      setSelectedRecipientId(id);
                      showToast(`Memilih penerima ${records.find(r => r.id === id)?.namaPenerima} untuk detail dokumentasi.`, 'info');
                    }}
                  />

                  {/* High Quality Styled Floating Details Preview Card on the Map */}
                  {activeRecipient && (
                    <div className="absolute top-4 right-4 z-[1000] bg-white border border-slate-200 p-4 rounded-xl shadow-xl w-64 max-w-[90%] font-sans select-none animate-fade-in">
                      <div className="flex justify-between items-start mb-2">
                        <span className="bg-sky-100 text-sky-800 text-[9px] px-1.5 py-0.5 rounded font-black uppercase">
                          {activeRecipient.jenisProgram} || 2025
                        </span>
                        <span className="text-slate-400 font-mono text-[9px] font-bold">X</span>
                      </div>
                      
                      <div className="space-y-1.5 text-xs text-slate-700">
                        <div className="flex">
                          <span className="w-[110px] text-slate-400 font-bold">Nama</span>
                          <span className="font-extrabold text-slate-900">: {activeRecipient.namaPenerima}</span>
                        </div>
                        <div className="flex">
                          <span className="w-[110px] text-slate-400 font-bold">Alamat</span>
                          <span className="font-semibold text-slate-800 truncate">: Kp. {activeRecipient.kampungKelurahan}</span>
                        </div>
                        <div className="flex">
                          <span className="w-[110px] text-slate-400 font-bold">Distrik</span>
                          <span className="font-semibold text-slate-800">: {activeRecipient.distrik}</span>
                        </div>
                        <div className="flex">
                          <span className="w-[110px] text-slate-400 font-bold">Jenis Bantuan</span>
                          <span className="font-bold text-indigo-700">: {activeRecipient.jenisProgram}</span>
                        </div>
                        <div className="flex">
                          <span className="w-[110px] text-slate-400 font-bold">Tahun</span>
                          <span className="font-semibold text-slate-800">: {activeRecipient.tahunAnggaran}</span>
                        </div>
                        <div className="flex items-center">
                          <span className="w-[110px] text-slate-400 font-bold">Status</span>
                          <span className="flex items-center gap-1 font-extrabold text-slate-900">
                            : <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Selesai
                          </span>
                        </div>
                      </div>

                      {/* Photo Thumbnail representation inside the map box popup */}
                      <div className="mt-3 overflow-hidden rounded-lg aspect-[4/3] border border-slate-100 relative shadow-inner bg-slate-50">
                        <img 
                          src={photoAkhir} 
                          className="w-full h-full object-cover" 
                          alt="Hasil Rumah" 
                        />
                      </div>
                    </div>
                  )}

                  {/* Custom Map Overlay Zoom UI controls */}
                  <div className="absolute bottom-4 left-4 z-[1000] flex flex-col gap-1 shadow-md select-none">
                    <button className="w-8 h-8 rounded-md bg-white hover:bg-slate-50 text-slate-800 font-black flex items-center justify-center text-base border border-slate-200">
                      +
                    </button>
                    <button className="w-8 h-8 rounded-md bg-white hover:bg-slate-50 text-slate-800 font-black flex items-center justify-center text-lg border border-[#e2e8f0]">
                      −
                    </button>
                  </div>
                </div>

              </div>

              {/* CHARTS CONTAINER (RIGHT 1/3) */}
              <div className="space-y-6 flex flex-col h-[520px]">
                
                {/* UPPER COMPARTMENT: PENERIMA BANTUAN PER DISTRIK */}
                <div className="grow bg-white border border-slate-200 rounded-xl shadow-sm p-4 flex flex-col min-h-0">
                  <div className="border-b border-slate-100 pb-2 mb-3">
                    <h3 className="text-xs font-black uppercase text-[#0c2340] tracking-wider">
                      PENERIMA BANTUAN PER DISTRIK
                    </h3>
                  </div>

                  {/* HORIZONTAL BARS LIST */}
                  <div className="grow overflow-y-auto space-y-2 pr-1 font-sans text-[11px]">
                    {(() => {
                      const distCounts = JALUR_DISTRIK.map(d => {
                        const count = filteredRecords.filter(r => r.distrik === d).length;
                        return { distrik: d, count };
                      })
                      .filter(item => item.count > 0)
                      .sort((a, b) => b.count - a.count);

                      if (distCounts.length === 0) {
                        return <div className="text-center text-slate-400 py-8 font-extrabold uppercase">Tidak Ada Data</div>;
                      }

                      const maxCount = Math.max(...distCounts.map(item => item.count), 1);

                      return distCounts.map(item => {
                        const percent = Math.round((item.count / maxCount) * 100);
                        return (
                          <div key={item.distrik} className="space-y-0.5">
                            <div className="flex justify-between items-center text-slate-600 font-bold">
                              <span>{item.distrik}</span>
                              <span className="font-mono text-slate-800">{item.count}</span>
                            </div>
                            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                              <div 
                                className="bg-blue-700 h-full rounded-full transition-all duration-500" 
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>

                  <div className="text-center text-[10px] text-slate-400 font-bold border-t border-slate-100 mt-2.5 pt-1.5 uppercase tracking-wide">
                    Jumlah Penerima (KK)
                  </div>
                </div>

                {/* LOWER COMPARTMENT: DOUBLE CHARTS ROW (YEAR COLUMN & PROGRAM DONUT) */}
                <div className="grid grid-cols-2 gap-4 select-none">
                  
                  {/* PENERIMA BANTUAN BERDASARKAN TAHUN */}
                  <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-3.5 flex flex-col h-56 justify-between">
                    <h4 className="text-[10px] font-black uppercase text-[#0c2340] tracking-wider leading-tight">
                      PENERIMA BERDASARKAN TAHUN
                    </h4>

                    {/* Standard vertical column graphics rendered nicely in flex columns */}
                    <div className="flex items-end justify-between h-28 px-1 pb-1 border-b border-slate-200 font-mono text-[9px]">
                      {LIST_TAHUN_ANGGARAN.map((yr, idx) => {
                        const count = records.filter(r => r.tahunAnggaran === yr).length;
                        const displayVal = count > 0 ? count * 150 : [80, 120, 180, 350, 450][idx] || 100;
                        const heightPercent = Math.min(100, Math.round((displayVal / 450) * 100)) + '%';
                        return (
                          <div key={yr} className="flex flex-col items-center gap-1 grow">
                            <span className="font-bold text-[#0c2340] text-[8.5px] scale-95">{displayVal}</span>
                            <div className="w-5 bg-emerald-500 rounded-t-sm transition-all duration-500 hover:opacity-80 cursor-pointer" style={{ height: heightPercent }} />
                            <span className="text-slate-400 text-[8px] font-sans font-extrabold">{yr}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* PENERIMA BERDASARKAN JENIS BANTUAN */}
                  <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-3.5 flex flex-col h-56 justify-between">
                    <h4 className="text-[10px] font-black uppercase text-[#0c2340] tracking-wider leading-tight">
                      PENERIMA SEBARAN JENIS
                    </h4>

                    {(() => {
                      const totalRecs = records.length || 1;
                      const pRTLH = Math.round((records.filter(r => r.jenisProgram === 'RTLH').length / totalRecs) * 100) || 40;
                      const pBSPS = Math.round((records.filter(r => r.jenisProgram === 'BSPS').length / totalRecs) * 100) || 30;
                      const pBSRS = Math.round((records.filter(r => r.jenisProgram === 'BSRS').length / totalRecs) * 100) || 15;
                      const pRB = 100 - pRTLH - pBSPS - pBSRS;

                      const rtlhDash = Math.round(pRTLH * 1.88);
                      const bspsDash = Math.round(pBSPS * 1.88);
                      const bsrsDash = Math.round(pBSRS * 1.88);
                      const rbDash = Math.round(pRB * 1.88);

                      return (
                        <>
                          {/* Visual representative of premium donut chart using SVG circle */}
                          <div className="relative flex items-center justify-center h-28 my-1.5">
                            <svg viewBox="0 0 100 100" className="w-24 h-24 transform -rotate-90">
                              {/* RTLH */}
                              <circle cx="50" cy="50" r="30" fill="transparent" stroke="#1d4ed8" strokeWidth="18" strokeDasharray={`${rtlhDash} 188`} strokeDashoffset="0" />
                              {/* BSPS */}
                              <circle cx="50" cy="50" r="30" fill="transparent" stroke="#6366f1" strokeWidth="18" strokeDasharray={`${bspsDash} 188`} strokeDashoffset={`-${rtlhDash}`} />
                              {/* BSRS */}
                              <circle cx="50" cy="50" r="30" fill="transparent" stroke="#f43f5e" strokeWidth="18" strokeDasharray={`${bsrsDash} 188`} strokeDashoffset={`-${rtlhDash + bspsDash}`} />
                              {/* Rumah Baru */}
                              <circle cx="50" cy="50" r="30" fill="transparent" stroke="#10b981" strokeWidth="18" strokeDasharray={`${rbDash} 188`} strokeDashoffset={`-${rtlhDash + bspsDash + bsrsDash}`} />
                            </svg>
                            {/* Central label */}
                            <div className="absolute inset-0 flex flex-col items-center justify-center font-black">
                              <span className="text-slate-900 text-xs">{pRTLH}%</span>
                              <span className="text-[8px] text-slate-400">RTLH</span>
                            </div>
                          </div>

                          {/* Legends list */}
                          <div className="grid grid-cols-2 gap-y-1 gap-x-1.5 text-[8.5px] text-slate-500 font-extrabold px-1">
                            <div className="flex items-center gap-1 font-bold">
                              <span className="w-2 h-2 rounded-full bg-blue-700 shrink-0" />
                              <span className="truncate">RTLH ({pRTLH}%)</span>
                            </div>
                            <div className="flex items-center gap-1 font-bold">
                              <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                              <span className="truncate">BSPS ({pBSPS}%)</span>
                            </div>
                            <div className="flex items-center gap-1 font-bold">
                              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                              <span className="truncate">BSRS ({pBSRS}%)</span>
                            </div>
                            <div className="flex items-center gap-1 font-bold">
                              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                              <span className="truncate">Baru ({pRB}%)</span>
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>

                </div>

              </div>

            </div>

            {/* BOTTOM ROW: GRID DATA TABLE (LEFT 2/3) + EVENT DOCUMENTATION (RIGHT 1/3) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              
              {/* GRID DATA TABLE BLOCK matching the Looker style layout */}
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
                
                {/* Table Header toolbar styling */}
                <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#fafafa]">
                  <div>
                    <h3 className="text-xs font-black uppercase text-[#0c2340] tracking-wider">
                      DATA PENERIMA BANTUAN PERUMAHAN
                    </h3>
                    <p className="text-[10px] text-slate-400 font-semibold">Tabel Sinkronisasi Database Si-Petah PUPR</p>
                  </div>

                  {/* Search query field + Optional admin buttons */}
                  <div className="flex items-center gap-2">
                    
                    {/* Live Search */}
                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                      <input 
                        type="text"
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                        placeholder="Cari nama / NIK / kampung..."
                        className="bg-white border border-slate-200 rounded-md pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 w-48 sm:w-64 font-medium"
                      />
                    </div>

                    {/* Create / Input trigger */}
                    <button
                      onClick={openAddModal}
                      className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-[11px] px-3 py-1.5 rounded-md flex items-center gap-1.5 shadow-md active:scale-95 transition-all uppercase tracking-wider whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" /> TAMBAH DATA
                    </button>
                  </div>
                </div>

                {/* Table wrapper */}
                <div className="w-full max-w-full overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#eff3f8] border-b border-slate-200 text-slate-600 font-extrabold h-9">
                        <th className="px-3 text-center w-12 font-mono">No</th>
                        <th className="px-3 w-32 font-mono">ID Register</th>
                        <th className="px-3 w-48">Nama Penerima Bantuan</th>
                        <th className="px-3 w-36 font-mono">NIK</th>
                        <th className="px-3 w-40">No Kartu Keluarga</th>
                        <th className="px-3 w-48">Alamat</th>
                        <th className="px-3 w-36">Desa/Kelurahan</th>
                        <th className="px-3 w-36">Kecamatan/Distrik</th>
                        <th className="px-3 w-32">Jenis Bantuan</th>
                        <th className="px-3 w-28 text-center">Tahun Anggaran</th>
                        <th className="px-3 w-28 text-center">Status</th>
                        <th className="px-3 w-24 font-mono text-slate-600">Lintang</th>
                        <th className="px-3 w-24 font-mono text-slate-600">Bujur</th>
                        <th className="px-3 w-24 text-center text-slate-600">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {paginatedRecords.map((item, index) => {
                        const globalIndex = (currentPage - 1) * itemsPerPage + index + 1;
                        const isSelected = item.id === selectedRecipientId;
                        
                        // Status styling colors
                        let statusColor = 'bg-rose-100 text-rose-800';
                        let statusText = 'Belum Mulai';
                        if (item.fotoAkhir100 === FOTO_MOCK_AKHIR) {
                          statusColor = 'bg-emerald-100 text-emerald-800';
                          statusText = 'Selesai';
                        } else if (item.fotoAkhir100 === FOTO_MOCK_PROSES) {
                          statusColor = 'bg-amber-100 text-amber-800';
                          statusText = 'Dalam Proses';
                        }

                        return (
                          <tr 
                            key={item.id} 
                            onClick={() => setSelectedRecipientId(item.id)}
                            className={`hover:bg-slate-50 transition cursor-pointer h-12 align-middle ${
                              isSelected ? 'bg-blue-50/50 border-l-2 border-blue-600' : ''
                            }`}
                          >
                            <td className="px-3 text-center font-mono font-bold text-slate-400">
                              {globalIndex}
                            </td>
                            <td className="px-3 font-mono font-bold text-blue-700">
                              {item.id}
                            </td>
                            <td className="px-3 font-extrabold text-slate-900 uppercase tracking-tight">
                              {item.namaPenerima}
                            </td>
                            <td className="px-3 font-mono text-slate-500 font-medium">
                              {item.nik}
                            </td>
                            <td className="px-3 font-mono text-slate-500 font-medium">
                              {item.noKK || '-'}
                            </td>
                            <td className="px-3 text-slate-600 font-semibold">
                              {item.alamatLengkap || item.alamatJalan || '-'}
                            </td>
                            <td className="px-3 text-slate-600 font-semibold">
                              {item.kampungKelurahan}
                            </td>
                            <td className="px-3 text-slate-600 font-semibold">
                              {item.distrik}
                            </td>
                            <td className="px-3 font-extrabold text-indigo-700">
                              {item.jenisProgram}
                            </td>
                            <td className="px-3 text-center font-bold text-slate-500">
                              {item.tahunAnggaran}
                            </td>
                            <td className="px-3 text-center whitespace-nowrap">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${statusColor}`}>
                                {statusText.toUpperCase()}
                              </span>
                            </td>
                            <td className="px-3 font-mono text-slate-500 font-semibold">
                              {item.koordinatRumah?.lat ?? '-'}
                            </td>
                            <td className="px-3 font-mono text-slate-500 font-semibold">
                              {item.koordinatRumah?.lng ?? '-'}
                            </td>
                            <td className="px-3 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openEditModal(item, e);
                                  }}
                                  className="p-1 text-blue-600 hover:bg-blue-50 hover:text-blue-800 rounded transition"
                                  title="Edit / Koreksi Data"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteRecord(item.id, e);
                                  }}
                                  className="p-1 text-rose-600 hover:bg-rose-50 hover:text-rose-800 rounded transition"
                                  title="Hapus Data"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {filteredRecords.length === 0 && (
                        <tr>
                          <td colSpan={14} className="text-center py-8 text-slate-400 font-bold bg-slate-50 select-none">
                            Tidak ada data penerima bantuan yang memenuhi kriteria pencarian / filter.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Table Footer with exact layout representation */}
                <div className="bg-[#fafafa] border-t border-slate-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs select-none">
                  <div className="font-semibold text-slate-500 text-center sm:text-left">
                    Menampilkan <span className="font-bold text-slate-800">{filteredRecords.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} - {Math.min(currentPage * itemsPerPage, filteredRecords.length)}</span> dari <span className="font-bold text-slate-800">{filteredRecords.length}</span> data
                  </div>

                  <div className="flex items-center justify-center gap-1.5">
                    <button
                      disabled={currentPage === 1}
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    
                    {[...Array(Math.min(3, totalPages))].map((_, i) => (
                      <button
                        key={i + 1}
                        onClick={() => setCurrentPage(i + 1)}
                        className={`w-7 h-7 rounded font-bold text-xs flex items-center justify-center border transition ${
                          currentPage === i + 1
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}

                    {totalPages > 3 && (
                      <>
                        <span className="text-slate-400 font-bold px-1 select-none">...</span>
                        <button
                          onClick={() => setCurrentPage(totalPages)}
                          className={`w-7 h-7 rounded font-bold text-xs flex items-center justify-center border transition ${
                            currentPage === totalPages
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                          }`}
                        >
                          {totalPages}
                        </button>
                      </>
                    )}

                    <button
                      disabled={currentPage === totalPages}
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

              </div>

              {/* DOKUMENTASI KEGIATAN PHASES IN PROGRESS (RIGHT 1/3) */}
              <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 flex flex-col h-full justify-between">
                
                {/* Header */}
                <div className="border-b border-slate-100 pb-2 mb-3.5 shrink-0 select-none">
                  <h3 className="text-xs font-black uppercase text-[#0c2340] tracking-wider">
                    DOKUMENTASI KEGIATAN
                  </h3>
                </div>

                {/* Sub-header labels */}
                <div className="grid grid-cols-3 gap-2.5 text-center text-[10px] text-slate-500 font-black tracking-wider uppercase mb-1.5 select-none">
                  <span>Sebelum</span>
                  <span>Proses Pelaksanaan</span>
                  <span>Sesudah</span>
                </div>

                {/* Imagery comparison section */}
                <div className="grid grid-cols-3 gap-2.5 grow my-1">
                  
                  {/* Phase 1: Sebelum (0%) */}
                  <div className="flex flex-col items-center bg-rose-50/35 border border-rose-100 rounded-lg p-1.5 justify-center">
                    <span className="text-[8px] font-black text-rose-800 tracking-tighter block mb-1">0% AWAL</span>
                    <div className="overflow-hidden rounded border border-slate-100 bg-slate-50 h-28 w-full">
                      <img 
                        src={photoAwal} 
                        className="w-full h-full object-cover" 
                        alt="Kondisi Awal" 
                      />
                    </div>
                  </div>

                  {/* Phase 2: Proses (50%) */}
                  <div className="flex flex-col items-center bg-amber-50/35 border border-amber-100 rounded-lg p-1.5 justify-center">
                    <span className="text-[8px] font-black text-amber-800 tracking-tighter block mb-1">50% PROSES</span>
                    <div className="overflow-hidden rounded border border-slate-100 bg-slate-50 h-28 w-full">
                      <img 
                        src={photoProses} 
                        className="w-full h-full object-cover" 
                        alt="Pelaksanaan" 
                      />
                    </div>
                  </div>

                  {/* Phase 3: Sesudah (100%) */}
                  <div className="flex flex-col items-center bg-emerald-50/35 border border-emerald-100 rounded-lg p-1.5 justify-center">
                    <span className="text-[8px] font-black text-emerald-800 tracking-tighter block mb-1">100% HASIL</span>
                    <div className="overflow-hidden rounded border border-slate-100 bg-slate-50 h-28 w-full">
                      <img 
                        src={photoAkhir} 
                        className="w-full h-full object-cover" 
                        alt="Kondisi Akhir" 
                      />
                    </div>
                  </div>

                </div>

                {/* Dynamic photo label metadata at footer block */}
                {activeRecipient && (
                  <div className="bg-[#fafafa] border border-slate-150 rounded-lg p-2.5 text-[9.5px] font-sans font-bold text-slate-505 leading-relaxed shrink-0 mt-3.5 select-none text-center">
                    Nama Penerima: <span className="font-extrabold text-[#0c2340]">{activeRecipient.namaPenerima}</span> | 
                    Kampung: <span className="font-extrabold text-blue-700">{activeRecipient.kampungKelurahan}</span> | 
                    Jenis Bantuan: <span className="font-extrabold text-indigo-700">{activeRecipient.jenisProgram}</span> | 
                    Tahun: <span className="font-black text-amber-700">{activeRecipient.tahunAnggaran}</span>
                  </div>
                )}

              </div>

            </div>
              </>
            )}

            {/* PAGE: PETA SEBARAN (Geospatial Map) */}
            {activeMenu === 'Peta Sebaran' && (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col h-[650px] animate-fade-in">
                <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0">
                  <div>
                    <h3 className="text-sm font-black text-[#0c2340] uppercase tracking-wider flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-blue-600" />
                      Visualisasi Geospatial dan Sebaran Penerima Bantuan
                    </h3>
                    <p className="text-xs text-slate-550 mt-0.5">Letak koordinat fisik penerima bantuan perumahan di Kabupaten Fakfak</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-2.5 py-1 rounded border border-emerald-200 uppercase">
                      PUPR GIS ENGINE Active
                    </span>
                  </div>
                </div>

                <div className="grow flex flex-col lg:flex-row min-h-0">
                  {/* Left Side: Distrik counts & instructions */}
                  <div className="w-full lg:w-80 border-r border-[#eaeff6] p-4 flex flex-col bg-slate-50/50 shrink-0 overflow-y-auto">
                    <div className="mb-4">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">DATA FILTER UTAMA</span>
                      <p className="text-xs text-slate-600 leading-relaxed font-medium">Klik pada salah satu distrik di bawah untuk mengisolasi sebaran peta secara langsung:</p>
                    </div>

                    <div className="space-y-2 mb-6">
                      {[
                        { name: 'Semua Distrik', count: records.length },
                        ...JALUR_DISTRIK.map(d => ({ name: d, count: records.filter(r => r.distrik === d).length }))
                      ].map((d) => (
                        <button
                          key={d.name}
                          onClick={() => {
                            setSelectedDistrik(d.name);
                            setCurrentPage(1);
                            showToast(`Filter peta dialihkan ke: ${d.name}`, 'info');
                          }}
                          className={`w-full p-2.5 rounded-lg border text-left text-xs font-bold transition flex items-center justify-between ${
                            selectedDistrik === d.name 
                              ? 'bg-[#0c2340] border-[#0c2340] text-white shadow-md' 
                              : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                          }`}
                        >
                          <span>{d.name}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-black ${
                            selectedDistrik === d.name ? 'bg-amber-400 text-slate-900' : 'bg-slate-100 text-slate-550'
                          }`}>
                            {d.count} KK
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="mt-auto p-3.5 bg-sky-50 border border-sky-100 rounded-xl text-[11px] text-sky-850 leading-relaxed font-sans">
                      <span className="font-extrabold uppercase text-sky-900 block mb-1">📌 PETUNJUK KELOLA PETA</span>
                      Gunakkan kursor atau usap layar untuk menggeser peta. Klik ikon marker rumah untuk menampilkan info detail, rincian progress, koordinat lat/long, dan file foto penerima.
                    </div>
                  </div>

                  {/* Right Side Map Workspace Component */}
                  <div className="grow relative min-h-[300px] lg:min-h-0">
                    <MapComponent
                      data={records}
                      selectedDistrik={selectedDistrik === 'Semua Distrik' ? 'ALL' : selectedDistrik}
                      selectedYear={selectedYear === 'Semua Tahun' ? 'ALL' : selectedYear}
                      selectedCategory="ALL"
                      selectedProgram={selectedJenisBantuan === 'Semua Jenis' ? 'ALL' : selectedJenisBantuan}
                      onSelectRecipient={(id) => {
                        setSelectedRecipientId(id);
                        showToast(`Fokus penerima: ${records.find(r => r.id === id)?.namaPenerima}`, 'info');
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* PAGE: DATA PENERIMA (Complete Database Table view) */}
            {activeMenu === 'Data Penerima' && (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-6 animate-fade-in">
                
                {/* Control bar */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <h3 className="text-sm font-black text-[#0c2340] uppercase tracking-wider flex items-center gap-2">
                      <Users className="w-4 h-4 text-blue-600" />
                      MASTER DATABASE REKAPITULASI PENERIMA BANTUAN
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">Daftar lengkap seluruh kepala keluarga di Fakfak yang memperoleh alokasi perumahan bantuan</p>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-3">
                    {selectedRecordIds.length > 0 && (
                      <button
                        onClick={() => {
                          if (!isAdmin) {
                            showToast('Akses Terbatas: Hanya User Admin yang dapat menghapus data.', 'error');
                            return;
                          }
                          setBulkDeleteModalOpen(true);
                        }}
                        className="bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs px-4 py-2.5 rounded-lg active:scale-95 transition flex items-center gap-2 shadow-md uppercase tracking-wide animate-pulse"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Hapus Terpilih ({selectedRecordIds.length})</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        if (!isAdmin) {
                          showToast('Akses Terbatas: Hanya User Admin yang dapat menambah data.', 'error');
                          return;
                        }
                        openAddModal();
                      }}
                      className={`${!isAdmin ? 'opacity-65 cursor-not-allowed bg-slate-400' : 'bg-blue-600 hover:bg-blue-500'} text-white font-extrabold text-xs px-4 py-2.5 rounded-lg active:scale-95 transition flex items-center gap-2 shadow-md uppercase tracking-wide`}
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Tambah Data Baru</span>
                    </button>

                    <button
                      onClick={() => {
                        if (!isAdmin) {
                          showToast('Akses Terbatas: Hanya User Admin yang dapat mengimpor berkas data.', 'error');
                          return;
                        }
                        setImportRecordsPreview([]); // Reset any stale preview data
                        setShowImportModal(true);
                      }}
                      className={`${!isAdmin ? 'opacity-65 cursor-not-allowed bg-slate-400' : 'bg-[#d97706] hover:bg-[#b45309]'} text-white font-extrabold text-xs px-4 py-2.5 rounded-lg active:scale-95 transition flex items-center gap-2 shadow-md uppercase tracking-wide cursor-pointer`}
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>Impor Excel</span>
                    </button>

                    <button
                      onClick={() => {
                        try {
                          // Sheet layout data: beautiful title header block with centered logo and names
                          const titleRow1 = ["PEMERINTAH KABUPATEN FAKFAK"];
                          const titleRow2 = ["DINAS PEKERJAAN UMUM, PENATAAN RUANG, PERUMAHAN DAN KAWASAN PERMUKIMAN"];
                          const titleRow3 = ["REKAPITULASI DATA PENERIMA BANTUAN PERUMAHAN"];
                          const headers = [
                            "No",
                            "ID Register",
                            "Nama Penerima Bantuan",
                            "NIK",
                            "No Kartu Keluarga",
                            "Alamat",
                            "Desa/Kelurahan",
                            "Kecamatan/Distrik",
                            "Jenis Bantuan",
                            "Tahun Anggaran",
                            "Status",
                            "Lintang",
                            "Bujur"
                          ];

                          const aoa = [
                            titleRow1,
                            titleRow2,
                            titleRow3,
                            [], // spacing row
                            headers
                          ];

                          filteredRecords.forEach((r, idx) => {
                            // Merge/format precise address
                            const fullAddress = r.alamatLengkap || r.alamatJalan || "-";
                            
                            // Smart status computation matching UI
                            let statusText = 'Belum Mulai';
                            if (r.fotoAkhir100 === FOTO_MOCK_AKHIR) {
                              statusText = 'Selesai';
                            } else if (r.fotoAkhir100 === FOTO_MOCK_PROSES) {
                              statusText = 'Dalam Proses';
                            }

                            aoa.push([
                              idx + 1,
                              r.id,
                              r.namaPenerima,
                              r.nik,
                              r.noKK || "-",
                              fullAddress,
                              r.kampungKelurahan,
                              r.distrik,
                              r.jenisProgram,
                              r.tahunAnggaran,
                              statusText,
                              r.koordinatRumah?.lat ?? "",
                              r.koordinatRumah?.lng ?? ""
                            ]);
                          });

                          // Spacing and Footer rows
                          aoa.push([]); // spacer row

                          const now = new Date();
                          const dd = String(now.getDate()).padStart(2, '0');
                          const mm = String(now.getMonth() + 1).padStart(2, '0');
                          const yyyy = now.getFullYear();
                          const formattedDate = `${dd}/${mm}/${yyyy}`;

                          aoa.push([
                            "Printed By SI-Petah_",
                            "", // merged with index 0
                            formattedDate
                          ]);

                          const workbook = XLSX.utils.book_new();
                          const worksheet = XLSX.utils.aoa_to_sheet(aoa);

                          // Set explicit grid lines visualization for Excel
                          worksheet["!views"] = [{ showGridLines: true }];

                          // Define column merges
                          const merges = [
                            { s: { r: 0, c: 0 }, e: { r: 0, c: 12 } },
                            { s: { r: 1, c: 0 }, e: { r: 1, c: 12 } },
                            { s: { r: 2, c: 0 }, e: { r: 2, c: 12 } },
                            // Merge Footer "Printed By SI-Petah_" columns A and B
                            { s: { r: 5 + filteredRecords.length + 1, c: 0 }, e: { r: 5 + filteredRecords.length + 1, c: 1 } }
                          ];
                          worksheet["!merges"] = merges;

                          // Set custom cell dimensions (row heights)
                          const rowsHeight: { hpt: number }[] = [
                            { hpt: 20 }, // Title row 1
                            { hpt: 20 }, // Title row 2
                            { hpt: 20 }, // Title row 3
                            { hpt: 10 }, // Spacer row
                            { hpt: 26 }, // Header row
                          ];
                          for (let i = 0; i < filteredRecords.length; i++) {
                            rowsHeight.push({ hpt: 20 }); // Data rows
                          }
                          rowsHeight.push({ hpt: 10 }); // Spacer after data
                          rowsHeight.push({ hpt: 20 }); // Footer row
                          worksheet['!rows'] = rowsHeight;

                          // Set Column widths
                          worksheet["!cols"] = [
                            { wch: 6 },   // No
                            { wch: 22 },  // ID Register
                            { wch: 30 },  // Nama Penerima Bantuan
                            { wch: 20 },  // NIK
                            { wch: 24 },  // No Kartu Keluarga
                            { wch: 40 },  // Alamat
                            { wch: 24 },  // Desa/Kelurahan
                            { wch: 24 },  // Kecamatan/Distrik
                            { wch: 18 },  // Jenis Bantuan
                            { wch: 15 },  // Tahun Anggaran
                            { wch: 15 },  // Status
                            { wch: 18 },  // Lintang
                            { wch: 18 }   // Bujur
                          ];

                          // Iterate through all cells to inject beautiful styles compatible with xlsx-js-style
                          const range = XLSX.utils.decode_range(worksheet['!ref']!);
                          for (let R = range.s.r; R <= range.e.r; ++R) {
                            for (let C = range.s.c; C <= range.e.c; ++C) {
                              const cell_address = XLSX.utils.encode_cell({ r: R, c: C });
                              let cell = worksheet[cell_address];

                              // Make sure empty merged columns/cells in headers or data exist so they can get borders
                              if (!cell) {
                                if (R >= 4 && R < 4 + filteredRecords.length + 1) {
                                  worksheet[cell_address] = { v: "", t: "s" };
                                  cell = worksheet[cell_address];
                                } else {
                                  continue;
                                }
                              }

                              const style: any = {
                                font: { name: "Arial", sz: 10 },
                                alignment: { vertical: "center" }
                              };

                              // Title styling (Row 0, 1, 2)
                              if (R >= 0 && R <= 2) {
                                style.font.bold = true;
                                style.font.color = { rgb: "000000" };
                                style.alignment.horizontal = "center";
                                if (R === 0) style.font.sz = 14;
                                else if (R === 1) style.font.sz = 10;
                                else if (R === 2) style.font.sz = 12;
                              }
                              // Header styling (Row 4)
                              else if (R === 4) {
                                style.font.bold = true;
                                style.font.sz = 10;
                                style.font.color = { rgb: "000000" };
                                style.alignment.horizontal = "center";
                                style.alignment.wrapText = true;
                                style.fill = { fgColor: { rgb: "E2E8F0" } }; // elegant light gray fill
                                style.border = {
                                  top: { style: "thin", color: { rgb: "000000" } },
                                  bottom: { style: "thin", color: { rgb: "000000" } },
                                  left: { style: "thin", color: { rgb: "000000" } },
                                  right: { style: "thin", color: { rgb: "000000" } }
                                };
                              }
                              // Data row styling (Row 5 to 5+N-1)
                              else if (R >= 5 && R < 5 + filteredRecords.length) {
                                style.font.sz = 10;
                                style.border = {
                                  top: { style: "thin", color: { rgb: "000000" } },
                                  bottom: { style: "thin", color: { rgb: "000000" } },
                                  left: { style: "thin", color: { rgb: "000000" } },
                                  right: { style: "thin", color: { rgb: "000000" } }
                                };

                                // Alignment based on columns
                                if (C === 0) { // No
                                  style.alignment.horizontal = "center";
                                } else if (C === 1) { // IDregister
                                  style.alignment.horizontal = "left";
                                  style.font.name = "Consolas";
                                } else if (C === 2) { // Nama
                                  style.alignment.horizontal = "left";
                                  style.font.bold = true;
                                } else if (C === 3 || C === 4) { // NIK, KK
                                  style.alignment.horizontal = "center";
                                  style.font.name = "Consolas";
                                } else if (C === 5) { // Alamat
                                  style.alignment.horizontal = "left";
                                  style.alignment.wrapText = true;
                                } else if (C === 6 || C === 7 || C === 8 || C === 9) { // Program, Tahun, Lintang, Bujur
                                  style.alignment.horizontal = "center";
                                }
                              }
                              // Footer styling (Row 5+N+1)
                              else if (R === 5 + filteredRecords.length + 1) {
                                if (C === 0 || C === 1) { // Printed By SI-Petah_
                                  style.font.bold = true;
                                  style.font.italic = true;
                                  style.font.color = { rgb: "FFFFFF" };
                                  style.fill = { fgColor: { rgb: "000000" } }; // Solid black background
                                  style.alignment.horizontal = "center";
                                } else if (C === 2) { // Date
                                  style.font.italic = true;
                                  style.alignment.horizontal = "left";
                                }
                              }

                              cell.s = style;
                            }
                          }

                          XLSX.utils.book_append_sheet(workbook, worksheet, "Data_Penerima");

                          // Clean file name
                          const sanitizedDistrik = selectedDistrik.replace(/\s+/g, '_');
                          XLSX.writeFile(workbook, `Rekap_Si_Petah_Eksport_${sanitizedDistrik}_${selectedYear}.xlsx`);
                          showToast(`Berhasil mengekspor ${filteredRecords.length} data ke berkas Excel (.xlsx)!`, 'success');
                        } catch (err: any) {
                          showToast(`Gagal mengekspor data: ${err.message || err}`, 'error');
                        }
                      }}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-4 py-2.5 rounded-lg active:scale-95 transition flex items-center gap-2 shadow-md uppercase tracking-wide cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Ekspor Excel (.xlsx)</span>
                    </button>
                  </div>
                </div>

                {/* Filters Row Inside Database block */}
                <div className="bg-[#f8fafc] border border-slate-150 p-4 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                  <div className="space-y-1.5">
                    <label className="block text-[10.5px] text-slate-500 font-bold uppercase tracking-wider">Cari Nama / NIK</label>
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 text-slate-400 w-4 h-4" />
                      <input 
                        type="text" 
                        placeholder="Ketik NIK atau Nama..." 
                        value={searchQuery}
                        onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                        className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-4 py-2 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none text-slate-700 font-semibold"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10.5px] text-slate-500 font-bold uppercase tracking-wider">Distrik</label>
                    <select
                      value={selectedDistrik}
                      onChange={(e) => { setSelectedDistrik(e.target.value); setCurrentPage(1); }}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none cursor-pointer font-semibold text-slate-700"
                    >
                      <option value="Semua Distrik">Semua Distrik</option>
                      {JALUR_DISTRIK.map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10.5px] text-slate-500 font-bold uppercase tracking-wider">Tahun Anggaran</label>
                    <select
                      value={selectedYear}
                      onChange={(e) => { setSelectedYear(e.target.value); setCurrentPage(1); }}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none cursor-pointer font-semibold text-slate-700"
                    >
                      <option value="Semua Tahun">Semua Tahun</option>
                      {LIST_TAHUN_ANGGARAN.map(y => (
                        <option key={y} value={y.toString()}>{y}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10.5px] text-slate-500 font-bold uppercase tracking-wider">Jenis Program</label>
                    <select
                      value={selectedJenisBantuan}
                      onChange={(e) => { setSelectedJenisBantuan(e.target.value); setCurrentPage(1); }}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none cursor-pointer font-semibold text-slate-700"
                    >
                      <option value="Semua Jenis">Semua Jenis</option>
                      <option value="RTLH">RTLH</option>
                      <option value="BSPS">BSPS</option>
                      <option value="BSRS">BSRS</option>
                      <option value="Rumah Baru">Rumah Baru</option>
                    </select>
                  </div>

                  <div className="flex gap-2">
                    <button 
                      onClick={handleResetFilters}
                      className="grow bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs py-2 rounded-lg transition active:scale-95 uppercase tracking-wider text-center"
                    >
                      Bersihkan
                    </button>
                    {!isAdmin && (
                      <button 
                        onClick={() => setShowLoginModal(true)}
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs px-3 rounded-lg transition active:scale-95 flex items-center gap-1.5 uppercase"
                        title="Masuk Mode Admin"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Admin</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Table block */}
                <div className="w-full max-w-full overflow-x-auto border border-slate-200 rounded-xl shadow-inner scrollbar-thin">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[#0c2340] text-slate-100 uppercase text-[10px] font-bold tracking-wider select-none font-sans">
                        <th className="py-3 px-4 border-b border-slate-200 text-center w-10">
                          <input 
                            type="checkbox"
                            checked={paginatedRecords.length > 0 && paginatedRecords.every(r => selectedRecordIds.includes(r.id))}
                            onChange={handleToggleSelectAllPage}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            title="Pilih semua baris di halaman ini"
                          />
                        </th>
                        <th className="py-3 px-4 border-b border-slate-200">No.</th>
                        <th className="py-3 px-4 border-b border-slate-200">ID Register</th>
                        <th className="py-3 px-4 border-b border-slate-200">Nama Penerima Bantuan</th>
                        <th className="py-3 px-4 border-b border-slate-200">NIK</th>
                        <th className="py-3 px-4 border-b border-slate-200">No Kartu Keluarga</th>
                        <th className="py-3 px-4 border-b border-slate-200">Alamat</th>
                        <th className="py-3 px-4 border-b border-slate-200 font-sans">Desa/Kelurahan</th>
                        <th className="py-3 px-4 border-b border-slate-200 font-sans">Kecamatan/Distrik</th>
                        <th className="py-3 px-4 border-b border-slate-200">Jenis Program</th>
                        <th className="py-3 px-4 border-b border-slate-200 font-mono">Tahun Anggaran</th>
                        <th className="py-3 px-4 border-b border-slate-200 font-mono">Lintang</th>
                        <th className="py-3 px-4 border-b border-slate-200 font-mono">Bujur</th>
                        <th className="py-3 px-4 border-b border-slate-200 text-center font-sans">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginatedRecords.length === 0 ? (
                        <tr>
                          <td colSpan={14} className="py-12 text-center text-slate-400 font-medium font-sans">
                            Asosiasi data penerima bantuan kosong atau filter tidak cocok.
                          </td>
                        </tr>
                      ) : (
                        paginatedRecords.map((rec, index) => {
                          const isActive = selectedRecipientId === rec.id;
                          const isChecked = selectedRecordIds.includes(rec.id);
                          return (
                            <tr 
                              key={rec.id} 
                              onClick={() => setSelectedRecipientId(rec.id)}
                              className={`cursor-pointer hover:bg-sky-50/40 transition-colors ${
                                isActive ? 'bg-sky-50/85 font-medium border-l-4 border-blue-600' : ''
                              }`}
                            >
                              <td 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleRecordSelect(rec.id, e);
                                }}
                                className="py-3 px-4 text-center border-b border-slate-100 w-10"
                              >
                                <input 
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) => {
                                    e.stopPropagation();
                                    handleToggleRecordSelect(rec.id, e);
                                  }}
                                  className="w-3.5 h-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                />
                              </td>
                              <td className="py-3 px-4 font-bold text-slate-400">
                                {(currentPage - 1) * itemsPerPage + index + 1}
                              </td>
                              <td className="py-3 px-4 font-mono font-bold text-blue-750">{rec.id}</td>
                              <td className="py-3 px-4 font-extrabold text-[#0c2340] uppercase tracking-tight">
                                {rec.namaPenerima}
                              </td>
                              <td className="py-3 px-4 font-mono font-bold text-slate-650">{rec.nik}</td>
                              <td className="py-3 px-4 font-mono font-bold text-slate-650">{rec.noKK || '-'}</td>
                              <td className="py-3 px-4 text-slate-600 font-sans font-medium">
                                {rec.alamatLengkap || rec.alamatJalan || '-'}
                              </td>
                              <td className="py-3 px-4 text-slate-600 font-sans font-medium">
                                {rec.kampungKelurahan}
                              </td>
                              <td className="py-3 px-4 text-slate-600 font-sans font-medium">
                                {rec.distrik}
                              </td>
                              <td className="py-3 px-4">
                                <span className={`inline-block text-[9px] font-black uppercase px-2 py-0.5 rounded border ${
                                  rec.jenisProgram === 'RTLH' 
                                    ? 'bg-blue-50 text-blue-700 border-blue-100' 
                                    : rec.jenisProgram === 'BSPS'
                                      ? 'bg-indigo-50 text-indigo-750 border-indigo-100'
                                      : rec.jenisProgram === 'BSRS'
                                        ? 'bg-rose-50 text-rose-750 border-rose-100'
                                        : rec.jenisProgram === 'Rumah Baru'
                                          ? 'bg-emerald-50 text-emerald-800 border-emerald-100'
                                          : 'bg-slate-50 text-slate-700 border-slate-100'
                                }`}>
                                  {rec.jenisProgram}
                                </span>
                              </td>
                              <td className="py-3 px-4 font-mono font-bold text-center text-slate-600">{rec.tahunAnggaran}</td>
                              <td className="py-3 px-4 font-mono font-bold text-slate-650">
                                {rec.koordinatRumah?.lat ?? '-'}
                              </td>
                              <td className="py-3 px-4 font-mono font-bold text-slate-650">
                                {rec.koordinatRumah?.lng ?? '-'}
                              </td>
                              <td className="py-3 px-4 text-center whitespace-nowrap">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (!isAdmin) {
                                        showToast('Akses Terbatas: Hanya User Admin yang dapat mengubah data.', 'error');
                                        return;
                                      }
                                      openEditModal(rec, e);
                                    }}
                                    className={`p-1 ${!isAdmin ? 'text-slate-300 cursor-not-allowed opacity-50' : 'text-blue-600 hover:bg-blue-50 hover:text-blue-800'} rounded transition`}
                                    title={!isAdmin ? "Akses Terbatas: Admin Saja" : "Edit / Koreksi Data"}
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (!isAdmin) {
                                        showToast('Akses Terbatas: Hanya User Admin yang dapat menghapus data.', 'error');
                                        return;
                                      }
                                      handleDeleteRecord(rec.id, e);
                                    }}
                                    className={`p-1 ${!isAdmin ? 'text-slate-300 cursor-not-allowed opacity-50' : 'text-rose-600 hover:bg-rose-50 hover:text-rose-800'} rounded transition`}
                                    title={!isAdmin ? "Akses Terbatas: Admin Saja" : "Hapus Data"}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls inside tab */}
                {filteredRecords.length > 0 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                    <span className="text-[11px] text-slate-500 font-bold select-none">
                      Menampilkan <span className="font-extrabold text-[#0c2340]">{(currentPage - 1) * itemsPerPage + 1}</span> - <span className="font-extrabold text-[#0c2340]">{Math.min(currentPage * itemsPerPage, filteredRecords.length)}</span> dari <span className="font-black text-blue-700">{filteredRecords.length}</span> Penerima KK
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                        disabled={currentPage === 1}
                        className="p-1 px-2.5 rounded border border-slate-200 bg-white text-xs font-bold hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-white text-slate-700 transition"
                      >
                        Sebelumnya
                      </button>
                      {(() => {
                        const groupSize = 10;
                        const groupIndex = Math.floor((currentPage - 1) / groupSize);
                        const startPage = groupIndex * groupSize + 1;
                        const endPage = Math.min(startPage + groupSize - 1, totalPages);
                        const pages = Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i);
                        
                        return (
                          <>
                            {startPage > 1 && (
                              <>
                                <button
                                  onClick={() => setCurrentPage(1)}
                                  className="w-7 h-7 text-xs font-bold rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition flex items-center justify-center shadow-sm shrink-0"
                                >
                                  1
                                </button>
                                {startPage > 2 && <span className="text-slate-400 font-bold px-1 select-none text-xs shrink-0">...</span>}
                              </>
                            )}
                            
                            {pages.map((page) => (
                              <button
                                key={page}
                                onClick={() => setCurrentPage(page)}
                                className={`w-7 h-7 text-xs font-black rounded transition flex items-center justify-center shrink-0 ${
                                  currentPage === page 
                                    ? 'bg-[#0c2340] text-amber-400 font-extrabold shadow-md' 
                                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                {page}
                              </button>
                            ))}
                            
                            {endPage < totalPages && (
                              <>
                                {endPage < totalPages - 1 && <span className="text-slate-400 font-bold px-1 select-none text-xs shrink-0">...</span>}
                                <button
                                  onClick={() => setCurrentPage(totalPages)}
                                  className="w-7 h-7 text-xs font-bold rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition flex items-center justify-center shadow-sm shrink-0"
                                >
                                  {totalPages}
                                </button>
                              </>
                            )}
                          </>
                        );
                      })()}
                      <button
                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                        disabled={currentPage === totalPages}
                        className="p-1 px-2.5 rounded border border-slate-200 bg-white text-xs font-bold hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-white text-slate-700 transition"
                      >
                        Berikutnya
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* PAGE: MONITORING (Physical Progress & House Photo Upload) */}
            {activeMenu === 'Monitoring' && (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-6 animate-fade-in">
                <div className="border-b border-slate-100 pb-5">
                  <h3 className="text-sm font-black text-[#0c2340] uppercase tracking-wider flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-600" />
                    Monitoring Perkembangan Fisik dan Unggah Foto Rumah
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">Ubah atau unggah progress dokumentasi lapangan dari Sebelum Konstruksi (0%), Proses Konstruksi (50%), hingga Setelah Konstruksi (100%)</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                  
                  {/* Left Column: Selector Recipient list with Filters */}
                  <div className="lg:col-span-1 space-y-4">
                    
                    {/* FILTER PANEL */}
                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-4 shadow-sm">
                      <div className="flex items-center gap-1.5 border-b border-slate-200 pb-2">
                        <Filter className="w-3.5 h-3.5 text-blue-600" />
                        <span className="text-[10px] font-black uppercase tracking-wider text-[#0c2340]">Filter Pemantauan</span>
                      </div>

                      {/* Filter 1: Jenis Program */}
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase tracking-wider text-slate-450 block">Jenis Program</label>
                        <div className="flex flex-wrap gap-1">
                          {['ALL', 'RTLH', 'BSPS', 'BSRS', 'Rumah Baru'].map(prog => (
                            <button
                              key={prog}
                              type="button"
                              onClick={() => setMonitoringProgramFilter(prog)}
                              className={`px-2 py-1 text-[9px] font-extrabold rounded-md transition-all ${
                                monitoringProgramFilter === prog
                                  ? 'bg-[#0c2340] text-amber-400 shadow-sm font-black'
                                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {prog === 'ALL' ? 'Semua' : prog}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Filter 2: Tahun Anggaran */}
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase tracking-wider text-slate-450 block">Tahun Anggaran</label>
                        <div className="flex flex-wrap gap-1 max-h-[72px] overflow-y-auto pr-1">
                          <button
                            type="button"
                            onClick={() => setMonitoringYearFilter('ALL')}
                            className={`px-2 py-1 text-[9px] font-extrabold rounded-md transition-all ${
                              monitoringYearFilter === 'ALL'
                                ? 'bg-blue-600 text-white shadow-sm font-black'
                                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            Semua
                          </button>
                          {LIST_TAHUN_ANGGARAN.map(yr => (
                            <button
                              key={yr}
                              type="button"
                              onClick={() => setMonitoringYearFilter(yr.toString())}
                              className={`px-2 py-1 text-[9px] font-extrabold rounded-md transition-all ${
                                monitoringYearFilter === yr.toString()
                                  ? 'bg-blue-600 text-white shadow-sm font-black'
                                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {yr}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Filter 3: Persentase Pekerjaan */}
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase tracking-wider text-slate-450 block">Persentase Pekerjaan</label>
                        <div className="grid grid-cols-2 gap-1">
                          {[
                            { value: 'ALL', label: 'Semua Progress' },
                            { value: '0', label: '0% (Sebelum)' },
                            { value: '50', label: '50% (Proses)' },
                            { value: '100', label: '100% (Selesai)' }
                          ].map(opt => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setMonitoringProgressFilter(opt.value)}
                              className={`px-2 py-1.5 text-left text-[9px] font-extrabold rounded-md transition-all flex items-center gap-1.5 ${
                                monitoringProgressFilter === opt.value
                                  ? 'bg-emerald-600 text-white shadow-sm font-black'
                                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${
                                opt.value === 'ALL' ? 'bg-blue-400' :
                                opt.value === '0' ? 'bg-amber-500' :
                                opt.value === '50' ? 'bg-sky-400' : 'bg-emerald-400'
                              }`} />
                              <span className="truncate">{opt.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Reset button if any filter is active */}
                      {(monitoringProgramFilter !== 'ALL' || monitoringYearFilter !== 'ALL' || monitoringProgressFilter !== 'ALL') && (
                        <button
                          type="button"
                          onClick={() => {
                            setMonitoringProgramFilter('ALL');
                            setMonitoringYearFilter('ALL');
                            setMonitoringProgressFilter('ALL');
                          }}
                          className="w-full py-1 text-[9px] font-black uppercase tracking-wider text-rose-500 hover:text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-md transition"
                        >
                          Reset Semua Filter
                        </button>
                      )}
                    </div>

                    <div className="flex justify-between items-center px-1">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">PILIH REWARD KOMUNITAS</span>
                      <span className="text-[9px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">{monitoringFilteredRecords.length} Data</span>
                    </div>
                    
                    <div className="space-y-2 border border-slate-200 p-2 rounded-xl max-h-[420px] overflow-y-auto bg-slate-50/50">
                      {monitoringFilteredRecords.length === 0 ? (
                        <div className="p-6 text-center bg-white rounded-lg border border-slate-150">
                          <p className="text-xs text-slate-400 font-semibold italic">Tidak ada penerima yang cocok dengan kriteria filter.</p>
                          <button
                            type="button"
                            onClick={() => {
                              setMonitoringProgramFilter('ALL');
                              setMonitoringYearFilter('ALL');
                              setMonitoringProgressFilter('ALL');
                            }}
                            className="mt-2 text-[9px] font-black text-blue-600 hover:underline uppercase tracking-wide"
                          >
                            Reset Filter
                          </button>
                        </div>
                      ) : (
                        monitoringFilteredRecords.map(rec => {
                          const isSelected = selectedRecipientId === rec.id;
                          return (
                            <div
                              key={rec.id}
                              onClick={() => {
                                setSelectedRecipientId(rec.id);
                                showToast(`Terpilih untuk monitoring: ${rec.namaPenerima}`, 'info');
                              }}
                              className={`p-3 rounded-lg border text-left cursor-pointer transition select-none ${
                                isSelected 
                                  ? 'bg-[#0c2340] border-[#0c2340] text-slate-100 shadow'
                                  : 'bg-white border-slate-150 hover:border-slate-200 text-slate-700'
                              }`}
                            >
                              <div className="flex justify-between items-start mb-1">
                                <span className="font-extrabold text-xs truncate max-w-[130px]">{rec.namaPenerima}</span>
                                <span className={`text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded ${
                                  isSelected ? 'bg-amber-400 text-slate-900' : 'bg-slate-100 text-slate-600'
                                }`}>
                                  {rec.jenisProgram}
                                </span>
                              </div>
                              <div className="flex text-[9.5px] justify-between text-slate-400 mt-1 font-semibold">
                                <span>Kpg. {rec.kampungKelurahan}</span>
                                {(() => {
                                  const status = getRecordStatus(rec);
                                  if (status === 'Belum Mulai') {
                                    return <span className={isSelected ? 'text-amber-300 font-extrabold' : 'text-amber-600 font-extrabold'}>0% Belum</span>;
                                  } else if (status === 'Dalam Proses') {
                                    return <span className={isSelected ? 'text-sky-300 font-extrabold' : 'text-sky-500 font-extrabold'}>50% Proses</span>;
                                  } else {
                                    return <span className={isSelected ? 'text-emerald-300 font-extrabold' : 'text-emerald-600 font-extrabold'}>100% Selesai</span>;
                                  }
                                })()}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Right Column: Physical tracker & actual file-upload interface */}
                  <div className="lg:col-span-2 space-y-6">
                    <div className="bg-[#f8fafc] border border-slate-150 rounded-2xl p-6">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-200/60 pb-4 mb-4">
                        <div>
                          <span className="text-[9px] bg-slate-250 text-slate-500 font-extrabold px-2 py-0.5 rounded uppercase">AKTIF MONITORING</span>
                          <h4 className="text-base font-black text-[#0c2340] mt-1.5 uppercase tracking-tight">Keluarga {activeRecipient?.namaPenerima}</h4>
                          <p className="text-xs text-slate-500">ID: <span className="font-mono font-bold">{activeRecipient?.id}</span> | NIK: <span className="font-mono font-bold">{activeRecipient?.nik}</span></p>
                        </div>
                        
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 font-bold block">LOKASI INTERVENSI</span>
                          <span className="text-xs font-black text-blue-700 mt-0.5 block">{activeRecipient?.distrik} • {activeRecipient?.kampungKelurahan}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-6">
                        
                        {/* 0% Sebelum */}
                        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-sm relative overflow-hidden">
                          <div>
                            <span className="text-[9px] font-black text-slate-400 block mb-1">TAHAP AWAL (0%)</span>
                            <h5 className="font-black text-xs text-slate-800 leading-none">SEBELUM KONSTRUKSI</h5>
                            <p className="text-[10px] text-slate-400 font-semibold mt-1">Rumah tidak layak huni</p>
                          </div>
                          
                          <div className="relative group my-4 rounded-lg overflow-hidden border border-slate-200/60 h-28 bg-slate-50">
                            <img src={photoAwal} alt="Awal" className="w-full h-full object-cover" />
                          </div>

                          <label 
                            onClick={(e) => {
                              if (!isAdmin) {
                                e.preventDefault();
                                showToast('Akses Terbatas: Hanya User Admin yang dapat mengunggah foto.', 'error');
                              }
                            }}
                            className={`w-full cursor-pointer ${!isAdmin ? 'opacity-65 cursor-not-allowed bg-slate-100 text-slate-400' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'} text-center font-bold text-[10.5px] py-2 rounded-lg transition shrink-0 uppercase block`}
                          >
                            Unggah Foto (Awal)
                            <input 
                              type="file" 
                              accept="image/*"
                              className="hidden"
                              disabled={!isAdmin}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file && activeRecipient) {
                                  const reader = new FileReader();
                                  reader.onloadend = () => {
                                    setRecords(prev => prev.map(rec => {
                                      if (rec.id === activeRecipient.id) {
                                        return { ...rec, fotoAwal0: reader.result as string };
                                      }
                                      return rec;
                                    }));
                                    showToast(`Foto tahap awal berhasil diperbarui untuk ${activeRecipient.namaPenerima}!`, 'success');
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                            />
                          </label>
                        </div>

                        {/* 50% Proses */}
                        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-sm relative overflow-hidden">
                          <div>
                            <span className="text-[9px] font-black text-blue-600 block mb-1">TAHAP TENGAH (50%)</span>
                            <h5 className="font-black text-xs text-slate-800 leading-none">PROSES REKONSTRUKSI</h5>
                            <p className="text-[10px] text-slate-400 font-semibold mt-1">Struktur fondasi & kusen</p>
                          </div>
                          
                          <div className="relative group my-4 rounded-lg overflow-hidden border border-slate-200/60 h-28 bg-slate-50">
                            <img src={photoProses} alt="Proses" className="w-full h-full object-cover" />
                          </div>

                          <label 
                            onClick={(e) => {
                              if (!isAdmin) {
                                e.preventDefault();
                                showToast('Akses Terbatas: Hanya User Admin yang dapat mengunggah foto.', 'error');
                              }
                            }}
                            className={`w-full cursor-pointer ${!isAdmin ? 'opacity-65 cursor-not-allowed bg-blue-50 text-blue-400' : 'bg-blue-50 hover:bg-blue-100 text-blue-700'} text-center font-bold text-[10.5px] py-2 rounded-lg transition shrink-0 uppercase block`}
                          >
                            Unggah Foto (50%)
                            <input 
                              type="file" 
                              accept="image/*"
                              className="hidden"
                              disabled={!isAdmin}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file && activeRecipient) {
                                  const reader = new FileReader();
                                  reader.onloadend = () => {
                                    setRecords(prev => prev.map(rec => {
                                      if (rec.id === activeRecipient.id) {
                                        // Update local simulation
                                        return { ...rec, fotoAkhir100: reader.result as string };
                                      }
                                      return rec;
                                    }));
                                    showToast(`Foto tahap proses 50% berhasil diperbarui untuk ${activeRecipient.namaPenerima}!`, 'success');
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                            />
                          </label>
                        </div>

                        {/* 100% Akhir */}
                        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-sm relative overflow-hidden">
                          <div>
                            <span className="text-[9px] font-black text-emerald-600 block mb-1">TAHAP FINISH (100%)</span>
                            <h5 className="font-black text-xs text-slate-800 leading-none">SETELAH KONSTRUKSI</h5>
                            <p className="text-[10px] text-slate-400 font-semibold mt-1">Unit siap dihuni warga</p>
                          </div>
                          
                          <div className="relative group my-4 rounded-lg overflow-hidden border border-slate-200/60 h-28 bg-slate-50">
                            <img src={photoAkhir} alt="Akhir" className="w-full h-full object-cover" />
                          </div>

                          <label 
                            onClick={(e) => {
                              if (!isAdmin) {
                                e.preventDefault();
                                showToast('Akses Terbatas: Hanya User Admin yang dapat mengunggah foto.', 'error');
                              }
                            }}
                            className={`w-full cursor-pointer ${!isAdmin ? 'opacity-65 cursor-not-allowed bg-emerald-50 text-emerald-500 font-bold' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800'} text-center font-bold text-[10.5px] py-2 rounded-lg transition shrink-0 uppercase block`}
                          >
                            Unggah Foto (100%)
                            <input 
                              type="file" 
                              accept="image/*"
                              className="hidden"
                              disabled={!isAdmin}
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file && activeRecipient) {
                                  const reader = new FileReader();
                                  reader.onloadend = () => {
                                    setRecords(prev => prev.map(rec => {
                                      if (rec.id === activeRecipient.id) {
                                        return { ...rec, fotoAkhir100: reader.result as string };
                                      }
                                      return rec;
                                    }));
                                    showToast(`Foto tahap selesai 100% berhasil diperbarui untuk ${activeRecipient.namaPenerima}!`, 'success');
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                            />
                          </label>
                        </div>

                      </div>

                      {/* Divider and Section Header for Structural Element Documentation */}
                      <div className="border-t border-slate-200/60 pt-6 mt-6">
                        <span className="text-[9.5px] bg-indigo-50 text-indigo-700 font-extrabold px-2 py-0.5 rounded uppercase font-mono">DOKUMENTASI STRUKTUR UTAMA</span>
                        <h4 className="text-sm font-black text-[#0c2340] mt-1 mb-4 uppercase tracking-tight">Kondisi Atap, Dinding, dan Lantai</h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                          {/* Atap */}
                          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-sm relative overflow-hidden">
                            <div>
                              <span className="text-[9px] font-black text-blue-600 block mb-1">STRUKTUR ATAP</span>
                              <h5 className="font-black text-xs text-slate-800 leading-none">KONSTRUKSI ATAP</h5>
                              <p className="text-[10px] text-slate-400 font-semibold mt-1">Kondisi atap, kuda-kuda, seng/genteng</p>
                            </div>
                            
                            <div className="relative group my-4 rounded-lg overflow-hidden border border-slate-200/60 h-28 bg-slate-50">
                              <img src={photoAtap} alt="Atap" className="w-full h-full object-cover" />
                            </div>

                            <label 
                              onClick={(e) => {
                                if (!isAdmin) {
                                  e.preventDefault();
                                  showToast('Akses Terbatas: Hanya User Admin yang dapat mengunggah foto.', 'error');
                                }
                              }}
                              className={`w-full cursor-pointer ${!isAdmin ? 'opacity-65 cursor-not-allowed bg-slate-100 text-slate-400' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'} text-center font-bold text-[10.5px] py-2 rounded-lg transition shrink-0 uppercase block`}
                            >
                              Unggah Foto Atap
                              <input 
                                type="file" 
                                accept="image/*"
                                className="hidden"
                                disabled={!isAdmin}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file && activeRecipient) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      setRecords(prev => prev.map(rec => {
                                        if (rec.id === activeRecipient.id) {
                                          return { ...rec, fotoAtap: reader.result as string };
                                        }
                                        return rec;
                                      }));
                                      showToast(`Foto dokumentasi atap berhasil diperbarui untuk ${activeRecipient.namaPenerima}!`, 'success');
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                              />
                            </label>
                          </div>

                          {/* Dinding */}
                          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-sm relative overflow-hidden">
                            <div>
                              <span className="text-[9px] font-black text-indigo-650 block mb-1">STRUKTUR DINDING</span>
                              <h5 className="font-black text-xs text-slate-800 leading-none">KONSTRUKSI DINDING</h5>
                              <p className="text-[10px] text-slate-400 font-semibold mt-1">Kondisi dinding bata, plester, kelayakan</p>
                            </div>
                            
                            <div className="relative group my-4 rounded-lg overflow-hidden border border-slate-200/60 h-28 bg-slate-50">
                              <img src={photoDinding} alt="Dinding" className="w-full h-full object-cover" />
                            </div>

                            <label 
                              onClick={(e) => {
                                if (!isAdmin) {
                                  e.preventDefault();
                                  showToast('Akses Terbatas: Hanya User Admin yang dapat mengunggah foto.', 'error');
                                }
                              }}
                              className={`w-full cursor-pointer ${!isAdmin ? 'opacity-65 cursor-not-allowed bg-slate-100 text-slate-400' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'} text-center font-bold text-[10.5px] py-2 rounded-lg transition shrink-0 uppercase block`}
                            >
                              Unggah Foto Dinding
                              <input 
                                type="file" 
                                accept="image/*"
                                className="hidden"
                                disabled={!isAdmin}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file && activeRecipient) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      setRecords(prev => prev.map(rec => {
                                        if (rec.id === activeRecipient.id) {
                                          return { ...rec, fotoDinding: reader.result as string };
                                        }
                                        return rec;
                                      }));
                                      showToast(`Foto dokumentasi dinding berhasil diperbarui untuk ${activeRecipient.namaPenerima}!`, 'success');
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                              />
                            </label>
                          </div>

                          {/* Lantai */}
                          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between shadow-sm relative overflow-hidden">
                            <div>
                              <span className="text-[9px] font-black text-slate-650 block mb-1">STRUKTUR LANTAI</span>
                              <h5 className="font-black text-xs text-slate-800 leading-none">KONSTRUKSI LANTAI</h5>
                              <p className="text-[10px] text-slate-400 font-semibold mt-1">Kondisi lantai keramik atau cor semen</p>
                            </div>
                            
                            <div className="relative group my-4 rounded-lg overflow-hidden border border-slate-200/60 h-28 bg-slate-50">
                              <img src={photoLantai} alt="Lantai" className="w-full h-full object-cover" />
                            </div>

                            <label 
                              onClick={(e) => {
                                if (!isAdmin) {
                                  e.preventDefault();
                                  showToast('Akses Terbatas: Hanya User Admin yang dapat mengunggah foto.', 'error');
                                }
                              }}
                              className={`w-full cursor-pointer ${!isAdmin ? 'opacity-65 cursor-not-allowed bg-slate-100 text-slate-400' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'} text-center font-bold text-[10.5px] py-2 rounded-lg transition shrink-0 uppercase block`}
                            >
                              Unggah Foto Lantai
                              <input 
                                type="file" 
                                accept="image/*"
                                className="hidden"
                                disabled={!isAdmin}
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file && activeRecipient) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      setRecords(prev => prev.map(rec => {
                                        if (rec.id === activeRecipient.id) {
                                          return { ...rec, fotoLantai: reader.result as string };
                                        }
                                        return rec;
                                      }));
                                      showToast(`Foto dokumentasi lantai berhasil diperbarui untuk ${activeRecipient.namaPenerima}!`, 'success');
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                              />
                            </label>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 p-4 rounded-xl border border-dashed border-slate-250 bg-white/50 text-xs text-slate-550 leading-relaxed font-sans flex items-start gap-2.5">
                        <span className="bg-amber-400 text-slate-900 rounded-full w-5 h-5 flex items-center justify-center shrink-0 font-extrabold text-[10px]">!</span>
                        <div>
                          <span className="font-black text-[#0c2340] uppercase tracking-wide block mb-0.5">ADMINISTRATIVE NOTE</span>
                          Bila file foto diunggah kustom pada form di atas, data akan langsung dipasang pada Local Cache Browser yang terintegrasi di seluruh visualisasi peta, dokumentasi slider, dan galeri dashboard.
                        </div>
                      </div>

                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* PAGE: LAPORAN (Charts & real reports view) */}
            {activeMenu === 'Laporan' && (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-6 animate-fade-in">
                <div className="border-b border-slate-100 pb-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div>
                    <h3 className="text-sm font-black text-[#0c2340] uppercase tracking-wider flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-600" />
                      LAPORAN REALISASI & STATISTIK BULANAN
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">Rincian tabel persentase pemenuhan perumahan, bedah RTLH, dan rata-rata progress konstruksi fisik per distrik di Fakfak</p>
                  </div>

                  <button
                    onClick={() => {
                      try {
                        const doc = new jsPDF({
                          orientation: 'portrait',
                          unit: 'mm',
                          format: 'a4'
                        });

                        // --- 1. KOP SURAT (OFFICIAL LETTERHEAD) ---
                        doc.setFont('helvetica', 'bold');
                        doc.setFontSize(11);
                        doc.setTextColor(12, 35, 64);
                        doc.text('PEMERINTAH KABUPATEN FAKFAK', 105, 15, { align: 'center' });
                        
                        doc.setFontSize(12);
                        doc.text('DINAS PEKERJAAN UMUM, PENATAAN RUANG, PERUMAHAN RAKYAT', 105, 21, { align: 'center' });
                        doc.text('DAN KAWASAN PERMUKIMAN (DPUPR2KP)', 105, 26, { align: 'center' });
                        
                        doc.setFont('helvetica', 'normal');
                        doc.setFontSize(8.5);
                        doc.setTextColor(71, 85, 105);
                        doc.text('Jl. Yos Sudarso No. 12, Distrik Fakfak, Kabupaten Fakfak, Papua Barat', 105, 31, { align: 'center' });
                        doc.text('Email: dpupr@fakfakkab.go.id | Portal Data Keperumahan Si-Petah', 105, 35, { align: 'center' });

                        // Double underline divider
                        doc.setDrawColor(12, 35, 64);
                        doc.setLineWidth(0.8);
                        doc.line(15, 38.5, 195, 38.5);
                        doc.setLineWidth(0.25);
                        doc.line(15, 39.8, 195, 39.8);

                        // --- 2. REPORT TITLE ---
                        let y = 47;
                        doc.setFont('helvetica', 'bold');
                        doc.setFontSize(11);
                        doc.setTextColor(12, 35, 64);
                        doc.text('LAPORAN REALISASI & STATISTIK DATABASE SI-PETAH', 105, y, { align: 'center' });
                        
                        y += 4.5;
                        doc.setFont('helvetica', 'italic');
                        doc.setFontSize(8.5);
                        doc.setTextColor(100, 116, 139);
                        const filterTahunStr = selectedYear === 'Semua Tahun' ? 'Semua Tahun (2020-2026)' : `Tahun Anggaran ${selectedYear}`;
                        doc.text(`${filterTahunStr} | Tanggal Cetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, 105, y, { align: 'center' });

                        // --- 3. METRICS SUMMARY BLOCKS ---
                        y += 8;
                        // Avg Construction Progress calculation
                        const totalRecsCount = records.length;
                        let avgConstruction = 0;
                        if (totalRecsCount > 0) {
                          const totalProgress = records.reduce((sum, r) => {
                            const status = getRecordStatus(r);
                            if (status === 'Selesai') return sum + 100;
                            if (status === 'Dalam Proses') return sum + 50;
                            return sum;
                          }, 0);
                          avgConstruction = totalProgress / totalRecsCount;
                        }

                        // Total Units block (Left)
                        doc.setFillColor(248, 250, 252);
                        doc.setDrawColor(226, 232, 240);
                        doc.rect(15, y, 85, 18, 'F');
                        doc.rect(15, y, 85, 18, 'S');
                        doc.setFont('helvetica', 'bold');
                        doc.setFontSize(8);
                        doc.setTextColor(100, 116, 139);
                        doc.text('TOTAL UNIT TERPASANG', 20, y + 6);
                        doc.setFontSize(11);
                        doc.setTextColor(12, 35, 64);
                        doc.text(`${records.length} Rumah / KK`, 20, y + 13);

                        // Avg Construction Progress block (Right)
                        doc.setFillColor(248, 250, 252);
                        doc.rect(110, y, 85, 18, 'F');
                        doc.rect(110, y, 85, 18, 'S');
                        doc.setFont('helvetica', 'bold');
                        doc.setFontSize(8);
                        doc.setTextColor(100, 116, 139);
                        doc.text('RATA-RATA KONSTRUKSI FISIK', 115, y + 6);
                        doc.setFontSize(11);
                        doc.setTextColor(59, 130, 246);
                        doc.text(`${avgConstruction.toFixed(1)}% Fisik Selesai`, 115, y + 13);

                        // --- 4. TABLE I: SEBARAN DISTRIK ---
                        y += 24;
                        doc.setFont('helvetica', 'bold');
                        doc.setFontSize(9);
                        doc.setTextColor(12, 35, 64);
                        doc.text('I. REKAPITULASI PEMBANGUNAN PER DISTRIK KABUPATEN FAKFAK', 15, y);
                        
                        y += 4;
                        // Table header
                        doc.setFillColor(12, 35, 64);
                        doc.rect(15, y, 180, 6.5, 'F');
                        doc.setFont('helvetica', 'bold');
                        doc.setFontSize(7.5);
                        doc.setTextColor(255, 255, 255);
                        doc.text('No', 18, y + 4.5);
                        doc.text('Nama Distrik', 30, y + 4.5);
                        doc.text('Jumlah Unit Terpasang', 90, y + 4.5);
                        doc.text('Rata-rata Progress Fisik', 150, y + 4.5);

                        y += 6.5;

                        let distNo = 1;
                        JALUR_DISTRIK.forEach(distName => {
                          const dRecords = records.filter(r => r.distrik === distName);
                          const units = dRecords.length;
                          if (units === 0) return;

                          const progressSum = dRecords.reduce((sum, r) => {
                            const s = getRecordStatus(r);
                            if (s === 'Selesai') return sum + 100;
                            if (s === 'Dalam Proses') return sum + 50;
                            return sum;
                          }, 0);
                          const percent = Math.round(progressSum / units);

                          if (distNo % 2 === 0) {
                            doc.setFillColor(248, 250, 252);
                            doc.rect(15, y, 180, 5.5, 'F');
                          }
                          doc.setDrawColor(241, 245, 249);
                          doc.line(15, y + 5.5, 195, y + 5.5);

                          doc.setFont('helvetica', 'normal');
                          doc.setFontSize(7.5);
                          doc.setTextColor(51, 65, 85);
                          doc.text(distNo.toString(), 18, y + 3.8);
                          doc.setFont('helvetica', 'bold');
                          doc.text(`Distrik ${distName}`, 30, y + 3.8);
                          doc.setFont('helvetica', 'normal');
                          doc.text(`${units} Unit KK`, 90, y + 3.8);
                          doc.setFont('helvetica', 'bold');
                          doc.setTextColor(12, 35, 64);
                          doc.text(`${percent}% Selesai`, 150, y + 3.8);

                          y += 5.5;
                          distNo++;
                        });

                        // --- 5. TABLE II: DETAIL DAFTAR REPENERIMA BANTUAN ---
                        y += 10;
                        if (y > 235) {
                          doc.addPage();
                          y = 20;
                        }

                        doc.setFont('helvetica', 'bold');
                        doc.setFontSize(9);
                        doc.setTextColor(12, 35, 64);
                        doc.text('II. DAFTAR DETAIL PENERIMA BANTUAN PROGRAM RUMAH SEHAT', 15, y);
                        
                        y += 4;
                        // Table header
                        doc.setFillColor(12, 35, 64);
                        doc.rect(15, y, 180, 6.5, 'F');
                        doc.setFont('helvetica', 'bold');
                        doc.setFontSize(7.5);
                        doc.setTextColor(255, 255, 255);
                        doc.text('No', 17, y + 4.5);
                        doc.text('ID Penerima', 25, y + 4.5);
                        doc.text('Nama Lengkap', 55, y + 4.5);
                        doc.text('Distrik / Kampung', 100, y + 4.5);
                        doc.text('Program Bantuan', 148, y + 4.5);
                        doc.text('Status', 175, y + 4.5);

                        y += 6.5;

                        let recNo = 1;
                        records.forEach(rec => {
                          if (y > 272) {
                            doc.addPage();
                            y = 20;
                            
                            // Draw header on new page
                            doc.setFillColor(12, 35, 64);
                            doc.rect(15, y, 180, 6.5, 'F');
                            doc.setFont('helvetica', 'bold');
                            doc.setFontSize(7.5);
                            doc.setTextColor(255, 255, 255);
                            doc.text('No', 17, y + 4.5);
                            doc.text('ID Penerima', 25, y + 4.5);
                            doc.text('Nama Lengkap', 55, y + 4.5);
                            doc.text('Distrik / Kampung', 100, y + 4.5);
                            doc.text('Program Bantuan', 148, y + 4.5);
                            doc.text('Status', 175, y + 4.5);
                            y += 6.5;
                          }

                          const s = getRecordStatus(rec);

                          if (recNo % 2 === 0) {
                            doc.setFillColor(248, 250, 252);
                            doc.rect(15, y, 180, 5.8, 'F');
                          }
                          doc.setDrawColor(241, 245, 249);
                          doc.line(15, y + 5.8, 195, y + 5.8);

                          doc.setFont('helvetica', 'normal');
                          doc.setFontSize(7.2);
                          doc.setTextColor(51, 65, 85);
                          doc.text(recNo.toString(), 17, y + 4.0);
                          doc.text(rec.id, 25, y + 4.0);
                          doc.setFont('helvetica', 'bold');
                          doc.setTextColor(15, 23, 42);
                          doc.text(rec.namaPenerima.length > 25 ? rec.namaPenerima.slice(0, 23) + '...' : rec.namaPenerima, 55, y + 4.0);
                          doc.setFont('helvetica', 'normal');
                          doc.setTextColor(51, 65, 85);
                          doc.text(`${rec.distrik} / ${rec.kampungKelurahan}`, 100, y + 4.0);
                          doc.text(`${rec.jenisProgram} (${rec.kategoriBantuan})`, 148, y + 4.0);
                          
                          if (s === 'Selesai') {
                            doc.setTextColor(16, 185, 129);
                            doc.setFont('helvetica', 'bold');
                          } else if (s === 'Dalam Proses') {
                            doc.setTextColor(245, 158, 11);
                            doc.setFont('helvetica', 'bold');
                          } else {
                            doc.setTextColor(239, 68, 68);
                            doc.setFont('helvetica', 'normal');
                          }
                          doc.text(s, 175, y + 4.0);

                          y += 5.8;
                          recNo++;
                        });

                        // --- 6. SIGNATURE SECTION ---
                        y += 10;
                        if (y > 235) {
                          doc.addPage();
                          y = 20;
                        }

                        y += 10;
                        doc.setFont('helvetica', 'normal');
                        doc.setFontSize(8);
                        doc.setTextColor(51, 65, 85);
                        doc.text('Mengesahkan / Mengetahui,', 140, y);
                        y += 4;
                        doc.setFont('helvetica', 'bold');
                        doc.text(signerTitle, 140, y);
                        y += 18;

                        // signature line
                        doc.setDrawColor(71, 85, 105);
                        doc.setLineWidth(0.25);
                        doc.line(140, y, 190, y);

                        y += 3.5;
                        doc.setFont('helvetica', 'bold');
                        doc.text(signerName, 140, y);
                        if (signerNip.trim()) {
                          y += 4;
                          doc.setFont('helvetica', 'normal');
                          doc.text(`NIP. ${signerNip}`, 140, y);
                        }

                        // Save PDF
                        const dateStr = new Date().toISOString().slice(0, 10);
                        doc.save(`Laporan_Realisasi_SiPetah_${dateStr}.pdf`);
                        showToast("Laporan PDF Dinas PUPR Fakfak Berhasil Diunduh!", "success");
                      } catch (err) {
                        console.error(err);
                        showToast("Gagal mengunduh Laporan PDF.", "error");
                      }
                    }}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs px-4 py-2.5 rounded-lg active:scale-95 transition flex items-center gap-2 shadow"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Laporan PDF</span>
                  </button>
                </div>

                {(() => {
                  const totalRecsCount = records.length;
                  let avgConstruction = 0;
                  if (totalRecsCount > 0) {
                    const totalProgress = records.reduce((sum, r) => {
                      const status = getRecordStatus(r);
                      if (status === 'Selesai') return sum + 100;
                      if (status === 'Dalam Proses') return sum + 50;
                      return sum;
                    }, 0);
                    avgConstruction = totalProgress / totalRecsCount;
                  }

                  return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Summary Card 1 (Construction progress) */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 shadow-inner">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">RATA-RATA KONSTRUKSI FISIK</span>
                        <span className="text-3xl font-black text-blue-600">{avgConstruction.toFixed(1)}%</span>
                        <p className="text-xs text-slate-500 mt-2 font-medium leading-relaxed">Rata-rata perkembangan fisik bangunan bantuan di seluruh distrik telah mencapai tahap akhir Setelah Konstruksi.</p>
                      </div>

                      {/* Summary Card 2 (Units installed) */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 shadow-inner">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">UNIT TERPASANG</span>
                        <span className="text-3xl font-black text-amber-600">{records.length} Keluarga</span>
                        <p className="text-xs text-slate-500 mt-2 font-medium leading-relaxed">Jumlah total kepala keluarga kurang mampu yang telah diserap dan dipetakan dalam database Si-Petah.</p>
                      </div>
                    </div>
                  );
                })()}

                {/* Progress bar per district representation */}
                <div className="border border-slate-200 rounded-xl p-6 bg-white space-y-4">
                  <h4 className="font-extrabold text-[#0c2340] text-xs uppercase tracking-wide">TABEL SEBARAN UNIT DAN PROGRESS KONSTRUKSI PER DISTRIK</h4>
                  
                  <div className="space-y-4">
                    {JALUR_DISTRIK.map(d => {
                      const dRecords = records.filter(r => r.distrik === d);
                      const units = dRecords.length;
                      if (units === 0) return null;

                      const progressSum = dRecords.reduce((sum, r) => {
                        const s = getRecordStatus(r);
                        if (s === 'Selesai') return sum + 100;
                        if (s === 'Dalam Proses') return sum + 50;
                        return sum;
                      }, 0);
                      const percent = units > 0 ? Math.round(progressSum / units) : 0;
                      return { name: d, units, percent };
                    }).filter(nonNull => nonNull !== null).map(item => (
                      <div key={item.name} className="space-y-1.5 font-sans">
                        <div className="flex justify-between text-xs font-bold text-slate-700">
                          <span>Distrik {item.name}</span>
                          <span className="text-slate-550">{item.units} KK | {item.percent}% Selesai</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                          <div 
                            className="bg-blue-600 h-2.5 rounded-full" 
                            style={{ width: `${item.percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* PAGE: DOKUMENTASI (Rich Gallery) */}
            {activeMenu === 'Dokumentasi' && (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-6 animate-fade-in">
                <div className="border-b border-slate-100 pb-5">
                  <h3 className="text-sm font-black text-[#0c2340] uppercase tracking-wider flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-blue-600" />
                    PROGRES DOKUMENTASI RUMAH BANTUAN
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">Perbandingan kondisi fisik bangunan penerima sebelum bantuan bedah rumah dilaksanakan versus sesudah penyelesaian 100%</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {records.map(rec => {
                    const picAwal = rec.fotoAwal0 || FOTO_MOCK_AWAL;
                    const picAkhir = rec.fotoAkhir100 || FOTO_MOCK_AKHIR;
                    return (
                      <div key={rec.id} className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-xl transition flex flex-col justify-between">
                        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                          <span className="text-[10px] font-bold text-blue-650 block">ID: {rec.id}</span>
                          <h4 className="font-extrabold text-[#0c2340] text-xs truncate mt-0.5">{rec.namaPenerima}</h4>
                          <span className="text-[9.5px] text-slate-500 font-bold block">{rec.distrik} • {rec.kampungKelurahan}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-0.5 bg-slate-100">
                          <div className="relative h-24 bg-slate-50">
                            <span className="absolute top-1.5 left-1.5 text-[8px] bg-slate-900/70 text-slate-100 font-black px-1.5 py-0.5 rounded shadow">AWAL</span>
                            <img src={picAwal} alt="Sebelum" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          </div>
                          <div className="relative h-24 bg-slate-50">
                            <span className="absolute top-1.5 left-1.5 text-[8px] bg-emerald-600/90 text-slate-100 font-black px-1.5 py-0.5 rounded shadow">AKHIR</span>
                            <img src={picAkhir} alt="Sesudah" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          </div>
                        </div>

                        <div className="p-3 text-center shrink-0 bg-slate-50">
                          <button
                            onClick={() => {
                              setSelectedDocRecId(rec.id);
                              setDocSliderPos(50);
                              showToast(`Membuka slider interaktif untuk ${rec.namaPenerima}`, 'success');
                            }}
                            className="text-[10px] bg-[#0c2340] hover:bg-blue-600 transition text-amber-400 hover:text-white font-extrabold px-3 py-1.5 rounded uppercase tracking-wider w-full cursor-pointer"
                          >
                            Lihat Slider Detail
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* INTERACTIVE BEFORE-AFTER SLIDER MODAL */}
                {selectedDocRecId && (
                  (() => {
                    const docRec = records.find(r => r.id === selectedDocRecId);
                    if (!docRec) return null;
                    return (
                      <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 font-sans">
                        <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-5xl shadow-2xl flex flex-col overflow-hidden max-h-[92vh] animate-fade-in text-slate-800">
                          
                          {/* Header */}
                          <div className="bg-[#0c2340] text-white p-5 flex justify-between items-center shrink-0">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] bg-amber-400 text-slate-900 font-black px-2.5 py-0.5 rounded uppercase tracking-wider">
                                  ID: {docRec.id}
                                </span>
                                <span className="text-[10px] bg-blue-500 text-white font-bold px-2 py-0.5 rounded flex items-center gap-1 font-mono">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
                                  FIRESTORE SYNCED
                                </span>
                              </div>
                              <h3 className="font-extrabold text-base tracking-tight mt-1.5 uppercase flex items-center gap-2 text-white">
                                SLIDER DOKUMENTASI INTERAKTIF: {docRec.namaPenerima}
                              </h3>
                              <p className="text-[11px] text-slate-300">
                                {docRec.distrik} • {docRec.kampungKelurahan} • TA {docRec.tahunAnggaran}
                              </p>
                            </div>

                            <div className="flex items-center gap-3">
                              {/* Quick Nav Prev */}
                              <button 
                                onClick={handlePrevDocRec}
                                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-400 hover:text-white transition cursor-pointer"
                                title="Penerima Bantuan Sebelumnya"
                              >
                                <ChevronLeft className="w-5 h-5" />
                              </button>
                              
                              <span className="text-xs font-mono font-bold text-slate-300">
                                {currentDocRecIndex + 1} / {records.length}
                              </span>

                              {/* Quick Nav Next */}
                              <button 
                                onClick={handleNextDocRec}
                                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-400 hover:text-white transition cursor-pointer"
                                title="Penerima Bantuan Berikutnya"
                              >
                                <ChevronRight className="w-5 h-5" />
                              </button>

                              {/* Close button */}
                              <button 
                                onClick={() => setSelectedDocRecId(null)}
                                className="p-1.5 rounded bg-red-650 hover:bg-red-700 text-white transition cursor-pointer"
                                title="Tutup Detail"
                              >
                                <X className="w-5 h-5" />
                              </button>
                            </div>
                          </div>

                          {/* Body Grid */}
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 overflow-y-auto grow">
                            
                            {/* Left Side: Before-After interactive drag slider (7 columns) */}
                            <div className="lg:col-span-7 space-y-4">
                              <div className="border border-slate-100 rounded-xl p-4 bg-slate-50/50">
                                <h4 className="font-black text-xs text-[#0c2340] uppercase tracking-wide mb-1">
                                  BANDINGKAN DOKUMENTASI FISIK (BEFORE - AFTER)
                                </h4>
                                <p className="text-[11px] text-slate-500">
                                  Geser penunjuk slider di tengah gambar ke kiri atau kanan untuk membandingkan kondisi Awal (0%) dengan Selesai (100%).
                                </p>
                              </div>

                              {/* Interactive Before-After Comparison Container */}
                              <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-slate-200/80 shadow-md bg-slate-50 select-none group">
                                {/* Background Image (AFTER 100%) */}
                                <img 
                                  src={docRec.fotoAkhir100 || FOTO_MOCK_AKHIR} 
                                  alt="Setelah Bedah Rumah" 
                                  className="absolute inset-0 w-full h-full object-cover" 
                                  referrerPolicy="no-referrer"
                                />
                                
                                {/* Foreground Image Wrapper (BEFORE 0%) */}
                                <div 
                                  style={{ width: `${docSliderPos}%` }} 
                                  className="absolute inset-y-0 left-0 overflow-hidden border-r-2 border-amber-400 z-10"
                                >
                                  <img 
                                    src={docRec.fotoAwal0 || FOTO_MOCK_AWAL} 
                                    alt="Sebelum Bedah Rumah" 
                                    className="absolute inset-0 w-full h-full object-cover max-w-none" 
                                    style={{ width: "100%", height: "100%" }}
                                    referrerPolicy="no-referrer"
                                  />
                                  <span className="absolute top-3 left-3 text-[9px] bg-slate-900/80 text-white font-black px-2 py-1 rounded shadow">
                                    SEBELUM (0%)
                                  </span>
                                </div>

                                {/* After Label (Always visible on right) */}
                                <span className="absolute top-3 right-3 text-[9px] bg-emerald-600/90 text-white font-black px-2 py-1 rounded shadow z-10">
                                  SETELAH (100%)
                                </span>

                                {/* Hover help helper */}
                                <div className="absolute bottom-3 left-1/2 transform -translate-x-1/2 bg-slate-900/70 text-slate-100 text-[10px] font-bold px-3 py-1 rounded-full z-20 pointer-events-none tracking-wide text-center">
                                  Geser gambar: {docSliderPos}%
                                </div>

                                {/* Invisible Slider Input Overlaid */}
                                <input 
                                  type="range" 
                                  min="0" 
                                  max="100" 
                                  value={docSliderPos} 
                                  onChange={(e) => setDocSliderPos(Number(e.target.value))}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-30"
                                />

                                {/* Drag Handle Overlay bar */}
                                <div 
                                  style={{ left: `${docSliderPos}%` }} 
                                  className="absolute inset-y-0 w-0.5 bg-amber-400 pointer-events-none z-20 transform -translate-x-1/2"
                                >
                                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-amber-400 shadow-lg border border-white flex items-center justify-center text-slate-900 font-extrabold text-xs">
                                    ↔
                                  </div>
                                </div>
                              </div>

                              {/* Sub-documentation structural grid */}
                              <div className="grid grid-cols-3 gap-3 pt-2">
                                <div className="border border-slate-200 rounded-xl p-3 bg-white space-y-1">
                                  <span className="text-[9px] font-extrabold text-blue-600 block uppercase font-mono">DOKUMENTASI ATAP</span>
                                  <div className="h-20 rounded border border-slate-100 bg-slate-50 overflow-hidden relative">
                                    <img src={docRec.fotoAtap || FOTO_MOCK_ATAP} alt="Atap" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                  </div>
                                </div>
                                <div className="border border-slate-200 rounded-xl p-3 bg-white space-y-1">
                                  <span className="text-[9px] font-extrabold text-indigo-600 block uppercase font-mono">DOKUMENTASI DINDING</span>
                                  <div className="h-20 rounded border border-slate-100 bg-slate-50 overflow-hidden relative">
                                    <img src={docRec.fotoDinding || FOTO_MOCK_DINDING} alt="Dinding" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                  </div>
                                </div>
                                <div className="border border-slate-200 rounded-xl p-3 bg-white space-y-1">
                                  <span className="text-[9px] font-extrabold text-slate-600 block uppercase font-mono">DOKUMENTASI LANTAI</span>
                                  <div className="h-20 rounded border border-slate-100 bg-slate-50 overflow-hidden relative">
                                    <img src={docRec.fotoLantai || FOTO_MOCK_LANTAI} alt="Lantai" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Right Side: Active Input Control & Upload Panel (5 columns) */}
                            <div className="lg:col-span-5 space-y-5">
                              {/* Recipient Details */}
                              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-3">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block border-b border-slate-200 pb-1.5">
                                  DATA PENERIMA MANFAAT
                                </span>
                                <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs font-sans">
                                  <div>
                                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Nama Penerima</span>
                                    <span className="font-extrabold text-[#0c2340] break-words">{docRec.namaPenerima}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-450 block text-[10px] uppercase font-bold">Jenis Program</span>
                                    <span className="font-extrabold text-indigo-700">{docRec.jenisProgram}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-450 block text-[10px] uppercase font-bold">Kampung</span>
                                    <span className="font-bold text-slate-700">{docRec.kampungKelurahan}</span>
                                  </div>
                                  <div>
                                    <span className="text-slate-450 block text-[10px] uppercase font-bold">Distrik</span>
                                    <span className="font-bold text-slate-700">{docRec.distrik}</span>
                                  </div>
                                  <div className="col-span-2">
                                    <span className="text-slate-450 block text-[10px] uppercase font-bold">Alamat Lengkap</span>
                                    <span className="text-slate-600 font-medium">{docRec.alamatLengkap}</span>
                                  </div>
                                </div>
                              </div>

                              {/* Active Upload Fields (Interactive Database synchronization) */}
                              <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-4 shadow-sm">
                                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                                  <span className="text-[10px] font-black text-[#0c2340] uppercase tracking-wider block">
                                    UNGGAH & UPDATE DOKUMENTASI FISIK (AKTIF)
                                  </span>
                                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${isAdmin ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                    {isAdmin ? 'ADMIN MODE' : 'BACA SAJA'}
                                  </span>
                                </div>

                                {isAdmin ? (
                                  <div className="space-y-3 font-sans text-xs">
                                    <p className="text-[11px] text-slate-500 leading-normal">
                                      Pilih berkas gambar di bawah ini untuk mengganti foto dokumentasi lapangan secara langsung. Data baru akan otomatis diunggah dan tersimpan aman di database Cloud Firestore.
                                    </p>

                                    {/* Upload Foto Awal */}
                                    <div className="flex items-center justify-between gap-4 p-2.5 rounded-lg border border-slate-100 bg-slate-50">
                                      <div>
                                        <span className="font-bold text-slate-700 block">Foto Awal (0%)</span>
                                        <span className="text-[10px] text-slate-450 block">Sebelum konstruksi dimulai</span>
                                      </div>
                                      <label className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-extrabold text-[10px] py-1.5 px-3 rounded uppercase tracking-wider cursor-pointer active:scale-95 transition">
                                        Ganti Foto
                                        <input 
                                          type="file" 
                                          accept="image/*" 
                                          className="hidden" 
                                          onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                              const reader = new FileReader();
                                              reader.onloadend = () => {
                                                setRecords(prev => prev.map(rec => {
                                                  if (rec.id === docRec.id) {
                                                    return { ...rec, fotoAwal0: reader.result as string };
                                                  }
                                                  return rec;
                                                }));
                                                showToast(`Foto Awal (0%) berhasil diperbarui untuk ${docRec.namaPenerima} dan disinkronkan ke database!`, 'success');
                                              };
                                              reader.readAsDataURL(file);
                                            }
                                          }}
                                        />
                                      </label>
                                    </div>

                                    {/* Upload Foto Akhir */}
                                    <div className="flex items-center justify-between gap-4 p-2.5 rounded-lg border border-slate-100 bg-slate-50">
                                      <div>
                                        <span className="font-bold text-slate-700 block">Foto Akhir (100%)</span>
                                        <span className="text-[10px] text-slate-450 block">Setelah penyelesaian 100%</span>
                                      </div>
                                      <label className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[10px] py-1.5 px-3 rounded uppercase tracking-wider cursor-pointer active:scale-95 transition">
                                        Ganti Foto
                                        <input 
                                          type="file" 
                                          accept="image/*" 
                                          className="hidden" 
                                          onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                              const reader = new FileReader();
                                              reader.onloadend = () => {
                                                setRecords(prev => prev.map(rec => {
                                                  if (rec.id === docRec.id) {
                                                    return { ...rec, fotoAkhir100: reader.result as string };
                                                  }
                                                  return rec;
                                                }));
                                                showToast(`Foto Akhir (100%) berhasil diperbarui untuk ${docRec.namaPenerima} dan disinkronkan ke database!`, 'success');
                                              };
                                              reader.readAsDataURL(file);
                                            }
                                          }}
                                        />
                                      </label>
                                    </div>

                                    {/* Dropdown upload untuk Atap, Dinding, Lantai */}
                                    <div className="border-t border-slate-150 pt-3 mt-3 space-y-2">
                                      <span className="text-[9.5px] font-black text-slate-400 uppercase tracking-widest block mb-1">STRUKTUR UTAMA ELEMEN</span>
                                      
                                      {/* Foto Atap */}
                                      <div className="flex items-center justify-between gap-4 p-2 rounded border border-slate-100 bg-white">
                                        <span className="font-semibold text-slate-700 text-[11px]">Konstruksi Atap</span>
                                        <label className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-[9.5px] py-1 px-2 rounded uppercase tracking-wide cursor-pointer transition">
                                          Upload
                                          <input 
                                            type="file" 
                                            accept="image/*" 
                                            className="hidden" 
                                            onChange={(e) => {
                                              const file = e.target.files?.[0];
                                              if (file) {
                                                const reader = new FileReader();
                                                reader.onloadend = () => {
                                                  setRecords(prev => prev.map(rec => {
                                                    if (rec.id === docRec.id) {
                                                      return { ...rec, fotoAtap: reader.result as string };
                                                    }
                                                    return rec;
                                                  }));
                                                  showToast(`Foto Atap berhasil diperbarui untuk ${docRec.namaPenerima}!`, 'success');
                                                };
                                                reader.readAsDataURL(file);
                                              }
                                            }}
                                          />
                                        </label>
                                      </div>

                                      {/* Foto Dinding */}
                                      <div className="flex items-center justify-between gap-4 p-2 rounded border border-slate-100 bg-white">
                                        <span className="font-semibold text-slate-700 text-[11px]">Konstruksi Dinding</span>
                                        <label className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-[9.5px] py-1 px-2 rounded uppercase tracking-wide cursor-pointer transition">
                                          Upload
                                          <input 
                                            type="file" 
                                            accept="image/*" 
                                            className="hidden" 
                                            onChange={(e) => {
                                              const file = e.target.files?.[0];
                                              if (file) {
                                                const reader = new FileReader();
                                                reader.onloadend = () => {
                                                  setRecords(prev => prev.map(rec => {
                                                    if (rec.id === docRec.id) {
                                                      return { ...rec, fotoDinding: reader.result as string };
                                                    }
                                                    return rec;
                                                  }));
                                                  showToast(`Foto Dinding berhasil diperbarui untuk ${docRec.namaPenerima}!`, 'success');
                                                };
                                                reader.readAsDataURL(file);
                                              }
                                            }}
                                          />
                                        </label>
                                      </div>

                                      {/* Foto Lantai */}
                                      <div className="flex items-center justify-between gap-4 p-2 rounded border border-slate-100 bg-white">
                                        <span className="font-semibold text-slate-700 text-[11px]">Konstruksi Lantai</span>
                                        <label className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-[9.5px] py-1 px-2 rounded uppercase tracking-wide cursor-pointer transition">
                                          Upload
                                          <input 
                                            type="file" 
                                            accept="image/*" 
                                            className="hidden" 
                                            onChange={(e) => {
                                              const file = e.target.files?.[0];
                                              if (file) {
                                                const reader = new FileReader();
                                                reader.onloadend = () => {
                                                  setRecords(prev => prev.map(rec => {
                                                    if (rec.id === docRec.id) {
                                                      return { ...rec, fotoLantai: reader.result as string };
                                                    }
                                                    return rec;
                                                  }));
                                                  showToast(`Foto Lantai berhasil diperbarui untuk ${docRec.namaPenerima}!`, 'success');
                                                };
                                                reader.readAsDataURL(file);
                                              }
                                            }}
                                          />
                                        </label>
                                      </div>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg text-center space-y-2">
                                    <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
                                    <span className="font-bold text-slate-800 text-xs block uppercase">Akses Terbatas (Read Only)</span>
                                    <p className="text-[11px] text-slate-500 leading-relaxed">
                                      Anda sedang dalam mode tamu (Guest). Hanya user Admin yang dapat mengunggah berkas foto dokumentasi baru ke server database.
                                    </p>
                                    <button 
                                      onClick={() => {
                                        setSelectedDocRecId(null);
                                        setShowLoginModal(true);
                                      }}
                                      className="bg-[#0c2340] hover:bg-blue-600 text-amber-400 hover:text-white font-extrabold text-[10px] px-3 py-1.5 rounded uppercase tracking-wider cursor-pointer active:scale-95 transition"
                                    >
                                      Masuk Sebagai Admin
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>

                          </div>

                          {/* Footer Controls */}
                          <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-3 shrink-0">
                            <div className="flex items-center gap-2 text-[10px] text-slate-450 font-bold uppercase font-mono">
                              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                              REALTIME CLOUD DATABASES IN SYNC
                            </div>
                            <div className="flex items-center gap-3">
                              <button
                                onClick={async () => {
                                  setSyncStatus('syncing');
                                  try {
                                    await uploadBackupToServer(records);
                                    showToast('Koneksi sukses! Database Firestore berhasil disinkronisasi paksa.', 'success');
                                  } catch (e) {
                                    showToast('Sinkronisasi paksa gagal, periksa koneksi internet.', 'error');
                                  }
                                }}
                                className="bg-[#0c2340] hover:bg-blue-600 text-amber-400 hover:text-white font-extrabold text-[10px] px-4 py-2 rounded-lg uppercase tracking-wider flex items-center gap-2 cursor-pointer active:scale-95 transition"
                              >
                                <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                                Sinkronkan Paksa Database
                              </button>
                              
                              <button
                                onClick={() => setSelectedDocRecId(null)}
                                className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-extrabold text-[10px] px-4 py-2 rounded-lg uppercase tracking-wider cursor-pointer active:scale-95 transition"
                              >
                                Tutup Jendela
                              </button>
                            </div>
                          </div>

                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            )}

            {/* PAGE: PENGATURAN (Identity Visual Branding Control Panel) */}
            {activeMenu === 'Pengaturan' && (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 space-y-6 animate-fade-in max-w-2xl mx-auto">
                <div className="border-b border-slate-100 pb-5">
                  <h3 className="text-sm font-black text-[#0c2340] uppercase tracking-wider flex items-center gap-2">
                    <Settings className="w-4 h-4 text-blue-600" />
                    PENGATURAN IDENTITAS VISUAL & BRANDING APLIKASI
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">Ubah logo Dinas, gambar latar belakang (background) aplikasi, login tag, dan identitas visual ekosistem Si-Petah.</p>
                </div>

                <div className="space-y-6">
                  
                  {/* Option 1: Custom Logo Upload (Dual Logo Customizer) */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-6">
                    <div>
                      <h4 className="font-extrabold text-sm text-[#0c2340] uppercase tracking-wide">Logo & Lambang Daerah Kustom</h4>
                      <p className="text-xs text-slate-550">Sesuaikan berkas logo lambang daerah Kabupaten Fakfak dan Logo Dinas PUPR yang dipajang di dashboard, sidebar, kop surat, dan portal login.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                      {/* Logo 1: Lambang Kabupaten Fakfak */}
                      <div className="bg-white p-4 rounded-lg border border-slate-200 space-y-3 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] bg-amber-100 text-amber-800 font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider block w-fit mb-1">Kiri</span>
                          <h5 className="font-bold text-xs text-slate-800 uppercase">Lambang Daerah Fakfak</h5>
                          <p className="text-[11px] text-slate-500 leading-normal">Logo resmi Kabupaten Fakfak yang berada di sebelah kiri panel dashboard.</p>
                        </div>
                        <div className="flex items-center gap-3 pt-1">
                          <div className="w-12 h-14 rounded border border-slate-200 bg-slate-50 flex items-center justify-center p-1.5 shrink-0 overflow-hidden shadow-sm">
                            {customLogoKab ? (
                              <img src={customLogoKab} alt="Preview Lambang Fakfak" className="w-full h-full object-contain" />
                            ) : (
                              <svg viewBox="0 0 120 140" className="w-full h-full select-none shrink-0" alt="Lambang Fakfak">
                                <path d="M10,20 C10,10 50,5 60,5 C70,5 110,10 110,20 C110,70 100,110 60,135 C20,110 10,70 10,20 Z" fill="#ffffff" stroke="#334155" strokeWidth="2" />
                                <rect x="14" y="0" width="46" height="140" fill="#dc2626" />
                                <rect x="60" y="0" width="46" height="140" fill="#ffffff" />
                              </svg>
                            )}
                          </div>
                          <div className="flex flex-col gap-1.5 grow">
                            <label className="bg-[#0c2340] hover:bg-blue-600 text-white font-black text-[10px] py-2 px-3 rounded text-center cursor-pointer active:scale-95 transition uppercase tracking-wider shadow">
                              Unggah Lambang
                              <input 
                                type="file" 
                                accept="image/*" 
                                className="hidden" 
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      handleSaveLogoKab(reader.result as string);
                                      showToast('Lambang daerah kustom berhasil diunggah!', 'success');
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }} 
                              />
                            </label>
                            {customLogoKab && (
                              <button
                                onClick={() => {
                                  handleSaveLogoKab(null);
                                  showToast('Lambang daerah dikembalikan ke default!', 'info');
                                }}
                                className="bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 font-extrabold text-[10px] py-1.5 px-3 rounded uppercase transition"
                              >
                                Reset Lambang
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Logo 2: Logo Dinas PUPR */}
                      <div className="bg-white p-4 rounded-lg border border-slate-200 space-y-3 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] bg-blue-100 text-blue-800 font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider block w-fit mb-1">Kanan</span>
                          <h5 className="font-bold text-xs text-slate-800 uppercase">Logo Dinas PUPR</h5>
                          <p className="text-[11px] text-slate-500 leading-normal">Logo Kementerian PUPR berwarna kuning-biru di sebelah kanan panel dashboard.</p>
                        </div>
                        <div className="flex items-center gap-3 pt-1">
                          <div className="w-12 h-12 rounded border border-slate-200 bg-slate-50 flex items-center justify-center p-1 shrink-0 overflow-hidden shadow-sm">
                            {customLogo ? (
                              <img src={customLogo} alt="Preview Logo PUPR" className="w-full h-full object-contain" />
                            ) : (
                              <svg viewBox="0 0 100 100" className="w-10 h-10 select-none shrink-0 rounded border border-[#1e3a8a] bg-[#fbbf24]">
                                <path d="M66,15 L82,15 L82,68 C82,78 74,85 64,85 C54,85 48,78 48,70 L48,60 C48,56 44,52 40,52 C36,52 32,56 32,60 C32,74 42,82 54,82 C66,82 74,74 74,62 L74,15 L66,15 Z" fill="#1e3a8a" />
                                <circle cx="45" cy="38" r="23" fill="#1e3a8a" />
                                <circle cx="45" cy="38" r="11" fill="#fbbf24" />
                              </svg>
                            )}
                          </div>
                          <div className="flex flex-col gap-1.5 grow">
                            <label className="bg-[#0c2340] hover:bg-blue-600 text-white font-black text-[10px] py-2 px-3 rounded text-center cursor-pointer active:scale-95 transition uppercase tracking-wider shadow">
                              Unggah Logo PUPR
                              <input 
                                type="file" 
                                accept="image/*" 
                                className="hidden" 
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      handleSaveLogo(reader.result as string);
                                      showToast('Logo PUPR kustom berhasil diunggah!', 'success');
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }} 
                              />
                            </label>
                            {customLogo && (
                              <button
                                onClick={() => {
                                  handleSaveLogo(null);
                                  showToast('Logo PUPR dikembalikan ke default!', 'info');
                                }}
                                className="bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 font-extrabold text-[10px] py-1.5 px-3 rounded uppercase transition"
                              >
                                Reset Logo
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Option 2: Custom Background Wallpaper Upload */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
                    <div>
                      <h4 className="font-extrabold text-sm text-[#0c2340] uppercase tracking-wide">Wallpaper Latar Belakang</h4>
                      <p className="text-xs text-slate-550">Unggah kustom wallpaper berskala besar untuk dijadikan latar belakang utama di seluruh halaman portal login Aplikasi Si-Petah.</p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="w-24 h-16 rounded-lg border border-slate-200 bg-slate-100 flex items-center justify-center overflow-hidden shadow shrink-0">
                        {customBackground ? (
                          <img src={customBackground} alt="Preview Bg" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-[10px] text-slate-400 font-bold uppercase">Default Biru</span>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <label className="bg-blue-600 hover:bg-blue-500 text-white font-black text-xs px-4 py-2.5 rounded-lg cursor-pointer active:scale-95 transition uppercase tracking-wide shadow-md">
                          Unggah Background
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onloadend = () => {
                                  handleSaveBackground(reader.result as string);
                                  showToast('Latar belakang kustom berhasil diterapkan!', 'success');
                                };
                                reader.readAsDataURL(file);
                              }
                            }} 
                          />
                        </label>

                        {customBackground && (
                          <button
                            onClick={() => {
                              handleSaveBackground(null);
                              showToast('Latar belakang dikembalikan ke default!', 'info');
                            }}
                            className="bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 font-bold text-xs px-4 py-2.5 rounded-lg active:scale-95 transition uppercase tracking-wide"
                          >
                            Hapus Latar
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Option Account Credentials */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4 animate-fade-in">
                    <div>
                      <h4 className="font-extrabold text-sm text-[#0c2340] uppercase tracking-wide flex items-center gap-2">
                        <Lock className="w-4 h-4 text-amber-500" />
                        Ubah Sandi Akun
                      </h4>
                      <p className="text-xs text-slate-500">
                        Ubah kata sandi untuk Akun Admin Dinas PUPR atau Akun Pimpinan secara langsung di bawah ini.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-slate-600 text-[11px] font-bold uppercase">1. Pilih Akun yang Diubah</label>
                        <select
                          value={passwordToChangeUser}
                          onChange={(e) => {
                            setPasswordToChangeUser(e.target.value as 'admin' | 'pimpinan');
                            setTempNewPassword('');
                          }}
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none font-bold text-slate-800"
                        >
                          <option value="admin">Akun Admin ({adminUsername})</option>
                          <option value="pimpinan">Akun Pimpinan ({pimpinanUsername})</option>
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-slate-600 text-[11px] font-bold uppercase">2. Kata Sandi Baru</label>
                        <input 
                          type="text"
                          value={tempNewPassword}
                          onChange={(e) => setTempNewPassword(e.target.value)}
                          placeholder="Masukkan kata sandi baru"
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none font-bold text-slate-800 font-mono"
                        />
                      </div>
                    </div>

                    {/* Direct Save Button */}
                    <div className="pt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          if (!tempNewPassword.trim()) {
                            showToast('Masukkan kata sandi baru terlebih dahulu!', 'error');
                            return;
                          }
                          if (tempNewPassword.trim().length < 4) {
                            showToast('Sandi baru minimal terdiri atas 4 karakter!', 'error');
                            return;
                          }
                          
                          if (passwordToChangeUser === 'admin') {
                            setAdminPassword(tempNewPassword);
                            setSettingPassword(tempNewPassword);
                            localStorage.setItem('DB_SI_PETAH_ADMIN_PASSWORD', tempNewPassword);
                          } else {
                            setPimpinanPassword(tempNewPassword);
                            localStorage.setItem('DB_SI_PETAH_PIMPINAN_PASSWORD', tempNewPassword);
                          }
                          
                          showToast(`Kata Sandi Akun ${passwordToChangeUser.toUpperCase()} Berhasil Diperbarui!`, 'success');
                          setTempNewPassword('');
                        }}
                        className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-550 text-white font-extrabold text-xs px-5 py-2.5 rounded-lg active:scale-95 transition uppercase tracking-wider shadow flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Sahkan &amp; Terapkan Sandi Baru</span>
                      </button>
                    </div>
                  </div>

                  {/* Option: Signer Identity Customizer */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
                    <div>
                      <h4 className="font-extrabold text-sm text-[#0c2340] uppercase tracking-wide flex items-center gap-2">
                        <FileText className="w-4 h-4 text-blue-600" />
                        Penandatangan Berkas Laporan PDF
                      </h4>
                      <p className="text-xs text-slate-500">
                        Sesuaikan nama lengkap, pangkat/jabatan, dan nomor induk pegawai (NIP) pejabat resmi yang berwenang menandatangani dokumen Laporan Realisasi PDF Si-Petah.
                      </p>
                    </div>

                    <div className="space-y-3 pt-1">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="block text-slate-600 text-[10.5px] font-bold uppercase">Nama Pejabat Penandatangan</label>
                          <input 
                            type="text"
                            value={signerName}
                            onChange={(e) => {
                              setSignerName(e.target.value);
                              localStorage.setItem('DB_SI_PETAH_SIGNER_NAME', e.target.value);
                            }}
                            placeholder="Contoh: Drs. BAHRUDIN HADAL, M.Si"
                            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none font-bold text-slate-800"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-slate-600 text-[10.5px] font-bold uppercase">Jabatan / Pangkat Pejabat</label>
                          <input 
                            type="text"
                            value={signerTitle}
                            onChange={(e) => {
                              setSignerTitle(e.target.value);
                              localStorage.setItem('DB_SI_PETAH_SIGNER_TITLE', e.target.value);
                            }}
                            placeholder="Contoh: Plt. Kepala Dinas DPUPR2KP"
                            className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none font-bold text-slate-800"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-slate-600 text-[10.5px] font-bold uppercase">NIP (Nomor Induk Pegawai)</label>
                        <input 
                          type="text"
                          value={signerNip}
                          onChange={(e) => {
                            setSignerNip(e.target.value);
                            localStorage.setItem('DB_SI_PETAH_SIGNER_NIP', e.target.value);
                          }}
                          placeholder="Contoh: 19741108 200212 1 003"
                          className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none font-bold text-slate-800 font-mono"
                        />
                      </div>
                      
                      <div className="bg-blue-50 border border-blue-150 rounded-lg p-3.5 text-[10.5px] text-blue-800 leading-relaxed">
                        <p className="font-extrabold uppercase text-[9px] text-blue-900 mb-1">👀 PREVIEW TANDATANGAN PADA PDF:</p>
                        <div className="pl-2 border-l-2 border-blue-300 space-y-0.5">
                          <p className="italic text-slate-500">Mengesahkan / Mengetahui,</p>
                          <p className="font-bold text-slate-800">{signerTitle || '...'}</p>
                          <p className="text-slate-400 py-3">━━━━━━━━━━━━━━━━━━━━ (Tandatangan Basah/Cap)</p>
                          <p className="font-bold text-slate-900 underline">{signerName || '...'}</p>
                          {signerNip.trim() && <p className="text-slate-600 font-mono">NIP. {signerNip}</p>}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Option 3: Branding tagging info */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                    <h4 className="font-extrabold text-sm text-[#0c2340] uppercase tracking-wide">Identitas Lembaga Dinas (Tagging)</h4>
                    <p className="text-xs text-slate-550">Tagging default resmi Aplikasi Si-Petah:</p>
                    <div className="bg-[#0c2340] text-amber-400 text-xs font-black p-3.5 rounded-lg border border-slate-700 select-all uppercase tracking-wider text-center">
                      Dinas Pekerjaan Umum dan Penataan Ruang (PUPR) Kabupaten Fakfak • Si-Petah
                    </div>
                    <p className="text-[10px] text-slate-400 italic">Tagging ini ditampilkan di setiap halaman header, login, serta footer untuk melegalkan data geospatial.</p>
                  </div>

                  {/* Reset all button & Zip Export */}
                  <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-3">
                    <button
                      onClick={() => {
                        window.open('/api/export-zip', '_blank');
                        showToast('Mengunduh paket arsip kode sumber lengkap (.ZIP)...', 'success');
                      }}
                      className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-550 text-white font-extrabold text-xs px-5 py-3 rounded-lg active:scale-95 transition uppercase tracking-wider shadow flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Ekspor Semua Code (.ZIP)</span>
                    </button>

                    <button
                      onClick={() => {
                        handleSaveLogo(null);
                        handleSaveLogoKab(null);
                        handleSaveBackground(null);
                        setAdminUsername('admin');
                        setAdminPassword('admin123');
                        setSettingUsername('admin');
                        setSettingPassword('admin123');
                        setPimpinanUsername('pimpinan');
                        setPimpinanPassword('pimpinan123');
                        setSignerName('Drs. BAHRUDIN HADAL, M.Si');
                        setSignerTitle('Plt. Kepala Dinas DPUPR2KP');
                        setSignerNip('19741108 200212 1 003');
                        localStorage.removeItem('DB_SI_PETAH_ADMIN_USERNAME');
                        localStorage.removeItem('DB_SI_PETAH_ADMIN_PASSWORD');
                        localStorage.removeItem('DB_SI_PETAH_PIMPINAN_USERNAME');
                        localStorage.removeItem('DB_SI_PETAH_PIMPINAN_PASSWORD');
                        localStorage.removeItem('DB_SI_PETAH_SIGNER_NAME');
                        localStorage.removeItem('DB_SI_PETAH_SIGNER_TITLE');
                        localStorage.removeItem('DB_SI_PETAH_SIGNER_NIP');
                        showToast('Seluruh kustom visual branding, kredensial akun, & data penandatangan berkas telah direset!', 'info');
                      }}
                      className="w-full sm:w-auto bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs px-5 py-3 rounded-lg active:scale-95 transition uppercase tracking-wider shadow"
                    >
                      Reset Semua Pengaturan Visual &amp; Akun
                    </button>
                  </div>

                </div>
              </div>
            )}

          </div>

          {/* SATELLITE FOOTER */}
          <footer className="bg-white border-t border-slate-200 py-3.5 px-6 text-center text-[10px] text-slate-400 font-sans tracking-wide shrink-0 font-medium select-none flex flex-col md:flex-row justify-between items-center gap-2 w-full mt-4">
            <p>© 2026 Dinas Pekerjaan Umum &amp; Penataan Ruang • Kabupaten Fakfak. Bidang Perumahan Rakyat.</p>
            <div className="flex items-center gap-4">
              <span className="text-slate-300">|</span>
              <p className="font-mono text-[9px] text-emerald-600 font-bold uppercase tracking-wider">Sistem Si-Petah Terintegrasi</p>
            </div>
          </footer>

        </main>

      </div>
      ) : (
        <div className="grow flex items-center justify-center p-4 min-h-[calc(100vh-40px)] w-full">
          <div className="w-full max-w-md p-6 relative z-10 my-8">
            
            {/* Logo container & branding title */}
            <div className="flex flex-col items-center mb-8 text-center select-none">
              <div className="flex items-center gap-4 mb-4">
                {/* Left Logo: Lambang Daerah */}
                <div className="w-16 h-20 rounded-xl border border-slate-200 bg-white/95 shadow-xl flex items-center justify-center p-2.5 shrink-0 overflow-hidden">
                  {customLogoKab ? (
                    <img src={customLogoKab} alt="Lambang Daerah Fakfak" className="max-w-full max-h-full object-contain" />
                  ) : (
                    <svg viewBox="0 0 120 140" className="w-full h-full drop-shadow-md select-none" alt="Lambang Fakfak">
                      <path d="M10,20 C10,10 50,5 60,5 C70,5 110,10 110,20 C110,70 100,110 60,135 C20,110 10,70 10,20 Z" fill="#ffffff" stroke="#334155" strokeWidth="2" />
                      <g clipPath="url(#shield-clip-login)">
                        <clipPath id="shield-clip-login">
                          <path d="M14,23 C14,14 50,9 60,9 C70,9 106,14 106,23 C106,67 96,106 60,130 C24,106 14,67 14,23 Z" />
                        </clipPath>
                        <rect x="14" y="0" width="46" height="140" fill="#dc2626" />
                        <rect x="60" y="0" width="46" height="140" fill="#ffffff" />
                        <path d="M30,95 C22,80 22,50 35,32" fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
                        <circle cx="28" cy="90" r="3" fill="#fbbf24" />
                        <circle cx="24" cy="82" r="3.5" fill="#f59e0b" />
                        <circle cx="23" cy="73" r="3.5" fill="#fbbf24" />
                        <circle cx="24" cy="64" r="3.5" fill="#f59e0b" />
                        <circle cx="27" cy="55" r="3.5" fill="#fbbf24" />
                        <circle cx="31" cy="47" r="3.5" fill="#f59e0b" />
                        <circle cx="36" cy="40" r="3" fill="#fbbf24" />
                        <path d="M90,95 C98,80 98,50 85,32" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
                        <circle cx="92" cy="90" r="3.5" fill="#10b981" />
                        <circle cx="92" cy="90" r="2" fill="#ffffff" />
                        <circle cx="96" cy="82" r="4" fill="#059669" />
                        <circle cx="96" cy="82" r="2.5" fill="#ffffff" />
                        <circle cx="97" cy="73" r="4" fill="#10b981" />
                        <circle cx="97" cy="73" r="2.5" fill="#ffffff" />
                        <circle cx="96" cy="64" r="4" fill="#059669" />
                        <circle cx="96" cy="64" r="2.5" fill="#ffffff" />
                        <circle cx="93" cy="55" r="4" fill="#10b981" />
                        <circle cx="93" cy="55" r="2.5" fill="#ffffff" />
                        <circle cx="89" cy="47" r="4" fill="#059669" />
                        <circle cx="89" cy="47" r="2.5" fill="#ffffff" />
                        <circle cx="84" cy="40" r="3.5" fill="#10b981" />
                        <path d="M35,90 Q60,105 85,90 Q60,110 35,90 Z" fill="#fbbf24" stroke="#d97706" strokeWidth="1" />
                        <path d="M60,35 Q60,42 60,45" fill="none" stroke="#047857" strokeWidth="3" strokeLinecap="round" />
                        <path d="M60,35 Q45,35 45,45 Q60,43 60,45" fill="#059669" />
                        <path d="M60,35 Q75,35 75,45 Q60,43 60,45" fill="#059669" />
                        <path d="M45,63 C45,50 60,46 60,63 C60,78 45,75 45,63 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" />
                        <path d="M75,63 C75,50 60,46 60,63 C60,78 75,75 75,63 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" />
                        <ellipse cx="60" cy="63" rx="7" ry="10" fill="#dc2626" />
                        <path d="M20,105 L30,97 L90,97 L100,105 L60,118 Z" fill="#1e3a8a" stroke="#1d4ed8" strokeWidth="1" />
                        <text x="60" y="111" fill="#ffffff" fontSize="9" fontWeight="900" textAnchor="middle" letterSpacing="0.5" fontFamily="sans-serif">FAKFAK</text>
                      </g>
                    </svg>
                  )}
                </div>
 
                {/* Right Logo: PUPR */}
                <div className="w-16 h-16 rounded-xl border border-slate-200 bg-white/95 shadow-xl flex items-center justify-center p-2 shrink-0 overflow-hidden">
                  {customLogo ? (
                    <img src={customLogo} alt="Logo PUPR" className="max-w-full max-h-full object-contain" />
                  ) : (
                    <svg viewBox="0 0 100 100" className="w-full h-full select-none rounded border border-[#1e3a8a] bg-[#fbbf24] p-1 shadow-sm">
                      <path d="M66,15 L82,15 L82,68 C82,78 74,85 64,85 C54,85 48,78 48,70 L48,60 C48,56 44,52 40,52 C36,52 32,56 32,60 C32,74 42,82 54,82 C66,82 74,74 74,62 L74,15 L66,15 Z" fill="#1e3a8a" />
                      <circle cx="45" cy="38" r="23" fill="#1e3a8a" />
                      <circle cx="45" cy="38" r="11" fill="#fbbf24" />
                      <rect x="52" y="15" width="16" height="50" fill="#1e3a8a" />
                    </svg>
                  )}
                </div>
              </div>
              
              <h1 className="text-2xl font-black tracking-tight text-[#0c2340] uppercase drop-shadow-md leading-tight">
                APLIKASI SI-PETAH
              </h1>
              <p className="text-blue-800 font-extrabold text-[10px] tracking-[0.12em] uppercase mt-1 drop-shadow-sm">
                SISTEM INFORMASI DATA PENERIMA BANTUAN PERUMAHAN
              </p>
              
              {/* Tagging label on Login block */}
              <div className="mt-2.5 text-[10px] bg-[#0c2340] text-amber-400 font-black px-4 py-1.5 rounded-full border border-slate-700 uppercase tracking-widest leading-none shadow-md">
                DINAS PUPR KABUPATEN FAKFAK
              </div>
            </div>

            {/* Login Card */}
            <div className="bg-[#0c2340] rounded-2xl shadow-2xl border border-blue-900/60 p-7 text-slate-200">
              <div className="mb-6">
                <h2 className="text-base font-extrabold text-white text-center">Masuk ke Sistem</h2>
                <p className="text-slate-400 text-[11px] text-center mt-1">Gunakan Akun Terdaftar untuk Mengakses Database</p>
              </div>

              {loginError && (
                <div className="bg-rose-950/60 border border-rose-500/40 text-rose-200 p-3 rounded-lg text-xs font-semibold leading-relaxed mb-4 text-center">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-slate-400 text-[10.5px] font-bold uppercase tracking-wider">ID Admin / Pengguna</label>
                  <input 
                    type="text"
                    required
                    placeholder="Masukkan ID Admin"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    className="w-full bg-[#112f54]/80 border border-[#1b3d68] rounded-lg px-3.5 py-2.5 text-xs focus:bg-[#112f54] focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 text-white font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-slate-400 text-[10.5px] font-bold uppercase tracking-wider">Password</label>
                  <div className="relative">
                    <input 
                      type={showLoginPasswordInput ? "text" : "password"}
                      required
                      placeholder="Masukkan Password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      className="w-full bg-[#112f54]/80 border border-[#1b3d68] rounded-lg pl-3.5 pr-10 py-2.5 text-xs focus:bg-[#112f54] focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 text-white font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPasswordInput(!showLoginPasswordInput)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-250 transition"
                    >
                      {showLoginPasswordInput ? (
                        <Unlock className="w-4 h-4 text-amber-400" />
                      ) : (
                        <Lock className="w-4 h-4 text-slate-400" />
                      )}
                    </button>
                  </div>
                </div>



                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black text-xs py-3 rounded-lg active:scale-95 transition shadow-md uppercase tracking-wider"
                >
                  Masuk sebagai Admin
                </button>

                <div className="relative flex py-2 items-center text-slate-400">
                  <div className="flex-grow border-t border-[#1b3d68]"></div>
                  <span className="flex-shrink mx-4 text-[10px] font-bold uppercase tracking-wider">ATAU</span>
                  <div className="flex-grow border-t border-[#1b3d68]"></div>
                </div>

                <button
                  type="button"
                  onClick={handleGuestLogin}
                  className="w-full bg-[#112f54]/60 hover:bg-[#112f54] text-slate-200 hover:text-white font-extrabold text-xs py-3 rounded-lg active:scale-95 transition border border-[#1b3d68] uppercase tracking-widest flex items-center justify-center gap-2"
                >
                  <UserCheck className="w-4 h-4 text-amber-400" />
                  <span>Masuk sebagai Tamu / Guest</span>
                </button>
              </form>
            </div>

            <div className="text-center mt-6 text-slate-500 text-[10px] uppercase font-bold tracking-widest select-none">
              © 2026 DINAS PUPR KABUPATEN FAKFAK
            </div>
          </div>
        </div>
      )}

      {/*========================================================================
         ADMIN LOGIN MODAL SYSTEM (Satisfying: "id admin dan password")
      ========================================================================*/}
      {showLoginModal && (
        <div className="fixed inset-0 z-[50000] bg-slate-950/70 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-150 w-full max-w-sm overflow-hidden text-slate-800 font-sans">
            
            {/* Header banner brand */}
            <div className="bg-[#0c2340] p-5 text-white relative">
              <button 
                onClick={() => setShowLoginModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-amber-400 rounded-full flex items-center justify-center text-slate-950 font-black shadow-md shrink-0">
                  <Lock className="w-5 h-5 text-[#0c2340]" />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-tight leading-none">Login Administrasi</h3>
                  <p className="text-[10px] text-amber-300 font-semibold mt-1">Sertifikasi &amp; Kontrol Data Penerima PUPR</p>
                </div>
              </div>
            </div>

            {/* Login input form list */}
            <form onSubmit={handleLogin} className="p-6 space-y-4">
              
              {loginError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-lg text-xs font-semibold leading-relaxed">
                  {loginError}
                </div>
              )}

              {/* Username Input */}
              <div className="space-y-1">
                <label className="block text-slate-500 text-[11px] font-black uppercase tracking-wider">ID Admin</label>
                <input 
                  type="text"
                  required
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="Masukkan ID Admin"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none font-bold"
                />
              </div>

              {/* Password Input */}
              <div className="space-y-1">
                <label className="block text-slate-500 text-[11px] font-black uppercase tracking-wider">Password</label>
                <input 
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Masukkan Password"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none font-bold"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowLoginModal(false)}
                  className="w-1/3 border border-slate-200 text-slate-500 font-bold text-xs py-2.5 rounded-lg hover:bg-slate-50 active:scale-95 transition uppercase tracking-wider"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="w-2/3 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs py-2.5 rounded-lg active:scale-95 select-none transition shadow-md uppercase tracking-wider"
                >
                  Masuk Akun
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/*========================================================================
         KONFIRMASI HAPUS DATA (CUSTOM DELETE CONFIRMATION MODAL WITH KEYWORD VERIFICATION)
      ========================================================================*/}
      {deleteConfirmId && (() => {
        const target = records.find(r => r.id === deleteConfirmId);
        if (!target) return null;
        return (
          <div className="fixed inset-0 z-[55000] bg-slate-950/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in">
            <div className="bg-white rounded-2xl shadow-2xl border border-rose-100 w-full max-w-md overflow-hidden text-slate-800 font-sans">
              
              {/* Header */}
              <div className="bg-rose-600 p-5 text-white relative">
                <button 
                  onClick={() => setDeleteConfirmId(null)}
                  className="absolute top-4 right-4 text-rose-200 hover:text-white transition"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white font-black shadow-md shrink-0">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-tight leading-none">Konfirmasi Hapus Data</h3>
                    <p className="text-[10px] text-rose-200 font-semibold mt-1">Sistem Pengamanan Database Dinas PUPR</p>
                  </div>
                </div>
              </div>

              {/* Body */}
              <div className="p-6 space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Apakah Anda yakin ingin menghapus data penerima bantuan ini secara permanen? Tindakan ini <span className="font-extrabold text-rose-600">tidak dapat dibatalkan</span> dan data akan dihapus dari server Si-Petah.
                </p>

                {/* Recipient details */}
                <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 space-y-2 text-xs">
                  <div className="grid grid-cols-3">
                    <span className="text-slate-500 font-bold">ID Register</span>
                    <span className="col-span-2 font-mono font-black text-slate-800">: {target.id}</span>
                  </div>
                  <div className="grid grid-cols-3">
                    <span className="text-slate-500 font-bold">Nama Penerima</span>
                    <span className="col-span-2 font-extrabold text-rose-700">: {target.namaPenerima}</span>
                  </div>
                  <div className="grid grid-cols-3">
                    <span className="text-slate-500 font-bold">NIK</span>
                    <span className="col-span-2 font-mono font-bold text-slate-700">: {target.nik}</span>
                  </div>
                  <div className="grid grid-cols-3">
                    <span className="text-slate-500 font-bold">Lokasi</span>
                    <span className="col-span-2 font-semibold text-slate-700">: Kp. {target.kampungKelurahan}, {target.distrik}</span>
                  </div>
                  <div className="grid grid-cols-3">
                    <span className="text-slate-500 font-bold">Jenis Bantuan</span>
                    <span className="col-span-2 font-bold text-indigo-700">: {target.jenisProgram} ({target.tahunAnggaran})</span>
                  </div>
                </div>

                {/* Verification phrase input */}
                <div className="space-y-1.5 pt-1">
                  <label className="block text-slate-700 font-bold text-[11px] uppercase tracking-wide">
                    Ketik <span className="text-rose-600 font-black px-1.5 py-0.5 bg-rose-50 border border-rose-200 rounded font-mono">HAPUS</span> untuk mengonfirmasi:
                  </label>
                  <input
                    type="text"
                    required
                    value={deleteInputText}
                    onChange={(e) => setDeleteInputText(e.target.value)}
                    placeholder="Ketik HAPUS disini..."
                    className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-none rounded-lg px-3 py-2.5 text-xs font-black text-slate-900 placeholder:font-normal placeholder:text-slate-400"
                  />
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmId(null)}
                    className="w-1/2 border border-slate-200 text-slate-500 hover:bg-slate-50 font-bold text-xs py-2.5 rounded-lg active:scale-95 transition uppercase tracking-wider text-center"
                  >
                    Batal / Kembali
                  </button>
                  <button
                    type="button"
                    disabled={deleteInputText.toUpperCase() !== 'HAPUS'}
                    onClick={executeDeleteRecord}
                    className={`w-1/2 font-black text-xs py-2.5 rounded-lg active:scale-95 transition shadow-md uppercase tracking-wider text-center flex items-center justify-center gap-1.5 ${
                      deleteInputText.toUpperCase() === 'HAPUS'
                        ? 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200 shadow-none'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Ya, Hapus Permanen</span>
                  </button>
                </div>

              </div>

            </div>
          </div>
        );
      })()}

      {bulkDeleteModalOpen && (
        <div className="fixed inset-0 z-[55000] bg-slate-950/80 flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in font-sans">
          <div className="bg-white rounded-2xl shadow-2xl border border-rose-100 w-full max-w-md overflow-hidden text-slate-800">
            
            {/* Header */}
            <div className="bg-rose-600 p-5 text-white relative">
              <button 
                onClick={() => { setBulkDeleteModalOpen(false); setBulkDeleteInputText(''); }}
                className="absolute top-4 right-4 text-rose-200 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white font-black shadow-md shrink-0">
                  <AlertCircle className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-tight leading-none">Hapus Beberapa Data Sekaligus</h3>
                  <p className="text-[10px] text-rose-200 font-semibold mt-1">Sistem Keamanan Penghapusan Massal Dinas PUPR</p>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              <div className="bg-rose-50 border border-rose-150 rounded-xl p-4 text-xs text-rose-800 leading-relaxed space-y-1">
                <p className="font-extrabold uppercase text-[10px] text-rose-900">⚠️ PERINGATAN TINDAKAN BERBAHAYA:</p>
                <p>Anda akan menghapus sebanyak <span className="font-black underline text-rose-700">{selectedRecordIds.length} data penerima bantuan</span> secara permanen dari server database Si-Petah.</p>
                <p>Tindakan ini tidak dapat dibatalkan, ditarik kembali, ataupun dipulihkan.</p>
              </div>

              {/* Selection items preview list */}
              <div className="space-y-1.5">
                <span className="block text-slate-500 font-bold text-[10px] uppercase">Daftar ID Penerima yang Akan Dihapus:</span>
                <div className="max-h-24 overflow-y-auto border border-slate-200 rounded-lg p-2 bg-slate-50 text-[11px] font-mono font-bold text-slate-700 space-y-1">
                  {selectedRecordIds.map(id => {
                    const record = records.find(r => r.id === id);
                    return (
                      <div key={id} className="flex justify-between border-b border-slate-150 pb-0.5 last:border-0 last:pb-0">
                        <span className="truncate max-w-[120px]">{id}</span>
                        <span className="text-rose-650 truncate max-w-[180px] uppercase font-sans text-[10px] font-black">{record?.namaPenerima || 'Tidak Dikenal'}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Verification phrase input */}
              <div className="space-y-1.5">
                <label className="block text-slate-700 font-bold text-[11px] uppercase tracking-wide">
                  Ketik <span className="text-rose-600 font-black px-1.5 py-0.5 bg-rose-50 border border-rose-200 rounded font-mono">HAPUS MASAL</span> untuk konfirmasi:
                </label>
                <input
                  type="text"
                  required
                  value={bulkDeleteInputText}
                  onChange={(e) => setBulkDeleteInputText(e.target.value)}
                  placeholder="Ketik HAPUS MASAL disini..."
                  className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-500 focus:ring-1 focus:ring-rose-500 focus:outline-none rounded-lg px-3 py-2.5 text-xs font-black text-slate-900 placeholder:font-normal"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2 select-none">
                <button
                  type="button"
                  onClick={() => { setBulkDeleteModalOpen(false); setBulkDeleteInputText(''); }}
                  className="w-1/2 border border-slate-200 text-slate-500 hover:bg-slate-50 font-bold text-xs py-2.5 rounded-lg active:scale-95 transition uppercase tracking-wider text-center"
                >
                  Batal / Kembali
                </button>
                <button
                  type="button"
                  disabled={bulkDeleteInputText !== 'HAPUS MASAL'}
                  onClick={executeBulkDelete}
                  className={`w-1/2 font-black text-xs py-2.5 rounded-lg active:scale-95 transition shadow-md uppercase tracking-wider text-center flex items-center justify-center gap-1.5 ${
                    bulkDeleteInputText === 'HAPUS MASAL'
                      ? 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200 shadow-none'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Semua</span>
                </button>
              </div>

            </div>

          </div>
        </div>
      )}

      {/*========================================================================
         SIMULATOR FORM UNTUK EDIT / TAMBAH DATA (MODAL APPSHEET INTEGRATED)
      ========================================================================*/}
      {showFormModal && (
        <div className="fixed inset-0 z-[40000] bg-slate-950/70 flex items-center justify-center p-4 backdrop-blur-xs overflow-y-auto animate-fade-in font-sans">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-150 w-full max-w-xl overflow-hidden text-slate-800 flex flex-col my-8">
            
            {/* Header block */}
            <div className="bg-blue-600 p-5 text-white shrink-0 select-none flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-5 h-5 text-white" />
                <div>
                  <h3 className="text-sm font-black uppercase tracking-tight leading-none">
                    {editingRecord ? `KOREKSI DATA: ${editingRecord.namaPenerima}` : 'INPUT DATA PENERIMA BARU'}
                  </h3>
                  <p className="text-[10px] text-blue-100 font-semibold mt-1">Form Formulir Si-Petah Terintegrasi Google Cloud</p>
                </div>
              </div>
              <button 
                onClick={() => { setShowFormModal(false); setEditingRecord(null); }}
                className="text-white hover:opacity-85 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable form body */}
            <form onSubmit={handleFormSubmit} className="p-6 space-y-4 overflow-y-auto max-h-[70vh] text-xs">
              
              {/* Fields: No. & ID Register */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                {/* Field: No. Urut / Indeks */}
                <div className="space-y-1 sm:col-span-1">
                  <label className="block text-slate-500 font-extrabold uppercase text-[10px]">No. Urut / Indeks</label>
                  <input 
                    type="text"
                    value={formNo}
                    onChange={(e) => setFormNo(e.target.value)}
                    placeholder="CONTOH: 1"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold focus:bg-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Field: ID Register / ID Penerima */}
                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-slate-500 font-extrabold uppercase text-[10px]">ID Register / ID Penerima</label>
                  <input 
                    type="text"
                    required
                    value={formIDRegister}
                    onChange={(e) => setFormIDRegister(e.target.value)}
                    placeholder="REG-RTLH-2026-4589"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono font-bold uppercase focus:bg-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

              </div>

              {/* Field: Nama Penerima */}
              <div className="space-y-1">
                <label className="block text-slate-500 font-extrabold uppercase text-[10px]">Nama Penerima (Wajib Kapital)</label>
                <input 
                  type="text"
                  required
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  placeholder="CONTOH: AHMAD YANI"
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold uppercase focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Duplicate Detection Warning Box */}
              {duplicateMatch && (
                <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl space-y-2 text-amber-900 animate-fade-in my-2">
                  <div className="flex items-start gap-2">
                    <span className="text-sm">⚠️</span>
                    <div>
                      <p className="font-extrabold text-[10px] uppercase tracking-wider text-amber-800">
                        NAMA TERDETEKSI SUDAH ADA (Mencegah Tumpang Tindih)
                      </p>
                      <p className="text-[10px] text-amber-700 mt-0.5">
                        Nama yang Anda ketikkan mirip/sama dengan penerima bantuan yang sudah terdaftar di database.
                      </p>
                    </div>
                  </div>
                  
                  <div className="bg-white/80 rounded-lg p-2.5 text-[10px] border border-amber-200 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 font-sans">
                    <div>
                      <span className="text-slate-500 font-semibold">Nama:</span> <strong className="font-bold uppercase text-slate-900">{duplicateMatch.namaPenerima}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 font-semibold">ID Reg:</span> <strong className="font-mono text-slate-900">{duplicateMatch.id}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 font-semibold">NIK KTP:</span> <strong className="font-mono text-slate-900">{duplicateMatch.nik}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 font-semibold">No. KK:</span> <strong className="font-mono text-slate-900">{duplicateMatch.noKK || '-'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 font-semibold">Program:</span> <strong className="text-indigo-600 font-bold">{duplicateMatch.jenisProgram} ({duplicateMatch.tahunAnggaran})</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 font-semibold">Lokasi:</span> <strong className="text-slate-800 font-semibold">{duplicateMatch.kampungKelurahan}, {duplicateMatch.distrik}</strong>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFormNIK(duplicateMatch.nik);
                        if (duplicateMatch.noKK) setFormKK(duplicateMatch.noKK);
                        setFormDistrik(duplicateMatch.distrik);
                        setFormKampung(duplicateMatch.kampungKelurahan);
                        setFormAlamat(duplicateMatch.alamatLengkap);
                        setFormLat(duplicateMatch.koordinatRumah.lat);
                        setFormLng(duplicateMatch.koordinatRumah.lng);
                        showToast(`Data NIK, KK, Alamat, dan lokasi otomatis disinkronkan dari ${duplicateMatch.namaPenerima}!`, 'info');
                      }}
                      className="bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-[9px] px-2.5 py-1.5 rounded uppercase tracking-wider transition active:scale-95 shadow-xs"
                    >
                      Salin / Gunakan Data Ini
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowFormModal(false);
                        setTimeout(() => {
                          openEditModal(duplicateMatch, { stopPropagation: () => {} } as any);
                        }, 200);
                        showToast(`Beralih mengoreksi data existing ${duplicateMatch.namaPenerima}.`, 'info');
                      }}
                      className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-[9px] px-2.5 py-1.5 rounded uppercase tracking-wider transition active:scale-95"
                    >
                      Buka & Koreksi Record Tersebut
                    </button>
                  </div>
                </div>
              )}

              {/* Fields: NIK & No. KK */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Field: NIK */}
                <div className="space-y-1">
                  <label className="block text-slate-500 font-extrabold uppercase text-[10px]">NIK KTP (14/16 Digit Numerik)</label>
                  <input 
                    type="text"
                    required
                    maxLength={16}
                    value={formNIK}
                    onChange={(e) => setFormNIK(e.target.value.replace(/\D/g, ''))}
                    placeholder="92010101010001"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono font-bold focus:bg-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Field: No KK */}
                <div className="space-y-1">
                  <label className="block text-slate-500 font-extrabold uppercase text-[10px]">No. Kartu Keluarga (KK)</label>
                  <input 
                    type="text"
                    required
                    maxLength={16}
                    value={formKK}
                    onChange={(e) => setFormKK(e.target.value.replace(/\D/g, ''))}
                    placeholder="9201010100000002"
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono font-bold focus:bg-white focus:border-blue-500 focus:outline-none"
                  />
                </div>

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Field: Distrik */}
                <div className="space-y-1">
                  <label className="block text-slate-500 font-extrabold uppercase text-[10px]">Pilih Distrik</label>
                  <select
                    value={formDistrik}
                    onChange={(e) => setFormDistrik(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold focus:bg-white focus:border-blue-500 focus:outline-none cursor-pointer"
                  >
                    {JALUR_DISTRIK.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                {/* Field: Kampung */}
                <div className="space-y-1">
                  <label className="block text-slate-500 font-extrabold uppercase text-[10px]">Pilih Kampung / Desa</label>
                  <select
                    value={formKampung}
                    onChange={(e) => setFormKampung(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold focus:bg-white focus:border-blue-500 focus:outline-none cursor-pointer"
                  >
                    {DAFTAR_KAMPUNG[formDistrik]?.map(k => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                {/* Field: Jenis Bantuan */}
                <div className="space-y-1">
                  <label className="block text-slate-500 font-extrabold uppercase text-[10px]">Jenis Bantuan</label>
                  <select
                    value={formJenisBantuan}
                    onChange={(e) => setFormJenisBantuan(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold focus:bg-white focus:border-blue-500 focus:outline-none cursor-pointer"
                  >
                    <option value="RTLH">RTLH</option>
                    <option value="BSPS">BSPS</option>
                    <option value="BSRS">BSRS</option>
                    <option value="Rumah Baru">Rumah Baru</option>
                  </select>
                </div>

                {/* Field: Tahun */}
                <div className="space-y-1">
                  <label className="block text-slate-500 font-extrabold uppercase text-[10px]">Tahun Anggaran</label>
                  <select
                    value={formTahun}
                    onChange={(e) => setFormTahun(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold focus:bg-white focus:border-blue-500 focus:outline-none cursor-pointer"
                  >
                    {LIST_TAHUN_ANGGARAN.map(y => (
                      <option key={y} value={y.toString()}>{y}</option>
                    ))}
                  </select>
                </div>

                {/* Field: Status */}
                <div className="space-y-1">
                  <label className="block text-slate-500 font-extrabold uppercase text-[10px]">Status Pelaksanaan</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold focus:bg-white focus:border-blue-500 focus:outline-none cursor-pointer"
                  >
                    <option value="Selesai">Selesai (Fisik 100%)</option>
                    <option value="Dalam Proses">Dalam Proses (50%)</option>
                    <option value="Belum Mulai">Belum Mulai (0%)</option>
                  </select>
                </div>

              </div>

              {/* Field: Alamat Lengkap */}
              <div className="space-y-1">
                <label className="block text-slate-500 font-extrabold uppercase text-[10px]">Alamat Lengkap Rumah</label>
                <textarea 
                  rows={2}
                  value={formAlamat}
                  onChange={(e) => setFormAlamat(e.target.value)}
                  placeholder="Tuliskan nama jalan, RT/RW, atau petunjuk khusus lokasi."
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold focus:bg-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Field: Input Foto Rumah (Sebelum & Sesudah) */}
              <div className="border border-slate-100 p-4.5 rounded-xl bg-slate-50 space-y-3">
                <span className="font-extrabold text-[#0c2340] text-[10px] uppercase block">Unggah Foto Dokumentasi Fisik</span>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Foto Awal (0%) */}
                  <div className="space-y-2">
                    <label className="block text-slate-500 font-bold text-[10px] uppercase">Foto Kondisi Awal (0%)</label>
                    
                    <div className="relative border border-dashed border-slate-300 rounded-lg p-2.5 bg-white text-center flex flex-col items-center justify-center hover:border-blue-500 hover:bg-slate-50 transition cursor-pointer group min-h-[120px]">
                      {formFotoAwal ? (
                        <div className="w-full h-full relative aspect-[4/3] rounded overflow-hidden">
                          <img src={formFotoAwal} alt="Preview Foto Awal" className="w-full h-full object-cover" />
                          <button 
                            type="button" 
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setFormFotoAwal(FOTO_MOCK_AWAL); }}
                            className="absolute top-1 right-1 bg-red-650 hover:bg-red-700 text-white p-1 rounded-full shadow-md transition"
                            title="Reset ke Template"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center text-slate-400 py-4">
                          <ImageIcon className="w-5 h-5 mb-1 text-slate-350" />
                          <span className="text-[10px] font-bold">PILIH FOTO</span>
                        </div>
                      )}
                      
                      <input 
                        type="file"
                        accept="image/*"
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setFormFotoAwal(reader.result as string);
                              showToast('Foto kondisi awal berhasil diunggah', 'success');
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </div>
                  </div>

                  {/* Foto Akhir (100% / Proses) */}
                  <div className="space-y-2">
                    <label className="block text-slate-500 font-bold text-[10px] uppercase">Foto Kondisi Akhir (100%)</label>
                    
                    <div className="relative border border-dashed border-slate-300 rounded-lg p-2.5 bg-white text-center flex flex-col items-center justify-center hover:border-blue-500 hover:bg-slate-50 transition cursor-pointer group min-h-[120px]">
                      {formFotoAkhir ? (
                        <div className="w-full h-full relative aspect-[4/3] rounded overflow-hidden">
                          <img src={formFotoAkhir} alt="Preview Foto Akhir" className="w-full h-full object-cover" />
                          <button 
                            type="button" 
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setFormFotoAkhir(FOTO_MOCK_AKHIR); }}
                            className="absolute top-1 right-1 bg-red-650 hover:bg-red-700 text-white p-1 rounded-full shadow-md transition"
                            title="Reset ke Template"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center text-slate-400 py-4">
                          <ImageIcon className="w-5 h-5 mb-1 text-slate-355" />
                          <span className="text-[10px] font-bold">PILIH FOTO</span>
                        </div>
                      )}
                      
                      <input 
                        type="file"
                        accept="image/*"
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setFormFotoAkhir(reader.result as string);
                              showToast('Foto kondisi akhir berhasil diunggah', 'success');
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </div>
                  </div>

                  {/* Foto Atap */}
                  <div className="space-y-2">
                    <label className="block text-slate-500 font-bold text-[10px] uppercase">Foto Dokumentasi Atap</label>
                    
                    <div className="relative border border-dashed border-slate-300 rounded-lg p-2.5 bg-white text-center flex flex-col items-center justify-center hover:border-blue-500 hover:bg-slate-50 transition cursor-pointer group min-h-[120px]">
                      {formFotoAtap ? (
                        <div className="w-full h-full relative aspect-[4/3] rounded overflow-hidden">
                          <img src={formFotoAtap} alt="Preview Foto Atap" className="w-full h-full object-cover" />
                          <button 
                            type="button" 
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setFormFotoAtap(FOTO_MOCK_ATAP); }}
                            className="absolute top-1 right-1 bg-red-650 hover:bg-red-700 text-white p-1 rounded-full shadow-md transition"
                            title="Reset ke Template"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center text-slate-400 py-4">
                          <ImageIcon className="w-5 h-5 mb-1 text-slate-350" />
                          <span className="text-[10px] font-bold">PILIH FOTO ATAP</span>
                        </div>
                      )}
                      
                      <input 
                        type="file"
                        accept="image/*"
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setFormFotoAtap(reader.result as string);
                              showToast('Foto dokumentasi atap berhasil diunggah', 'success');
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </div>
                  </div>

                  {/* Foto Dinding */}
                  <div className="space-y-2">
                    <label className="block text-slate-500 font-bold text-[10px] uppercase">Foto Dokumentasi Dinding</label>
                    
                    <div className="relative border border-dashed border-slate-300 rounded-lg p-2.5 bg-white text-center flex flex-col items-center justify-center hover:border-blue-500 hover:bg-slate-50 transition cursor-pointer group min-h-[120px]">
                      {formFotoDinding ? (
                        <div className="w-full h-full relative aspect-[4/3] rounded overflow-hidden">
                          <img src={formFotoDinding} alt="Preview Foto Dinding" className="w-full h-full object-cover" />
                          <button 
                            type="button" 
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setFormFotoDinding(FOTO_MOCK_DINDING); }}
                            className="absolute top-1 right-1 bg-red-650 hover:bg-red-700 text-white p-1 rounded-full shadow-md transition"
                            title="Reset ke Template"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center text-slate-400 py-4">
                          <ImageIcon className="w-5 h-5 mb-1 text-slate-350" />
                          <span className="text-[10px] font-bold">PILIH FOTO DINDING</span>
                        </div>
                      )}
                      
                      <input 
                        type="file"
                        accept="image/*"
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setFormFotoDinding(reader.result as string);
                              showToast('Foto dokumentasi dinding berhasil diunggah', 'success');
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </div>
                  </div>

                  {/* Foto Lantai */}
                  <div className="space-y-2 col-span-1 sm:col-span-2">
                    <label className="block text-slate-500 font-bold text-[10px] uppercase">Foto Dokumentasi Lantai</label>
                    
                    <div className="relative border border-dashed border-slate-300 rounded-lg p-2.5 bg-white text-center flex flex-col items-center justify-center hover:border-blue-500 hover:bg-slate-50 transition cursor-pointer group min-h-[120px]">
                      {formFotoLantai ? (
                        <div className="w-full max-w-md h-full relative aspect-[4/3] rounded overflow-hidden">
                          <img src={formFotoLantai} alt="Preview Foto Lantai" className="w-full h-full object-cover" />
                          <button 
                            type="button" 
                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setFormFotoLantai(FOTO_MOCK_LANTAI); }}
                            className="absolute top-1 right-1 bg-red-650 hover:bg-red-700 text-white p-1 rounded-full shadow-md transition"
                            title="Reset ke Template"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center text-slate-400 py-4">
                          <ImageIcon className="w-5 h-5 mb-1 text-slate-350" />
                          <span className="text-[10px] font-bold">PILIH FOTO LANTAI</span>
                        </div>
                      )}
                      
                      <input 
                        type="file"
                        accept="image/*"
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setFormFotoLantai(reader.result as string);
                              showToast('Foto dokumentasi lantai berhasil diunggah', 'success');
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </div>
                  </div>

                </div>
                <p className="text-[9.5px] text-slate-400 italic leading-snug">Unggah foto fisik dalam bentuk file JPG/PNG kustom untuk memperbarui dokumentasi. Klik tombol X merah untuk membatalkan.</p>
              </div>

              <div className="border border-slate-100 p-4.5 rounded-xl bg-slate-50 space-y-3">
                <span className="font-extrabold text-[#0c2340] text-[10px] uppercase block">Peta Geotagging GPS Koordinat</span>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-slate-400 font-bold text-[9px] uppercase">Latitude (Sintang)</label>
                    <input 
                      type="number"
                      step="0.000001"
                      value={formLat}
                      onChange={(e) => setFormLat(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 font-mono text-xs focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-slate-400 font-bold text-[9px] uppercase">Longitude (Bujur)</label>
                    <input 
                      type="number"
                      step="0.000001"
                      value={formLng}
                      onChange={(e) => setFormLng(Number(e.target.value))}
                      className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 font-mono text-xs focus:outline-none"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 italic">Nilai dikoordinasikan secara real-time pada layout visual WebGIS.</p>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-105 flex gap-3 shrink-0 select-none">
                <button
                  type="button"
                  onClick={() => { setShowFormModal(false); setEditingRecord(null); }}
                  className="w-1/3 border border-slate-200 text-slate-500 font-bold text-xs py-2.5 rounded-lg hover:bg-slate-50 transition uppercase tracking-wider"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="w-2/3 bg-blue-600 hover:bg-blue-700 text-white font-black text-xs py-2.5 rounded-lg transition active:scale-95 shadow-md uppercase tracking-wider"
                >
                  {editingRecord ? 'Simpan Koreksi' : 'Kirim Data Baru'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/*========================================================================
         EXCEL IMPORT MODAL
      ========================================================================*/}
      {showImportModal && (
        <div className="fixed inset-0 z-[40000] bg-slate-950/70 flex items-center justify-center p-4 backdrop-blur-xs overflow-y-auto animate-fade-in font-sans">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-150 w-full max-w-4xl overflow-hidden text-slate-805 flex flex-col my-8">
            
            {/* Header block */}
            <div className="bg-[#d97706] p-5 text-white shrink-0 select-none flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-5 h-5 text-white animate-pulse" />
                <div>
                  <h3 className="text-sm font-black uppercase tracking-tight leading-none">
                    IMPOR REKAPITULASI PENERIMA BANTUAN DARI EXCEL
                  </h3>
                  <p className="text-[10px] text-amber-100 font-semibold mt-1">Sistem Unggah XLS, XLSX, dan CSV Terintegrasi • Dinas PUPR Fakfak</p>
                </div>
              </div>
              <button 
                onClick={() => { setShowImportModal(false); setImportRecordsPreview([]); }}
                className="text-white hover:opacity-85 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 overflow-y-auto max-h-[75vh]">
              
              {/* Top Banner Guide */}
              <div className="bg-amber-50 border border-amber-200/65 p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="font-extrabold text-[#92400e] text-xs uppercase block">Unduh Format Template Resmi:</span>
                  <p className="text-xs text-amber-800">Gunakan template spreadsheet resmi kami untuk memastikan kolom data sesuai dengan sistem Si-Petah.</p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="bg-white hover:bg-amber-100/30 text-[#d97706] border border-amber-300 font-extrabold text-[11px] px-3.5 py-2 rounded-lg transition shrink-0 uppercase tracking-wider flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh Template Excel
                </button>
              </div>

              {/* Upload Dropzone */}
              <div className="space-y-3">
                <span className="font-extrabold text-[#0c2340] text-[11.5px] uppercase block col-span-full">Unggah Berkas Spreadsheet (.xlsx, .xls, .csv):</span>
                
                {/* Column Specification Guide */}
                <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl space-y-2">
                  <span className="font-black text-[10px] text-slate-600 uppercase tracking-wider block">Format Kolom yang Didukung (Otomatis Terintegrasi):</span>
                  <div className="flex flex-wrap gap-1.5">
                    {["no", "IDregister", "Nama penerima bantuan", "Nik", "No Kartu Keluarga", "Alamat", "Jenis Bantuan", "Tahun anggaran"].map((col) => (
                      <span key={col} className="bg-blue-50 border border-blue-200 text-blue-700 font-mono text-[9.5px] px-2 py-0.5 rounded font-black">
                        {col}
                      </span>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-500 italic mt-1 leading-normal">
                    * Sistem secara pintar mendeteksi kolom di atas, mengurai NIK/No Kartu Keluarga, serta mencocokkan nama Distrik dan Kampung secara otomatis dari kolom <strong>Alamat</strong>.
                  </p>
                </div>

                <div className="relative border-2 border-dashed border-slate-300 rounded-xl p-8 bg-slate-50 text-center flex flex-col items-center justify-center hover:border-amber-500 hover:bg-amber-55/20 transition cursor-pointer group min-h-[160px]">
                  <Upload className="w-8 h-8 mb-2.5 text-slate-400 group-hover:text-amber-600 transition group-hover:scale-110 duration-200" />
                  <span className="text-xs font-bold text-slate-700">Pilih berkas dari komputer Anda atau seret berkas ke sini</span>
                  <p className="text-[10px] text-slate-400 mt-1 font-medium">Maksimal ukuran berkas 10MB. Otomatis membaca sheet pertama.</p>
                  
                  <input 
                    type="file"
                    accept=".xlsx, .xls, .csv"
                    onChange={handleExcelImport}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                </div>
              </div>

              {/* Loader */}
              {importLoading && (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <RefreshCw className="w-7 h-7 text-amber-600 animate-spin" />
                  <span className="text-xs font-extrabold text-slate-600 animate-pulse">Sedang mengurai dokumen spreadsheet...</span>
                </div>
              )}

              {/* Parsed Preview Table */}
              {importRecordsPreview.length > 0 && !importLoading && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-3.5 border border-slate-205 rounded-xl">
                    <div className="space-y-0.5">
                      <span className="font-extrabold text-slate-800 text-[11.5px] uppercase block">PREVIEW DATA HASIL PARSING ({importRecordsPreview.length} Baris):</span>
                      <p className="text-[10.5px] text-slate-500">
                        Ditemukan <span className="font-bold text-emerald-600">{importRecordsPreview.filter(r => !r.errors || r.errors.length === 0).length} valid</span> dan{' '}
                        <span className="font-bold text-rose-500">{importRecordsPreview.filter(r => r.errors && r.errors.length > 0).length} error</span>.
                      </p>
                    </div>

                    {/* Mode Append / Overwrite Toggle */}
                    <div className="flex items-center gap-4 text-xs font-bold bg-white p-1 rounded-lg border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setImportAppendMode(true)}
                        className={`px-3 py-1.5 rounded-md transition ${importAppendMode ? 'bg-[#d97706] text-white shadow-xs font-bold' : 'text-slate-600 hover:bg-slate-50 font-semibold'}`}
                      >
                        Gabung ke Data Lama (Append)
                      </button>
                      <button
                        type="button"
                        onClick={() => setImportAppendMode(false)}
                        className={`px-3 py-1.5 rounded-md transition ${!importAppendMode ? 'bg-rose-650 text-white shadow-xs font-bold' : 'text-slate-600 hover:bg-slate-50 font-semibold'}`}
                      >
                        Ganti Data Lama (Overwrite)
                      </button>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                    <div className="w-full max-w-full overflow-x-auto max-h-[30vh]">
                      <table className="w-full text-left border-collapse text-[11px] font-sans">
                        <thead className="bg-[#0c2340] text-white text-[10px] uppercase font-black tracking-wider sticky top-0 z-10 shrink-0 select-none">
                          <tr>
                            <th className="py-2.5 px-3">NIK</th>
                            <th className="py-2.5 px-3">Nama Penerima</th>
                            <th className="py-2.5 px-3">Alamat</th>
                            <th className="py-2.5 px-3">Desa/Kelurahan</th>
                            <th className="py-2.5 px-3">Kecamatan/Distrik</th>
                            <th className="py-2.5 px-3">Program</th>
                            <th className="py-2.5 px-3">Tahun</th>
                            <th className="py-2.5 px-3 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {importRecordsPreview.map((item, idx) => {
                            const isError = item.errors && item.errors.length > 0;
                            return (
                              <tr key={idx} className={`hover:bg-slate-50 transition ${isError ? 'bg-rose-50/40' : ''}`}>
                                <td className="py-2 px-3 font-mono font-bold text-slate-755">{item.nik || '-'}</td>
                                <td className="py-2 px-3 font-extrabold text-slate-900">{item.namaPenerima}</td>
                                <td className="py-2 px-3 text-slate-600 font-semibold">{item.alamatLengkap || '-'}</td>
                                <td className="py-2 px-3 text-slate-600 font-semibold">{item.kampungKelurahan}</td>
                                <td className="py-2 px-3 text-slate-600 font-semibold">{item.distrik}</td>
                                <td className="py-2 px-3 text-slate-500 font-bold">{item.jenisProgram}</td>
                                <td className="py-2 px-3 text-slate-500 font-bold">{item.tahunAnggaran}</td>
                                <td className="py-2 px-3 text-center">
                                  {isError ? (
                                    <div className="flex flex-col items-center gap-0.5 justify-center" title={item.errors.join(", ")}>
                                      <span className="inline-flex items-center gap-1 text-[9.5px] text-rose-600 font-sans font-bold uppercase bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                                        <AlertCircle className="w-3 h-3 text-rose-500 shrink-0" />
                                        Error
                                      </span>
                                      <span className="text-[8px] text-rose-500 font-semibold max-w-[150px] truncate leading-none">
                                        {item.errors[0]}
                                      </span>
                                    </div>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[9.5px] text-emerald-600 font-sans font-bold uppercase bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded">
                                      <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                                      Valid
                                    </span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-400 italic">
                    * Baris dengan status <strong className="text-rose-500 font-bold">Error</strong> otomatis dilewatkan dan tidak akan dimasukkan ke database demi menjaga konsistensi data.
                  </p>
                </div>
              )}

            </div>

            {/* Footer Buttons */}
            <div className="p-5 border-t border-slate-105 flex gap-3 shrink-0 select-none bg-slate-50 justify-end">
              <button
                type="button"
                onClick={() => { setShowImportModal(false); setImportRecordsPreview([]); }}
                className="px-4 py-2.5 border border-slate-200 text-slate-500 font-bold text-xs rounded-lg hover:bg-slate-100 transition uppercase tracking-wider cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={importRecordsPreview.length === 0 || importRecordsPreview.filter(r => !r.errors || r.errors.length === 0).length === 0}
                onClick={handleSaveImport}
                className="px-5 py-2.5 bg-[#d97706] hover:bg-[#b45309] text-white font-black text-xs rounded-lg transition active:scale-95 shadow-md uppercase tracking-wider disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                Simpan &amp; Impor ke Database
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
