export interface PenerimaBantuan {
  id: string; // ID_Penerima, Text (unique)
  tahunAnggaran: number; // Tahun_Anggaran (2019 - 2026)
  jenisProgram: string; // Jenis_Program (e.g. RTLH, Rumah Baru, PSU Perumahan)
  noSKBupati: string; // No_SK_Bupati
  namaPenerima: string; // Nama_Penerima (Uppercase, Required)
  nik: string; // NIK (16 Digits)
  noKK: string; // No_KK (16 Digits, Optional)
  alamatLengkap: string; // Alamat_Lengkap
  kampungKelurahan: string; // Kampung_Kelurahan
  distrik: string; // Distrik
  kategoriBantuan: 'PB' | 'PK'; // Kategori_Bantuan: PB (Pembangunan Baru), PK (Peningkatan Kualitas)
  koordinatRumah: { lat: number; lng: number }; // Koordinat_Rumah (LatLong)
  fotoAwal0: string; // Foto_Awal_0 (base64 or URL)
  fotoAkhir100: string; // Foto_Akhir_100 (base64 or URL)
  fotoAtap?: string; // Foto Atap
  fotoDinding?: string; // Foto Dinding
  fotoLantai?: string; // Foto Lantai
  inputBy: string; // Input_By (User email)
  waktuInput: string; // Waktu_Input (ISO string)
}

export type DistrikList = 'Karas' | 'Fakfak Timur' | 'Fakfak Timur Tengah' | 'Fakfak Tengah' | 'Fakfak' | 'Pariwari' | 'Fakfak Barat' | 'Wartutin' | 'Kayauni' | 'Kokas' | 'Teluk Patipi' | 'Furwagi' | 'Arguni' | 'Kramongmongga' | 'Mbahamdandara' | 'Bomberay' | 'Tomage';

export interface DistrikSummary {
  name: string;
  penerimaCount: number;
  pbCount: number;
  pkCount: number;
  totalAnggaranEstimation: number;
}
