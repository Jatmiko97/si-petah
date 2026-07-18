import { useState } from 'react';
import { PenerimaBantuan } from '../types';
import { Download, Search, Edit2, Trash2, Database, Layers, Check, Calendar } from 'lucide-react';

interface DatabaseGridGoogleSheetsProps {
  data: PenerimaBantuan[];
  onEdit: (recipient: PenerimaBantuan) => void;
  onDelete: (id: string) => void;
}

export default function DatabaseGridGoogleSheets({ data, onEdit, onDelete }: DatabaseGridGoogleSheetsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterYear, setFilterYear] = useState('ALL');
  const [filterProgram, setFilterProgram] = useState('ALL');
  const [filterDistrik, setFilterDistrik] = useState('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Extract list of all years, programs, and districts for filters dynamically
  const uniqueYears = Array.from(new Set(data.map(item => item.tahunAnggaran))).sort((a, b) => b - a);
  const uniquePrograms = Array.from(new Set(data.map(item => item.jenisProgram))).sort();
  const uniqueDistricts = Array.from(new Set(data.map(item => item.distrik))).sort();

  // Search and filter logic
  const filteredData = data.filter(item => {
    const matchesSearch =
      item.namaPenerima.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.nik.includes(searchQuery) ||
      item.alamatLengkap.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.kampungKelurahan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.id.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesYear = filterYear === 'ALL' || item.tahunAnggaran === parseInt(filterYear);
    const matchesProgram = filterProgram === 'ALL' || item.jenisProgram === filterProgram;
    const matchesDistrik = filterDistrik === 'ALL' || item.distrik === filterDistrik;

    return matchesSearch && matchesYear && matchesProgram && matchesDistrik;
  });

  // Export to CSV helper
  const exportToCSV = () => {
    // CSV Header row
    const headers = [
      'ID_Penerima',
      'Tahun_Anggaran',
      'Jenis_Program',
      'No_SK_Bupati',
      'Nama_Penerima',
      'NIK',
      'No_KK',
      'Alamat_Lengkap',
      'Kampung_Kelurahan',
      'Distrik',
      'Kategori_Bantuan',
      'Koordinat_Rumah_Lat',
      'Koordinat_Rumah_Lng',
      'Foto_Awal_0_Src',
      'Foto_Akhir_100_Src',
      'Input_By',
      'Waktu_Input'
    ];

    // Map recipient rows
    const rows = data.map(item => [
      `"${item.id}"`,
      item.tahunAnggaran,
      `"${item.jenisProgram}"`,
      `"${item.noSKBupati}"`,
      `"${item.namaPenerima}"`,
      `"${item.nik}"`,
      `"${item.noKK}"`,
      `"${item.alamatLengkap.replace(/"/g, '""')}"`,
      `"${item.kampungKelurahan}"`,
      `"${item.distrik}"`,
      `"${item.kategoriBantuan}"`,
      item.koordinatRumah.lat,
      item.koordinatRumah.lng,
      `"[Embedded SVG 0%]"`,
      `"[Embedded SVG 100%]"`,
      `"${item.inputBy}"`,
      `"${item.waktuInput}"`
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `DB_Si_Petah_PUPR_Fakfak_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="bg-[#f8f9fa] border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col font-sans">
      {/* Google Sheets Spreadsheet Header UI */}
      <div className="bg-white border-b border-slate-200 p-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#0f9d58] text-white rounded-lg shadow-xs shrink-0 select-none">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-800">DB_Si_Petah_PUPR</h2>
                <span className="bg-slate-100 border border-slate-200 text-slate-500 text-[10px] px-1.5 py-0.5 rounded font-mono select-none">.xlsx / Google Sheets</span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">Sheet Utama: <span className="font-bold text-[#0f9d58]">Data_Penerima</span> • sinkronisasi real-time</p>
            </div>
          </div>

          {/* Action Tools */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={exportToCSV}
              className="flex items-center gap-2 bg-[#0f9d58] hover:bg-[#0b8043] active:bg-[#096934] text-white px-3.5 py-1.5 rounded-lg text-xs font-black transition-colors shadow-xs"
              title="Unduh basis data menjadi berkas CSV Excel"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor Spreadsheet (CSV)</span>
            </button>
            <div className="text-[11px] text-slate-400 font-mono pl-2 border-l border-slate-200">
              Total Baris: <span className="font-extrabold text-slate-700">{filteredData.length} dari {data.length}</span>
            </div>
          </div>
        </div>

        {/* Dynamic Filters & Search Panel */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100 text-xs">
          {/* Live Search */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari Penerima, NIK, Kampung..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-slate-700 focus:bg-white focus:border-[#0f9d58] focus:ring-1 focus:ring-[#0f9d58] outline-hidden placeholder-slate-400 font-medium"
            />
          </div>

          {/* Filter Year */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={filterYear}
              onChange={(e) => setFilterYear(e.target.value)}
              className="w-full bg-transparent py-2 border-none outline-hidden text-slate-600 font-semibold cursor-pointer"
            >
              <option value="ALL">Semua Tahun Anggaran</option>
              {uniqueYears.map(year => (
                <option key={year} value={year}>T.A. {year}</option>
              ))}
            </select>
          </div>

          {/* Filter Program */}
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5">
            <Layers className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={filterProgram}
              onChange={(e) => setFilterProgram(e.target.value)}
              className="w-full bg-transparent py-2 border-none outline-hidden text-slate-600 font-semibold cursor-pointer"
            >
              <option value="ALL">Semua Program Bantuan</option>
              {uniquePrograms.map(prog => (
                <option key={prog} value={prog}>Program {prog}</option>
              ))}
            </select>
          </div>

          {/* Filter Distrik */}
          <div className="block bg-slate-50 border border-slate-200 rounded-lg px-2.5">
            <select
              value={filterDistrik}
              onChange={(e) => setFilterDistrik(e.target.value)}
              className="w-full bg-transparent py-2 border-none outline-hidden text-slate-600 font-semibold cursor-pointer"
            >
              <option value="ALL">Semua Distrik (Kecamatan)</option>
              {uniqueDistricts.map(dist => (
                <option key={dist} value={dist}>Distrik {dist}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Spreadsheet Grid Table */}
      <div className="overflow-x-auto grow border-b border-slate-200">
        <table className="w-full text-left border-collapse min-w-[1200px] bg-white text-xs">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 font-bold select-none h-9">
              <th className="px-3 border-r border-slate-200 text-center w-12 bg-slate-200/60 sticky left-0 z-10 font-mono">Row</th>
              <th className="px-3 border-r border-slate-200 w-28 bg-slate sticky left-12 z-10 font-bold">A. ID_Penerima</th>
              <th className="px-3 border-r border-slate-200 font-bold">B. Nama_Penerima</th>
              <th className="px-3 border-r border-slate-200 font-bold font-mono">C. NIK</th>
              <th className="px-3 border-r border-slate-200 font-bold">D. Distrik / Kampung</th>
              <th className="px-3 border-r border-slate-200 font-bold text-center w-20">E. Kat</th>
              <th className="px-3 border-r border-slate-200 font-bold w-24">F. Program</th>
              <th className="px-3 border-r border-slate-200 font-bold w-20">G. Tahun</th>
              <th className="px-3 border-r border-slate-200 font-bold w-48">H. Alamat_Lengkap</th>
              <th className="px-3 border-r border-slate-200 font-bold w-36 font-mono">I. Koordinat</th>
              <th className="px-3 border-r border-slate-200 font-bold text-center w-28">J. Foto Awal (0%)</th>
              <th className="px-3 border-r border-slate-200 font-bold text-center w-28">K. Foto Akhir (100%)</th>
              <th className="px-3 text-center w-24 font-bold sticky right-0 bg-slate-100 border-l border-slate-200 z-10">AKSI DATA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-150">
            {filteredData.map((item, index) => {
              const isPB = item.kategoriBantuan === 'PB';
              const rowIdHex = item.id;

              return (
                <tr key={item.id} className="hover:bg-slate-50/70 align-middle h-11 text-slate-700 transition-colors">
                  {/* Row Numbers matching sheets */}
                  <td className="px-3 border-r border-slate-200 text-center text-slate-400 font-mono font-bold bg-slate-50 sticky left-0 z-10">
                    {index + 1}
                  </td>

                  {/* ID_Penerima */}
                  <td className="px-3 border-r border-slate-200 font-mono font-semibold text-slate-500 sticky left-12 bg-white z-10">
                    <span 
                      onClick={() => copyToClipboard(item.id, item.id)} 
                      className="cursor-pointer hover:text-[#0f9d58] active:scale-95 block truncate"
                      title="Klik untuk menyalin ID_Penerima"
                    >
                      {copiedId === item.id ? '✓ OK' : item.id}
                    </span>
                  </td>

                  {/* Nama_Penerima */}
                  <td className="px-3 border-r border-slate-200 font-extrabold uppercase text-slate-900 tracking-tight">
                    {item.namaPenerima}
                  </td>

                  {/* NIK */}
                  <td className="px-3 border-r border-slate-200 font-mono font-medium tracking-tight">
                    {item.nik}
                  </td>

                  {/* Distrik & Kampung */}
                  <td className="px-3 border-r border-slate-200">
                    <span className="font-extrabold block text-slate-800">{item.distrik}</span>
                    <span className="text-[10px] text-slate-400 font-semibold tracking-tight">{item.kampungKelurahan}</span>
                  </td>

                  {/* Kategori Bantuan */}
                  <td className="px-3 border-r border-slate-200 text-center">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black text-white ${
                      isPB ? 'bg-rose-600' : 'bg-emerald-600'
                    }`}>
                      {item.kategoriBantuan}
                    </span>
                  </td>

                  {/* Jenis_Program */}
                  <td className="px-3 border-r border-slate-200 font-bold text-indigo-700">
                    {item.jenisProgram}
                  </td>

                  {/* Tahun_Anggaran */}
                  <td className="px-3 border-r border-slate-200 font-bold font-sans text-slate-600 text-center">
                    {item.tahunAnggaran}
                  </td>

                  {/* Alamat_Lengkap */}
                  <td className="px-3 border-r border-slate-200 truncate max-w-[200px]" title={item.alamatLengkap}>
                    {item.alamatLengkap}
                  </td>

                  {/* Koordinat */}
                  <td className="px-3 border-r border-slate-200 font-mono text-[9px] text-amber-700 font-semibold tracking-tighter" title="Latitude, Longitude">
                    {item.koordinatRumah.lat.toFixed(5)}, {item.koordinatRumah.lng.toFixed(5)}
                  </td>

                  {/* Foto Awal 0% */}
                  <td className="px-3 border-r border-slate-200 text-center">
                    <div className="flex items-center justify-center">
                      <img 
                        src={item.fotoAwal0} 
                        className="h-8 w-14 object-contain rounded border border-slate-100 hover:scale-250 hover:z-50 hover:relative transition-transform duration-150 cursor-zoom-in"
                        alt="Awal"
                      />
                    </div>
                  </td>

                  {/* Foto Akhir 100% */}
                  <td className="px-3 border-r border-slate-200 text-center">
                    <div className="flex items-center justify-center">
                      <img 
                        src={item.fotoAkhir100} 
                        className="h-8 w-14 object-contain rounded border border-slate-100 hover:scale-250 hover:z-50 hover:relative transition-transform duration-150 cursor-zoom-in"
                        alt="Akhir"
                      />
                    </div>
                  </td>

                  {/* Actions Column */}
                  <td className="px-3 text-center sticky right-0 bg-white border-l border-slate-200 z-10 h-full">
                    <div className="flex items-center justify-center gap-1.5 h-full">
                      <button
                        onClick={() => onEdit(item)}
                        className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded transition-colors"
                        title="Perbaiki / Koreksi baris data ini"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => onDelete(item.id)}
                        className="p-1 text-slate-500 hover:text-red-650 hover:bg-slate-100 rounded transition-colors"
                        title="Hapus baris data ini secara permanen"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}

            {filteredData.length === 0 && (
              <tr>
                <td colSpan={13} className="text-center py-8 text-slate-400 font-semibold bg-slate-50 select-none">
                  Tidak ditemukan record data penerima bantuan PUPR yang cocok dengan kriteria pencarian Anda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Sheets Style Footer Bar showing sheet tabs */}
      <div className="bg-slate-100 border-t border-slate-200 px-4 h-9 flex items-center justify-between text-xs font-bold text-slate-600">
        <div className="flex items-center gap-1">
          {/* Active sheet tab representation */}
          <div className="bg-white border-x border-t border-slate-200 h-9 px-4 flex items-center gap-1.5 text-[#0f9d58] font-black -mt-1 select-none">
            <div className="w-2 h-2 rounded-full bg-[#0f9d58]" />
            <span>Data_Penerima</span>
          </div>
          <div className="hover:bg-slate-200 px-3 h-9 flex items-center text-slate-400 select-none cursor-pointer">
            <span>Panduan_BOSR</span>
          </div>
          <div className="hover:bg-slate-200 px-3 h-9 flex items-center text-slate-400 select-none cursor-pointer">
            <span>Rekap_Kecamatan</span>
          </div>
        </div>
        <div className="text-[10px] text-slate-400 font-mono">
          Ready • Autozon (Auto-saved 100% cloud)
        </div>
      </div>
    </div>
  );
}
