// W5 — keypoint THO cua moi lan ky, de nhom kiem lai mo hinh tren webcam that sau nay.
// Vi sao khong ghi vao bang du_lieu: Apps Script cat moi o con 500 ky tu, va mot o Google
// Sheet chi chua toi da 50.000 ky tu. Nen keypoint di DUONG RIENG:
//   ma hoa gon (Int16 = toa do x 10000, 0 = khong bat duoc diem; thoi gian ms tu khung dau)
//   -> base64 -> cat manh <= 40.000 ky tu -> trang "keypoint" cua cung Google Sheet.
// Trong may: IndexedDB (chua duoc nhieu hon localStorage ~5 MB, khong mat khi tai lai trang);
// trang /quan-tri/ tai duoc tep .json du phong khi mat mang.
// Doc lai bang Python: scripts/doc_keypoint.py.
import { SO_DIEM } from '$lib/loi/hang-so';

export const TI_LE_KP = 10_000;
export const MANH_KP = 40_000;
/** Tien to moi manh: Google Sheet khong hieu nham chuoi thanh cong thuc / so. */
const DAU = 'b64:';

export type KhungTho = { t: number; kp: Float32Array };

function sangBase64(b: Uint8Array): string {
	let s = '';
	for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
	return btoa(s);
}

function tuBase64(s: string): Uint8Array {
	const x = atob(s);
	const b = new Uint8Array(x.length);
	for (let i = 0; i < x.length; i++) b[i] = x.charCodeAt(i);
	return b;
}

/**
 * Cac khung cua mot lan ky -> base64.
 * Dau tep 8 byte: 'V' 'K', phien ban (1), so diem (75), so khung (uint32).
 * Moi khung: thoi gian ms tu khung dau (uint32) + 75 x 2 so int16 (toa do x 10000).
 */
export function maHoaKhung(khung: KhungTho[]): string {
	const n = khung.length;
	const v = new DataView(new ArrayBuffer(8 + n * (4 + SO_DIEM * 4)));
	v.setUint8(0, 86);
	v.setUint8(1, 75);
	v.setUint8(2, 1);
	v.setUint8(3, SO_DIEM);
	v.setUint32(4, n, true);
	const t0 = n ? khung[0].t : 0;
	let o = 8;
	for (const k of khung) {
		v.setUint32(o, Math.max(0, Math.round((k.t - t0) * 1000)), true);
		o += 4;
		for (let j = 0; j < SO_DIEM * 2; j++) {
			v.setInt16(o, Math.max(-32768, Math.min(32767, Math.round((k.kp[j] ?? 0) * TI_LE_KP))), true);
			o += 2;
		}
	}
	return sangBase64(new Uint8Array(v.buffer));
}

/** Nguoc lai maHoaKhung: t (giay, tu khung dau) va kp (75 x 2 moi khung). */
export function giaiMaKhung(s: string): { t: number[]; kp: Float32Array[] } {
	const b = tuBase64(s);
	const v = new DataView(b.buffer);
	if (b.length < 8 || v.getUint8(0) !== 86 || v.getUint8(1) !== 75) throw new Error('Khong phai keypoint VSLink');
	const soDiem = v.getUint8(3);
	const n = v.getUint32(4, true);
	const t: number[] = [];
	const kp: Float32Array[] = [];
	let o = 8;
	for (let f = 0; f < n; f++) {
		t.push(v.getUint32(o, true) / 1000);
		o += 4;
		const x = new Float32Array(soDiem * 2);
		for (let j = 0; j < x.length; j++, o += 2) x[j] = v.getInt16(o, true) / TI_LE_KP;
		kp.push(x);
	}
	return { t, kp };
}

export function chiaManh(s: string, n = MANH_KP): string[] {
	const ra: string[] = [];
	for (let i = 0; i === 0 || i < s.length; i += n) ra.push(DAU + s.slice(i, i + n));
	return ra;
}

export function ghepManh(manh: string[]): string {
	return manh.map((m) => (m.startsWith(DAU) ? m.slice(DAU.length) : m)).join('');
}

// ------------------------------------------------------------------- luu trong may (IndexedDB)
export type BanGhiKp = {
	/** = id dong "ky" / "ky-lai" trong bang du_lieu */
	id: string;
	ma: string;
	phien: string;
	may: string;
	luc: string;
	tu_i: number | null;
	du_lieu: string;
	/** 0 = chua gui, 1 = da gui (IndexedDB khong lap chi muc tren true/false) */
	gui: 0 | 1;
};

const TEN_DB = 'vslink-tn';
const BANG = 'kp';
let dbHua: Promise<IDBDatabase | null> | null = null;
/** Du phong khi trinh duyet khong cho IndexedDB: giu trong bo nho (mat khi tai lai). */
const boNho = new Map<string, BanGhiKp>();

function moDb(): Promise<IDBDatabase | null> {
	dbHua ??= new Promise((xong) => {
		try {
			if (typeof indexedDB === 'undefined') return xong(null);
			const r = indexedDB.open(TEN_DB, 1);
			r.onupgradeneeded = () => r.result.createObjectStore(BANG, { keyPath: 'id' }).createIndex('gui', 'gui');
			r.onsuccess = () => xong(r.result);
			r.onerror = () => xong(null);
		} catch {
			xong(null);
		}
	});
	return dbHua;
}

function cho<T>(r: IDBRequest<T>): Promise<T> {
	return new Promise((xong, loi) => {
		r.onsuccess = () => xong(r.result);
		r.onerror = () => loi(r.error);
	});
}

function xongGiaoDich(tx: IDBTransaction): Promise<void> {
	return new Promise((xong, loi) => {
		tx.oncomplete = () => xong();
		tx.onerror = () => loi(tx.error);
		tx.onabort = () => loi(tx.error);
	});
}

export async function luuKp(b: BanGhiKp): Promise<void> {
	const db = await moDb();
	if (!db) {
		boNho.set(b.id, b);
		return;
	}
	const tx = db.transaction(BANG, 'readwrite');
	tx.objectStore(BANG).put(b);
	await xongGiaoDich(tx);
}

export async function layChuaGui(n = 1): Promise<BanGhiKp[]> {
	const db = await moDb();
	if (!db) return [...boNho.values()].filter((b) => !b.gui).slice(0, n);
	return cho(db.transaction(BANG).objectStore(BANG).index('gui').getAll(0, n) as IDBRequest<BanGhiKp[]>);
}

export async function danhDauDaGui(id: string): Promise<void> {
	const db = await moDb();
	if (!db) {
		const b = boNho.get(id);
		if (b) b.gui = 1;
		return;
	}
	const tx = db.transaction(BANG, 'readwrite');
	const st = tx.objectStore(BANG);
	const r = st.get(id);
	r.onsuccess = () => {
		const b = r.result as BanGhiKp | undefined;
		if (b) st.put({ ...b, gui: 1 });
	};
	await xongGiaoDich(tx);
}

export async function demKp(): Promise<{ tong: number; chuaGui: number }> {
	const db = await moDb();
	if (!db) return { tong: boNho.size, chuaGui: [...boNho.values()].filter((b) => !b.gui).length };
	const st = db.transaction(BANG).objectStore(BANG);
	const [tong, chuaGui] = await Promise.all([cho(st.count()), cho(st.index('gui').count(0))]);
	return { tong, chuaGui };
}

export async function tatCaKp(): Promise<BanGhiKp[]> {
	const db = await moDb();
	if (!db) return [...boNho.values()];
	return cho(db.transaction(BANG).objectStore(BANG).getAll() as IDBRequest<BanGhiKp[]>);
}

/** Xoa khoi may cac lan ky DA gui (giu cai chua gui). */
export async function donKpDaGui(): Promise<void> {
	const db = await moDb();
	if (!db) {
		for (const [k, b] of boNho) if (b.gui) boNho.delete(k);
		return;
	}
	const tx = db.transaction(BANG, 'readwrite');
	const r = tx.objectStore(BANG).index('gui').openCursor(1);
	r.onsuccess = () => {
		const c = r.result;
		if (c) {
			c.delete();
			c.continue();
		}
	};
	await xongGiaoDich(tx);
}
