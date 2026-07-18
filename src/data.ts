import { PenerimaBantuan } from './types';

// Centered on Fakfak region with realistic coordinates
export const JALUR_DISTRIK = [
  'Karas',
  'Fakfak Timur',
  'Fakfak Timur Tengah',
  'Fakfak Tengah',
  'Fakfak',
  'Pariwari',
  'Fakfak Barat',
  'Wartutin',
  'Kayauni',
  'Kokas',
  'Teluk Patipi',
  'Furwagi',
  'Arguni',
  'Kramongmongga',
  'Mbahamdandara',
  'Bomberay',
  'Tomage'
];

export const DAFTAR_KAMPUNG: Record<string, string[]> = {
  'Karas': ['Antalisa', 'Faur', 'Kiaba', 'Malakuli', 'Mas Tarak', 'Tuberwasak'],
  'Fakfak Timur': ['Kiria Bisa', 'Saharei', 'Sanggram', 'Tunas Gain', 'Urat', 'Weri'],
  'Fakfak Timur Tengah': ['Kalamanuk', 'Kotam', 'Krabelang', 'Kwama', 'Wambar', 'Wambar Timur', 'Waserat', 'Wayati', 'Wayati Barat', 'Wayati Timur'],
  'Fakfak Tengah': ['Air Besar', 'Brongkendik', 'Hambrangkendik', 'Kanantare', 'Katemba', 'Kayu Merah', 'Mandopma', 'Nemewikarya', 'Pasir Putih', 'Pirma', 'Raduria', 'Sakartemin', 'Unipokpok', 'danaweria'],
  'Fakfak': ['fakfak utara', 'fakfak selatan', 'gewerpe', 'lusiperi', 'wrikapal'],
  'Pariwari': ['Kapaurtutin', 'Sekban', 'Sekru', 'Sukuru Tuare', 'Tanama', 'Torea', 'dulanpokpok', 'wagom', 'wagom utara'],
  'Fakfak Barat': ['Kiat', 'Kwuhkendak', 'Pahger Nkindik', 'Porum', 'Purwahab Tonggo', 'Purwasak', 'Werba', 'Werba Utara', 'Wurkendik'],
  'Wartutin': ['Kamandur Tetar', 'Siboru', 'Sipatnanam', 'Wartutin', 'Werabuan', 'Werpigan'],
  'Kayauni': ['Homorkokma', 'Kaburbur', 'Kayuni', 'Kuagas', 'Mananmur', 'Pattukar', 'Rangkendak', 'Ubadari', 'Warpa'],
  'Kokas': ['Batufiafas', 'Kampung Baru', 'Kimina Kra', 'Kinam', 'Kriawaswas', 'Mambunibuni', 'Mandoni', 'Masina', 'Pang Wadar', 'Patimburak', 'Sekar', 'Sisir', 'Sosar', 'Ugar'],
  'Teluk Patipi': ['Adora', 'Bisa', 'Degen', 'Mawar', 'Muhri', 'Offie', 'Patipi Pasir', 'Patipi Pulau', 'Puar', 'Sum', 'Tetar', 'Tibatibananam', 'Us'],
  'Furwagi': ['Gar', 'Rumbati', 'Salakiti', 'Sengkiti', 'Tanehamur', 'Tawar', 'Twootkindik', 'Werfra'],
  'Arguni': ['andamata', 'fior', 'furir', 'arguni', 'taver'],
  'Kramongmongga': ['Bahbadan', 'Gewab', 'Kramongmongga', 'Kwamkwamur', 'Mamur', 'Mbaham Ma Youn', 'Nembukteb', 'Pikpik', 'Tentreda', 'Wargep'],
  'Mbahamdandara': ['Darembang', 'Goras', 'Goras Selatan', 'Mbahamdandra', 'Mitimber', 'Waremu', 'Wos'],
  'Bomberay': ['Bumi Moroh Indah', 'Mekarsari', 'Onim Jaya', 'Onimsari', 'Pinang Agung', 'Tesha', 'Wono Rejo'],
  'Tomage': ['Mbima Jaya', 'Otoweri', 'Salawier', 'Tomage', 'Wammar', 'Wamosan', 'Warisa Mulya', 'Wasa Mulya', 'Wonodadi Mulya']
};

const currentYear = new Date().getFullYear();

// Dynamically generate the list of financial years starting from 2019 up to current year
export const LIST_TAHUN_ANGGARAN: number[] = [];
for (let y = 2019; y <= currentYear; y++) {
  LIST_TAHUN_ANGGARAN.push(y);
}

export const SK_TEMPLATES: Record<number, string> = {};
LIST_TAHUN_ANGGARAN.forEach((y) => {
  if (y === currentYear) {
    SK_TEMPLATES[y] = `600.2-315/PUPR-${y}`;
  } else {
    const offset = currentYear - y;
    if (offset === 1) {
      SK_TEMPLATES[y] = `600.2-307 Tahun ${y}`;
    } else if (offset === 2) {
      SK_TEMPLATES[y] = `600.2-280 Tahun ${y}`;
    } else if (offset === 3) {
      SK_TEMPLATES[y] = `600.2-114 Tahun ${y}`;
    } else if (offset === 4) {
      SK_TEMPLATES[y] = `600.1-085 Tahun ${y}`;
    } else {
      SK_TEMPLATES[y] = `600.2-${100 + (y - 2019)} Tahun ${y}`;
    }
  }
});

// Premium, high-quality descriptive illustrative SVGs for house status progression (Sebelum, Proses, Sesudah)
export const FOTO_MOCK_AWAL = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260" fill="none"><rect width="400" height="260" fill="%23efe5da"/><path d="M40 220 L360 220 L360 140 L40 140 Z" fill="%23b89070" stroke="%236e4f3a" stroke-width="3"/><path d="M20 140 L200 40 L380 140 Z" fill="%238a3e25" stroke="%235a2614" stroke-width="3"/><rect x="65" y="150" width="40" height="70" fill="%23513a29" stroke="%23302015" stroke-width="2"/><line x1="90" y1="185" x2="95" y2="185" stroke="%23fbbf24" stroke-width="4"/><rect x="230" y="155" width="60" height="40" fill="%233e2511" stroke="%23302015" stroke-width="2"/><line x1="230" y1="175" x2="290" y2="175" stroke="%235a2614" stroke-width="1.5"/><line x1="260" y1="155" x2="260" y2="195" stroke="%235a2614" stroke-width="1.5"/><line x1="40" y1="220" x2="360" y2="220" stroke="%233a2818" stroke-width="5"/><rect x="140" y="155" width="50" height="65" fill="%239c6d48" stroke="%23513a29" opacity="0.6"/><text x="110" y="245" fill="%237f1d1d" font-family="sans-serif" font-size="12" font-weight="extrabold">KONDISI AWAL (REHAB TOTAL)</text></svg>`;

export const FOTO_MOCK_PROSES = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260" fill="none"><rect width="400" height="260" fill="%23cbd5e1"/><rect x="40" y="130" width="320" height="90" fill="%23f1f5f9" stroke="%2364748b" stroke-width="2"/><path d="M40 130 L220 130 L220 220 L40 220 Z M220 130 L360 130 L360 220 L220 220 Z" fill="none" stroke="%2394a3b8" stroke-dasharray="4 4"/><rect x="60" y="130" width="30" height="90" fill="%23ea580c" opacity="0.8" stroke="%23c2410c"/><rect x="110" y="130" width="30" height="90" fill="%23ea580c" opacity="0.8" stroke="%23c2410c"/><rect x="250" y="130" width="30" height="90" fill="%23ea580c" opacity="0.8" stroke="%23c2410c"/><rect x="300" y="130" width="30" height="90" fill="%23ea580c" opacity="0.8" stroke="%23c2410c"/><rect x="150" y="145" width="50" height="40" fill="%23e2e8f0" stroke="%2364748b" stroke-width="1.5"/><path d="M40 130 L200 45 L360 130" stroke="%23475569" stroke-width="4" fill="none"/><line x1="200" y1="45" x2="200" y2="130" stroke="%23475569" stroke-width="2"/><line x1="120" y1="88" x2="120" y2="130" stroke="%23475569" stroke-width="2"/><line x1="280" y1="88" x2="280" y2="130" stroke="%23475569" stroke-width="2"/><text x="100" y="245" fill="%23b45309" font-family="sans-serif" font-size="12" font-weight="extrabold">PROSES PELAKSANAAN (FISIK 50%)</text></svg>`;

export const FOTO_MOCK_AKHIR = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260" fill="none"><rect width="400" height="260" fill="%23f0fdf4"/><rect x="40" y="120" width="320" height="100" fill="%23f8fafc" stroke="%230284c7" stroke-width="3"/><path d="M20 120 L200 30 L380 120 Z" fill="%2316a34a" stroke="%2315803d" stroke-width="3"/><rect x="70" y="130" width="45" height="90" fill="%23ea580c" stroke="%23b45309" stroke-width="2.5"/><line x1="100" y1="175" x2="105" y2="175" stroke="%23fbbf24" stroke-width="3"/><rect x="190" y="140" width="70" height="50" fill="%23e0f2fe" stroke="%230284c7" stroke-width="2"/><line x1="225" y1="140" x2="225" y2="190" stroke="%230284c7" stroke-width="1.5"/><line x1="190" y1="165" x2="260" y2="165" stroke="%230284c7" stroke-width="1.5"/><circle cx="20" cy="40" r="12" fill="%23fbbf24" opacity="0.8"/><text x="120" y="245" fill="%2316e24a" font-family="sans-serif" font-size="12" font-weight="extrabold" fill-opacity="1">SELESAI 100% LAYAK HUNI</text></svg>`;

export const FOTO_MOCK_ATAP = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260" fill="none"><rect width="400" height="260" fill="%23f0f9ff"/><path d="M50 180 L200 60 L350 180 Z" fill="%233b82f6" stroke="%231d4ed8" stroke-width="4"/><line x1="80" y1="156" x2="320" y2="156" stroke="%2393c5fd" stroke-width="2"/><line x1="120" y1="124" x2="280" y2="124" stroke="%2393c5fd" stroke-width="2"/><line x1="160" y1="92" x2="240" y2="92" stroke="%2393c5fd" stroke-width="2"/><text x="110" y="230" fill="%231e3a8a" font-family="sans-serif" font-size="12" font-weight="extrabold">DOKUMENTASI STRUKTUR ATAP</text></svg>`;

export const FOTO_MOCK_DINDING = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260" fill="none"><rect width="400" height="260" fill="%23f1f5f9"/><rect x="50" y="50" width="300" height="150" fill="%23cbd5e1" stroke="%23475569" stroke-width="3"/><line x1="50" y1="100" x2="350" y2="100" stroke="%2394a3b8" stroke-width="2"/><line x1="50" y1="150" x2="350" y2="150" stroke="%2394a3b8" stroke-width="2"/><line x1="100" y1="50" x2="100" y2="100" stroke="%2394a3b8" stroke-width="1.5"/><line x1="200" y1="50" x2="200" y2="100" stroke="%2394a3b8" stroke-width="1.5"/><line x1="300" y1="50" x2="300" y2="100" stroke="%2394a3b8" stroke-width="1.5"/><line x1="150" y1="100" x2="150" y2="150" stroke="%2394a3b8" stroke-width="1.5"/><line x1="250" y1="100" x2="250" y2="150" stroke="%2394a3b8" stroke-width="1.5"/><text x="100" y="230" fill="%23334155" font-family="sans-serif" font-size="12" font-weight="extrabold">DOKUMENTASI STRUKTUR DINDING</text></svg>`;

export const FOTO_MOCK_LANTAI = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260" fill="none"><rect width="400" height="260" fill="%23fcfcfc"/><rect x="60" y="40" width="280" height="160" fill="%23e2e8f0" stroke="%2364748b" stroke-width="3"/><line x1="130" y1="40" x2="130" y2="200" stroke="%23cbd5e1" stroke-width="2"/><line x1="200" y1="40" x2="200" y2="200" stroke="%23cbd5e1" stroke-width="2"/><line x1="270" y1="40" x2="270" y2="200" stroke="%23cbd5e1" stroke-width="2"/><line x1="60" y1="80" x2="340" y2="80" stroke="%23cbd5e1" stroke-width="2"/><line x1="60" y1="120" x2="340" y2="120" stroke="%23cbd5e1" stroke-width="2"/><line x1="60" y1="160" x2="340" y2="160" stroke="%23cbd5e1" stroke-width="2"/><text x="110" y="230" fill="%23475569" font-family="sans-serif" font-size="12" font-weight="extrabold">DOKUMENTASI STRUKTUR LANTAI</text></svg>`;

export const HISTORICAL_DATA: PenerimaBantuan[] = [
  {
    id: `REC-${currentYear}-01`,
    tahunAnggaran: currentYear,
    jenisProgram: "RTLH",
    noSKBupati: `600.2-315/PUPR-${currentYear}`,
    namaPenerima: "AHMAD YANI",
    nik: "92010101010001",
    noKK: "9201011210100012",
    alamatLengkap: "Jalan Hasanuddin Kp. Raduria Distrik Fakfak Tengah, RT 02",
    kampungKelurahan: "Raduria",
    distrik: "Fakfak Tengah",
    kategoriBantuan: "PK",
    koordinatRumah: { lat: -2.9152, lng: 132.3054 },
    fotoAwal0: FOTO_MOCK_AWAL,
    fotoAkhir100: FOTO_MOCK_AKHIR,
    inputBy: "admin.pupr@fakfakkab.go.id",
    waktuInput: new Date().toISOString()
  },
  {
    id: `REC-${currentYear}-02`,
    tahunAnggaran: currentYear,
    jenisProgram: "Rumah Baru",
    noSKBupati: `600.2-315/PUPR-${currentYear}`,
    namaPenerima: "MARIA UROPMABIN",
    nik: "92010101010002",
    noKK: "9201011210104445",
    alamatLengkap: "Kp. Kiat, Distrik Fakfak Barat, Rt 01",
    kampungKelurahan: "Kiat",
    distrik: "Fakfak Barat",
    kategoriBantuan: "PB",
    koordinatRumah: { lat: -2.9251, lng: 132.2948 },
    fotoAwal0: FOTO_MOCK_AWAL,
    fotoAkhir100: FOTO_MOCK_AKHIR,
    inputBy: "admin.pupr@fakfakkab.go.id",
    waktuInput: new Date().toISOString()
  },
  {
    id: `REC-${currentYear}-03`,
    tahunAnggaran: currentYear,
    jenisProgram: "RTLH",
    noSKBupati: `600.2-315/PUPR-${currentYear}`,
    namaPenerima: "ABDUL RAHMAN",
    nik: "92010101010003",
    noKK: "9201011210108871",
    alamatLengkap: "Kp. Torea Tengah, Distrik Pariwari RT 03",
    kampungKelurahan: "Torea",
    distrik: "Pariwari",
    kategoriBantuan: "PK",
    koordinatRumah: { lat: -2.9010, lng: 132.3211 },
    fotoAwal0: FOTO_MOCK_AWAL,
    fotoAkhir100: FOTO_MOCK_AWAL,
    inputBy: "operator.pupr@fakfakkab.go.id",
    waktuInput: new Date().toISOString()
  },
  {
    id: `REC-${currentYear}-04`,
    tahunAnggaran: currentYear,
    jenisProgram: "BSPS",
    noSKBupati: `600.2-315/PUPR-${currentYear}`,
    namaPenerima: "YOHANA RUMANSARA",
    nik: "92010101010004",
    noKK: "9201011210212044",
    alamatLengkap: "Kp. Weri RT 04, Distrik Fakfak Timur",
    kampungKelurahan: "Weri",
    distrik: "Fakfak Timur",
    kategoriBantuan: "PK",
    koordinatRumah: { lat: -2.9340, lng: 132.3520 },
    fotoAwal0: FOTO_MOCK_AWAL,
    fotoAkhir100: FOTO_MOCK_AKHIR,
    inputBy: "admin.pupr@fakfakkab.go.id",
    waktuInput: new Date().toISOString()
  },
  {
    id: `REC-${currentYear}-05`,
    tahunAnggaran: currentYear,
    jenisProgram: "BSRS",
    noSKBupati: `600.2-315/PUPR-${currentYear}`,
    namaPenerima: "SAMUEL MAYOR",
    nik: "92010101010005",
    noKK: "9201011210459918",
    alamatLengkap: "Dusun Sosar RT 01, Distrik Kokas dekat Pelabuhan",
    kampungKelurahan: "Sosar",
    distrik: "Kokas",
    kategoriBantuan: "PK",
    koordinatRumah: { lat: -2.7120, lng: 132.4220 },
    fotoAwal0: FOTO_MOCK_AWAL,
    fotoAkhir100: FOTO_MOCK_AWAL,
    inputBy: "operator.pupr@fakfakkab.go.id",
    waktuInput: new Date().toISOString()
  },
  {
    id: `REC-${currentYear - 1}-06`,
    tahunAnggaran: currentYear - 1,
    jenisProgram: "RTLH",
    noSKBupati: `600.2-307 Tahun ${currentYear - 1}`,
    namaPenerima: "ELISABETH GEMUR",
    nik: "92010101010006",
    noKK: "9201011210452291",
    alamatLengkap: "Dusun Onim Jaya, Distrik Bomberay",
    kampungKelurahan: "Onim Jaya",
    distrik: "Bomberay",
    kategoriBantuan: "PK",
    koordinatRumah: { lat: -2.8510, lng: 132.4110 },
    fotoAwal0: FOTO_MOCK_AWAL,
    fotoAkhir100: FOTO_MOCK_AKHIR,
    inputBy: "staff.perkim@fakfakkab.go.id",
    waktuInput: "2025-08-14T09:30:10Z"
  },
  {
    id: `REC-${currentYear - 1}-07`,
    tahunAnggaran: currentYear - 1,
    jenisProgram: "Rumah Baru",
    noSKBupati: `600.2-307 Tahun ${currentYear - 1}`,
    namaPenerima: "SULAIMAN KAHAR",
    nik: "92010101010007",
    noKK: "9201011210458821",
    alamatLengkap: "Kp. Antalisa RT 02, Distrik Karas",
    kampungKelurahan: "Antalisa",
    distrik: "Karas",
    kategoriBantuan: "PB",
    koordinatRumah: { lat: -3.4215, lng: 132.7410 },
    fotoAwal0: FOTO_MOCK_AWAL,
    fotoAkhir100: FOTO_MOCK_AKHIR,
    inputBy: "staff.perkim@fakfakkab.go.id",
    waktuInput: "2025-07-11T13:40:00Z"
  },
  {
    id: `REC-${currentYear - 2}-08`,
    tahunAnggaran: currentYear - 2,
    jenisProgram: "BSPS",
    noSKBupati: `600.2-280 Tahun ${currentYear - 2}`,
    namaPenerima: "SOLEMAN KIY",
    nik: "92010101010008",
    noKK: "9201011210457712",
    alamatLengkap: "Kp. Patipi Pasir, Distrik Teluk Patipi",
    kampungKelurahan: "Patipi Pasir",
    distrik: "Teluk Patipi",
    kategoriBantuan: "PK",
    koordinatRumah: { lat: -2.9754, lng: 132.1852 },
    fotoAwal0: FOTO_MOCK_AWAL,
    fotoAkhir100: FOTO_MOCK_AKHIR,
    inputBy: "operator.pupr@fakfakkab.go.id",
    waktuInput: "2024-09-12T10:14:00Z"
  },
  {
    id: `REC-${currentYear - 2}-09`,
    tahunAnggaran: currentYear - 2,
    jenisProgram: "Rumah Baru",
    noSKBupati: `600.2-280 Tahun ${currentYear - 2}`,
    namaPenerima: "CORNELES HEREMBA",
    nik: "92010101010009",
    noKK: "9201011210451244",
    alamatLengkap: "Kampung Arguni RT 01",
    kampungKelurahan: "arguni",
    distrik: "Arguni",
    kategoriBantuan: "PB",
    koordinatRumah: { lat: -2.9802, lng: 132.5108 },
    fotoAwal0: FOTO_MOCK_AWAL,
    fotoAkhir100: FOTO_MOCK_AKHIR,
    inputBy: "operator.pupr@fakfakkab.go.id",
    waktuInput: "2024-05-18T15:20:00Z"
  },
  {
    id: `REC-${currentYear - 3}-10`,
    tahunAnggaran: currentYear - 3,
    jenisProgram: "BSRS",
    noSKBupati: `600.2-114 Tahun ${currentYear - 3}`,
    namaPenerima: "SITI KABES",
    nik: "92010101010010",
    noKK: "9201011210459902",
    alamatLengkap: "Kampung Wartutin Tengah",
    kampungKelurahan: "Wartutin",
    distrik: "Wartutin",
    kategoriBantuan: "PK",
    koordinatRumah: { lat: -2.9350, lng: 132.3150 },
    fotoAwal0: FOTO_MOCK_AWAL,
    fotoAkhir100: FOTO_MOCK_AKHIR,
    inputBy: "staff.perkim@fakfakkab.go.id",
    waktuInput: "2023-10-14T11:45:00Z"
  }
];
