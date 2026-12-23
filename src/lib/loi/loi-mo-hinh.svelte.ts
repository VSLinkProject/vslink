// Phan loai loi khi nap / chay mo hinh ky hieu (ONNX) de trang huong dan nguoi dung
// dung cach sua. KhungCamera va trang Dich (video) hien bang huong dan tu trang thai nay.

export type LoaiLoiMoHinh = 'bo-nho' | 'mang' | 'khong-ho-tro' | 'khac';
export type LoiMoHinh = {
	loai: LoaiLoiMoHinh;
	/** ma ngan de nguoi dung chup gui nhom */
	ma: string;
	/** loi goc cua trinh duyet, cat ngan */
	chiTiet: string;
};

const MA: Record<LoaiLoiMoHinh, string> = {
	'bo-nho': 'ONNX-BONHO',
	mang: 'ONNX-MANG',
	'khong-ho-tro': 'ONNX-TRINHDUYET',
	khac: 'ONNX-KHAC'
};

export function phanLoaiLoiMoHinh(
	e: unknown,
	{ coWasm = typeof WebAssembly !== 'undefined', coMang = globalThis.navigator?.onLine !== false } = {}
): LoiMoHinh {
	const chu = String(e);
	let loai: LoaiLoiMoHinh = 'khac';
	// Che do phong toa (Lockdown Mode) cua Apple bo han WebAssembly; may qua cu thi thieu SIMD
	if (!coWasm || /SIMD is not supported/i.test(chu)) loai = 'khong-ho-tro';
	else if (/out of memory|allocat|bad_alloc/i.test(chu)) loai = 'bo-nho';
	// "Load failed", "Importing a module script failed": cach Safari bao loi mang
	else if (!coMang || /failed to fetch|load failed|networkerror|failed to load|fetching of the wasm failed|importing a module script failed|dynamically imported module/i.test(chu))
		loai = 'mang';
	return { loai, ma: MA[loai], chiTiet: chu.slice(0, 200) };
}

class TrangThaiMoHinh {
	loi = $state<LoiMoHinh | null>(null);
}
export const trangThaiMoHinh = new TrangThaiMoHinh();
