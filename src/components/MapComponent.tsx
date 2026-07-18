import React, { useEffect, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import { PenerimaBantuan } from '../types';
import { 
  FolderOpen, Save, ZoomIn, ZoomOut, Move, Ruler, Table, Info, Layers, 
  MapPin, HelpCircle, Navigation, RefreshCw, Layers2, Compass, CheckSquare, 
  Square, FileText, ChevronRight, Settings, Sliders, Map, MapPin as MapPinIcon, PlusCircle, Monitor,
  Download
} from 'lucide-react';

const getProgramColor = (program: string): string => {
  const p = (program || '').toUpperCase().trim();
  if (p === 'RTLH') return '#3b82f6';       // Blue
  if (p === 'RUMAH BARU') return '#10b981';  // Emerald
  if (p === 'BSPS') return '#f59e0b';        // Amber
  if (p === 'BSRS') return '#8b5cf6';        // Purple
  return '#ec4899';                          // Pink/Others
};

const getSvgProgramColorClass = (program: string): string => {
  const p = (program || '').toUpperCase().trim();
  if (p === 'RTLH') return 'bg-blue-500';
  if (p === 'RUMAH BARU') return 'bg-emerald-500';
  if (p === 'BSPS') return 'bg-amber-500';
  if (p === 'BSRS') return 'bg-violet-500';
  return 'bg-pink-500';
};

// Accurate simplified Transverse Mercator UTM zone 53S projection for Kabupaten Fakfak
export function latLngToUTM53S(lat: number, lng: number) {
  const r = 6378137; // WGS84 Semi-major axis
  const k0 = 0.9996; // Scale factor
  const latRad = lat * Math.PI / 180;
  const lngRad = lng * Math.PI / 180;
  const centralMeridian = 135 * Math.PI / 180; // Zone 53 central meridian
  
  const N = r / Math.sqrt(1 - 0.00669437999014 * Math.sin(latRad) * Math.sin(latRad));
  const T = Math.tan(latRad) * Math.tan(latRad);
  const C = 0.00673949674233 * Math.cos(latRad) * Math.cos(latRad);
  const A = (lngRad - centralMeridian) * Math.cos(latRad);
  
  const M = r * (
    (1 - 0.00669437999014 / 4 - 3 * 0.00004481352136 / 64 - 5 * 0.000000300431 / 256) * latRad -
    (3 * 0.00669437999014 / 8 + 3 * 0.00004481352136 / 32 + 45 * 0.000000300431 / 1024) * Math.sin(2 * latRad) +
    (15 * 0.00004481352136 / 256 + 45 * 0.000000300431 / 1024) * Math.sin(4 * latRad) -
    (35 * 0.000000300431 / 3072) * Math.sin(6 * latRad)
  );
  
  const easting = 500000 + k0 * N * (
    A +
    (1 - T + C) * A * A * A / 6 +
    (5 - 18 * T + T * T + 72 * C - 58 * 0.00673949674233) * A * A * A * A * A / 120
  );
  
  const northing = 10000000 + k0 * (
    M +
    N * Math.tan(latRad) * (
      A * A / 2 +
      (5 - T + 9 * C + 4 * C * C) * A * A * A * A / 24 +
      (61 - 58 * T + T * T + 600 * C - 330 * 0.00673949674233) * A * A * A * A * A * A / 720
    )
  );
  return { easting: Math.round(easting), northing: Math.round(northing) };
}

// Vector-based logo of Kabupaten Fakfak
export function FakfakLogoSvg({ className = "w-10 h-12" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M10,15 L90,15 L90,60 C90,85 50,110 50,110 C50,110 10,85 10,60 Z" fill="#16a34a" stroke="#15803d" strokeWidth="2.5" />
      <path d="M10,15 L90,15 L90,35 L10,35 Z" fill="#eab308" />
      <rect x="30" y="21" width="40" height="6" fill="#ef4444" stroke="#ffffff" strokeWidth="0.8" />
      <polygon points="50,40 52,46 58,46 53,50 55,56 50,52 45,56 47,50 42,46 48,46" fill="#ffffff" />
      <path d="M12,75 Q31,70 50,75 Q69,80 88,75 L88,83 Q69,88 50,83 Q31,78 12,83 Z" fill="#2563eb" />
      <circle cx="50" cy="65" r="8" fill="#b45309" stroke="#78350f" strokeWidth="0.8" />
      <ellipse cx="50" cy="65" rx="3" ry="5" fill="#dc2626" />
      <path d="M15,95 L85,95 L75,105 L25,105 Z" fill="#ffffff" stroke="#1e293b" strokeWidth="0.8" />
      <text x="50" y="102" fill="#1e293b" fontSize="6.5" fontWeight="bold" textAnchor="middle" fontFamily="sans-serif">FAKFAK</text>
    </svg>
  );
}

// West Papua Inset Map Component
export function WestPapuaInsetSvg({ className = "w-full h-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 150 100" className={className} xmlns="http://www.w3.org/2000/svg">
      <rect width="150" height="100" fill="#e0f2fe" />
      {/* Grid coordinate lines */}
      <line x1="25" y1="0" x2="25" y2="100" stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="2,2" />
      <line x1="75" y1="0" x2="75" y2="100" stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="2,2" />
      <line x1="125" y1="0" x2="125" y2="100" stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="2,2" />
      <line x1="0" y1="30" x2="150" y2="30" stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="2,2" />
      <line x1="0" y1="65" x2="150" y2="65" stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="2,2" />
      
      {/* West Papua Peninsula path */}
      <path d="M10,25 C25,20 35,12 50,15 C65,18 70,25 80,22 C90,18 95,20 105,25 C115,30 130,28 145,26 L145,85 L125,80 C110,75 100,65 90,60 C80,55 75,65 65,60 C55,55 45,58 35,52 C25,48 15,45 12,38 Z" fill="#fef08a" stroke="#a1a1aa" strokeWidth="1" />
      
      {/* Fakfak indicator (Red Square) */}
      <rect x="38" y="44" width="6" height="6" fill="none" stroke="#ef4444" strokeWidth="1.2" />
      <circle cx="41" cy="47" r="1" fill="#ef4444" />
      
      {/* Labels */}
      <text x="46" y="53" fill="#ef4444" fontSize="6" fontWeight="bold" fontFamily="sans-serif">FAKFAK</text>
      
      {/* Grid labels */}
      <text x="25" y="8" fill="#475569" fontSize="5" fontFamily="monospace" textAnchor="middle">130°E</text>
      <text x="75" y="8" fill="#475569" fontSize="5" fontFamily="monospace" textAnchor="middle">135°E</text>
      <text x="125" y="8" fill="#475569" fontSize="5" fontFamily="monospace" textAnchor="middle">140°E</text>
      <text x="145" y="32" fill="#475569" fontSize="5" fontFamily="monospace">0°</text>
      <text x="145" y="67" fill="#475569" fontSize="5" fontFamily="monospace">5°S</text>
    </svg>
  );
}

// Draw Fakfak Logo on HTML5 Canvas
export function drawFakfakLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  const scale = size / 100;
  ctx.scale(scale, scale);
  
  // Shield Background (Green)
  ctx.beginPath();
  ctx.moveTo(10, 15);
  ctx.lineTo(90, 15);
  ctx.lineTo(90, 60);
  ctx.quadraticCurveTo(90, 85, 50, 110);
  ctx.quadraticCurveTo(10, 85, 10, 60);
  ctx.closePath();
  ctx.fillStyle = '#16a34a'; // green-600
  ctx.fill();
  ctx.strokeStyle = '#15803d'; // green-700
  ctx.lineWidth = 3;
  ctx.stroke();
  
  // Top gold segment
  ctx.beginPath();
  ctx.moveTo(11, 16);
  ctx.lineTo(89, 16);
  ctx.lineTo(89, 35);
  ctx.lineTo(11, 35);
  ctx.closePath();
  ctx.fillStyle = '#eab308'; // yellow-500
  ctx.fill();
  
  // Red/White band inside gold segment
  ctx.fillStyle = '#ef4444'; // red-500
  ctx.fillRect(30, 22, 40, 6);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.strokeRect(30, 22, 40, 6);
  
  // Yellow Star
  const drawStar = (cx: number, cy: number, spikes: number, outerRadius: number, innerRadius: number) => {
    let rot = Math.PI / 2 * 3;
    let sx = cx;
    let sy = cy;
    const step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
      sx = cx + Math.cos(rot) * outerRadius;
      sy = cy + Math.sin(rot) * outerRadius;
      ctx.lineTo(sx, sy);
      rot += step;

      sx = cx + Math.cos(rot) * innerRadius;
      sy = cy + Math.sin(rot) * innerRadius;
      ctx.lineTo(sx, sy);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  };
  drawStar(50, 48, 5, 8, 3.5);
  
  // Blue Sea
  ctx.beginPath();
  ctx.moveTo(11, 75);
  ctx.quadraticCurveTo(32, 70, 50, 75);
  ctx.quadraticCurveTo(68, 80, 89, 75);
  ctx.lineTo(89, 85);
  ctx.quadraticCurveTo(68, 90, 50, 85);
  ctx.quadraticCurveTo(32, 80, 11, 85);
  ctx.closePath();
  ctx.fillStyle = '#2563eb'; // blue-600
  ctx.fill();
  
  // Nutmeg Fruit
  ctx.beginPath();
  ctx.arc(50, 65, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#b45309'; // amber-700
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  
  // Red seed aril
  ctx.beginPath();
  ctx.ellipse(50, 65, 3, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#dc2626'; // red-600
  ctx.fill();
  
  // Banner at bottom
  ctx.beginPath();
  ctx.moveTo(15, 95);
  ctx.lineTo(85, 95);
  ctx.lineTo(75, 105);
  ctx.lineTo(25, 105);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  ctx.stroke();
  
  // Ribbon Text
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 7px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FAKFAK', 50, 103);
  
  ctx.restore();
}

// Draw PUPR Logo on HTML5 Canvas
export function drawPuprLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  const scale = size / 100;
  ctx.scale(scale, scale);

  // Yellow circle backdrop/contour
  ctx.beginPath();
  ctx.arc(50, 50, 48, 0, Math.PI * 2);
  ctx.fillStyle = '#fbbf24'; // Yellow color
  ctx.fill();
  ctx.strokeStyle = '#1e3a8a'; // Blue stroke
  ctx.lineWidth = 2;
  ctx.stroke();

  // Draw PUPR gear style or circles
  ctx.beginPath();
  ctx.arc(45, 38, 23, 0, Math.PI * 2);
  ctx.fillStyle = '#1e3a8a'; // Dark blue
  ctx.fill();

  ctx.beginPath();
  ctx.arc(45, 38, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#fbbf24';
  ctx.fill();

  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(52, 15, 16, 50);

  ctx.beginPath();
  ctx.moveTo(66, 15);
  ctx.lineTo(82, 15);
  ctx.lineTo(82, 68);
  ctx.quadraticCurveTo(82, 78, 74, 85);
  ctx.quadraticCurveTo(64, 85, 64, 85);
  ctx.bezierCurveTo(54, 85, 48, 78, 48, 70);
  ctx.lineTo(48, 60);
  ctx.quadraticCurveTo(48, 56, 40, 52);
  ctx.quadraticCurveTo(36, 52, 32, 56);
  ctx.lineTo(32, 60);
  ctx.bezierCurveTo(32, 74, 42, 82, 54, 82);
  ctx.bezierCurveTo(66, 82, 74, 74, 74, 62);
  ctx.lineTo(74, 15);
  ctx.lineTo(66, 15);
  ctx.closePath();
  ctx.fillStyle = '#1e3a8a';
  ctx.fill();

  ctx.restore();
}

// Draw West Papua mini map on Canvas
export function drawWestPapuaMap(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.translate(x, y);
  
  // Draw ocean background
  ctx.fillStyle = '#e0f2fe'; // sky-100
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#cbd5e1'; // slate-300
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 0, w, h);
  
  // Draw simplified West Papua shape
  ctx.beginPath();
  const mapPt = (lng: number, lat: number) => {
    const px = ((lng - 129) / (141 - 129)) * w;
    const py = ((0 - lat) / (0 - -10)) * h;
    return { px, py };
  };
  
  const points = [
    mapPt(129.5, -1.0),
    mapPt(130.5, -0.5),
    mapPt(131.5, -0.6),
    mapPt(132.5, -0.8),
    mapPt(133.5, -0.9),
    mapPt(134.1, -1.5),
    mapPt(134.3, -2.5),
    mapPt(135.5, -2.8),
    mapPt(136.5, -1.8),
    mapPt(137.5, -2.0),
    mapPt(138.5, -2.5),
    mapPt(141.0, -2.6),
    mapPt(141.0, -9.0),
    mapPt(139.0, -8.2),
    mapPt(137.5, -7.5),
    mapPt(136.0, -5.5),
    mapPt(135.0, -4.5),
    mapPt(134.0, -3.8),
    mapPt(133.5, -3.9),
    mapPt(132.8, -3.4),
    mapPt(132.2, -2.9),
    mapPt(132.4, -2.6),
    mapPt(133.0, -2.8),
    mapPt(133.6, -2.2),
    mapPt(132.5, -2.1),
    mapPt(131.2, -1.8),
    mapPt(129.8, -1.5),
  ];
  
  ctx.moveTo(points[0].px, points[0].py);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].px, points[i].py);
  }
  ctx.closePath();
  
  ctx.fillStyle = '#fef08a'; // yellow-200
  ctx.fill();
  ctx.strokeStyle = '#a1a1aa';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  
  // Highlight Fakfak region with a tiny Red Box
  const fakfakCoords = mapPt(132.30, -2.93);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(fakfakCoords.px - 3, fakfakCoords.py - 3, 6, 6);
  
  // Draw label for Fakfak
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 7px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('KAB. FAKFAK', fakfakCoords.px + 5, fakfakCoords.py + 2);
  
  // Add coordinates labels around the inset map
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 6px monospace';
  ctx.textAlign = 'center';
  
  const lng130 = mapPt(130, 0);
  ctx.fillText('130°E', lng130.px, 10);
  const lng135 = mapPt(135, 0);
  ctx.fillText('135°E', lng135.px, 10);
  const lng140 = mapPt(140, 0);
  ctx.fillText('140°E', lng140.px, 10);
  
  ctx.textAlign = 'left';
  const lat0 = mapPt(141, 0);
  ctx.fillText('0°', w - 15, lat0.py + 6);
  const lat5 = mapPt(141, -5);
  ctx.fillText('5°S', w - 15, lat5.py + 2);
  const lat10 = mapPt(141, -10);
  ctx.fillText('10°S', w - 15, lat10.py - 2);
  
  ctx.restore();
}

interface MapComponentProps {
  data: PenerimaBantuan[];
  selectedDistrik: string;
  selectedYear: string;
  selectedCategory: string;
  selectedProgram: string;
  onSelectRecipient?: (id: string) => void;
  // Interactive geotagging callback for adding new houses
  isGeotagMode?: boolean;
  geotaggedCoords?: { lat: number; lng: number } | null;
  onGeotagCoordsChange?: (coords: { lat: number; lng: number }) => void;
}

export default function MapComponent({
  data,
  selectedDistrik,
  selectedYear,
  selectedCategory,
  selectedProgram,
  onSelectRecipient,
  isGeotagMode = false,
  geotaggedCoords,
  onGeotagCoordsChange
}: MapComponentProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersGroupRef = useRef<any>(null);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [leafletError, setLeafletError] = useState(false);
  const tempPinRef = useRef<any>(null);

  // QGIS-specific states
  const [basemap, setBasemap] = useState<'osm' | 'esri' | 'carto' | 'topo'>('topo'); // Default to beautiful topographic relief matching example
  const [visiblePrograms, setVisiblePrograms] = useState<Record<string, boolean>>({
    'RTLH': true,
    'RUMAH BARU': true,
    'BSPS': true,
    'BSRS': true,
    'LAINNYA': true,
  });
  const [mouseCoords, setMouseCoords] = useState<{ lat: number; lng: number }>({ lat: -2.930000, lng: 132.300000 });
  const [mapZoom, setMapZoom] = useState(9);
  const [measureActive, setMeasureActive] = useState(false);
  const [measureResult, setMeasureResult] = useState<string | null>(null);

  // Map export states
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportTitle, setExportTitle] = useState('PETA SEBARAN PENERIMA BANTUAN PERUMAHAN KABUPATEN FAKFAK');
  const [exportSubtitle, setExportSubtitle] = useState('DINAS PEKERJAAN UMUM DAN PENATAAN RUANG KABUPATEN FAKFAK');
  const [exportFormat, setExportFormat] = useState<'pdf' | 'jpg'>('pdf');
  const [exportOrientation, setExportOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [exportShowGrid, setExportShowGrid] = useState(true);
  const [exportShowNames, setExportShowNames] = useState(false);
  const [exportIsGenerating, setExportIsGenerating] = useState(false);
  const [exportBasemap, setExportBasemap] = useState<'osm' | 'esri' | 'carto' | 'topo'>('topo');
  const [exportLogoKab, setExportLogoKab] = useState<string | null>(null);
  const [exportLogoPupr, setExportLogoPupr] = useState<string | null>(null);
  const [exportScale, setExportScale] = useState<number>(3); // Default to 3x (Sangat Tajam / 300 DPI) for pristine, non-blurry maps
  const isCartographyLayout = false;
  const setIsCartographyLayout = (val: boolean) => {};

  // Sync export settings when opening modal
  useEffect(() => {
    if (showExportModal) {
      setExportLogoKab(localStorage.getItem('DB_SI_PETAH_LOGO_KAB'));
      setExportLogoPupr(localStorage.getItem('DB_SI_PETAH_LOGO'));
      setExportBasemap(basemap);
    }
  }, [showExportModal, basemap]);

  // Filter local data points to render on map
  const filteredPoints = data.filter(item => {
    if (selectedDistrik && selectedDistrik !== 'ALL' && item.distrik !== selectedDistrik) return false;
    if (selectedYear && selectedYear !== 'ALL' && item.tahunAnggaran !== parseInt(selectedYear)) return false;
    if (selectedCategory && selectedCategory !== 'ALL' && item.kategoriBantuan !== selectedCategory) return false;
    if (selectedProgram && selectedProgram !== 'ALL' && item.jenisProgram !== selectedProgram) return false;
    
    // Check local QGIS layer tree visibility
    const prog = (item.jenisProgram || '').toUpperCase().trim();
    if (prog === 'RTLH' && !visiblePrograms['RTLH']) return false;
    if (prog === 'RUMAH BARU' && !visiblePrograms['RUMAH BARU']) return false;
    if (prog === 'BSPS' && !visiblePrograms['BSPS']) return false;
    if (prog === 'BSRS' && !visiblePrograms['BSRS']) return false;
    if (prog !== 'RTLH' && prog !== 'RUMAH BARU' && prog !== 'BSPS' && prog !== 'BSRS' && !visiblePrograms['LAINNYA']) return false;
    
    return true;
  });

  // Load Leaflet dynamically
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkLeafletExist = () => {
      if ((window as any).L) {
        setLeafletLoaded(true);
        return true;
      }
      return false;
    };

    if (checkLeafletExist()) return;

    // Load CSS
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    link.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
    link.crossOrigin = '';
    document.head.appendChild(link);

    // Load JS
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
    script.crossOrigin = '';
    script.onload = () => {
      if ((window as any).L) {
        setLeafletLoaded(true);
      } else {
        setLeafletError(true);
      }
    };
    script.onerror = () => {
      setLeafletError(true);
    };
    document.body.appendChild(script);

    return () => {
      // Clean up leaves no traces
    };
  }, []);

  // Initialize and update Map instance when basemap changes
  useEffect(() => {
    if (!leafletLoaded || !mapContainerRef.current) return;

    const L = (window as any).L;
    if (!L) return;

    // Destroy existing map if any
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    // Default center around Fakfak city coordinates: -2.93, 132.30
    const mapCenter = [-2.93, 132.30];
    const mapZoomVal = mapZoom;

    // Administrative boundaries of Kabupaten Fakfak (Exact User Request Coordinates)
    const corner1 = L.latLng(-3.96417, 131.88417); // South-West
    const corner2 = L.latLng(-2.51611, 133.48861); // North-East
    const fakfakBounds = L.latLngBounds(corner1, corner2);

    const map = L.map(mapContainerRef.current, {
      center: mapCenter,
      zoom: mapZoomVal,
      minZoom: 8,
      maxZoom: 16,
      maxBounds: fakfakBounds,
      maxBoundsViscosity: 1.0,
      zoomControl: false, // Custom zoom buttons in QGIS toolbar
      attributionControl: true
    });

    mapRef.current = map;

    // Load selected basemap tile
    const tileUrls = {
      osm: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      esri: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      carto: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      topo: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}'
    };

    L.tileLayer(tileUrls[basemap], {
      attribution: basemap === 'esri' 
        ? 'Tiles &copy; Esri &mdash; Esri Satellite Geospatial Data'
        : basemap === 'topo'
          ? 'Tiles &copy; Esri &mdash; Esri National Geographic topographic base map'
          : '&copy; OpenStreetMap contributors'
    }).addTo(map);

    // Create marker layer group
    markersGroupRef.current = L.layerGroup().addTo(map);

    // Track dynamic mouse movement coordinates
    map.on('mousemove', (e: any) => {
      setMouseCoords({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6))
      });
    });

    // Update zoom level state
    map.on('zoomend', () => {
      setMapZoom(map.getZoom());
    });

    // Fit bounds if filtered points are non-empty
    if (filteredPoints.length > 0 && !isGeotagMode) {
      const bounds = L.latLngBounds(
        filteredPoints.map(p => [p.koordinatRumah.lat, p.koordinatRumah.lng])
      );
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }

    // Geotag Selection Mode inside AppSheet UI Simulation
    if (isGeotagMode) {
      const activeCoords = geotaggedCoords || { lat: -2.93, lng: 132.30 };
      map.setView([activeCoords.lat, activeCoords.lng], 13);

      const pinIcon = L.icon({
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
      });

      const tempPin = L.marker([activeCoords.lat, activeCoords.lng], {
        draggable: true,
        icon: pinIcon
      }).addTo(map);

      tempPin.bindPopup("<b>Seret Pin Peta ini</b><br/>Untuk menentukan lokasi rumah penerima bantuan.").openPopup();
      tempPinRef.current = tempPin;

      tempPin.on('dragend', (e: any) => {
        const marker = e.target;
        const position = marker.getLatLng();
        if (onGeotagCoordsChange) {
          onGeotagCoordsChange({ lat: Number(position.lat.toFixed(6)), lng: Number(position.lng.toFixed(6)) });
        }
      });

      map.on('click', (e: any) => {
        const { lat, lng } = e.latlng;
        tempPin.setLatLng([lat, lng]);
        if (onGeotagCoordsChange) {
          onGeotagCoordsChange({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) });
        }
      });
    }

  }, [leafletLoaded, isGeotagMode, basemap]);

  // Sync points when filtered items updates
  useEffect(() => {
    if (!leafletLoaded || !mapRef.current || !markersGroupRef.current || isGeotagMode) return;

    const L = (window as any).L;
    markersGroupRef.current.clearLayers();

    // Inject custom tooltip style overrides to make them elegant, transparent/semi-trans, borders, etc.
    const styleId = 'leaflet-custom-tooltips-styles';
    if (!document.getElementById(styleId)) {
      const styleEl = document.createElement('style');
      styleEl.id = styleId;
      styleEl.innerHTML = `
        .leaflet-tooltip.custom-leaflet-tooltip {
          background-color: rgba(15, 23, 42, 0.95) !important;
          border: 1px solid #334155 !important;
          color: #f8fafc !important;
          border-radius: 6px !important;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06) !important;
          padding: 4px 8px !important;
          opacity: 1 !important;
          pointer-events: none !important;
        }
        .leaflet-tooltip-right.custom-leaflet-tooltip::before {
          border-right-color: rgba(15, 23, 42, 0.95) !important;
        }
        .leaflet-tooltip-left.custom-leaflet-tooltip::before {
          border-left-color: rgba(15, 23, 42, 0.95) !important;
        }
      `;
      document.head.appendChild(styleEl);
    }

    filteredPoints.forEach(point => {
      const color = getProgramColor(point.jenisProgram);

      // Custom HTML Dot Marker matching the example image precisely (solid circle with black border and subtle pulse)
      const customIcon = L.divIcon({
        className: 'custom-div-icon-dot',
        html: `
          <div class="relative flex items-center justify-center" style="width: 16px; height: 16px; margin-top: -8px; margin-left: -8px;">
            <!-- Subtle wave pulse -->
            <div class="absolute inset-0 rounded-full opacity-45 animate-ping" style="background-color: ${color};"></div>
            <!-- Solid circle dot with a high-contrast black outline -->
            <div class="w-3.5 h-3.5 rounded-full border-1.5 border-slate-950 shadow-md transition-transform duration-150 hover:scale-135 cursor-pointer" style="background-color: ${color};"></div>
          </div>
        `,
        iconSize: [16, 16],
        iconAnchor: [8, 8],
        popupAnchor: [0, -8]
      });

      const marker = L.marker([point.koordinatRumah.lat, point.koordinatRumah.lng], { icon: customIcon });

      // Bind a tooltip displaying Name and exact Lat/Long coordinates only on hover (non-permanent) for a clean WebGIS look
      marker.bindTooltip(`
        <div style="font-family: system-ui, sans-serif; line-height: 1.2;">
          <div style="font-weight: 800; font-size: 10px; color: #ffffff; white-space: nowrap;">${point.namaPenerima}</div>
          <div style="font-family: monospace; font-size: 8.5px; font-weight: bold; color: #38bdf8; margin-top: 1px; white-space: nowrap;">
            S: ${point.koordinatRumah.lat.toFixed(5)}°, E: ${point.koordinatRumah.lng.toFixed(5)}°
          </div>
        </div>
      `, {
        permanent: false,
        direction: 'right',
        offset: [12, -15],
        className: 'custom-leaflet-tooltip'
      });

      const popupContent = `
        <div class="p-2 font-sans max-w-xs text-slate-800">
          <div class="flex items-center gap-2 mb-1">
            <span class="px-2 py-0.5 text-[10px] font-bold rounded text-white" style="background-color: ${color}">
              ${point.kategoriBantuan}
            </span>
            <span class="text-xs font-semibold text-slate-500">${point.jenisProgram} - T.A. ${point.tahunAnggaran}</span>
          </div>
          <h4 class="text-sm font-bold text-slate-900 border-b border-slate-100 pb-1">${point.namaPenerima}</h4>
          <div class="text-[11px] text-slate-600 mt-1.5 space-y-1">
            <p><b>NIK:</b> ${point.nik}</p>
            <p><b>Wilayah:</b> Distrik ${point.distrik} / Kp. ${point.kampungKelurahan}</p>
            <p><b>Alamat:</b> ${point.alamatLengkap}</p>
            <p class="text-slate-400 text-[10px]"><b>Koordinat:</b> ${point.koordinatRumah.lat.toFixed(5)}, ${point.koordinatRumah.lng.toFixed(5)}</p>
          </div>
          <div class="grid grid-cols-2 gap-1 mt-2.5 pt-2 border-t border-slate-100">
            <div>
              <span class="text-[9px] text-slate-400 block font-semibold">FOTO AWAL (0%)</span>
              <img src="${point.fotoAwal0}" class="h-16 w-full object-cover rounded border border-slate-200 mt-1" />
            </div>
            <div>
              <span class="text-[9px] text-slate-400 block font-semibold">FOTO AKHIR (100%)</span>
              <img src="${point.fotoAkhir100}" class="h-16 w-full object-cover rounded border border-slate-200 mt-1" />
            </div>
          </div>
          <button id="btn-select-${point.id}" class="mt-2.5 w-full bg-blue-600 hover:bg-blue-700 text-white rounded text-[10px] font-bold py-1 px-2 text-center transition-colors">
            Lihat Detail Penerima
          </button>
        </div>
      `;

      marker.bindPopup(popupContent);
      marker.addTo(markersGroupRef.current);

      marker.on('popupopen', () => {
        const selectBtn = document.getElementById(`btn-select-${point.id}`);
        if (selectBtn && onSelectRecipient) {
          selectBtn.addEventListener('click', () => {
            onSelectRecipient(point.id);
            marker.closePopup();
          });
        }
      });
    });

  }, [leafletLoaded, filteredPoints, isGeotagMode]);

  // Sync manual coordination inputs if user types in values in AppSheet form
  useEffect(() => {
    if (isGeotagMode && tempPinRef.current && geotaggedCoords && mapRef.current) {
      tempPinRef.current.setLatLng([geotaggedCoords.lat, geotaggedCoords.lng]);
      mapRef.current.setView([geotaggedCoords.lat, geotaggedCoords.lng]);
    }
  }, [geotaggedCoords, isGeotagMode]);

  // Geographic calculations for rendering Fallback interactive vector map
  const getSvgCoordinates = (lat: number, lng: number) => {
    // Fakfak Area rectangle bounding box matching exact specifications
    const longMin = 131.88417; // Barat
    const longMax = 133.48861; // Timur
    const latMin = -3.96417;   // Selatan
    const latMax = -2.51611;   // Utara

    const xPercent = ((lng - longMin) / (longMax - longMin)) * 100;
    const yPercent = ((latMax - lat) / (latMax - latMin)) * 100;

    return {
      x: `${Math.max(10, Math.min(90, xPercent))}%`,
      y: `${Math.max(10, Math.min(90, yPercent))}%`
    };
  };

  const handleSvgMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const xPercent = x / rect.width;
    const yPercent = y / rect.height;

    // Map back to coordinates representing Fakfak
    const longMin = 131.88417;
    const longMax = 133.48861;
    const latMin = -3.96417;
    const latMax = -2.51611;

    const lng = longMin + xPercent * (longMax - longMin);
    const lat = latMax - yPercent * (latMax - latMin);

    setMouseCoords({
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6))
    });
  };

  const handleZoomIn = () => {
    if (mapRef.current) {
      mapRef.current.zoomIn();
    } else {
      setMapZoom(z => Math.min(16, z + 1));
    }
  };

  const handleZoomOut = () => {
    if (mapRef.current) {
      mapRef.current.zoomOut();
    } else {
      setMapZoom(z => Math.max(8, z - 1));
    }
  };

  const toggleMeasure = () => {
    if (measureActive) {
      setMeasureActive(false);
      setMeasureResult(null);
    } else {
      setMeasureActive(true);
      // Simulate professional GIS distance tool in Fakfak
      setMeasureResult("Siap Mengukur: Klik dua titik pada peta. Jarak estimasi: 12.4 Kilometer.");
    }
  };

  const handleLayerCheckbox = (program: string) => {
    setVisiblePrograms(prev => ({
      ...prev,
      [program]: !prev[program]
    }));
  };

  const handleExportMap = async () => {
    setExportIsGenerating(true);
    try {
      // Helper to load image from base64 safely
      const loadImage = (src: string): Promise<HTMLImageElement | null> => {
        return new Promise((resolve) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = src;
        });
      };

      // Load logos if any
      let customKabImg: HTMLImageElement | null = null;
      let customPuprImg: HTMLImageElement | null = null;

      if (exportLogoKab) {
        customKabImg = await loadImage(exportLogoKab);
      }
      if (exportLogoPupr) {
        customPuprImg = await loadImage(exportLogoPupr);
      }

      // 1. Create offscreen canvas
      const canvas = document.createElement('canvas');
      const isLandscape = exportOrientation === 'landscape';
      
      // Keep professional A4 proportions as the base coordinates
      const baseWidth = isLandscape ? 2000 : 1414;
      const baseHeight = isLandscape ? 1414 : 2000;
      
      // Apply exportScale (e.g. 1x, 2x, 3x) to get ultra-sharp high-definition pixel dimensions
      const width = baseWidth * exportScale;
      const height = baseHeight * exportScale;
      canvas.width = width;
      canvas.height = height;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      // Automatically scale all drawing operations (fonts, strokes, images, shapes) by exportScale
      ctx.scale(exportScale, exportScale);
      
      // Enable high-quality anti-aliasing
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      
      // 2. Draw outer border and paper background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, baseWidth, baseHeight);
      
      // Frame margin
      const margin = 25;
      ctx.strokeStyle = '#0f172a'; // Deep slate
      ctx.lineWidth = 3;
      ctx.strokeRect(margin, margin, baseWidth - margin * 2, baseHeight - margin * 2);
      
      // Subtle inner border line
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.strokeRect(margin + 5, margin + 5, baseWidth - margin * 2 - 10, baseHeight - margin * 2 - 10);
      
      // 3. Define Layout Coordinates (Map vs Kop Peta) using base coordinates
      let mapLeft = margin + 15;
      let mapTop = margin + 15;
      let mapWidth = 0;
      let mapHeight = 0;
      
      let kopLeft = 0;
      let kopTop = 0;
      let kopWidth = 0;
      let kopHeight = 0;
      
      if (isLandscape) {
        // Right side is Kop Peta
        kopWidth = 380;
        kopLeft = baseWidth - margin - 15 - kopWidth;
        kopTop = margin + 15;
        kopHeight = baseHeight - margin * 2 - 30;
        
        mapWidth = kopLeft - mapLeft - 20;
        mapHeight = baseHeight - margin * 2 - 30;
      } else {
        // Bottom is Kop Peta
        kopHeight = 420;
        kopLeft = margin + 15;
        kopTop = baseHeight - margin - 15 - kopHeight;
        kopWidth = baseWidth - margin * 2 - 30;
        
        mapWidth = baseWidth - margin * 2 - 30;
        mapHeight = kopTop - mapTop - 20;
      }
      
      // 4. Draw Inner Map Box Frame
      ctx.strokeStyle = '#475569'; // Slate-600
      ctx.lineWidth = 1.5;
      ctx.strokeRect(mapLeft, mapTop, mapWidth, mapHeight);
      
      // Ocean background
      ctx.fillStyle = '#f1f5f9'; // soft light ocean slate
      ctx.fillRect(mapLeft, mapTop, mapWidth, mapHeight);
      
      // 5. Grid mapping parameters for coordinate transformation (Focus dynamically on recipient points)
      let longMin = 131.88417;
      let longMax = 133.48861;
      let latMin = -3.96417;
      let latMax = -2.51611;

      if (filteredPoints.length > 0) {
        const lngs = filteredPoints.map(p => p.koordinatRumah.lng);
        const lats = filteredPoints.map(p => p.koordinatRumah.lat);
        
        let minLng = Math.min(...lngs);
        let maxLng = Math.max(...lngs);
        let minLat = Math.min(...lats);
        let maxLat = Math.max(...lats);
        
        // Add safety margins so points aren't printed directly on the edge of the frame
        const lngRange = maxLng - minLng;
        const latRange = maxLat - minLat;
        
        // Use a minimum range of 0.04 degrees (~4.4km) to avoid division by zero or overly zoomed views
        const finalLngRange = Math.max(lngRange, 0.04);
        const finalLatRange = Math.max(latRange, 0.04);
        
        const paddingPercent = 0.25; // 25% padding on all sides for spacing & perfect readability
        
        longMin = minLng - finalLngRange * paddingPercent;
        longMax = maxLng + finalLngRange * paddingPercent;
        latMin = minLat - finalLatRange * paddingPercent;
        latMax = maxLat + finalLatRange * paddingPercent;
      }
      
      // Calculate dynamic step sizes for grid coordinate lines
      const rangeLng = longMax - longMin;
      let stepLng = 0.25;
      if (rangeLng < 0.02) stepLng = 0.002;
      else if (rangeLng < 0.05) stepLng = 0.005;
      else if (rangeLng < 0.1) stepLng = 0.01;
      else if (rangeLng < 0.25) stepLng = 0.025;
      else if (rangeLng < 0.5) stepLng = 0.05;
      else if (rangeLng < 1.0) stepLng = 0.1;

      const rangeLat = latMax - latMin;
      let stepLat = 0.25;
      if (rangeLat < 0.02) stepLat = 0.002;
      else if (rangeLat < 0.05) stepLat = 0.005;
      else if (rangeLat < 0.1) stepLat = 0.01;
      else if (rangeLat < 0.25) stepLat = 0.025;
      else if (rangeLat < 0.5) stepLat = 0.05;
      else if (rangeLat < 1.0) stepLat = 0.1;

      const verticalGridLines: { x: number, label: string }[] = [];
      const horizontalGridLines: { y: number, label: string }[] = [];

      // Save canvas context and set map bounds clipping
      ctx.save();
      ctx.beginPath();
      ctx.rect(mapLeft, mapTop, mapWidth, mapHeight);
      ctx.clip();

      // 6. Draw Grid Lines (Coordinate system) inside clipped region
      if (exportShowGrid) {
        ctx.strokeStyle = '#cbd5e1'; // slate-300
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]); // Dashed grid lines
        
        // Longitude lines (Vertical)
        const startLng = Math.ceil(longMin / stepLng) * stepLng;
        const endLng = Math.floor(longMax / stepLng) * stepLng;
        for (let lng = startLng; lng <= endLng; lng += stepLng) {
          const pct = (lng - longMin) / (longMax - longMin);
          const x = mapLeft + pct * mapWidth;
          
          ctx.beginPath();
          ctx.moveTo(x, mapTop);
          ctx.lineTo(x, mapTop + mapHeight);
          ctx.stroke();
          
          verticalGridLines.push({ x, label: `${lng.toFixed(5)}°E` });
        }
        
        // Latitude lines (Horizontal)
        const startLat = Math.floor(latMax / stepLat) * stepLat;
        const endLat = Math.ceil(latMin / stepLat) * stepLat;
        for (let lat = startLat; lat >= endLat; lat -= stepLat) {
          const pct = (latMax - lat) / (latMax - latMin);
          const y = mapTop + pct * mapHeight;
          
          ctx.beginPath();
          ctx.moveTo(mapLeft, y);
          ctx.lineTo(mapLeft + mapWidth, y);
          ctx.stroke();
          
          horizontalGridLines.push({ y, label: `${Math.abs(lat).toFixed(5)}°S` });
        }
        
        ctx.setLineDash([]); // Reset dash pattern
      }
      
      // 7. Draw Satellite Map Background (Asynchronously from Esri Satellite) with a robust vector landmass fallback
      const loadTileImage = (url: string): Promise<HTMLImageElement> => {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error(`Failed to load tile: ${url}`));
          img.src = url;
        });
      };

      const latLngToTileOffset = (lat: number, lng: number, zoom: number) => {
        const n = Math.pow(2, zoom);
        const x = ((lng + 180) / 360) * n;
        const latRad = (lat * Math.PI) / 180;
        const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
        return { x, y };
      };

      const tileToLatLng = (x: number, y: number, zoom: number) => {
        const n = Math.pow(2, zoom);
        const lng = (x / n) * 360 - 180;
        const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n)));
        const lat = (latRad * 180) / Math.PI;
        return { lat, lng };
      };

      const drawVectorLandmass = () => {
        // Soft sea background
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(mapLeft, mapTop, mapWidth, mapHeight);

        // Draw landmass of Kabupaten Fakfak
        ctx.fillStyle = '#cbd5e1'; // Clean stone land color (slate-300)
        ctx.strokeStyle = '#94a3b8'; // Slate outlines
        ctx.lineWidth = 1.5;
        
        // Define helper to draw coordinate points path
        const drawCoordPath = (coords: number[][]) => {
          ctx.beginPath();
          coords.forEach((coord, idx) => {
            const lat = coord[0];
            const lng = coord[1];
            const pctX = (lng - longMin) / (longMax - longMin);
            const pctY = (latMax - lat) / (latMax - latMin);
            const x = mapLeft + pctX * mapWidth;
            const y = mapTop + pctY * mapHeight;
            
            if (idx === 0) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }
          });
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        };
        
        // Main Fakfak landmass
        const fakfakCoastline = [
          [-2.915, 131.910], [-2.850, 132.050], [-2.720, 132.180], [-2.550, 132.300],
          [-2.520, 132.450], [-2.600, 132.650], [-2.710, 132.880], [-2.700, 133.100],
          [-2.780, 133.300], [-2.850, 133.450], [-2.980, 133.480], [-3.150, 133.410],
          [-3.250, 133.250], [-3.380, 133.150], [-3.520, 132.950], [-3.750, 132.780],
          [-3.920, 132.650], [-3.960, 132.550], [-3.950, 132.400], [-3.850, 132.250],
          [-3.650, 132.200], [-3.450, 132.150], [-3.250, 132.080], [-3.100, 131.980],
          [-3.010, 131.890], [-2.915, 131.910]
        ];
        drawCoordPath(fakfakCoastline);
        
        // Draw Pulau Panjang
        const pPanjang = [
          [-2.95, 132.25], [-2.98, 132.23], [-3.01, 132.26], [-2.97, 132.28]
        ];
        drawCoordPath(pPanjang);
        
        // Draw Pulau Karas
        const pKaras = [
          [-3.45, 132.70], [-3.55, 132.75], [-3.58, 132.68], [-3.48, 132.65]
        ];
        drawCoordPath(pKaras);
        
        // Draw Pulau Arguni
        const pArguni = [
          [-2.85, 133.35], [-2.88, 133.38], [-2.92, 133.34], [-2.88, 133.32]
        ];
        drawCoordPath(pArguni);
      };

      // Determine appropriate zoom level for high-definition tile extraction
      // Scale targetZ based on the scaled-up mapWidth for maximum sharpness
      const scaledMapWidth = mapWidth * exportScale;
      const targetZ = Math.ceil(Math.log2((scaledMapWidth * 360) / (rangeLng * 256)));
      let z = Math.max(6, Math.min(15, targetZ));
      
      let x_start = 0, x_end = 0, y_start = 0, y_end = 0;
      while (z > 5) {
        const tl = latLngToTileOffset(latMax, longMin, z);
        const br = latLngToTileOffset(latMin, longMax, z);
        x_start = Math.floor(tl.x);
        x_end = Math.floor(br.x);
        y_start = Math.floor(tl.y);
        y_end = Math.floor(br.y);
        const totalTiles = (x_end - x_start + 1) * (y_end - y_start + 1);
        // Allow up to 350 tiles for high-resolution rendering, ensuring razor-sharp details
        if (totalTiles <= 350) {
          break;
        }
        z--;
      }

      // Load and draw tiles asynchronously
      try {
        const tilePromises = [];
        for (let tx = x_start; tx <= x_end; tx++) {
          for (let ty = y_start; ty <= y_end; ty++) {
            let url = '';
            if (exportBasemap === 'osm') {
              url = `https://a.tile.openstreetmap.org/${z}/${tx}/${ty}.png`;
            } else if (exportBasemap === 'carto') {
              url = `https://a.basemaps.cartocdn.com/light_all/${z}/${tx}/${ty}.png`;
            } else if (exportBasemap === 'topo') {
              url = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/${z}/${ty}/${tx}`;
            } else { // esri satellite
              url = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${ty}/${tx}`;
            }

            tilePromises.push(
              loadTileImage(url)
                .then(img => ({ img, tx, ty }))
                .catch(() => null)
            );
          }
        }
        const loadedTiles = await Promise.all(tilePromises);
        let drawnAny = false;
        loadedTiles.forEach(tile => {
          if (!tile) return;
          const { img, tx, ty } = tile;
          const tlCoords = tileToLatLng(tx, ty, z);
          const brCoords = tileToLatLng(tx + 1, ty + 1, z);
          
          const xLeft = mapLeft + ((tlCoords.lng - longMin) / (longMax - longMin)) * mapWidth;
          const yTop = mapTop + ((latMax - tlCoords.lat) / (latMax - latMin)) * mapHeight;
          const xRight = mapLeft + ((brCoords.lng - longMin) / (longMax - longMin)) * mapWidth;
          const yBottom = mapTop + ((latMax - brCoords.lat) / (latMax - latMin)) * mapHeight;
          
          ctx.drawImage(img, xLeft, yTop, xRight - xLeft, yBottom - yTop);
          drawnAny = true;
        });

        if (!drawnAny) {
          drawVectorLandmass();
        }
      } catch (e) {
        drawVectorLandmass();
      }

      // Draw beautiful black North Arrow compass inside the map frame (top-right corner)
      const mapArrowX = mapLeft + mapWidth - 45;
      const mapArrowY = mapTop + 50;
      
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(mapArrowX, mapArrowY - 18); // Top
      ctx.lineTo(mapArrowX - 7, mapArrowY + 8); // Bottom left
      ctx.lineTo(mapArrowX, mapArrowY + 3); // Center
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(mapArrowX, mapArrowY - 18); // Top
      ctx.lineTo(mapArrowX + 7, mapArrowY + 8); // Bottom right
      ctx.lineTo(mapArrowX, mapArrowY + 3); // Center
      ctx.closePath();
      ctx.fill();
      
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('U', mapArrowX, mapArrowY - 22);

      // Draw Water Body Labels with outline stroke for satellite map readability
      const waterBodies = [
        { name: 'LAUT SERAM', lat: -2.62, lng: 131.95 },
        { name: 'TELUK BERAU', lat: -2.70, lng: 132.45 },
        { name: 'TELUK BINTUNI', lat: -2.82, lng: 133.42 },
        { name: 'TELUK PATIPI', lat: -2.94, lng: 132.18 },
        { name: 'SAMUDERA PASIFIK', lat: -3.85, lng: 132.65 }
      ];
      
      ctx.font = 'italic bold 11px sans-serif';
      ctx.textAlign = 'center';
      waterBodies.forEach(wb => {
        const pctX = (wb.lng - longMin) / (longMax - longMin);
        const pctY = (latMax - wb.lat) / (latMax - latMin);
        const x = mapLeft + pctX * mapWidth;
        const y = mapTop + pctY * mapHeight;
        
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.strokeText(wb.name, x, y);
        ctx.fillStyle = '#38bdf8'; // Bright sky blue for maximum legibility on satellite
        ctx.fillText(wb.name, x, y);
      });
      
      // Draw District Labels (Cartographic Style)
      const distrikLabels = [
        { name: 'Kokas', lat: -2.82, lng: 132.40 },
        { name: 'Kramongmongga', lat: -2.88, lng: 132.48 },
        { name: 'Teluk Patipi', lat: -2.91, lng: 132.08 },
        { name: 'Fakfak Barat', lat: -2.96, lng: 132.15 },
        { name: 'Fakfak Tengah', lat: -2.92, lng: 132.28 },
        { name: 'Fakfak', lat: -2.94, lng: 132.32 },
        { name: 'Fakfak Timur', lat: -2.98, lng: 132.48 },
        { name: 'Karas', lat: -3.45, lng: 132.72 }
      ];
      
      distrikLabels.forEach(dl => {
        const pctX = (dl.lng - longMin) / (longMax - longMin);
        const pctY = (latMax - dl.lat) / (latMax - latMin);
        const x = mapLeft + pctX * mapWidth;
        const y = mapTop + pctY * mapHeight;
        
        // Draw subtle background capsule for maximum text readability over the map
        ctx.font = 'bold 9.5px sans-serif';
        const wTxt = ctx.measureText(dl.name).width + 8;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.fillRect(x - wTxt / 2, y - 8, wTxt, 12);
        
        ctx.fillStyle = '#1e293b'; // slate-800
        ctx.textAlign = 'center';
        ctx.fillText(dl.name, x, y + 1);
      });
      
      // 8. Draw Major Cities / District Capitals
      const majorPoints = [
        { name: 'Distrik Fakfak', lat: -2.93, lng: 132.30 },
        { name: 'Kokas', lat: -2.81, lng: 132.41 },
        { name: 'Karas', lat: -3.45, lng: 132.70 }
      ];
      
      ctx.fillStyle = '#334155';
      majorPoints.forEach(p => {
        const pctX = (p.lng - longMin) / (longMax - longMin);
        const pctY = (latMax - p.lat) / (latMax - latMin);
        const x = mapLeft + pctX * mapWidth;
        const y = mapTop + pctY * mapHeight;
        
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#475569';
        ctx.font = 'italic bold 10px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(p.name, x + 6, y + 3);
      });
      
      // 9. Draw Mapped Recipients Points with Assistance Type Colors
      filteredPoints.forEach(point => {
        const color = getProgramColor(point.jenisProgram);
        const pctX = (point.koordinatRumah.lng - longMin) / (longMax - longMin);
        const pctY = (latMax - point.koordinatRumah.lat) / (latMax - latMin);
        const x = mapLeft + pctX * mapWidth;
        const y = mapTop + pctY * mapHeight;
        
        // Shadow/glow
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
        ctx.fill();
        
        // Outer white ring
        ctx.beginPath();
        ctx.arc(x, y, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 0.5;
        ctx.stroke();
        
        // Inner colored point representing Jenis Bantuan
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        
        // Tiny central core
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        
        // Draw coordinate text and name next to the point only if exportShowNames is checked
        if (exportShowNames) {
          const labelName = point.namaPenerima;
          const coordText = `S: ${point.koordinatRumah.lat.toFixed(5)}°, E: ${point.koordinatRumah.lng.toFixed(5)}°`;
          
          ctx.font = 'bold 8px sans-serif';
          const nameWidth = ctx.measureText(labelName).width;
          ctx.font = 'bold 7px monospace';
          const coordWidth = ctx.measureText(coordText).width;
          
          const labelWidth = Math.max(nameWidth, coordWidth) + 10;
          const labelHeight = 22;
          
          const offsetX = 10;
          const offsetY = -11;
          
          // Line from point to label capsule
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + offsetX, y);
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.6)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
          
          // Draw capsule background box
          ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
          ctx.fillRect(x + offsetX, y + offsetY, labelWidth, labelHeight);
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 0.8;
          ctx.strokeRect(x + offsetX, y + offsetY, labelWidth, labelHeight);
          
          // Name text
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 8px sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(labelName, x + offsetX + 5, y - 1);
          
          // Coordinates text
          ctx.fillStyle = '#0284c7'; // Clean professional GPS sky blue color
          ctx.font = 'bold 7.5px monospace';
          ctx.fillText(coordText, x + offsetX + 5, y + 8);
        }
      });
      
      // 10. Draw Scale Bar on the Map Canvas (Dynamic calculation)
      const totalWidthMeters = (longMax - longMin) * 111320;
      const metersPerPixel = totalWidthMeters / mapWidth;
      const targetMeters = 120 * metersPerPixel;
      
      // Choose a clean rounded scale distance
      let scaleDistanceMeters = 1000;
      let scaleLabel = '1 km';
      
      if (targetMeters < 100) {
        scaleDistanceMeters = 50;
        scaleLabel = '50 m';
      } else if (targetMeters < 250) {
        scaleDistanceMeters = 100;
        scaleLabel = '100 m';
      } else if (targetMeters < 500) {
        scaleDistanceMeters = 200;
        scaleLabel = '200 m';
      } else if (targetMeters < 1000) {
        scaleDistanceMeters = 500;
        scaleLabel = '500 m';
      } else if (targetMeters < 2000) {
        scaleDistanceMeters = 1000;
        scaleLabel = '1 km';
      } else if (targetMeters < 5000) {
        scaleDistanceMeters = 2000;
        scaleLabel = '2 km';
      } else if (targetMeters < 10000) {
        scaleDistanceMeters = 5000;
        scaleLabel = '5 km';
      } else if (targetMeters < 20000) {
        scaleDistanceMeters = 10000;
        scaleLabel = '10 km';
      } else if (targetMeters < 50000) {
        scaleDistanceMeters = 20000;
        scaleLabel = '20 km';
      } else {
        scaleDistanceMeters = 50000;
        scaleLabel = '50 km';
      }
      
      const scaleBarWidth = scaleDistanceMeters / metersPerPixel;
      const scaleBarLeft = mapLeft + 20;
      const scaleBarTop = mapTop + mapHeight - 35;
      
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillRect(scaleBarLeft - 10, scaleBarTop - 10, scaleBarWidth + 20, 25);
      ctx.strokeStyle = '#1e293b';
      ctx.strokeRect(scaleBarLeft - 10, scaleBarTop - 10, scaleBarWidth + 20, 25);
      
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      
      // Alternating black and white scale bars
      ctx.fillStyle = '#000000';
      ctx.fillRect(scaleBarLeft, scaleBarTop, scaleBarWidth / 2, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(scaleBarLeft + scaleBarWidth / 2, scaleBarTop, scaleBarWidth / 2, 6);
      ctx.strokeRect(scaleBarLeft, scaleBarTop, scaleBarWidth, 6);
      
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('0', scaleBarLeft, scaleBarTop + 14);
      ctx.fillText(scaleLabel, scaleBarLeft + scaleBarWidth, scaleBarTop + 14);

      // Restore clipping context to allow drawing outside the map bounds (e.g. grid texts)
      ctx.restore();

      // Draw grid line coordinate labels (outside clipped region)
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 10px monospace';
      
      verticalGridLines.forEach(line => {
        ctx.textAlign = 'center';
        ctx.fillText(line.label, line.x, mapTop - 5);
        ctx.fillText(line.label, line.x, mapTop + mapHeight + 12);
      });
      
      horizontalGridLines.forEach(line => {
        ctx.textAlign = 'right';
        ctx.fillText(line.label, mapLeft - 5, line.y + 3);
        ctx.textAlign = 'left';
        ctx.fillText(line.label, mapLeft + mapWidth + 5, line.y + 3);
      });
      
      // 11. Draw Kop Peta (Title Block Frame)
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(kopLeft, kopTop, kopWidth, kopHeight);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(kopLeft, kopTop, kopWidth, kopHeight);
      
      // Sub-panels of Kop Peta
      let currentY = kopTop + 20;
      
      // SECTION A: Government Header / Logo
      ctx.fillStyle = '#0f172a';
      
      // Draw Left Logo (Pemda Kabupaten Fakfak)
      if (customKabImg) {
        ctx.drawImage(customKabImg, kopLeft + 20, currentY - 10, 42, 50);
      } else {
        drawFakfakLogo(ctx, kopLeft + 20, currentY - 5, 45);
      }
      
      // Draw Right Logo (Dinas PUPR)
      if (customPuprImg) {
        ctx.drawImage(customPuprImg, kopLeft + kopWidth - 63, currentY - 10, 45, 45);
      } else {
        drawPuprLogo(ctx, kopLeft + kopWidth - 63, currentY - 5, 45);
      }
      
      ctx.textAlign = 'left';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('PEMERINTAH KABUPATEN FAKFAK', kopLeft + 78, currentY);
      currentY += 14;
      
      ctx.font = 'extrabold 11px sans-serif';
      ctx.fillText('PROVINSI PAPUA BARAT', kopLeft + 78, currentY);
      currentY += 14;
      
      ctx.font = 'bold 8.5px sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText('DINAS PEKERJAAN UMUM DAN PENATAAN RUANG', kopLeft + 78, currentY);
      currentY += 15;
      
      // Double horizontal separator
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(kopLeft + 15, currentY);
      ctx.lineTo(kopLeft + kopWidth - 15, currentY);
      ctx.stroke();
      currentY += 3;
      
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(kopLeft + 15, currentY);
      ctx.lineTo(kopLeft + kopWidth - 15, currentY);
      ctx.stroke();
      currentY += 20;
      
      // SECTION B: Map Title
      ctx.fillStyle = '#0c2340'; 
      ctx.font = 'extrabold 13px sans-serif';
      ctx.fillText(exportTitle, kopLeft + kopWidth / 2, currentY);
      currentY += 18;
      
      ctx.font = 'bold 10px sans-serif';
      ctx.fillStyle = '#0284c7'; // Sky-600
      ctx.fillText('SISTEM INFORMASI GEOSPATIAL (SI-PETAH)', kopLeft + kopWidth / 2, currentY);
      currentY += 20;
      
      // Line separator
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(kopLeft + 15, currentY);
      ctx.lineTo(kopLeft + kopWidth - 15, currentY);
      ctx.stroke();
      currentY += 15;
      
      // SECTION C: Compass (North Arrow)
      // Draw a highly professional North Arrow
      const arrowX = kopLeft + kopWidth / 2;
      const arrowY = currentY + 35;
      
      // Draw circle boundary
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(arrowX, arrowY, 25, 0, Math.PI * 2);
      ctx.stroke();
      
      // North arrow points
      ctx.fillStyle = '#1e293b'; // North pointer (Dark)
      ctx.beginPath();
      ctx.moveTo(arrowX, arrowY - 22); // Top tip
      ctx.lineTo(arrowX - 6, arrowY + 2); // Left side
      ctx.lineTo(arrowX, arrowY); // Center
      ctx.closePath();
      ctx.fill();
      
      ctx.fillStyle = '#cbd5e1'; // Light pointer shadow
      ctx.beginPath();
      ctx.moveTo(arrowX, arrowY - 22);
      ctx.lineTo(arrowX + 6, arrowY + 2);
      ctx.lineTo(arrowX, arrowY);
      ctx.closePath();
      ctx.fill();
      
      // South pointer
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(arrowX, arrowY + 22);
      ctx.lineTo(arrowX - 6, arrowY - 2);
      ctx.lineTo(arrowX, arrowY);
      ctx.closePath();
      ctx.fill();
      
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(arrowX, arrowY + 22);
      ctx.lineTo(arrowX + 6, arrowY - 2);
      ctx.lineTo(arrowX, arrowY);
      ctx.closePath();
      ctx.fill();
      
      // Compass Labels
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('U', arrowX, arrowY - 26);
      ctx.font = '8px sans-serif';
      ctx.fillText('S', arrowX, arrowY + 31);
      ctx.fillText('B', arrowX - 31, arrowY + 3);
      ctx.fillText('T', arrowX + 31, arrowY + 3);
      
      currentY += 75;
      
      // Line separator
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(kopLeft + 15, currentY);
      ctx.lineTo(kopLeft + kopWidth - 15, currentY);
      ctx.stroke();
      currentY += 15;
      
      // SECTION D: Keterangan / Legenda (Strictly showing colors dynamically)
      ctx.fillStyle = '#0f172a';
      ctx.font = 'extrabold 11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('LEGENDA DAN JENIS BANTUAN', kopLeft + 20, currentY);
      currentY += 18;
      
      const legendItems = [
        { name: 'RTLH (Rehabilitasi Rumah)', color: '#3b82f6', count: filteredPoints.filter(p => p.jenisProgram === 'RTLH').length },
        { name: 'PB (Pembangunan Baru)', color: '#10b981', count: filteredPoints.filter(p => p.jenisProgram === 'RUMAH BARU' || p.jenisProgram === 'PB').length },
        { name: 'BSPS (Bantuan Swadaya)', color: '#f59e0b', count: filteredPoints.filter(p => p.jenisProgram === 'BSPS').length },
        { name: 'BSRS (Bantuan Stimulan)', color: '#8b5cf6', count: filteredPoints.filter(p => p.jenisProgram === 'BSRS').length },
        { name: 'Lain-lain / Khusus', color: '#ec4899', count: filteredPoints.filter(p => p.jenisProgram !== 'RTLH' && p.jenisProgram !== 'RUMAH BARU' && p.jenisProgram !== 'PB' && p.jenisProgram !== 'BSPS' && p.jenisProgram !== 'BSRS').length }
      ];
      
      legendItems.forEach(item => {
        // Colored circle marker representation
        ctx.beginPath();
        ctx.arc(kopLeft + 30, currentY, 6, 0, Math.PI * 2);
        ctx.fillStyle = item.color;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 0.5;
        ctx.stroke();
        
        ctx.fillStyle = '#334155';
        ctx.font = 'bold 9.5px sans-serif';
        ctx.fillText(`${item.name}`, kopLeft + 45, currentY + 3.5);
        
        ctx.textAlign = 'right';
        ctx.font = 'bold 9.5px monospace';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(`${item.count} KK`, kopLeft + kopWidth - 25, currentY + 3.5);
        ctx.textAlign = 'left';
        
        currentY += 20;
      });
      
      currentY += 5;
      
      // Line separator
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(kopLeft + 15, currentY);
      ctx.lineTo(kopLeft + kopWidth - 15, currentY);
      ctx.stroke();
      currentY += 15;
      
      // SECTION E: Metadata & Reference Systems
      ctx.fillStyle = '#0f172a';
      ctx.font = 'extrabold 11px sans-serif';
      ctx.fillText('METADATA SPASIAL', kopLeft + 20, currentY);
      currentY += 15;
      
      const meta = [
        { label: 'Proyeksi', value: 'WGS 84 / UTM Zone 52S' },
        { label: 'Datum', value: 'WGS 1984' },
        { label: 'Sistem Koordinat', value: 'Geografis (Lat/Long)' },
        { label: 'Pembuat', value: 'Si-Petah PUPR Fakfak' },
        { label: 'Tanggal Cetak', value: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) },
        { label: 'Total Penerima', value: `${filteredPoints.length} KK Terpetakan` }
      ];
      
      meta.forEach(m => {
        ctx.fillStyle = '#64748b';
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText(m.label, kopLeft + 20, currentY);
        
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText(`: ${m.value}`, kopLeft + 110, currentY);
        
        currentY += 14;
      });
      
      currentY += 5;
      // Line separator
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(kopLeft + 15, currentY);
      ctx.lineTo(kopLeft + kopWidth - 15, currentY);
      ctx.stroke();
      currentY += 15;
      
      // SECTION E2: INSET PETA (PAPUA BARAT)
      ctx.fillStyle = '#0f172a';
      ctx.font = 'extrabold 11px sans-serif';
      ctx.fillText('INSET PETA (PAPUA BARAT)', kopLeft + 20, currentY);
      currentY += 15;
      
      // Draw the West Papua mini map
      drawWestPapuaMap(ctx, kopLeft + 25, currentY, kopWidth - 50, 110);
      currentY += 125;
      
      // Line separator
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(kopLeft + 15, currentY);
      ctx.lineTo(kopLeft + kopWidth - 15, currentY);
      ctx.stroke();
      currentY += 15;
      
      // SECTION F: Official Stamp / Certification Sign
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Disetujui Oleh:', kopLeft + kopWidth / 2, currentY);
      currentY += 14;
      
      ctx.font = 'extrabold 9.5px sans-serif';
      ctx.fillText('KEPALA DINAS PUPR KABUPATEN FAKFAK', kopLeft + kopWidth / 2, currentY);
      
      // Stamp area circle outline
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.4)'; // soft blue stamp border
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(kopLeft + kopWidth / 2, currentY + 38, 25, 0, Math.PI * 2);
      ctx.stroke();
      
      ctx.fillStyle = 'rgba(59, 130, 246, 0.6)';
      ctx.font = 'bold 6.5px sans-serif';
      ctx.fillText('DISYAHKAN', kopLeft + kopWidth / 2, currentY + 36);
      ctx.font = 'extrabold 5.5px sans-serif';
      ctx.fillText('Dinas PUPR', kopLeft + kopWidth / 2, currentY + 44);
      
      currentY += 80;
      ctx.fillStyle = '#1e293b';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText('BAHARUDIN LAHATALIA, S.P., M.Si.', kopLeft + kopWidth / 2, currentY);
      currentY += 12;
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText('Pembina Utama Muda (IV/c)', kopLeft + kopWidth / 2, currentY);
      currentY += 11;
      ctx.fillText('NIP. 19710311 199803 1 005', kopLeft + kopWidth / 2, currentY);
      
      // 12. Complete generation & trigger download based on chosen format
      if (exportFormat === 'jpg') {
        const url = canvas.toDataURL('image/jpeg', 0.98); // High-quality 0.98 jpeg to avoid any artifacts
        const link = document.createElement('a');
        link.download = `peta_sebaran_sipetah_${new Date().toISOString().slice(0, 10)}.jpg`;
        link.href = url;
        link.click();
      } else {
        // PDF Export using standard A4 format to preserve physical dimensions while embedding high-resolution pixels
        const pdf = new jsPDF({
          orientation: isLandscape ? 'landscape' : 'portrait',
          unit: 'mm',
          format: 'a4'
        });
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        
        // Add the high-resolution image compressed beautifully onto the A4 size
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.98), 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
        pdf.save(`peta_sebaran_sipetah_${new Date().toISOString().slice(0, 10)}.pdf`);
      }
      
      setShowExportModal(false);
    } catch (err) {
      console.error('Error generating map export:', err);
      alert('Gagal mengekspor peta. Mohon coba lagi.');
    } finally {
      setExportIsGenerating(false);
    }
  };

  const [activeSvgHover, setActiveSvgHover] = useState<PenerimaBantuan | null>(null);

  // Approximate QGIS dynamic scale calculation (in meters/pixels based on zoom)
  const calculatedScaleText = `1 : ${Math.round(20000000 / Math.pow(2, mapZoom)).toLocaleString('id-ID')}`;

  return (
    <div className="w-full h-full bg-slate-900 relative font-sans text-slate-100 select-none border border-slate-700/50 shadow-lg rounded-xl overflow-hidden" id="peta-sebaran-si-petah">
      <style>{`
        .custom-div-icon-house {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
        }
      `}</style>

      {isCartographyLayout ? (
        /* Cartographic Layout Pane - Matches QGIS Print Layout */
        <div className="w-full h-full bg-slate-100 border-2 border-slate-300 p-2.5 flex flex-col md:flex-row gap-3 overflow-hidden text-slate-800">
          
          {/* MAP CANVAS PANEL */}
          <div className="grow relative border-[1.5px] border-slate-950 bg-[#e0f2fe] overflow-hidden flex flex-col h-full rounded shadow-xs">
            {/* Coordinate markings / tick markers frame around map */}
            <div className="absolute inset-x-0 top-0 h-4 bg-white/95 border-b border-slate-950 text-[8px] font-mono text-slate-600 flex items-center justify-between px-6 z-[450] select-none pointer-events-none">
              <span>730000 mE</span>
              <span>760000 mE</span>
              <span>790000 mE</span>
              <span>820000 mE</span>
              <span>850000 mE</span>
            </div>
            
            <div className="absolute inset-y-0 left-0 w-4 bg-white/95 border-r border-slate-950 text-[8px] font-mono text-slate-600 flex flex-col items-center justify-between py-6 z-[450] select-none pointer-events-none">
              <span className="rotate-90">9730000 mN</span>
              <span className="rotate-90">9700000 mN</span>
              <span className="rotate-90">9670000 mN</span>
              <span className="rotate-90">9640000 mN</span>
              <span className="rotate-90">9610000 mN</span>
            </div>

            <div className="absolute inset-x-0 bottom-0 h-4 bg-white/95 border-t border-slate-950 text-[8px] font-mono text-slate-600 flex items-center justify-between px-6 z-[450] select-none pointer-events-none">
              <span>730000 mE</span>
              <span>760000 mE</span>
              <span>790000 mE</span>
              <span>820000 mE</span>
              <span>850000 mE</span>
            </div>

            <div className="absolute inset-y-0 right-0 w-4 bg-white/95 border-l border-slate-950 text-[8px] font-mono text-slate-600 flex flex-col items-center justify-between py-6 z-[450] select-none pointer-events-none">
              <span className="-rotate-90">9730000 mN</span>
              <span className="-rotate-90">9700000 mN</span>
              <span className="-rotate-90">9670000 mN</span>
              <span className="-rotate-90">9640000 mN</span>
              <span className="-rotate-90">9610000 mN</span>
            </div>

            {/* Main view map viewport */}
            <div className="w-full h-full relative p-4" onMouseMove={(!leafletLoaded || leafletError) ? handleSvgMouseMove : undefined}>
              {(!leafletLoaded || leafletError) ? (
                /* Fallback Map Mode matching beautiful QGIS aesthetics */
                <div className="w-full h-full bg-[#f8fafc] flex flex-col relative items-center justify-center p-4">
                  {/* Dynamic Water body annotations inside the live Fallback cartography layout! */}
                  <div className="absolute top-[18%] left-[22%] text-[10px] font-extrabold italic text-blue-600 select-none opacity-80 z-[20]">LAUT SERAM</div>
                  <div className="absolute top-[28%] left-[75%] text-[10px] font-extrabold italic text-blue-600 select-none opacity-80 z-[20]">TELUK BINTUNI</div>
                  <div className="absolute top-[48%] left-[48%] text-[10px] font-extrabold italic text-blue-600 select-none opacity-80 z-[20]">TELUK BERAU</div>
                  <div className="absolute bottom-[20%] left-[30%] text-[10px] font-extrabold italic text-blue-600 select-none opacity-80 z-[20]">SAMUDERA PASIFIK</div>

                  {/* Spatial Coordinates backdrop grid */}
                  <svg className="absolute inset-0 w-full h-full text-slate-800/10 font-mono text-[9px]" stroke="currentColor" strokeWidth="0.5">
                    <line x1="20%" y1="0" x2="20%" y2="100%" />
                    <line x1="40%" y1="0" x2="40%" y2="100%" />
                    <line x1="60%" y1="0" x2="60%" y2="100%" />
                    <line x1="80%" y1="0" x2="80%" y2="100%" />
                    <line x1="0" y1="25%" x2="100%" y2="25%" />
                    <line x1="0" y1="50%" x2="100%" y2="50%" />
                    <line x1="0" y1="75%" x2="100%" y2="75%" />
                  </svg>

                  {/* Geographic peninsula vector representing Kabupaten Fakfak coastlines */}
                  <svg viewBox="0 0 400 300" className="w-full max-w-2xl aspect-[4/3] text-indigo-950/5 p-8" fill="currentColor">
                    {/* Fakfak land shapes */}
                    <path d="M50,110 C80,105 110,80 150,100 C190,120 220,90 260,110 C300,130 320,150 350,140 C380,130 390,180 370,210 C350,240 300,260 260,240 C220,220 200,250 160,230 C120,210 100,180 80,170 C60,160 30,150 40,125 Z" 
                          fill="#fef08a" stroke="#a1a1aa" strokeWidth="1.5" />
                    
                    {/* Small outer islands */}
                    <circle cx="120" cy="190" r="10" fill="#fef08a" stroke="#a1a1aa" strokeWidth="1" />
                    <text x="100" y="210" fill="#475569" fontSize="7" fontFamily="sans-serif">P. Panjang</text>

                    <circle cx="280" cy="90" r="14" fill="#fef08a" stroke="#a1a1aa" strokeWidth="1" />
                    <text x="265" y="75" fill="#475569" fontSize="7" fontFamily="sans-serif">P. Arguni</text>

                    {/* Fakfak major points markings */}
                    <circle cx="160" cy="140" r="2.5" fill="#475569" />
                    <text x="150" y="132" fill="#475569" fontSize="7" fontWeight="bold">Distrik Fakfak</text>

                    <circle cx="210" cy="115" r="2.5" fill="#475569" />
                    <text x="195" y="108" fill="#475569" fontSize="7" fontWeight="bold">Kokas</text>

                    <circle cx="330" cy="180" r="2.5" fill="#475569" />
                    <text x="320" y="172" fill="#475569" fontSize="7" fontWeight="bold">Karas</text>
                  </svg>

                  {/* Dynamic Recipient Nodes Overlay */}
                  {filteredPoints.map(point => {
                    const { x, y } = getSvgCoordinates(point.koordinatRumah.lat, point.koordinatRumah.lng);
                    const colorHex = getProgramColor(point.jenisProgram);
                    const colorClass = getSvgProgramColorClass(point.jenisProgram);

                    return (
                      <div
                        key={point.id}
                        className="absolute cursor-pointer transform -translate-x-1/2 -translate-y-[85%] group z-10 hover:z-30 transition-all duration-150"
                        style={{ left: x, top: y }}
                        onClick={() => onSelectRecipient && onSelectRecipient(point.id)}
                        onMouseEnter={() => setActiveSvgHover(point)}
                        onMouseLeave={() => setActiveSvgHover(null)}
                      >
                        {/* Glowing Pulse Effect */}
                        <div className="absolute left-1/2 bottom-0 w-3 h-3 -translate-x-1/2 translate-y-1/2 rounded-full pointer-events-none">
                          <div className="absolute inset-0 rounded-full animate-ping opacity-60" style={{ backgroundColor: colorHex }} />
                          <div className="absolute inset-0.5 rounded-full opacity-40 shrink-0" style={{ backgroundColor: colorHex }} />
                        </div>

                        <div className="relative transform hover:scale-125 transition-transform origin-bottom duration-150 drop-shadow-md">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 40" width="18" height="23">
                            <path d="M16 0C10 0 5 5 5 11c0 8.5 11 29 11 29s11-20.5 11-29c0-6-5-11-11-11z" fill={colorHex} stroke="#ffffff" strokeWidth="2"/>
                            <path d="M16 6l-6 5v7h4v-4h4v4h4v-7l-6-5z" fill="#ffffff"/>
                          </svg>
                        </div>

                        {/* Hover Tooltip */}
                        <div className="absolute left-4 bottom-4 w-52 bg-slate-900 border border-slate-700 rounded-lg p-2 opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200 z-50 shadow-xl text-[10px] text-white">
                          <div className="flex items-center gap-1.5 font-bold">
                            <span className={`px-1 rounded text-[8px] text-white ${colorClass}`}>
                              {point.kategoriBantuan}
                            </span>
                            <span className="text-slate-300">{point.jenisProgram}</span>
                          </div>
                          <div className="font-extrabold text-white mt-1 uppercase text-xs">{point.namaPenerima}</div>
                          <div className="text-slate-400 mt-1">{point.distrik}, {point.kampungKelurahan}</div>
                          <div className="text-amber-400 font-mono tracking-tighter mt-1 italic">Koordinat: {point.koordinatRumah.lat.toFixed(4)}, {point.koordinatRumah.lng.toFixed(4)}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Real Leaflet container */
                <div className="w-full h-full relative">
                  <div ref={mapContainerRef} className="w-full h-full bg-slate-900 z-0" />
                </div>
              )}

              {/* Minimal Float Basemap Selector inside Cartographic layout */}
              <div className="absolute top-6 left-6 z-[400] flex gap-1 bg-slate-900/90 backdrop-blur-xs border border-slate-700/80 p-1 rounded-lg shadow-lg">
                <button 
                  onClick={() => setBasemap('esri')}
                  className={`px-2 py-1 text-[10px] font-bold rounded transition-colors ${basemap === 'esri' ? 'bg-blue-650 text-white' : 'hover:bg-slate-850 text-slate-300'}`}
                >
                  Satelit
                </button>
                <button 
                  onClick={() => setBasemap('osm')}
                  className={`px-2 py-1 text-[10px] font-bold rounded transition-colors ${basemap === 'osm' ? 'bg-blue-650 text-white' : 'hover:bg-slate-850 text-slate-300'}`}
                >
                  Jalan
                </button>
                <button 
                  onClick={() => setIsCartographyLayout(false)}
                  className="px-2 py-1 text-[10px] font-extrabold rounded transition-all bg-slate-800 text-slate-300 hover:bg-slate-700 flex items-center gap-1 cursor-pointer"
                  title="Kembali ke tampilan dasbor modern"
                >
                  <Monitor className="w-3.5 h-3.5 text-sky-400" />
                  Dasbor Modern
                </button>
                {!isGeotagMode && (
                  <>
                    <div className="w-[1px] bg-slate-700 my-0.5 mx-1" />
                    <button 
                      onClick={() => setShowExportModal(true)}
                      className="px-2 py-1 text-[10px] font-black rounded transition-all bg-amber-500 hover:bg-amber-600 text-slate-950 flex items-center gap-1 active:scale-95 shadow-xs cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      Ekspor Peta
                    </button>
                  </>
                )}
              </div>

              {/* Quick instructions in Geotag selection form */}
              {isGeotagMode && (
                <div className="absolute bottom-6 right-6 z-[400] bg-slate-900/95 border border-amber-500 p-2.5 rounded-lg max-w-xs text-white shadow-xl flex items-center gap-3 font-sans">
                  <span className="w-2 h-2 bg-amber-500 rounded-full animate-ping shrink-0" />
                  <div>
                    <span className="text-[9px] font-bold text-amber-400 tracking-wider block uppercase">Geotagging Aktif</span>
                    <p className="text-[10px] text-slate-200">Geser penunjuk biru atau klik pada peta untuk menetapkan koordinat.</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SIDEBAR: HIGH FIDELITY KOP PETA SIDEBAR */}
          <div className="w-full md:w-[280px] shrink-0 border border-slate-300 bg-white p-3.5 flex flex-col text-slate-900 overflow-y-auto h-full text-[10px] space-y-3 divide-y divide-slate-150 rounded shadow-xs select-none">
            
            {/* 1. Logo & Government header */}
            <div className="flex gap-2.5 items-center pb-2 pt-1">
              <FakfakLogoSvg className="w-10 h-12 shrink-0" />
              <div className="leading-tight">
                <div className="font-extrabold text-[9px] text-slate-800 tracking-wide">PEMERINTAH KABUPATEN FAKFAK</div>
                <div className="font-extrabold text-[9px] text-slate-950 tracking-wide">PROVINSI PAPUA BARAT</div>
                <div className="text-[7.5px] font-bold text-slate-500 uppercase tracking-tight">Dinas Pekerjaan Umum & PR</div>
              </div>
            </div>
            
            {/* 2. Map Title Block */}
            <div className="py-2.5 space-y-1 text-center">
              <h4 className="font-black text-[10.5px] text-[#0c2340] leading-snug uppercase tracking-wide">
                {exportTitle}
              </h4>
              <div className="text-[7.5px] font-black text-blue-600 tracking-wider">
                SISTEM INFORMASI GEOSPATIAL (SI-PETAH)
              </div>
            </div>
            
            {/* 3. Compass and Scale Block */}
            <div className="py-2.5 flex flex-col items-center gap-2">
              <div className="relative w-12 h-12 flex items-center justify-center border border-slate-200 rounded-full bg-slate-50 shadow-xs">
                <Compass className="w-8 h-8 text-[#0f172a] animate-spin-slow" />
                <span className="absolute top-0.5 text-[8px] font-black text-slate-900">U</span>
              </div>
              
              <div className="text-center space-y-1">
                <div className="font-extrabold text-slate-950 text-[9.5px] leading-none">Skala {calculatedScaleText}</div>
                <div className="flex items-center gap-1 justify-center pt-0.5">
                  <span className="text-[7px] font-mono font-bold text-slate-500">0</span>
                  <div className="w-16 h-1 border border-slate-900 flex shrink-0">
                    <div className="bg-slate-900 w-1/2 h-full"></div>
                    <div className="bg-white w-1/2 h-full"></div>
                  </div>
                  <span className="text-[7px] font-mono font-bold text-slate-500">1 km</span>
                </div>
              </div>
            </div>
            
            {/* 4. Legend Block */}
            <div className="py-2.5 space-y-2">
              <h5 className="font-black text-[8.5px] uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-1">LEGENDA BANTUAN</h5>
              <div className="space-y-1.5 font-sans text-[9px]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#3b82f6] border border-white shadow-xs shrink-0" />
                    <span className="text-slate-600">RTLH (Rehab Rumah)</span>
                  </div>
                  <span className="font-mono font-bold text-slate-900">
                    {filteredPoints.filter(p => p.jenisProgram === 'RTLH').length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#10b981] border border-white shadow-xs shrink-0" />
                    <span className="text-slate-600">PB (Pembangunan Baru)</span>
                  </div>
                  <span className="font-mono font-bold text-slate-900">
                    {filteredPoints.filter(p => p.jenisProgram === 'RUMAH BARU' || p.jenisProgram === 'PB').length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b] border border-white shadow-xs shrink-0" />
                    <span className="text-slate-600">BSPS (Bantuan Swadaya)</span>
                  </div>
                  <span className="font-mono font-bold text-slate-900">
                    {filteredPoints.filter(p => p.jenisProgram === 'BSPS').length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#8b5cf6] border border-white shadow-xs shrink-0" />
                    <span className="text-slate-600">BSRS (Stimulan Rumah)</span>
                  </div>
                  <span className="font-mono font-bold text-slate-900">
                    {filteredPoints.filter(p => p.jenisProgram === 'BSRS').length}
                  </span>
                </div>
              </div>
            </div>
            
            {/* 5. Inset Map Block */}
            <div className="py-2.5 space-y-1.5">
              <h5 className="font-black text-[8.5px] uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-1">INSET PETA</h5>
              <div className="border border-slate-200 rounded overflow-hidden">
                <WestPapuaInsetSvg className="w-full h-20" />
              </div>
            </div>
            
            {/* 6. Spatial Metadata Block */}
            <div className="py-2.5 space-y-1 text-[8px] leading-relaxed text-slate-500">
              <div className="flex justify-between">
                <span className="font-bold">Proyeksi :</span>
                <span className="font-semibold text-slate-800 text-right">UTM Zona 53S</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold">Sistem Koordinat :</span>
                <span className="font-semibold text-slate-800 text-right">Geografis (WGS 84)</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold">Total Terpetakan :</span>
                <span className="font-bold text-blue-700 text-right">{filteredPoints.length} KK</span>
              </div>
            </div>
            
            {/* 7. Sign Off Signature Block */}
            <div className="py-2.5 space-y-1 text-center font-sans">
              <span className="text-[8px] text-slate-400 block font-bold leading-none">Menyetujui:</span>
              <span className="font-black text-[8px] text-slate-800 leading-none">KEPALA DINAS PUPR KAB. FAKFAK</span>
              <div className="my-1 text-[5.5px] border border-blue-200 text-blue-500 rounded py-0.5 px-1 font-bold inline-block mx-auto uppercase">
                Telah Disahkan secara Digital
              </div>
              <span className="font-extrabold text-[8px] text-slate-900 block leading-tight">BAHARUDIN LAHATALIA, S.P., M.Si.</span>
              <span className="text-[7px] text-slate-400 block leading-none">NIP. 19710311 199803 1 005</span>
            </div>
            
          </div>

        </div>
      ) : (
        /* Modern WebGIS Layout Pane */
        <div className="w-full h-full relative" onMouseMove={(!leafletLoaded || leafletError) ? handleSvgMouseMove : undefined}>
        
        {(!leafletLoaded || leafletError) ? (
          /* Fallback Map Mode matching beautiful QGIS aesthetics but simplified to map only */
          <div className="w-full h-full bg-slate-950 flex flex-col relative items-center justify-center p-4">
            
            {/* Spatial Coordinates backdrop grid */}
            <svg className="absolute inset-0 w-full h-full text-slate-800/20 font-mono text-[9px]" stroke="currentColor" strokeWidth="0.5">
              <line x1="20%" y1="0" x2="20%" y2="100%" />
              <line x1="40%" y1="0" x2="40%" y2="100%" />
              <line x1="60%" y1="0" x2="60%" y2="100%" />
              <line x1="80%" y1="0" x2="80%" y2="100%" />
              <line x1="0" y1="25%" x2="100%" y2="25%" />
              <line x1="0" y1="50%" x2="100%" y2="50%" />
              <line x1="0" y1="75%" x2="100%" y2="75%" />
              
              {/* Labels */}
              <text x="2%" y="54%" fill="#475569">-3.05°S</text>
              <text x="2%" y="29%" fill="#475569">-2.82°S</text>
              <text x="2%" y="79%" fill="#475569">-3.28°S</text>
              <text x="21%" y="97%" fill="#475569">132.18°E</text>
              <text x="41%" y="97%" fill="#475569">132.36°E</text>
              <text x="61%" y="97%" fill="#475569">132.54°E</text>
              <text x="81%" y="97%" fill="#475569">132.72°E</text>
            </svg>

            {/* Geographic peninsula vector representing Kabupaten Fakfak coastlines */}
            <svg viewBox="0 0 400 300" className="w-full max-w-2xl aspect-[4/3] text-indigo-950/20 p-8" fill="currentColor">
              <text x="20" y="40" fill="#475569" opacity="0.2" fontSize="10" fontFamily="monospace">SAMUDERA PASIFIK / LAUT SERAM</text>
              <text x="250" y="270" fill="#475569" opacity="0.2" fontSize="10" fontFamily="monospace">TELUK BINTUNI</text>
              
              {/* Fakfak land shapes */}
              <path d="M50,110 C80,105 110,80 150,100 C190,120 220,90 260,110 C300,130 320,150 350,140 C380,130 390,180 370,210 C350,240 300,260 260,240 C220,220 200,250 160,230 C120,210 100,180 80,170 C60,160 30,150 40,125 Z" 
                    fill="#1e293b" stroke="#334155" strokeWidth="1.5" />
              
              {/* Small outer islands */}
              <circle cx="120" cy="190" r="10" fill="#1e293b" stroke="#334155" strokeWidth="1" />
              <text x="100" y="210" fill="#475569" fontSize="7" fontFamily="sans-serif">P. Panjang</text>

              <circle cx="280" cy="90" r="14" fill="#1e293b" stroke="#334155" strokeWidth="1" />
              <text x="265" y="75" fill="#475569" fontSize="7" fontFamily="sans-serif">P. Arguni</text>

              {/* Fakfak major points markings */}
              <circle cx="160" cy="140" r="2.5" fill="#e2e8f0" />
              <text x="150" y="132" fill="#64748b" fontSize="7" fontWeight="bold">Distrik Fakfak</text>

              <circle cx="210" cy="115" r="2.5" fill="#e2e8f0" />
              <text x="195" y="108" fill="#64748b" fontSize="7" fontWeight="bold">Kokas</text>

              <circle cx="330" cy="180" r="2.5" fill="#e2e8f0" />
              <text x="320" y="172" fill="#64748b" fontSize="7" fontWeight="bold">Karas</text>
            </svg>

            {/* Dynamic Recipient Nodes Overlay */}
            {filteredPoints.map(point => {
              const { x, y } = getSvgCoordinates(point.koordinatRumah.lat, point.koordinatRumah.lng);
              const colorHex = getProgramColor(point.jenisProgram);
              const colorClass = getSvgProgramColorClass(point.jenisProgram);

              return (
                <div
                  key={point.id}
                  className="absolute cursor-pointer transform -translate-x-1/2 -translate-y-[85%] group z-10 hover:z-30 transition-all duration-150"
                  style={{ left: x, top: y }}
                  onClick={() => onSelectRecipient && onSelectRecipient(point.id)}
                  onMouseEnter={() => setActiveSvgHover(point)}
                  onMouseLeave={() => setActiveSvgHover(null)}
                >
                  {/* Glowing Pulse Effect under the Pin Pinpoint */}
                  <div className="absolute left-1/2 bottom-0 w-3 h-3 -translate-x-1/2 translate-y-1/2 rounded-full pointer-events-none">
                    <div className="absolute inset-0 rounded-full animate-ping opacity-60" style={{ backgroundColor: colorHex }} />
                    <div className="absolute inset-0.5 rounded-full opacity-40 shrink-0" style={{ backgroundColor: colorHex }} />
                  </div>

                  <div className="relative transform hover:scale-125 transition-transform origin-bottom duration-150 drop-shadow-md">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 40" width="20" height="25">
                      <path d="M16 0C10 0 5 5 5 11c0 8.5 11 29 11 29s11-20.5 11-29c0-6-5-11-11-11z" fill={colorHex} stroke="#ffffff" strokeWidth="2"/>
                      <path d="M16 6l-6 5v7h4v-4h4v4h4v-7l-6-5z" fill="#ffffff"/>
                    </svg>
                  </div>

                  {/* Hover Tooltip */}
                  <div className="absolute left-4 bottom-4 w-52 bg-slate-900 border border-slate-700 rounded-lg p-2 opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200 z-50 shadow-xl text-[10px]">
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className={`px-1 rounded text-[8px] text-white ${colorClass}`}>
                        {point.kategoriBantuan}
                      </span>
                      <span className="text-slate-300">{point.jenisProgram}</span>
                    </div>
                    <div className="font-extrabold text-white mt-1 uppercase text-xs">{point.namaPenerima}</div>
                    <div className="text-slate-400 mt-1">{point.distrik}, {point.kampungKelurahan}</div>
                    <div className="text-amber-400 font-mono tracking-tighter mt-1 italic">Koordinat: {point.koordinatRumah.lat.toFixed(4)}, {point.koordinatRumah.lng.toFixed(4)}</div>
                  </div>
                </div>
              );
            })}

            {/* Offline mode warning */}
            <div className="absolute bottom-4 left-4 z-10 bg-slate-850/95 border border-amber-500/20 p-2 rounded shadow-lg">
              <span className="text-[8px] uppercase font-bold text-amber-400 tracking-wider flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-amber-400 animate-pulse"></span>
                Mode Peta Lokal (Offline)
              </span>
            </div>

          </div>
        ) : (
          /* Real Leaflet container */
          <div className="w-full h-full relative">
            <div ref={mapContainerRef} className="w-full h-full bg-slate-900 z-0" />
          </div>
        )}

        {/* Minimal Float Basemap Selector */}
        <div className="absolute top-4 left-4 z-[400] flex gap-1 bg-slate-900/90 backdrop-blur-xs border border-slate-700/80 p-1 rounded-lg shadow-lg">
          <button 
            onClick={() => setBasemap('topo')}
            className={`px-2 py-1 text-[10px] font-bold rounded transition-colors ${basemap === 'topo' ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 text-slate-300'}`}
          >
            Topografi
          </button>
          <button 
            onClick={() => setBasemap('esri')}
            className={`px-2 py-1 text-[10px] font-bold rounded transition-colors ${basemap === 'esri' ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 text-slate-300'}`}
          >
            Satelit
          </button>
          <button 
            onClick={() => setBasemap('osm')}
            className={`px-2 py-1 text-[10px] font-bold rounded transition-colors ${basemap === 'osm' ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 text-slate-300'}`}
          >
            Jalan
          </button>
          <button 
            onClick={() => setBasemap('carto')}
            className={`px-2 py-1 text-[10px] font-bold rounded transition-colors ${basemap === 'carto' ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 text-slate-300'}`}
          >
            Minimalis
          </button>
          {!isGeotagMode && (
            <>
              <div className="w-[1px] bg-slate-700 my-0.5 mx-1" />
              <button 
                onClick={() => setShowExportModal(true)}
                className="px-2 py-1 text-[10px] font-black rounded transition-all bg-amber-500 hover:bg-amber-600 text-slate-950 flex items-center gap-1 active:scale-95 shadow-xs cursor-pointer"
              >
                <Download className="w-3 h-3" />
                Ekspor Peta
              </button>
            </>
          )}
        </div>

        {/* Quick instructions in Geotag selection form */}
        {isGeotagMode && (
          <div className="absolute bottom-4 right-4 z-[400] bg-slate-900/95 border border-amber-500 p-2.5 rounded-lg max-w-xs text-white shadow-xl flex items-center gap-3 font-sans">
            <span className="w-2 h-2 bg-amber-500 rounded-full animate-ping shrink-0" />
            <div>
              <span className="text-[9px] font-bold text-amber-400 tracking-wider block uppercase">Geotagging Aktif</span>
              <p className="text-[10px] text-slate-200">Geser penunjuk biru atau klik pada peta untuk menetapkan koordinat.</p>
            </div>
          </div>
        )}

      </div>
      )}

      {/* Map Export Configuration Modal Dialog */}
      {showExportModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-[9999] animate-fade-in">
          <div className="bg-slate-900 border border-slate-700/85 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl flex flex-col font-sans text-slate-100">
            {/* Modal Header */}
            <div className="bg-slate-850 border-b border-slate-800 px-5 py-4 flex justify-between items-center select-none">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-lg">
                  <Download className="w-4 h-4" />
                </span>
                <h3 className="text-sm font-black uppercase tracking-wider">Cetak / Ekspor Peta</h3>
              </div>
              <button 
                onClick={() => setShowExportModal(false)}
                className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-800 font-bold"
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 space-y-4 text-xs overflow-y-auto max-h-[70vh]">
              
              {/* Form Judul */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Judul Peta Cetak</label>
                <input 
                  type="text" 
                  value={exportTitle}
                  onChange={(e) => setExportTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 font-extrabold text-xs"
                  placeholder="Masukkan judul peta..."
                />
              </div>

              {/* Form Subjudul */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Instansi / Sub-Dinas</label>
                <input 
                  type="text" 
                  value={exportSubtitle}
                  onChange={(e) => setExportSubtitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 font-bold text-[11px]"
                  placeholder="Masukkan nama dinas..."
                />
              </div>

              {/* Format & Orientasi */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Format Berkas</label>
                  <div className="grid grid-cols-2 bg-slate-950 border border-slate-800 p-0.5 rounded-lg">
                    <button 
                      type="button"
                      onClick={() => setExportFormat('pdf')}
                      className={`py-1.5 text-center font-bold rounded-md transition-all ${exportFormat === 'pdf' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
                    >
                      PDF
                    </button>
                    <button 
                      type="button"
                      onClick={() => setExportFormat('jpg')}
                      className={`py-1.5 text-center font-bold rounded-md transition-all ${exportFormat === 'jpg' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
                    >
                      JPG
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Orientasi Kertas</label>
                  <div className="grid grid-cols-2 bg-slate-950 border border-slate-800 p-0.5 rounded-lg">
                    <button 
                      type="button"
                      onClick={() => setExportOrientation('landscape')}
                      className={`py-1.5 text-center font-bold rounded-md transition-all ${exportOrientation === 'landscape' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
                    >
                      Lanskap
                    </button>
                    <button 
                      type="button"
                      onClick={() => setExportOrientation('portrait')}
                      className={`py-1.5 text-center font-bold rounded-md transition-all ${exportOrientation === 'portrait' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
                    >
                      Potret
                    </button>
                  </div>
                </div>
              </div>

              {/* Kualitas Ekspor / Resolusi */}
              <div className="space-y-1.5 pt-2 border-t border-slate-800">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Kualitas & Resolusi Cetak</label>
                <div className="grid grid-cols-3 bg-slate-950 border border-slate-800 p-0.5 rounded-lg select-none">
                  <button 
                    type="button"
                    onClick={() => setExportScale(1)}
                    className={`py-1.5 text-center font-extrabold text-[10px] rounded-md transition-all ${exportScale === 1 ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
                  >
                    Biasa (72 DPI)
                  </button>
                  <button 
                    type="button"
                    onClick={() => setExportScale(2)}
                    className={`py-1.5 text-center font-extrabold text-[10px] rounded-md transition-all ${exportScale === 2 ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
                  >
                    Tinggi / HD (150 DPI)
                  </button>
                  <button 
                    type="button"
                    onClick={() => setExportScale(3)}
                    className={`py-1.5 text-center font-extrabold text-[10px] rounded-md transition-all ${exportScale === 3 ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
                  >
                    Sangat Tajam (300 DPI)
                  </button>
                </div>
                <p className="text-[9.5px] text-slate-400 leading-relaxed italic">
                  * Kualitas Tinggi/HD atau Sangat Tajam akan merender peta dengan detail piksel ultra-padat agar hasil cetak tidak pecah atau kabur saat di-zoom.
                </p>
              </div>

              {/* Switch switches */}
              <div className="space-y-2 pt-2 border-t border-slate-800 select-none">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Atribut Tata Letak</label>
                
                <label className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/80 cursor-pointer hover:border-slate-700 transition">
                  <span className="font-bold text-slate-300">Tampilkan Grid Koordinat (DMS)</span>
                  <input 
                    type="checkbox" 
                    checked={exportShowGrid}
                    onChange={(e) => setExportShowGrid(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-800 text-blue-600 focus:ring-blue-500 bg-slate-950 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/40 border border-slate-800/80 cursor-pointer hover:border-slate-700 transition">
                  <span className="font-bold text-slate-300">Tampilkan Nama Penerima pada Peta</span>
                  <input 
                    type="checkbox" 
                    checked={exportShowNames}
                    onChange={(e) => setExportShowNames(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-800 text-blue-600 focus:ring-blue-500 bg-slate-950 cursor-pointer"
                  />
                </label>
              </div>

              {/* Model Basemap Ekspor Selection */}
              <div className="space-y-1.5 pt-2 border-t border-slate-800 select-none">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Model Peta Ekspor</label>
                <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-850">
                  <button
                    type="button"
                    onClick={() => setExportBasemap('esri')}
                    className={`py-1.5 px-2.5 rounded-lg text-left flex items-center gap-2 transition-all ${exportBasemap === 'esri' ? 'bg-blue-600 text-white font-black shadow-md' : 'text-slate-450 hover:text-white hover:bg-slate-900'}`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-white shrink-0" />
                    <span className="truncate">Satelit (Esri)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportBasemap('topo')}
                    className={`py-1.5 px-2.5 rounded-lg text-left flex items-center gap-2 transition-all ${exportBasemap === 'topo' ? 'bg-blue-600 text-white font-black shadow-md' : 'text-slate-455 hover:text-white hover:bg-slate-900'}`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white shrink-0" />
                    <span className="truncate">Topografi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportBasemap('osm')}
                    className={`py-1.5 px-2.5 rounded-lg text-left flex items-center gap-2 transition-all ${exportBasemap === 'osm' ? 'bg-blue-600 text-white font-black shadow-md' : 'text-slate-455 hover:text-white hover:bg-slate-900'}`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-500 border border-white shrink-0" />
                    <span className="truncate">Jalan (OSM)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportBasemap('carto')}
                    className={`py-1.5 px-2.5 rounded-lg text-left flex items-center gap-2 transition-all ${exportBasemap === 'carto' ? 'bg-blue-600 text-white font-black shadow-md' : 'text-slate-455 hover:text-white hover:bg-slate-900'}`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-400 border border-white shrink-0" />
                    <span className="truncate">Minimalis</span>
                  </button>
                </div>
              </div>

              {/* Kustomisasi Logo Cetak Section */}
              <div className="space-y-2.5 pt-2 border-t border-slate-800 select-none">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Kustomisasi Logo Cetak</label>
                <div className="grid grid-cols-2 gap-3">
                  {/* Logo Pemda */}
                  <div className="bg-slate-950/40 border border-slate-850 p-2 rounded-xl flex flex-col items-center justify-between gap-1.5">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wide">Logo Pemda</span>
                    <div className="w-10 h-12 flex items-center justify-center overflow-hidden border border-slate-800 rounded bg-slate-950 p-0.5 shadow-inner">
                      {exportLogoKab ? (
                        <img src={exportLogoKab} alt="Logo Pemda" className="max-w-full max-h-full object-contain" />
                      ) : (
                        <svg viewBox="0 0 120 140" className="w-full h-full select-none" alt="Lambang Fakfak">
                          <path d="M10,20 C10,10 50,5 60,5 C70,5 110,10 110,20 C110,70 100,110 60,135 C20,110 10,70 10,20 Z" fill="#ffffff" stroke="#334155" strokeWidth="2" />
                          <rect x="14" y="0" width="46" height="140" fill="#dc2626" />
                          <rect x="60" y="0" width="46" height="140" fill="#ffffff" />
                        </svg>
                      )}
                    </div>
                    <div className="flex flex-col gap-1 w-full">
                      <label className="bg-slate-800 hover:bg-slate-700 text-white font-black text-[9px] py-1 px-2 rounded text-center cursor-pointer transition uppercase tracking-wider active:scale-95 block">
                        Ganti
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                const result = event.target?.result as string;
                                setExportLogoKab(result);
                                localStorage.setItem('DB_SI_PETAH_LOGO_KAB', result);
                                window.dispatchEvent(new Event('branding-update'));
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                      {exportLogoKab && (
                        <button
                          type="button"
                          onClick={() => {
                            setExportLogoKab(null);
                            localStorage.removeItem('DB_SI_PETAH_LOGO_KAB');
                            window.dispatchEvent(new Event('branding-update'));
                          }}
                          className="text-red-400 hover:text-red-300 font-extrabold text-[8.5px] uppercase py-0.5 text-center transition"
                        >
                          Reset Logo
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Logo PUPR */}
                  <div className="bg-slate-950/40 border border-slate-850 p-2 rounded-xl flex flex-col items-center justify-between gap-1.5">
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-wide">Logo PUPR</span>
                    <div className="w-10 h-10 flex items-center justify-center overflow-hidden border border-slate-800 rounded bg-slate-950 p-0.5 shadow-inner">
                      {exportLogoPupr ? (
                        <img src={exportLogoPupr} alt="Logo PUPR" className="max-w-full max-h-full object-contain" />
                      ) : (
                        <svg viewBox="0 0 100 100" className="w-full h-full select-none rounded bg-[#fbbf24] p-0.5">
                          <path d="M66,15 L82,15 L82,68 C82,78 74,85 64,85 C54,85 48,78 48,70 L48,60 C48,56 44,52 40,52 C36,52 32,56 32,60 C32,74 42,82 54,82 C66,82 74,74 74,62 L74,15 L66,15 Z" fill="#1e3a8a" />
                          <circle cx="45" cy="38" r="23" fill="#1e3a8a" />
                          <circle cx="45" cy="38" r="11" fill="#fbbf24" />
                          <rect x="52" y="15" width="16" height="50" fill="#1e3a8a" />
                        </svg>
                      )}
                    </div>
                    <div className="flex flex-col gap-1 w-full">
                      <label className="bg-slate-800 hover:bg-slate-700 text-white font-black text-[9px] py-1 px-2 rounded text-center cursor-pointer transition uppercase tracking-wider active:scale-95 block">
                        Ganti
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                const result = event.target?.result as string;
                                setExportLogoPupr(result);
                                localStorage.setItem('DB_SI_PETAH_LOGO', result);
                                window.dispatchEvent(new Event('branding-update'));
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                      {exportLogoPupr && (
                        <button
                          type="button"
                          onClick={() => {
                            setExportLogoPupr(null);
                            localStorage.removeItem('DB_SI_PETAH_LOGO');
                            window.dispatchEvent(new Event('branding-update'));
                          }}
                          className="text-red-400 hover:text-red-300 font-extrabold text-[8.5px] uppercase py-0.5 text-center transition"
                        >
                          Reset Logo
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Preview Layout */}
              <div className="bg-slate-950 rounded-xl border border-slate-800 p-3 flex flex-col items-center justify-center space-y-2 select-none">
                <span className="text-[8px] uppercase font-black text-slate-500 tracking-widest block">Pratinjau Tata Letak Kartografi</span>
                
                <div className={`border border-slate-700 bg-white p-1 rounded flex gap-1 shadow-inner relative max-w-full ${exportOrientation === 'landscape' ? 'w-56 h-40' : 'w-40 h-56'}`}>
                  {/* Map representation */}
                  <div className="grow border border-slate-300 bg-slate-50 rounded-xs flex items-center justify-center relative overflow-hidden">
                    {/* Grid mockup */}
                    {exportShowGrid && (
                      <div className="absolute inset-0 grid grid-cols-4 grid-rows-4 opacity-[0.15] border-slate-400">
                        <div className="border-r border-b border-dashed border-slate-900"></div>
                        <div className="border-r border-b border-dashed border-slate-900"></div>
                        <div className="border-r border-b border-dashed border-slate-900"></div>
                        <div className="border-b border-dashed border-slate-900"></div>
                      </div>
                    )}
                    {/* Coastline mockup */}
                    <svg viewBox="0 0 100 80" className="w-11/12 h-11/12 text-slate-200 fill-slate-200 stroke-slate-300" strokeWidth="0.5">
                      <path d="M10,25 C25,20 30,10 50,15 C70,20 65,30 85,25 C90,35 70,55 55,45 C40,35 30,50 15,40 Z" />
                    </svg>
                    {/* Colored Dots mockup */}
                    <span className="absolute top-[35%] left-[45%] w-1.5 h-1.5 rounded-full bg-blue-500 border border-white" />
                    <span className="absolute top-[48%] left-[30%] w-1.5 h-1.5 rounded-full bg-emerald-500 border border-white" />
                    <span className="absolute top-[28%] left-[65%] w-1.5 h-1.5 rounded-full bg-amber-500 border border-white" />
                    <span className="absolute top-[55%] left-[55%] w-1.5 h-1.5 rounded-full bg-purple-500 border border-white" />
                    
                    {/* Compass mockup */}
                    <div className="absolute top-1 right-1 w-3.5 h-3.5 border border-slate-400 rounded-full flex items-center justify-center bg-white">
                      <span className="text-[5px] scale-75 font-black text-slate-800 leading-none">U</span>
                    </div>
                  </div>

                  {/* Kop Peta simulation */}
                  <div className={`border border-slate-300 bg-white rounded-xs p-1 text-[4px] text-slate-500 flex flex-col justify-between shrink-0 ${exportOrientation === 'landscape' ? 'w-14 h-full' : 'w-full h-12 absolute bottom-1 left-1 right-1 bg-white/95'}`}>
                    <div className="space-y-0.5 leading-none">
                      <div className="font-extrabold border-b border-slate-200 pb-0.5 text-[3px] text-slate-800">PUPR FAKFAK</div>
                      <div className="text-[2.5px] truncate font-black uppercase text-slate-700">{exportTitle.substring(0, 15)}...</div>
                    </div>
                    
                    {/* Mini Legenda block */}
                    <div className="space-y-0.5 mt-1 border-t border-slate-100 pt-0.5 scale-[0.8] origin-left">
                      <div className="flex items-center gap-0.5">
                        <span className="w-1 h-1 rounded-full bg-blue-500 inline-block" />
                        <span>RTLH (Biru)</span>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <span className="w-1 h-1 rounded-full bg-emerald-500 inline-block" />
                        <span>PB (Hijau)</span>
                      </div>
                    </div>

                    <div className="text-[2.5px] text-slate-400 mt-auto pt-0.5 border-t border-slate-100 uppercase">CRS: WGS 84</div>
                  </div>
                </div>

                <p className="text-[10.5px] text-slate-400 text-center leading-relaxed">
                  Tata letak dilengkapi dengan kop surat formal, legenda, kompas, skala bar, referensi proyeksi WGS 84, serta tanda tangan pengesahan Kepala Dinas PUPR Fakfak.
                </p>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="bg-slate-850 border-t border-slate-800 px-5 py-4 flex gap-3 select-none">
              <button 
                type="button"
                onClick={() => setShowExportModal(false)}
                className="grow bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold py-2.5 transition active:scale-98 cursor-pointer text-center"
                disabled={exportIsGenerating}
              >
                Batal
              </button>
              <button 
                type="button"
                onClick={handleExportMap}
                disabled={exportIsGenerating}
                className="grow bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl py-2.5 transition active:scale-98 flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 cursor-pointer text-center"
              >
                {exportIsGenerating ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                    Menyusun...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Ekspor Sekarang
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
