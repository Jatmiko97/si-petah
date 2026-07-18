import React, { useState, useEffect } from 'react';
import { PenerimaBantuan } from '../types';
import { JALUR_DISTRIK, DAFTAR_KAMPUNG, LIST_TAHUN_ANGGARAN, SK_TEMPLATES, FOTO_MOCK_AWAL, FOTO_MOCK_AKHIR } from '../data';
import MapComponent from './MapComponent';

interface FormInputAppSheetProps {
  onSubmit: (newData: PenerimaBantuan) => void;
  initialValues?: PenerimaBantuan | null;
  onCancel?: () => void;
  userEmail: string;
}

export default function FormInputAppSheet({ onSubmit, initialValues, onCancel, userEmail }: FormInputAppSheetProps) {
  // Prepopulate standard fields
  const [id, setId] = useState('');
  const defaultYear = LIST_TAHUN_ANGGARAN[LIST_TAHUN_ANGGARAN.length - 1] || new Date().getFullYear();
  const [tahunAnggaran, setTahunAnggaran] = useState<number>(defaultYear);
  const [jenisProgram, setJenisProgram] = useState<'BSRS' | 'BSPS' | 'TMMD' | 'BSRS-ALADIN'>('BSRS');
  const [noSKBupati, setNoSKBupati] = useState(`600.2-307 Tahun ${defaultYear}`);
  const [namaPenerima, setNamaPenerima] = useState('');
  const [nik, setNik] = useState('');
  const [noKK, setNoKK] = useState('');
  const [alamatLengkap, setAlamatLengkap] = useState('');
  const [selectedDistrik, setSelectedDistrik] = useState('Fakfak');
  const [selectedKampung, setSelectedKampung] = useState('Wagom');
  const [kategoriBantuan, setKategoriBantuan] = useState<'PB' | 'PK'>('PK');
  
  // Fakfak central coordinates default
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({ lat: -2.93, lng: 132.30 });
  const [fotoAwal, setFotoAwal] = useState<string>(FOTO_MOCK_AWAL);
  const [fotoAkhir, setFotoAkhir] = useState<string>(FOTO_MOCK_AKHIR);

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [hasScrolledCoords, setHasScrolledCoords] = useState(false);
  const [mobileMockView, setMobileMockView] = useState(false);

  // Generate a random unique ID based on Selected Program and Budget Year
  const generateUniqueID = (program: string = jenisProgram, year: number = tahunAnggaran) => {
    const cleanProg = (program || 'REC').replace(/\s+/g, '-').toUpperCase();
    const chars = '0123456789ABCDEF';
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    return `${cleanProg}-${year}-${suffix}`;
  };

  // Keep ID in sync with selected program and budget year when inserting new record
  useEffect(() => {
    if (!initialValues) {
      setId(generateUniqueID(jenisProgram, tahunAnggaran));
    }
  }, [jenisProgram, tahunAnggaran, initialValues]);

  // Sync initial values for edits
  useEffect(() => {
    if (initialValues) {
      setId(initialValues.id);
      setTahunAnggaran(initialValues.tahunAnggaran);
      setJenisProgram(initialValues.jenisProgram);
      setNoSKBupati(initialValues.noSKBupati);
      setNamaPenerima(initialValues.namaPenerima);
      setNik(initialValues.nik);
      setNoKK(initialValues.noKK);
      setAlamatLengkap(initialValues.alamatLengkap);
      setSelectedDistrik(initialValues.distrik);
      setSelectedKampung(initialValues.kampungKelurahan);
      setKategoriBantuan(initialValues.kategoriBantuan);
      setCoords(initialValues.koordinatRumah);
      setFotoAwal(initialValues.fotoAwal0);
      setFotoAkhir(initialValues.fotoAkhir100);
    } else {
      setId(generateUniqueID());
      // Reset
      setTahunAnggaran(defaultYear);
      setJenisProgram('BSRS');
      setNoSKBupati(`600.2-307 Tahun ${defaultYear}`);
      setNamaPenerima('');
      setNik('');
      setNoKK('');
      setAlamatLengkap('');
      setSelectedDistrik('Fakfak');
      setSelectedKampung('Wagom');
      setKategoriBantuan('PK');
      setCoords({ lat: -2.93, lng: 132.30 });
      setFotoAwal(FOTO_MOCK_AWAL);
      setFotoAkhir(FOTO_MOCK_AKHIR);
    }
  }, [initialValues]);

  // Map year changes to their corresponding SK templates
  useEffect(() => {
    if (!initialValues) {
      const yearStr = tahunAnggaran as keyof typeof SK_TEMPLATES;
      if (SK_TEMPLATES[yearStr]) {
        setNoSKBupati(SK_TEMPLATES[yearStr]);
      }
    }
  }, [tahunAnggaran]);

  // Adjust kampung dropdown options dynamically based on selected distrik
  useEffect(() => {
    const defaultKampung = DAFTAR_KAMPUNG[selectedDistrik]?.[0] || '';
    setSelectedKampung(defaultKampung);

    // Approximate Lat Long based on selected distrik location
    if (!initialValues) {
      let approximateCoords = { lat: -2.93, lng: 132.30 }; // Fakfak default
      if (selectedDistrik === 'Karas') approximateCoords = { lat: -3.42, lng: 132.74 };
      if (selectedDistrik === 'Fakfak Timur') approximateCoords = { lat: -2.98, lng: 132.55 };
      if (selectedDistrik === 'Fakfak Timur Tengah') approximateCoords = { lat: -2.99, lng: 132.48 };
      if (selectedDistrik === 'Fakfak Tengah') approximateCoords = { lat: -2.945, lng: 132.34 };
      if (selectedDistrik === 'Pariwari') approximateCoords = { lat: -2.91, lng: 132.28 };
      if (selectedDistrik === 'Fakfak Barat') approximateCoords = { lat: -2.95, lng: 132.12 };
      if (selectedDistrik === 'Wartutin') approximateCoords = { lat: -2.92, lng: 132.08 };
      if (selectedDistrik === 'Kayauni') approximateCoords = { lat: -2.80, lng: 132.38 };
      if (selectedDistrik === 'Kokas') approximateCoords = { lat: -2.71, lng: 132.42 };
      if (selectedDistrik === 'Teluk Patipi') approximateCoords = { lat: -2.975, lng: 132.18 };
      if (selectedDistrik === 'Furwagi') approximateCoords = { lat: -3.05, lng: 132.12 };
      if (selectedDistrik === 'Arguni') approximateCoords = { lat: -2.98, lng: 132.51 };
      if (selectedDistrik === 'Kramongmongga') approximateCoords = { lat: -2.85, lng: 132.40 };
      if (selectedDistrik === 'Mbahamdandara') approximateCoords = { lat: -3.12, lng: 132.58 };
      if (selectedDistrik === 'Bomberay') approximateCoords = { lat: -3.02, lng: 132.88 };
      if (selectedDistrik === 'Tomage') approximateCoords = { lat: -2.88, lng: 133.05 };
      
      setCoords(approximateCoords);
    }
  }, [selectedDistrik]);

  // Real-time upper casing of text fields
  const handleNamaChange = (value: string) => {
    setNamaPenerima(value.toUpperCase());
  };

  // Custom photo picker simulation
  const triggerPhotoUpload = (target: 'awal' | 'akhir', file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (target === 'awal') {
        setFotoAwal(reader.result as string);
      } else {
        setFotoAkhir(reader.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleValidation = () => {
    const errors: Record<string, string> = {};

    if (!namaPenerima.trim()) {
      errors.namaPenerima = 'Nama Penerima wajib diisi.';
    }

    if (!nik.trim()) {
      errors.nik = 'NIK wajib diisi.';
    } else if (nik.length !== 16 || !/^\d+$/.test(nik)) {
      errors.nik = 'Format NIK salah. Harus tepat 16 digit angka (LEN = 16).';
    }

    if (noKK.trim() && (noKK.length !== 16 || !/^\d+$/.test(noKK))) {
      errors.noKK = 'Format No KK salah. Harus tepat 16 digit angka.';
    }

    if (!alamatLengkap.trim()) {
      errors.alamatLengkap = 'Alamat lengkap wajib diisi.';
    }

    if (!coords || isNaN(coords.lat) || isNaN(coords.lng)) {
      errors.coords = 'Koordinat peta wajib ditentukan (Geotagging).';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handleValidation()) {
      // Find the first error segment and scroll
      return;
    }

    const payload: PenerimaBantuan = {
      id: id || generateUniqueID(),
      tahunAnggaran,
      jenisProgram,
      noSKBupati,
      namaPenerima,
      nik,
      noKK,
      alamatLengkap,
      kampungKelurahan: selectedKampung,
      distrik: selectedDistrik,
      kategoriBantuan,
      koordinatRumah: coords,
      fotoAwal0: fotoAwal,
      fotoAkhir100: fotoAkhir,
      inputBy: initialValues?.inputBy || userEmail || 'budijatmiko1108@gmail.com',
      waktuInput: new Date().toISOString()
    };

    onSubmit(payload);
  };

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-6 p-1 max-w-7xl mx-auto items-start">
      {/* SECTION 1: Form Inputs & Validations */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col">
        {/* PUPR & AppSheet Style Header */}
        <div className="bg-gradient-to-r from-blue-700 to-indigo-950 text-white p-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-orange-500 fill-white flex items-center justify-center font-extrabold text-sm shadow-sm text-yellow-300">PUPR</div>
            <div>
              <h3 className="text-sm font-black tracking-wider uppercase">Si-Petah AppSheet Client</h3>
              <p className="text-[10px] text-blue-200 font-medium">Bilik Form Input &amp; Validasi Lapangan</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[9px] font-bold tracking-wider rounded-md bg-white/20 border border-white/20 uppercase">
              {initialValues ? 'Mode Koreksi' : 'Sesi Aktif'}
            </span>
          </div>
        </div>

        {/* Info banner explaining AppSheet triggers */}
        <div className="bg-orange-50 border-b border-orange-100 px-4 py-3 text-xs text-orange-850 flex gap-2 items-start font-sans">
          <svg className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <span className="font-bold">Ecosystem Automation:</span> Form ini menyimulasikan pendaftaran data AppSheet seluler. Menghasilkan ID unik otomatis, mengecek kesesuaian digit NIK, mencatat email operator, dan menyinkronkan koordinat GPS secara real-time.
          </div>
        </div>

        {/* Main interactive form */}
        <form onSubmit={handleFormSubmit} className="p-5 space-y-4 font-sans text-xs">
          {/* Row 1: ID & Anggaran */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">ID_Penerima <span className="text-slate-400 font-normal">(UNIQUEID)</span></label>
              <input
                type="text"
                disabled
                value={id}
                className="w-full bg-slate-50 border border-slate-200 text-slate-500 rounded px-2.5 py-1.5 font-mono select-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Tahun Anggaran <span className="text-red-500">*</span></label>
              <select
                value={tahunAnggaran}
                onChange={(e) => setTahunAnggaran(Number(e.target.value))}
                className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:border-indigo-600 outline-hidden"
              >
                {LIST_TAHUN_ANGGARAN.map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Program & SK Bupati */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Jenis Program <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['BSRS', 'BSPS', 'TMMD', 'BSRS-ALADIN'] as const).map(prog => (
                  <button
                    key={prog}
                    type="button"
                    onClick={() => setJenisProgram(prog)}
                    className={`px-2 py-1.5 rounded border text-center font-bold font-sans transition-colors ${
                      jenisProgram === prog
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {prog}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">No SK Bupati <span className="text-slate-400 font-normal">(Otomatis/Dapat Diubah)</span></label>
              <input
                type="text"
                value={noSKBupati}
                onChange={(e) => setNoSKBupati(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:border-indigo-600 outline-hidden font-mono"
                placeholder="No SK Bupati"
              />
            </div>
          </div>

          {/* Row 3: Nama Penerima & NIK */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Nama Penerima Bantuan <span className="text-red-500">*</span></label>
              <input
                type="text"
                value={namaPenerima}
                onChange={(e) => handleNamaChange(e.target.value)}
                className={`w-full bg-white border rounded px-2.5 py-1.5 focus:border-indigo-600 outline-hidden uppercase font-semibold ${
                  validationErrors.namaPenerima ? 'border-red-500 bg-red-50/20' : 'border-slate-200'
                }`}
                placeholder="NAMA LENGKAP (KAPITAL)"
              />
              {validationErrors.namaPenerima && (
                <p className="text-red-500 text-[10px] mt-1 font-bold">⚠️ {validationErrors.namaPenerima}</p>
              )}
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Nomor Induk Kependudukan (NIK) <span className="text-red-500">* (16 Angka)</span></label>
              <input
                type="text"
                maxLength={16}
                value={nik}
                onChange={(e) => setNik(e.target.value.replace(/\D/g, ''))} // Numeric parsing only
                className={`w-full bg-white border rounded px-2.5 py-1.5 focus:border-indigo-600 outline-hidden font-mono ${
                  validationErrors.nik ? 'border-red-500 bg-red-50/20' : 'border-slate-200'
                }`}
                placeholder="9101xxxxxxxxxxxx"
              />
              {validationErrors.nik && (
                <p className="text-red-500 text-[10px] mt-1 font-bold">⚠️ {validationErrors.nik}</p>
              )}
              {!validationErrors.nik && nik && (
                <p className={`text-[9px] mt-1 font-semibold ${nik.length === 16 ? 'text-green-600' : 'text-slate-400'}`}>
                  Panjang Karakter NIK: {nik.length}/16 {nik.length === 16 && '✓'}
                </p>
              )}
            </div>
          </div>

          {/* Row 4: No KK & Kategori Bantuan */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">No Kartu Keluarga (KK) <span className="text-slate-400 font-normal">(Opsional)</span></label>
              <input
                type="text"
                maxLength={16}
                value={noKK}
                onChange={(e) => setNoKK(e.target.value.replace(/\D/g, ''))}
                className={`w-full bg-white border rounded px-2.5 py-1.5 focus:border-indigo-600 outline-hidden font-mono ${
                  validationErrors.noKK ? 'border-red-500 bg-red-50/20' : 'border-slate-200'
                }`}
                placeholder="9101xxxxxxxxxxxx"
              />
              {validationErrors.noKK && (
                <p className="text-red-500 text-[10px] mt-1 font-bold">⚠️ {validationErrors.noKK}</p>
              )}
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Kategori Bantuan <span className="text-red-500">*</span></label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setKategoriBantuan('PB')}
                  className={`p-2 rounded border text-left flex flex-col justify-between transition-all ${
                    kategoriBantuan === 'PB'
                      ? 'bg-red-50 border-rose-500 ring-1 ring-rose-500'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-extrabold text-rose-700 text-xs">PB</span>
                  <span className="text-[9px] text-slate-500 mt-0.5">Pembangunan Baru</span>
                </button>
                <button
                  type="button"
                  onClick={() => setKategoriBantuan('PK')}
                  className={`p-2 rounded border text-left flex flex-col justify-between transition-all ${
                    kategoriBantuan === 'PK'
                      ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-extrabold text-emerald-700 text-xs">PK</span>
                  <span className="text-[9px] text-slate-500 mt-0.5">Peningkatan Kualitas</span>
                </button>
              </div>
            </div>
          </div>

          {/* Row 5: Distrik & Kampung (Cascade dropdown) */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Distrik <span className="text-red-500">*</span></label>
              <select
                value={selectedDistrik}
                onChange={(e) => setSelectedDistrik(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:border-indigo-600 outline-hidden font-semibold"
              >
                {JALUR_DISTRIK.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Kampung / Kelurahan <span className="text-red-500">*</span></label>
              <select
                value={selectedKampung}
                onChange={(e) => setSelectedKampung(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:border-indigo-600 outline-hidden"
              >
                {(DAFTAR_KAMPUNG[selectedDistrik] || []).map(k => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 6: Alamat Lengkap */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Alamat Lengkap Rumah <span className="text-red-500">* (Nama Jalan, RT/RW)</span></label>
            <textarea
              value={alamatLengkap}
              onChange={(e) => setAlamatLengkap(e.target.value)}
              rows={2}
              className={`w-full bg-white border rounded px-2.5 py-1.5 focus:border-indigo-600 outline-hidden ${
                validationErrors.alamatLengkap ? 'border-red-500 bg-red-50/20' : 'border-slate-200'
              }`}
              placeholder="Contoh: Jl. Ahmad Yani No. 12, RT 01 / RW 02"
            />
            {validationErrors.alamatLengkap && (
              <p className="text-red-500 text-[10px] mt-1 font-bold">⚠️ {validationErrors.alamatLengkap}</p>
            )}
          </div>

          {/* Row 7: Coordinates Inputs / Geotag details */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-extrabold text-slate-800 text-xs">Koordinat Rumah (Geotagging LatLong)</span>
              <span className="text-[10px] text-amber-600 font-bold uppercase">Ubah Lewat Geser Pin Peta di Samping</span>
            </div>
            <div className="grid grid-cols-2 gap-3 font-mono">
              <div>
                <span className="text-[9px] text-slate-400 block font-bold mb-0.5">Latitude (Sintang)</span>
                <input
                  type="number"
                  step="0.000001"
                  value={coords.lat}
                  onChange={(e) => setCoords({ ...coords, lat: Number(e.target.value) })}
                  className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs"
                />
              </div>
              <div>
                <span className="text-[9px] text-slate-400 block font-bold mb-0.5">Longitude (Bujur)</span>
                <input
                  type="number"
                  step="0.000001"
                  value={coords.lng}
                  onChange={(e) => setCoords({ ...coords, lng: Number(e.target.value) })}
                  className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Row 8: Attachment Photos Upload simulating camera */}
          <div className="grid grid-cols-2 gap-4">
            {/* Foto Awal 0% */}
            <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 flex flex-col">
              <span className="font-bold text-slate-700 block mb-1">Foto Kondisi Awal (0%)</span>
              <div className="border border-dashed border-slate-300 rounded bg-white p-2 flex flex-col items-center justify-center min-h-[90px] relative overflow-hidden group">
                <img src={fotoAwal} className="h-20 w-full object-contain rounded border border-slate-100" />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity flex-col gap-1">
                  <label className="cursor-pointer bg-white text-slate-800 font-extrabold text-[9px] px-2 py-1 rounded shadow-md hover:bg-slate-100 transition-colors">
                    Pilih File Foto
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => triggerPhotoUpload('awal', e.target.files?.[0] || null)}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setFotoAwal(FOTO_MOCK_AWAL)}
                    className="bg-red-650 hover:bg-red-700 text-white font-bold text-[9px] px-2 py-0.5 rounded transition-colors"
                  >
                    Reset Visual
                  </button>
                </div>
              </div>
              <span className="text-[9px] text-slate-400 mt-1 italic block text-center">Fisik Awal sebelum renovasi</span>
            </div>

            {/* Foto Akhir 100% */}
            <div className="border border-slate-200 rounded-lg p-3 bg-slate-50 flex flex-col">
              <span className="font-bold text-slate-700 block mb-1">Foto Kondisi Akhir (100%)</span>
              <div className="border border-dashed border-slate-300 rounded bg-white p-2 flex flex-col items-center justify-center min-h-[90px] relative overflow-hidden group">
                <img src={fotoAkhir} className="h-20 w-full object-contain rounded border border-slate-100" />
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity flex-col gap-1">
                  <label className="cursor-pointer bg-white text-slate-800 font-extrabold text-[9px] px-2 py-1 rounded shadow-md hover:bg-slate-100 transition-colors">
                    Pilih File Foto
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => triggerPhotoUpload('akhir', e.target.files?.[0] || null)}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setFotoAkhir(FOTO_MOCK_AKHIR)}
                    className="bg-red-650 hover:bg-red-700 text-white font-bold text-[9px] px-2 py-0.5 rounded transition-colors"
                  >
                    Reset Visual
                  </button>
                </div>
              </div>
              <span className="text-[9px] text-slate-400 mt-1 italic block text-center">Hasil pengerjaan bedah rumah</span>
            </div>
          </div>

          {/* Row 9: Automated operator metadata */}
          <div className="pt-2 border-t border-slate-150 grid grid-cols-2 gap-4 text-[10px] text-slate-500 font-medium font-mono">
            <div>
              <span>Input_By:</span>
              <span className="block text-slate-700 overflow-ellipsis overflow-hidden select-none font-bold">{initialValues?.inputBy || userEmail || 'budijatmiko1108@gmail.com'}</span>
            </div>
            <div className="text-right">
              <span>Waktu_Input:</span>
              <span className="block text-slate-700 font-bold">{initialValues ? 'Koreksi Real-Time' : 'Otomatis (NOW)'}</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-4 border-t border-slate-100 flex justify-end gap-3 font-sans">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors border border-slate-200"
              >
                Batal
              </button>
            )}
            <button
              type="submit"
              className="px-6 py-2 bg-blue-650 hover:bg-blue-700 active:bg-blue-800 text-white font-black rounded-lg transition-colors shadow-sm tracking-wider uppercase"
            >
              {initialValues ? 'Update Data (Sinkronkan)' : 'Simpan Penerima (Simpan)'}
            </button>
          </div>
        </form>
      </div>

      {/* SECTION 2: Live Geotag Map Picker */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col h-full self-stretch min-h-[500px] lg:min-h-0 lg:h-[685px]">
        <div className="bg-slate-900 text-white p-4 flex justify-between items-center">
          <div>
            <h3 className="text-sm font-black tracking-wider uppercase">Pemetik Lokasi Geospasial (Interactive Maps)</h3>
            <p className="text-[10px] text-slate-400">Tentukan letak geografis rumah penerima dengan tingkat akurasi tinggi</p>
          </div>
          <span className="px-2 py-0.5 text-[9px] font-bold rounded bg-amber-500 text-slate-950 uppercase select-none">
            Google Maps API Integration
          </span>
        </div>
        <div className="grow relative bg-slate-100 h-[400px] lg:h-auto min-h-0">
          <MapComponent
            data={[]}
            selectedDistrik="ALL"
            selectedYear="ALL"
            selectedCategory="ALL"
            selectedProgram="ALL"
            isGeotagMode={true}
            geotaggedCoords={coords}
            onGeotagCoordsChange={setCoords}
          />
        </div>
        <div className="p-3 bg-slate-50 border-t border-slate-200">
          <div className="flex items-start gap-2.5 text-xs text-slate-600">
            <svg className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <div className="text-[11px] leading-relaxed">
              <span className="font-extrabold text-slate-900 block">Pemberitahuan Geotagging:</span>
              Geser penunjuk peta ke atas atap rumah atau gunakan lokasi GPS sensor gawai Anda. Perubahan koordinat akan memperbarui isian Latitude dan Longitude secara instan saat disimpan ke dalam spreadsheet.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
