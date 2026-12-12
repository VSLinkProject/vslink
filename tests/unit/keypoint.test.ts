// W5: ma hoa keypoint tho -> chia manh -> ghep -> giai ma tra lai dung (sai so <= 0,5/10000).
import { describe, expect, it } from 'vitest';
import { chiaManh, ghepManh, giaiMaKhung, maHoaKhung, MANH_KP } from '../../src/lib/thuc-nghiem/keypoint';

function khungGia(n: number) {
	return Array.from({ length: n }, (_, f) => {
		const kp = new Float32Array(150);
		for (let j = 0; j < 150; j++) kp[j] = j % 7 === 0 ? 0 : ((f * 31 + j * 17) % 1000) / 1000 - 0.1; // co diem am, co diem 0
		return { t: 12.5 + f / 14, kp };
	});
}

describe('keypoint W5', () => {
	it('ma hoa roi giai ma tra lai thoi gian va toa do', () => {
		const k = khungGia(42);
		const r = giaiMaKhung(ghepManh(chiaManh(maHoaKhung(k))));
		expect(r.t.length).toBe(42);
		expect(r.t[0]).toBe(0);
		expect(r.t[41]).toBeCloseTo(41 / 14, 3);
		for (let f = 0; f < 42; f++)
			for (let j = 0; j < 150; j++) expect(Math.abs(r.kp[f][j] - k[f].kp[j])).toBeLessThanOrEqual(0.5 / 10000 + 1e-7);
		expect(r.kp[3][0]).toBe(0); // diem khong bat duoc van la 0
	});

	it('lan ky dai nhat (6 s x 30 hinh/giay) chia thanh manh <= 40.000 ky tu, co tien to b64:', () => {
		const m = chiaManh(maHoaKhung(khungGia(180)));
		expect(m.length).toBeGreaterThan(1);
		for (const x of m) {
			expect(x.startsWith('b64:')).toBe(true);
			expect(x.length).toBeLessThanOrEqual(MANH_KP + 4);
			expect(/^b64:[A-Za-z0-9+/=]*$/.test(x)).toBe(true);
		}
	});

	it('khong co khung van ra 1 manh hop le', () => {
		const m = chiaManh(maHoaKhung([]));
		expect(m.length).toBe(1);
		expect(giaiMaKhung(ghepManh(m)).t).toEqual([]);
	});
});
