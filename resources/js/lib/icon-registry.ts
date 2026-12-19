import {
    Award,
    BookOpen,
    Box,
    CheckCircle2,
    Clock,
    Code2,
    Compass,
    Download,
    FileSpreadsheet,
    FileText,
    FolderOpen,
    Globe,
    HelpCircle,
    Layers,
    LayoutGrid,
    Lock,
    Palette,
    RefreshCw,
    Shield,
    Sliders,
    Star,
    Zap,
    type LucideIcon,
} from 'lucide-react';

export const ICON_MAP: Record<string, LucideIcon> = {
    zap: Zap,
    shield: Shield,
    'refresh-cw': RefreshCw,
    'code-2': Code2,
    box: Box,
    layers: Layers,
    'check-circle': CheckCircle2,
    star: Star,
    download: Download,
    lock: Lock,
    'help-circle': HelpCircle,
    clock: Clock,
    award: Award,
    'file-text': FileText,
    compass: Compass,
    sliders: Sliders,
    'file-spreadsheet': FileSpreadsheet,
    palette: Palette,
    'book-open': BookOpen,
    globe: Globe,
    'folder-open': FolderOpen,
    'layout-grid': LayoutGrid,
};

export const ICON_LABELS: Record<string, string> = {
    zap: 'Kilat (Zap)',
    shield: 'Perisai (Shield)',
    'refresh-cw': 'Pembaruan (Refresh)',
    'code-2': 'Kode (Code)',
    box: 'Kotak Produk (Box)',
    layers: 'Lapisan (Layers)',
    'check-circle': 'Centang (Check)',
    star: 'Bintang (Star)',
    download: 'Unduh (Download)',
    lock: 'Gembok (Lock)',
    'help-circle': 'Bantuan (Help)',
    clock: 'Waktu (Clock)',
    award: 'Penghargaan (Award)',
    'file-text': 'Dokumen / PDF (File)',
    compass: 'Kompas (Compass)',
    sliders: 'Pengaturan (Sliders)',
    'file-spreadsheet': 'Spreadsheet / Google Sheet',
    palette: 'Desain / Canva (Palette)',
    'book-open': 'Edukasi / Worksheet (Book)',
    globe: 'Web App / Online (Globe)',
    'folder-open': 'Folder / Koleksi (Folder)',
    'layout-grid': 'Katalog / Grid (Layout)',
};

export function getRegisteredIcon(name?: string | null): LucideIcon {
    if (name && name in ICON_MAP) {
        return ICON_MAP[name];
    }

    return Zap;
}
