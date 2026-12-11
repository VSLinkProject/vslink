// Kiem ban TypeScript cua cach B khop notebook W8 (vector-b.json do notebook xuat 11/12/2026).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { chuanHoa, kcB } from '../../src/lib/loi/so-sanh-b';
import { giaiMaKhung } from '../../src/lib/loi/khung-mau';

const vec = JSON.parse(readFileSync(new URL('./vector-b.json', import.meta.url), 'utf8')) as {
	tu: number;
	tho60: number[][][];
	ky_vong: Record<string, number | null>;
}[];
const chiMuc = JSON.parse(readFileSync(new URL('../../static/du-lieu/khung-mau/chi-muc.json', import.meta.url), 'utf8'));

describe('cach B (so sanh khung xuong) khop Python', () => {
	for (const v of vec) {
		it(`tu ${v.tu}`, () => {
			const buf = readFileSync(new URL(`../../static/du-lieu/khung-mau/${String(v.tu).padStart(3, '0')}.bin`, import.meta.url));
			const g = giaiMaKhung(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), chiMuc.so_khung, chiMuc.so_diem, chiMuc.ti_le)!;
			const U = chuanHoa(Float32Array.from(v.tho60.flat(2)));
			const R = chuanHoa(g.xy);
			const b = kcB(U, R);
			for (const [k, mong] of Object.entries(v.ky_vong)) {
				if (mong === null) expect(Number.isNaN(b[k as keyof typeof b])).toBe(true);
				else expect(b[k as keyof typeof b]).toBeCloseTo(mong, 3);
			}
		});
	}
});
