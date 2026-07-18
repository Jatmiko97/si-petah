import { ShieldCheck, Compass, Heart, Share2, Award, Zap, HelpCircle } from 'lucide-react';

export default function EcosystemPlatformExplanation() {
  return (
    <div className="max-w-7xl mx-auto space-y-6 font-sans">
      {/* SECTION 1: Technical Infrastructure Flow & Workings */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="bg-gradient-to-r from-teal-800 to-indigo-950 text-white p-5 select-none">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-teal-500 flex items-center justify-center text-teal-950 font-black">PUPR</div>
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider">Arsitektur Ekosistem Google Workspace</h3>
              <p className="text-[10px] text-teal-200">Sinergi Integrasi Cloud Sistem No-Code Pemerintah Daerah Kabupaten Fakfak</p>
            </div>
          </div>
        </div>

        {/* System integration flowchart */}
        <div className="p-6">
          <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider mb-5">ALUR INTEGRASI DATA REAL-TIME (WEBGIS INTEGRATION)</h4>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-stretch relative">
            
            {/* Step 1 */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between text-xs space-y-2">
              <div className="space-y-1">
                <span className="text-[9px] font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-sm block w-fit">TAHAP 01</span>
                <span className="font-extrabold text-slate-800 block text-sm">Google AppSheet Form</span>
                <p className="text-slate-500 font-medium text-[11px] leading-relaxed">
                  Operator Dinas PUPR di lapangan mengisi kuesioner, memotret kondisi rumah 0% - 100%, dan mengklik pin Google Maps di smartphone.
                </p>
              </div>
              <span className="text-[10px] text-amber-600 font-bold block">📲 Entri Form Handphone</span>
            </div>

            {/* Step 2 */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between text-xs space-y-2">
              <div className="space-y-1">
                <span className="text-[9px] font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-sm block w-fit">TAHAP 02</span>
                <span className="font-extrabold text-slate-800 block text-sm">Google Sheets database</span>
                <p className="text-slate-500 font-medium text-[11px] leading-relaxed">
                  Data tersimpan secara instan di dalam spreadsheet utama <span className="font-bold text-emerald-700">DB_Si_Petah_PUPR</span>. Riwayat perubahan data divalidasi dan dicatat (Audit Trail).
                </p>
              </div>
              <span className="text-[10px] text-emerald-600 font-bold block">🗄️ Database Terpusat</span>
            </div>

            {/* Step 3 */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between text-xs space-y-2">
              <div className="space-y-1">
                <span className="text-[9px] font-black text-rose-700 bg-rose-50 px-2 py-0.5 rounded-sm block w-fit">TAHAP 03</span>
                <span className="font-extrabold text-slate-800 block text-sm">Google Maps API</span>
                <p className="text-slate-500 font-medium text-[11px] leading-relaxed">
                  Koordinat <span className="font-bold underline">LatLong</span> diolah secara geospasial oleh Maps API untuk pemetaan titik atap rumah dengan akurasi pinpoint yang tinggi.
                </p>
              </div>
              <span className="text-[10px] text-rose-600 font-bold block">📍 Geotagging GPS</span>
            </div>

            {/* Step 4 */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between text-xs space-y-2">
              <div className="space-y-1">
                <span className="text-[9px] font-black text-blue-700 bg-blue-50 px-2 py-0.5 rounded-sm block w-fit">TAHAP 04</span>
                <span className="font-extrabold text-slate-800 block text-sm">Looker Studio Dashboard</span>
                <p className="text-slate-500 font-medium text-[11px] leading-relaxed">
                  Looker Studio membaca database sheets secara langsung, memperbarui dasbor WebGIS visual, dan menampilkan kartu KPI eksekutif untuk Bupati &amp; Publik secara waktu nyata.
                </p>
              </div>
              <span className="text-[10px] text-blue-600 font-bold block">📊 Dasbor Looker (WebGIS)</span>
            </div>
          </div>

          <div className="bg-teal-50 border border-teal-150 rounded-lg p-3.5 mt-5 text-[11px] leading-relaxed text-teal-850">
            <span className="font-bold block text-teal-950 mb-0.5">💡 Efisiensi Biaya Total (Fakfak Digital Sovereignty):</span>
            Arsitektur no-code ini memotong biaya server tahunan hingga <b>100% (Zero Cloud Ingress Costs)</b> disebabkan semua modul berjalan di atas paket gratis Google Drive fungsionalitas kedinasan. Perawatan sistem sangat sederhana dan tidak membutuhkan keahlian koding tinggi bagi staf internal Dinas PUPR Fakfak.
          </div>
        </div>
      </div>

      {/* SECTION 2: Mapping PUPR BerAKHLAK Core Values */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Core Value Left Panel */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Award className="w-5 h-5 text-indigo-650" />
            <h4 className="text-xs font-black uppercase text-slate-800 tracking-wider">Penerapan Nilai-Nilai Dasar ASN 'BerAKHLAK'</h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            {/* Berorientasi Pelayanan */}
            <div className="flex gap-3 items-start bg-rose-50/30 p-3 rounded-lg border border-slate-150">
              <div className="p-1.5 bg-rose-100 text-rose-700 rounded">
                <Compass className="w-4 h-4" />
              </div>
              <div>
                <span className="font-black text-slate-800 tracking-tight block uppercase">Berorientasi Pelayanan</span>
                <p className="text-slate-500 font-medium text-[11px] mt-1 leading-relaxed">
                  Membuka akses dashboard WebGIS Looker Studio secara realtime kepada pimpinan dan masyarakat agar penyaluran bantuan perumahan transparan.
                </p>
              </div>
            </div>

            {/* Akuntabel */}
            <div className="flex gap-3 items-start bg-indigo-50/30 p-3 rounded-lg border border-slate-150">
              <div className="p-1.5 bg-indigo-100 text-indigo-700 rounded">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <span className="font-black text-slate-800 tracking-tight block uppercase">Akuntabel</span>
                <p className="text-slate-500 font-medium text-[11px] mt-1 leading-relaxed">
                  Google Drive dan Sheets melacak secara ketat <i>Audit Trail / Version History</i>, mencegah upaya manipulasi atau duplikasi data NIK dilarang.
                </p>
              </div>
            </div>

            {/* Kompeten & Adaptif */}
            <div className="flex gap-3 items-start bg-amber-50/30 p-3 rounded-lg border border-slate-150">
              <div className="p-1.5 bg-amber-100 text-amber-700 rounded">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <span className="font-black text-slate-800 tracking-tight block uppercase">Kompeten &amp; Adaptif</span>
                <p className="text-slate-500 font-medium text-[11px] mt-1 leading-relaxed">
                  PUPR Fakfak memanfaatkan teknologi no-code mutakhir demi mempercepat pendataan dari 1 bulan menjadi harian, membuktikan ketahanan adaptasi ASN.
                </p>
              </div>
            </div>

            {/* Kolaboratif */}
            <div className="flex gap-3 items-start bg-teal-50/30 p-3 rounded-lg border border-slate-150">
              <div className="p-1.5 bg-teal-100 text-teal-700 rounded">
                <Share2 className="w-4 h-4" />
              </div>
              <div>
                <span className="font-black text-slate-800 tracking-tight block uppercase">Kolaboratif</span>
                <p className="text-slate-500 font-medium text-[11px] mt-1 leading-relaxed">
                  Pendataan terintegrasi memperbolehkan kolaborasi multi-operator lapangan melakukan pemetaan koordinat (geotagging) secara serentak.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Info: Keamanan Data & Harmonis / Loyal */}
        <div className="bg-slate-900 border border-slate-800 text-slate-300 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Heart className="w-4 h-4 text-red-500" />
            <h4 className="text-xs font-black uppercase text-slate-100 tracking-wider">Harmonis &amp; Loyal (Keamanan NIK)</h4>
          </div>

          <div className="text-xs space-y-3 leading-relaxed">
            <span className="font-extrabold text-white text-[11px] uppercase tracking-wide block">PROTOKOL PRIVASI &amp; PERLINDUNGAN PERSONAL</span>
            <p className="text-[11px] text-slate-400">
              Menjaga kerahasiaan identitas masyarakat Kabupaten Fakfak merupakan kewajiban loyalitas utama sesuai amsal kehormatan ASN:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-400">
              <li>
                <span className="font-bold text-slate-200">Akses Terbatas Form Editor:</span> Hak koreksi di dalam formulir AppSheet dibatasi dengan akun dinas operator terdaftar.
              </li>
              <li>
                <span className="font-bold text-slate-200">Looker Studio Masking:</span> Dasbor visual publik diatur <b>View Only (Hak Baca Saja)</b> dengan informasi NIK tersembunyi guna meminimalkan risiko kriminal cyber.
              </li>
              <li>
                <span className="font-bold text-slate-200">Gembok Google Drive:</span> Berkas foto asli disimpan rapi pada folder terenkripsi milik institusi Dinas PUPR Fakfak.
              </li>
            </ul>
          </div>

          <div className="bg-slate-850 p-3 rounded-lg text-[10px] text-slate-400 flex items-start gap-2 border border-slate-800 font-mono">
            <HelpCircle className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-slate-200 block">Sistem Terkunci</span>
              Seluruh rekam data aman di dalam Google Cloud Region Indonesia.
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
