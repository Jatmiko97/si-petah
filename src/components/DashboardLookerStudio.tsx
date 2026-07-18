import { useState } from 'react';
import { PenerimaBantuan } from '../types';
import MapComponent from './MapComponent';
import { Home, CheckCircle, RefreshCw, BarChart4, Filter, Eye, X, ArrowUpRight, TrendingUp } from 'lucide-react';
import { LIST_TAHUN_ANGGARAN, JALUR_DISTRIK } from '../data';

interface DashboardLookerStudioProps {
  data: PenerimaBantuan[];
  onSelectRecipient: (id: string) => void;
}

export default function DashboardLookerStudio({ data, onSelectRecipient }: DashboardLookerStudioProps) {
  // Looker Studio filter states (Slicers)
  const [selectedYear, setSelectedYear] = useState('ALL');
  const [selectedDistrik, setSelectedDistrik] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedProgram, setSelectedProgram] = useState('ALL');

  // Detailed modal/panel drawer for inspecting a single household
  const [inspectedRecipient, setInspectedRecipient] = useState<PenerimaBantuan | null>(null);

  // Apply slicers
  const filteredData = data.filter(item => {
    if (selectedYear !== 'ALL' && item.tahunAnggaran !== parseInt(selectedYear)) return false;
    if (selectedDistrik !== 'ALL' && item.distrik !== selectedDistrik) return false;
    if (selectedCategory !== 'ALL' && item.kategoriBantuan !== selectedCategory) return false;
    if (selectedProgram !== 'ALL' && item.jenisProgram !== selectedProgram) return false;
    return true;
  });

  // Scorecards formulas from looker blueprint
  const countTotalPenerima = filteredData.length;
  const countPB = filteredData.filter(i => i.kategoriBantuan === 'PB').length;
  const countPK = filteredData.filter(i => i.kategoriBantuan === 'PK').length;

  // Let's assume average capital investment specs for PUPR Fakfak:
  // PB (Pembangunan Baru) averages Rp. 50,050,000 per house
  // PK (Peningkatan Kualitas) averages Rp. 22,500,000 per house
  const rawAnggaranPB = countPB * 50050000;
  const rawAnggaranPK = countPK * 22500000;
  const totalAnggaran = rawAnggaranPB + rawAnggaranPK;

  const formatRupiah = (num: number) => {
    return 'Rp ' + num.toLocaleString('id-ID');
  };

  // Program metrics computation
  const programCounts: Record<string, number> = { BSRS: 0, BSPS: 0, TMMD: 0, 'BSRS-ALADIN': 0 };
  filteredData.forEach(item => {
    if (programCounts[item.jenisProgram] !== undefined) {
      programCounts[item.jenisProgram]++;
    }
  });

  // Distrik breakdown computation
  const distrikCounts: Record<string, { total: number; pb: number; pk: number }> = {};
  JALUR_DISTRIK.forEach(d => {
    distrikCounts[d] = { total: 0, pb: 0, pk: 0 };
  });

  filteredData.forEach(item => {
    if (distrikCounts[item.distrik]) {
      distrikCounts[item.distrik].total++;
      if (item.kategoriBantuan === 'PB') distrikCounts[item.distrik].pb++;
      else distrikCounts[item.distrik].pk++;
    }
  });

  const handleDisplayDetail = (id: string) => {
    const item = data.find(p => p.id === id);
    if (item) {
      setInspectedRecipient(item);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Interactive Slicer Filters Panel (Looker Studio Controls) */}
      <div className="bg-slate-900 border border-slate-800 text-white p-4 rounded-xl shadow-md">
        <div className="flex items-center gap-2.5 mb-3">
          <Filter className="w-4 h-4 text-blue-400" />
          <h3 className="text-xs font-black tracking-wider uppercase text-slate-300">Looker Studio Dynamic Slicers</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {/* Slicer: Tahun */}
          <div>
            <label className="block text-slate-400 font-bold mb-1">Tahun Anggaran</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full bg-slate-800/90 border border-slate-700 rounded-lg px-2.5 py-1.5 focus:border-blue-400 outline-hidden font-semibold cursor-pointer text-white"
            >
              <option value="ALL">Semua Tahun (2019-{LIST_TAHUN_ANGGARAN[LIST_TAHUN_ANGGARAN.length - 1] || 2026})</option>
              {LIST_TAHUN_ANGGARAN.map(y => (
                <option key={y} value={y.toString()}>{y}</option>
              ))}
            </select>
          </div>

          {/* Slicer: Distrik */}
          <div>
            <label className="block text-slate-400 font-bold mb-1">Kecamatan (Distrik)</label>
            <select
              value={selectedDistrik}
              onChange={(e) => setSelectedDistrik(e.target.value)}
              className="w-full bg-slate-800/90 border border-slate-700 rounded-lg px-2.5 py-1.5 focus:border-blue-400 outline-hidden font-semibold cursor-pointer text-white"
            >
              <option value="ALL">Semua Distrik</option>
              {JALUR_DISTRIK.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* Slicer: Kategori */}
          <div>
            <label className="block text-slate-400 font-bold mb-1">Kategori Bantuan</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-slate-800/90 border border-slate-700 rounded-lg px-2.5 py-1.5 focus:border-blue-400 outline-hidden font-semibold cursor-pointer text-white"
            >
              <option value="ALL">Semua Kategori (PB/PK)</option>
              <option value="PB">PB (Pembangunan Baru)</option>
              <option value="PK">PK (Peningkatan Kualitas)</option>
            </select>
          </div>

          {/* Slicer: Program */}
          <div>
            <label className="block text-slate-400 font-bold mb-1">Jenis Program</label>
            <select
              value={selectedProgram}
              onChange={(e) => setSelectedProgram(e.target.value)}
              className="w-full bg-slate-800/90 border border-slate-700 rounded-lg px-2.5 py-1.5 focus:border-blue-400 outline-hidden font-semibold cursor-pointer text-white"
            >
              <option value="ALL">Semua Program Utama</option>
              <option value="BSRS">BSRS</option>
              <option value="BSPS">BSPS</option>
              <option value="TMMD">TMMD</option>
              <option value="BSRS-ALADIN">BSRS-ALADIN</option>
            </select>
          </div>
        </div>
      </div>

      {/* Looker Studio Scorecards (Mathematical Counters) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Penerima */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center justify-between group hover:border-indigo-200 transition-all">
          <div>
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">TOTAL PENERIMA</span>
            <span className="text-3xl font-black text-slate-900 leading-none">
              {countTotalPenerima} <span className="text-xs font-semibold text-slate-400">KK</span>
            </span>
            <span className="text-[10px] text-indigo-600 block font-bold mt-1.5">COUNT(ID_Penerima)</span>
          </div>
          <div className="w-11 h-11 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-650 shrink-0">
            <Home className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 2: Rumah Pembangunan Baru */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center justify-between group hover:border-rose-200 transition-all">
          <div>
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">PEMBANGUNAN BARU (PB)</span>
            <span className="text-3xl font-black text-rose-650 leading-none">
              {countPB} <span className="text-xs font-semibold text-slate-400">Unit</span>
            </span>
            <span className="text-[10px] text-rose-500 block font-bold mt-1.5">Kondisi Fisik Baru</span>
          </div>
          <div className="w-11 h-11 bg-rose-50 rounded-lg flex items-center justify-center text-rose-650 shrink-0">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 3: Rumah Peningkatan Kualitas */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center justify-between group hover:border-emerald-250 transition-all">
          <div>
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">PENINGKATAN KUALITAS (PK)</span>
            <span className="text-3xl font-black text-emerald-650 leading-none">
              {countPK} <span className="text-xs font-semibold text-slate-400">Unit</span>
            </span>
            <span className="text-[10px] text-emerald-500 block font-bold mt-1.5">Renovasi Kelayakan</span>
          </div>
          <div className="w-11 h-11 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-650 shrink-0">
            <RefreshCw className="w-5 h-5" />
          </div>
        </div>

        {/* KPI 4: Estimated Invested Capital */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center justify-between group hover:border-amber-200 transition-all">
          <div>
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block mb-1">ESTIMASI TOTAL ANGGARAN</span>
            <span className="text-lg font-black text-slate-900 leading-none block truncate">
              {formatRupiah(totalAnggaran)}
            </span>
            <span className="text-[10px] text-amber-600 block font-bold mt-1.5 flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-amber-500" /> Bedah &amp; Revitalisasi Rumah
            </span>
          </div>
          <div className="w-11 h-11 bg-amber-50 rounded-lg flex items-center justify-center text-amber-650 shrink-0">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Interactive GIS Map & Charting Segment */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* WebGIS Map Panel */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col h-[520px]">
          <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex justify-between items-center select-none">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-blue-600 rounded-full animate-pulse shrink-0" />
              <h4 className="text-xs font-black uppercase text-slate-700 tracking-wider">WebGIS Titik Sebaran Penerima Bantuan (Geotagging)</h4>
            </div>
            <span className="text-[9px] bg-indigo-50 border border-indigo-150 text-indigo-700 px-2 py-0.5 rounded-md font-bold uppercase">
              Real-time Spatial rendering
            </span>
          </div>
          <div className="grow relative bg-slate-100">
            <MapComponent
              data={data}
              selectedDistrik={selectedDistrik}
              selectedYear={selectedYear}
              selectedCategory={selectedCategory}
              selectedProgram={selectedProgram}
              onSelectRecipient={handleDisplayDetail}
            />
          </div>
        </div>

        {/* Visualization graphics list */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-5 h-[520px] overflow-y-auto">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <BarChart4 className="w-4 h-4 text-[#0f9d58]" />
            <h4 className="text-xs font-black uppercase text-slate-800 tracking-wider">Metrik Grafik &amp; Sebaran Program</h4>
          </div>

          {/* Program Distribution Indicator Bars */}
          <div className="space-y-3">
            <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">PROPORSIONAL PROGRAM BANTUAN</h5>
            <div className="space-y-3">
              {Object.entries(programCounts).map(([prog, count]) => {
                const percentage = countTotalPenerima > 0 ? (count / countTotalPenerima) * 100 : 0;
                let colorClass = 'bg-blue-600';
                if (prog === 'BSPS') colorClass = 'bg-indigo-600';
                if (prog === 'TMMD') colorClass = 'bg-amber-600';
                if (prog === 'BSRS-ALADIN') colorClass = 'bg-rose-600';

                return (
                  <div key={prog} className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-700">{prog}</span>
                      <span className="font-mono text-slate-400 font-bold">{count} KK ({percentage.toFixed(0)}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div className={`${colorClass} h-full rounded-full transition-all duration-500`} style={{ width: `${percentage}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* District Breakdown lists */}
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">AKUMULASI DISTRIK PENERIMA</h5>
            <div className="space-y-2.5 max-h-[175px] overflow-y-auto pr-1">
              {Object.entries(distrikCounts).map(([name, counts]) => {
                const totalDistrik = counts.total;
                return (
                  <div key={name} className="flex items-center justify-between hover:bg-slate-50/50 p-1.5 rounded-md transition-colors text-xs">
                    <div>
                      <span className="font-black text-slate-800 uppercase tracking-tight block">{name}</span>
                      <span className="text-[10px] text-slate-400 mt-0.5 block font-semibold">
                        Kondisi: {counts.pb} PB / {counts.pk} PK
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-black text-slate-900 font-mono">{totalDistrik}</span>
                      <span className="text-[10px] text-slate-400 block font-semibold">KK Terentang</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Household detailed inspection modal / overlay panel */}
      {inspectedRecipient && (
        <div className="fixed inset-0 z-[5000] bg-slate-950/65 flex justify-end transition-opacity duration-300 backdrop-blur-xs font-sans">
          <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col p-6 overflow-y-auto animate-slide-in relative border-l border-slate-200">
            {/* Header */}
            <div className="flex justify-between items-start border-b border-slate-100 pb-4 mb-4 select-none">
              <div>
                <span className="bg-indigo-100 text-indigo-700 text-[10px] px-2 py-0.5 rounded font-black uppercase tracking-wider block w-fit mb-1">
                  {inspectedRecipient.jenisProgram} • T.A. {inspectedRecipient.tahunAnggaran}
                </span>
                <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">{inspectedRecipient.namaPenerima}</h3>
                <p className="text-slate-400 text-xs">Nomor Induk Kependudukan: <span className="font-bold font-mono">{inspectedRecipient.nik}</span></p>
              </div>
              <button
                onClick={() => setInspectedRecipient(null)}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Core details body */}
            <div className="space-y-5 grow">
              {/* Card info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-[9px] text-slate-400 block font-bold">KAMPUNG / KELURAHAN</span>
                  <span className="font-extrabold text-slate-800 text-sm mt-0.5 block">{inspectedRecipient.kampungKelurahan}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="text-[9px] text-slate-400 block font-bold">KECAMATAN / DISTRIK</span>
                  <span className="font-extrabold text-slate-800 text-sm mt-0.5 block">{inspectedRecipient.distrik}</span>
                </div>
              </div>

              {/* ID / SK details */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">ID_Penerima:</span>
                  <span className="font-mono font-bold text-slate-800">{inspectedRecipient.id}</span>
                </div>
                <div className="flex justify-between border-t border-slate-150 pt-1.5">
                  <span className="text-slate-500 font-medium">Kategori Bantuan:</span>
                  <span className="font-black text-rose-700">{inspectedRecipient.kategoriBantuan === 'PB' ? 'PB (Pembangunan Baru)' : 'PK (Peningkatan Kualitas)'}</span>
                </div>
                <div className="flex justify-between border-t border-slate-150 pt-1.5">
                  <span className="text-slate-500 font-medium">No. SK Bupati:</span>
                  <span className="font-mono text-slate-800 font-medium">{inspectedRecipient.noSKBupati}</span>
                </div>
                <div className="flex justify-between border-t border-slate-150 pt-1.5">
                  <span className="text-slate-500 font-medium">No. Kartu Keluarga (KK):</span>
                  <span className="font-mono text-slate-800">{inspectedRecipient.noKK || 'Tidak terlampir'}</span>
                </div>
                <div className="flex justify-between border-t border-slate-150 pt-1.5">
                  <span className="text-slate-500 font-medium">Alamat Rumah Lengkap:</span>
                  <span className="text-slate-800 font-semibold">{inspectedRecipient.alamatLengkap}</span>
                </div>
              </div>

              {/* GPS coordinates mapping details */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-1 font-mono text-xs">
                <span className="text-[9px] text-amber-600 font-black block font-sans uppercase">Akurasi GPS (Geotagging)</span>
                <p className="font-semibold text-slate-800">Sintang (Latitude): {inspectedRecipient.koordinatRumah.lat}</p>
                <p className="font-semibold text-slate-800">Bujur (Longitude): {inspectedRecipient.koordinatRumah.lng}</p>
              </div>

              {/* Before/After progress comparison mockup slider */}
              <div className="space-y-2">
                <span className="text-[10px] font-black text-slate-400 block uppercase tracking-widest select-none">BUKTI PERUBAHAN FISIK STRUKTUR (REAL FOTO APPSHEET)</span>
                <div className="grid grid-cols-2 gap-4">
                  {/* Before */}
                  <div className="border border-red-200 bg-red-50/20 p-2.5 rounded-lg flex flex-col items-center">
                    <span className="text-[9px] text-red-700 font-extrabold mb-1.5">KONDISI AWAL (0%)</span>
                    <img src={inspectedRecipient.fotoAwal0} className="w-full object-cover aspect-[4/3] rounded border border-red-150" />
                  </div>
                  {/* After */}
                  <div className="border border-green-200 bg-green-50/20 p-2.5 rounded-lg flex flex-col items-center">
                    <span className="text-[9px] text-green-700 font-extrabold mb-1.5">KONDISI SELESAI (100%)</span>
                    <img src={inspectedRecipient.fotoAkhir100} className="w-full object-cover aspect-[4/3] rounded border border-green-150" />
                  </div>
                </div>
              </div>

              {/* Metadata log history */}
              <div className="pt-4 border-t border-slate-100 text-[10px] text-slate-500 leading-normal space-y-1 font-mono select-none">
                <p><b>DIISI OLEH EMAIL:</b> {inspectedRecipient.inputBy}</p>
                <p><b>WAKTU SINKRONISASI:</b> {new Date(inspectedRecipient.waktuInput).toUTCString()}</p>
              </div>
            </div>

            {/* Footer controls */}
            <div className="pt-4 border-t border-slate-100 font-sans">
              <button
                onClick={() => setInspectedRecipient(null)}
                className="w-full bg-slate-900 text-white font-bold text-xs py-2.5 rounded-lg hover:bg-slate-800 transition-colors uppercase tracking-wider"
              >
                Selesai Membaca Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
