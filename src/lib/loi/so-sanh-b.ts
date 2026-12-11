// Cach B (W8): khoang cach khung xuong CUA MINH toi khung xuong MAU, sau khi
//   1) chuan hoa SPOTER (giong het _chuan_hoa trong notebook: than theo vai, moi ban tay
//      mot hop vuong rieng) -> nguoi to/nho, dung gan/xa deu nhu nhau;
//   2) can nhip bang DTW (bang Sakoe-Chiba 15 khung).
// 6 tin hieu giong cach A: tayTrai, tayPhai (HINH ban tay), canhTay (VI TRI + duong di),
// dau / giua / cuoi (1/3 thoi gian cua nguoi ky).
// Chep 1-1 tu cell W8 (notebook phep thu 6), kiem bang tests/unit/so-sanh-b.test.ts voi
// vector-b.json do notebook xuat. Nguong: NGUONG_B (hang-so.ts) = p90 tren cac lan mo hinh
// nhan DUNG o test VSL400 (11/12/2026).
// LUU Y: tren VSL400, B tach lan mo hinh dung / sai kem (AUC 0,52-0,64) vi nguoi ky VSL400
// deu ky dung. B dung de bat lan NGUOI DUNG ky khac han mau — chua kiem chung, can thu
// voi cac lan co tinh ky sai.

const SO_DIEM = 75;
const VAI_T = 11;
const VAI_P = 12;
const MUI = 0;
const MAT_T = 2;
const LE = 0.1;
const RONG_DAU = 6;
const CAO_DAU = 6;
const LECH_MAT = 1;
const KHOI_TAY: [number, number][] = [
	[33, 54],
	[54, 75]
];

/** (soKhung x 75 x 2) toa do tho (0 = khong co) -> chuan hoa SPOTER, cung kich thuoc. */
export function chuanHoa(xy: Float32Array): Float32Array {
	const T = xy.length / (SO_DIEM * 2);
	const ra = new Float32Array(xy.length);
	const X = (t: number, k: number) => xy[(t * SO_DIEM + k) * 2];
	const Y = (t: number, k: number) => xy[(t * SO_DIEM + k) * 2 + 1];
	const co = (t: number, k: number) => X(t, k) !== 0 || Y(t, k) !== 0;

	const doDau = new Float64Array(T);
	const hopLe: boolean[] = [];
	const coX = new Float64Array(T);
	const matY = new Float64Array(T);
	for (let t = 0; t < T; t++) {
		const dx = X(t, VAI_T) - X(t, VAI_P);
		const dy = Y(t, VAI_T) - Y(t, VAI_P);
		doDau[t] = Math.hypot(dx, dy);
		hopLe.push(co(t, VAI_T) && co(t, VAI_P) && doDau[t] > 1e-6);
		coX[t] = (X(t, VAI_T) + X(t, VAI_P)) / 2;
		const coY = (Y(t, VAI_T) + Y(t, VAI_P)) / 2;
		matY[t] = co(t, MAT_T) ? Y(t, MAT_T) : co(t, MUI) ? Y(t, MUI) : coY - doDau[t];
	}
	const dauTien = hopLe.indexOf(true);
	if (dauTien < 0) return ra;

	let chi = -1;
	for (let t = 0; t < T; t++) {
		if (hopLe[t]) chi = t;
		const c = chi < 0 ? dauTien : chi; // khung mat vai: dung khung hop le gan nhat phia truoc
		const h = doDau[c];
		const trai = coX[c] - (RONG_DAU / 2) * h;
		const tren = matY[c] - LECH_MAT * h;
		for (let k = 0; k < 33; k++) {
			if (!co(t, k)) continue;
			const q = (t * SO_DIEM + k) * 2;
			ra[q] = (X(t, k) - trai) / (RONG_DAU * h) - 0.5;
			ra[q + 1] = (Y(t, k) - tren) / (CAO_DAU * h) - 0.5;
		}
		for (const [a, b] of KHOI_TAY) {
			let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, n = 0;
			for (let k = a; k < b; k++) {
				if (!co(t, k)) continue;
				n++;
				x0 = Math.min(x0, X(t, k)); x1 = Math.max(x1, X(t, k));
				y0 = Math.min(y0, Y(t, k)); y1 = Math.max(y1, Y(t, k));
			}
			if (!n) continue;
			const w = x1 - x0;
			const hg = y1 - y0;
			const dx = w > hg ? LE * w : LE * hg + (hg - w) / 2;
			const dy = w > hg ? LE * w + (w - hg) / 2 : LE * hg;
			const canh = Math.max(w, hg) * (1 + 2 * LE);
			if (!(canh > 1e-8)) continue;
			for (let k = a; k < b; k++) {
				if (!co(t, k)) continue;
				const q = (t * SO_DIEM + k) * 2;
				ra[q] = (X(t, k) - (x0 - dx)) / canh - 0.5;
				ra[q + 1] = (Y(t, k) - (y0 - dy)) / canh - 0.5;
			}
		}
	}
	return ra;
}

const SO_SANH: number[] = [];
for (let k = 11; k < 23; k++) SO_SANH.push(k);
for (let k = 33; k < 75; k++) SO_SANH.push(k);
const PHAN_B: Record<'tayTrai' | 'tayPhai' | 'canhTay', number[]> = {
	tayTrai: Array.from({ length: 21 }, (_, j) => 33 + j),
	tayPhai: Array.from({ length: 21 }, (_, j) => 54 + j),
	canhTay: Array.from({ length: 10 }, (_, j) => 13 + j)
};
const PHAT = 1;
const BANG_DTW = 15;

export type TinHieuB = { tayTrai: number; tayPhai: number; canhTay: number; dau: number; giua: number; cuoi: number };

/** U, R: da chuan hoa (soKhung x 75 x 2). NaN = khong ap dung (vd mau khong dung tay do). */
export function kcB(U: Float32Array, R: Float32Array): TinHieuB {
	const T = U.length / (SO_DIEM * 2);
	const S = R.length / (SO_DIEM * 2);
	const coU = (t: number, k: number) => U[(t * SO_DIEM + k) * 2] !== 0 || U[(t * SO_DIEM + k) * 2 + 1] !== 0;
	const coR = (s: number, k: number) => R[(s * SO_DIEM + k) * 2] !== 0 || R[(s * SO_DIEM + k) * 2 + 1] !== 0;
	const kc = (t: number, s: number, k: number) =>
		Math.hypot(U[(t * SO_DIEM + k) * 2] - R[(s * SO_DIEM + k) * 2], U[(t * SO_DIEM + k) * 2 + 1] - R[(s * SO_DIEM + k) * 2 + 1]);

	const C = new Float64Array(T * S);
	for (let t = 0; t < T; t++)
		for (let s = 0; s < S; s++) {
			let tong = 0, n = 0;
			for (const k of SO_SANH)
				if (coU(t, k) && coR(s, k)) {
					tong += kc(t, s, k);
					n++;
				}
			C[t * S + s] = n ? tong / n : PHAT;
		}

	// DTW co bang
	const D = new Float64Array((T + 1) * (S + 1)).fill(1e30);
	const at = (t: number, s: number) => t * (S + 1) + s;
	D[at(0, 0)] = 0;
	for (let t = 1; t <= T; t++)
		for (let s = Math.max(1, t - BANG_DTW); s <= Math.min(S, t + BANG_DTW); s++) {
			const m = Math.min(D[at(t - 1, s - 1)], D[at(t - 1, s)], D[at(t, s - 1)]);
			D[at(t, s)] = C[(t - 1) * S + (s - 1)] + m;
		}
	const pt: number[] = [];
	const ps: number[] = [];
	let t = T, s = S;
	while (t > 0 && s > 0) {
		pt.push(t - 1);
		ps.push(s - 1);
		const a = D[at(t - 1, s - 1)], b = D[at(t - 1, s)], c = D[at(t, s - 1)];
		if (a <= b && a <= c) { t--; s--; }
		else if (b <= c) t--;
		else s--;
	}
	pt.reverse();
	ps.reverse();

	const ra = {} as TinHieuB;
	for (const ten of ['tayTrai', 'tayPhai', 'canhTay'] as const) {
		const k = PHAN_B[ten];
		let tong = 0, n = 0;
		for (let i = 0; i < pt.length; i++) {
			const ti = pt[i], si = ps[i];
			let coMau = 0;
			for (const j of k) if (coR(si, j)) coMau++;
			if (coMau / k.length < 0.5) continue; // mau khong dung bo phan nay luc do
			let d = 0, m = 0;
			for (const j of k)
				if (coU(ti, j) && coR(si, j)) {
					d += kc(ti, si, j);
					m++;
				}
			tong += m ? d / m : PHAT; // mau co, minh khong co -> phat
			n++;
		}
		ra[ten] = n ? tong / n : NaN;
	}
	(['dau', 'giua', 'cuoi'] as const).forEach((ten, g) => {
		let tong = 0, n = 0;
		for (let i = 0; i < pt.length; i++)
			if (pt[i] >= 20 * g && pt[i] < 20 * (g + 1)) {
				tong += C[pt[i] * S + ps[i]];
				n++;
			}
		ra[ten] = n ? tong / n : NaN;
	});
	return ra;
}
