# BLUEPRINT SISTEM INFORMASI "SI-PETAH"
### Sistem Informasi Penerima Bantuan Perumahan & Geospatial Terpadu - Dinas PUPR Kabupaten Fakfak

---

## 1. Ringkasan Eksekutif & Karakteristik Platform
**Si-Petah** (Sistem Informasi Penerima Bantuan Perumahan) adalah platform geoportal interaktif dan manajemen database terintegrasi yang dirancang untuk memetakan, mendokumentasikan, serta menganalisis pendistribusian program bantuan perumahan (Pembangunan Baru / PB & Peningkatan Kualitas / PK) oleh Dinas Pekerjaan Umum dan Penataan Ruang (PUPR) Kabupaten Fakfak. 

Platform ini menggabungkan kemudahan pendaftaran bergaya lapangan (AppSheet-Style), rekapitulasi database tabular yang andal, visualisasi dasbor analitik kaya media (Looker Studio-Style), galeri progres fisik rekonstruksi rumah sebelum/sesudah, dan WebGIS interaktif presisi tinggi.

---

## 2. Arsitektur & Teknologi Sistem
*   **Kerangka Kerja Frontend:** React 19 + Vite (HMR-Optimized)
*   **Bahasa Pemrograman:** TypeScript (Strict Type Safety)
*   **Mesin Desain & UI:** Tailwind CSS v4 + Framer Motion (Transisi Layar Animatis Sekelas Dashboard Profesional)
*   **Sistem Navigasi & Ikon:** Lucide React
*   **Mesin Pemeta Geospasial (WebGIS):**
    *   **Primer:** Leaflet Map Engine (Peta satelit & jalan dengan integrasi OpenStreetMap)
    *   **Pelindung Kegagalan (Fallback Master):** High-Fidelity SVG Interactive Vector Canvas (Menjamin geoportal tetap berfungsi interaktif meskipun dalam kondisi offline tanpa koneksi internet).

---

## 3. Batas Geografis Kabupaten Fakfak (Presisi Geospasial)
Peta spasial dirancang khusus agar terfokus penuh pada batas administrasi ekstrem Kabupaten Fakfak yang divalidasi sesuai koordinat berikut:
*   **Titik Utara:**  2°30'58" LS (-2.51611) ; 132°41'11" BT (132.68639)
*   **Titik Selatan:** 3°57'51" LS (-3.96417) ; 132°41'11" BT (132.68639)
*   **Titik Barat:**   3°14'25" LS (-3.24028) ; 131°53'03" BT (131.88417)
*   **Titik Timur:**   3°14'25" LS (-3.24028) ; 133°29'19" BT (133.48861)

**Batas Wilayah Map Bounds (Leaflet & Fallback):**
*   **Barat Daya (SW):** `L.latLng(-3.96417, 131.88417)`
*   **Timur Laut (NE):** `L.latLng(-2.51611, 133.48861)`

---

## 4. Struktur Schema Data Utama (`PenerimaBantuan`)
Didefinisikan di `/src/types.ts` dengan perlindungan tipe data tingkat tinggi:

```typescript
export interface PenerimaBantuan {
  id: string;                  // ID Penerima (Format Unik)
  tahunAnggaran: number;       // Tahun Anggaran (e.g., 2019 - 2026)
  jenisProgram: string;        // Jenis Program (RTLH, Rumah Baru, PSU)
  noSKBupati: string;          // No. SK Bupati Penetapan Penerima
  namaPenerima: string;        // Nama Penerima (Sistem Kapital Otomatis)
  nik: string;                 // Nomor Induk Kependudukan (16 Digit)
  noKK: string;                // Nomor Kartu Keluarga (16 Digit, Opsional)
  alamatLengkap: string;       // Alamat Domisili Sesuai Lapangan
  kampungKelurahan: string;    // Nama Kampung / Desa Terdaftar
  distrik: string;             // Nama Distrik (17 Distrik Terdaftar)
  kategoriBantuan: 'PB' | 'PK';// Kategori: PB (Pembangunan Baru), PK (Peningkatan Kualitas)
  koordinatRumah: {            // Koordinat Georeference Lapangan
    lat: number; 
    lng: number; 
  }; 
  fotoAwal0: string;           // Dokumentasi 0% (Base64 atau URL Mock)
  fotoAkhir100: string;        // Dokumentasi Selesai 100%
  fotoAtap?: string;           // Detail Fisik Atap
  fotoDinding?: string;        // Detail Fisik Dinding
  fotoLantai?: string;         // Detail Fisik Lantai
  inputBy: string;             // Email Petugas Lapangan/Verifikator
  waktuInput: string;          // Timestamp Waktu Pengisian Data (ISOString)
}
```

---

## 5. Sinkronisasi Regional: 17 Distrik & Kampung (Sesuai Konfigurasi Si-Petah)
Platform menyajikan filter regional berlapis yang telah disesuaikan secara autentik dengan peta administratif Kabupaten Fakfak:

1.  **Distrik Karas:**
    *   *Kampung:* Antalisa, Faur, Kiaba, Malakuli, Mas Tarak, Tuberwasak.
2.  **Distrik Fakfak Timur:**
    *   *Kampung:* Kiria Bisa, Saharei, Sanggram, Tunas Gain, Urat, Weri.
3.  **Distrik Fakfak Timur Tengah:**
    *   *Kampung:* Kalamanuk, Kotam, Krabelang, Kwama, Wambar, Wambar Timur, Waserat, Wayati, Wayati Barat, Wayati Timur.
4.  **Distrik Fakfak Tengah:**
    *   *Kampung:* Air Besar, Brongkendik, Hambrangkendik, Kanantare, Katemba, Kayu Merah, Mandopma, Nemewikarya, Pasir Putih, Pirma, Raduria, Sakartemin, Unipokpok, danaweria.
5.  **Distrik Fakfak:**
    *   *Kampung:* fakfak utara, fakfak selatan, gewerpe, lusiperi, wrikapal.
6.  **Distrik Pariwari:**
    *   *Kampung:* Kapaurtutin, Sekban, Sekru, Sukuru Tuare, Tanama, Torea, dulanpokpok, wagom, wagom utara.
7.  **Distrik Fakfak Barat:**
    *   *Kampung:* Kiat, Kwuhkendak, Pahger Nkindik, Porum, Purwahab Tonggo, Purwasak, Werba, Werba Utara, Wurkendik.
8.  **Distrik Wartutin:**
    *   *Kampung:* Kamandur Tetar, Siboru, Sipatnanam, Wartutin, Werabuan, Werpigan.
9.  **Distrik Kayauni:**
    *   *Kampung:* Homorkokma, Kaburbur, Kayuni, Kuagas, Mananmur, Pattukar, Rangkendak, Ubadari, Warpa.
10. **Distrik Kokas:**
    *   *Kampung:* Batufiafas, Kampung Baru, Kimina Kra, Kinam, Kriawaswas, Mambunibuni, Mandoni, Masina, Pang Wadar, Patimburak, Sekar, Sisir, Sosar, Ugar.
11. **Distrik Teluk Patipi:**
    *   *Kampung:* Adora, Bisa, Degen, Mawar, Muhri, Offie, Patipi Pasir, Patipi Pulau, Puar, Sum, Tetar, Tibatibananam, Us.
12. **Distrik Furwagi:**
    *   *Kampung:* Gar, Rumbati, Salakiti, Sengkiti, Tanehamur, Tawar, Twootkindik, Werfra.
13. **Distrik Arguni:**
    *   *Kampung:* andamata, fior, furir, arguni, taver.
14. **Distrik Kramongmongga:**
    *   *Kampung:* Bahbadan, Gewab, Kramongmongga, Kwamkwamur, Mamur, Mbaham Ma Youn, Nembukteb, Pikpik, Tentreda, Wargep.
15. **Distrik Mbahamdandara:**
    *   *Kampung:* Darembang, Goras, Goras Selatan, Mbahamdandra, Mitimber, Waremu, Wos.
16. **Distrik Bomberay:**
    *   *Kampung:* Bumi Moroh Indah, Mekarsari, Onim Jaya, Onimsari, Pinang Agung, Tesha, Wono Rejo.
17. **Distrik Tomage:**
    *   *Kampung:* Mbima Jaya, Otoweri, Salawier, Tomage, Wammar, Wamosan, Warisa Mulya, Wasa Mulya, Wonodadi Mulya.

---

## 6. Fitur Unggulan Si-Petah

### A. Fitur Geoportal (Peta Sebaran Interaktif)
1.  **Marker Khusus Bergaris (Dynamic Home Pins):** 
    *   Semua titik koordinat hunian digambarkan sebagai pin lokasi khusus yang mencolok dengan ikon rumah (`house SVG`) di dalamnya.
    *   Warna pin bervariasi secara otomatis berdasarkan program intervensi perumahan penerima (misal: Hijau/Indigo untuk bantuan tipe tertentu).
    *   Dilengkapi dengan **efek pulsasi cahaya (glowing ping/pulse animation)** di bagian bawah pinpoint untuk menaikkan nilai keterbacaan peta.
2.  **Popup Informasi Terintegrasi:** Berisi profil rinci penerima bantuan, progres fisik perbaikan, foto dokumentasi, dan integrasi tombol akses modifikasi cepat.

### B. Fitur AppSheet Input Lapangan (Pendaftaran & Modifikasi)
*   Sistem pendaftaran dan pengisian data verifikasi penerima baru, terhubung dengan modul validasi koordinat GPS dari perangkat lapangan secara *lazy-loaded*.
*   Mendukung pengunggahan multi-foto progress fisik secara visual (Tahap Awal 0%, Proses 50%, Selesai 100%, detail struktural Atap, Dinding, Lantai) dengan antarmuka seret-dan-lepas (*drag-and-drop*).

### C. Konsol Database & Fitur Aksi Instan (Hapus Data)
*   Daftar rekapitulasi data yang menyajikan ringkasan seluruh riwayat program bantuan.
*   **Fitur Penghapusan Instan (Aksi Hapus Aktif):** Pengguna dapat menghapus baris data penerima kapan saja langsung dari tombol aksi hapus (dilengkapi dengan sistem konfirmasi ganda pencegah salah klik tak sengaja) untuk pemutakhiran data secara instan.

### D. Looker Studio Analitik & Pelaporan
*   Dasbor statistik interaktif bertukar bagan dinamis untuk persentase realisasi anggaran dan pembagian kategori program bantuan (PB/PK).
*   Sistem ekspor instan berformat Excel XLSX / CSV untuk pembuatan laporan formal kedinasan Dinas PUPR Fakfak secara cepat.
