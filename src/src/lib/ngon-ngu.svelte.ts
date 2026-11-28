// Song ngu VI / EN. Tieng Viet la ngon ngu chinh (nguoi dung that la nguoi Viet hoc
// Ngon ngu Ky hieu VIET NAM); EN giup nguoi nuoc ngoai hieu giao dien va phan cham.
// Ten 400 tu ky hieu LUON giu tieng Viet (do chinh la tu VSL), EN chi kem nghia.
// Chon bang nut VI | EN, nho trong localStorage; ?lang=en / ?lang=vi de gui link.
import nghiaEn from '$lib/du-lieu/nghia-en.json';

export type NgonNgu = 'vi' | 'en';
const KHOA = 'vslink-ngon-ngu';

class TrangThaiNgonNgu {
	ma = $state<NgonNgu>('vi');
}
export const nn = new TrangThaiNgonNgu();

/** Doc ?lang=... roi localStorage. Goi mot lan khi trang tai xong (layout). */
export function khoiTaoNgonNgu() {
	if (typeof window === 'undefined') return;
	let ma: string | null = null;
	try {
		ma = new URLSearchParams(location.search).get('lang');
		if (ma !== 'vi' && ma !== 'en') ma = localStorage.getItem(KHOA);
	} catch {
		/* trinh duyet chan localStorage: giu mac dinh */
	}
	doiNgonNgu(ma === 'en' ? 'en' : 'vi', false);
}

export function doiNgonNgu(ma: NgonNgu, luu = true) {
	nn.ma = ma;
	if (typeof document !== 'undefined') document.documentElement.lang = ma;
	if (luu) {
		try {
			localStorage.setItem(KHOA, ma);
		} catch {
			/* bo qua */
		}
	}
}

/** t('Tiếng Việt', 'English') -> chuoi theo ngon ngu dang chon (doc trong template la tu cap nhat). */
export const t = (vi: string, en: string): string => (nn.ma === 'en' ? en : vi);
export const laEn = (): boolean => nn.ma === 'en';

/** Nghia tieng Anh cua tu thu i (0..399), vd 4 -> "Morning". */
export const nghiaTu = (i: number): string => (nghiaEn as string[])[i] ?? '';

const CHU_DE_EN: Record<string, string> = {
	'gia-dinh': 'Family',
	'nghe-nghiep': 'Jobs',
	'an-uong': 'Food & drink',
	'trai-cay': 'Fruit',
	'dong-vat': 'Animals',
	'mau-sac': 'Colors',
	'thoi-gian': 'Time',
	'thoi-tiet': 'Weather',
	'le-hoi': 'Holidays',
	'noi-chon': 'Places',
	'hoc-tap': 'School',
	'do-vat': 'Objects',
	'trang-phuc': 'Clothing',
	'phuong-tien': 'Transport',
	'the-thao': 'Sports',
	'hoat-dong': 'Actions',
	'cam-xuc': 'Feelings & character',
	'tinh-chat': 'Qualities',
	'giao-tiep': 'Communication'
};
/** Ten chu de theo ngon ngu dang chon (tenVi lay tu tu-vung.json). */
export const tenChuDe = (ma: string, tenVi: string): string => (nn.ma === 'en' ? (CHU_DE_EN[ma] ?? tenVi) : tenVi);
