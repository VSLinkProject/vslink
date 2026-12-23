import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { phanLoaiLoiMoHinh } from '../../src/lib/loi/loi-mo-hinh.svelte';
import { vaOrt } from '../../scripts/va-ort.mjs';

const loai = (chu: string, may = { coWasm: true, coMang: true }) => phanLoaiLoiMoHinh(new Error(chu), may).loai;

describe('phan loai loi mo hinh', () => {
	it('thieu bo nho', () => {
		expect(loai('no available backend found. ERR: [wasm] RangeError: Out of memory')).toBe('bo-nho');
		expect(loai('failed to call OrtRun(). std::bad_alloc')).toBe('bo-nho');
	});
	it('mang: ca cach bao loi cua Safari', () => {
		for (const c of ['Failed to fetch', 'Load failed', 'Importing a module script failed.', 'failed to load external data file: /models/vsl400.onnx'])
			expect(loai(c)).toBe('mang');
		expect(loai('gi do', { coWasm: true, coMang: false })).toBe('mang');
	});
	it('trinh duyet khong ho tro', () => {
		expect(loai("Can't find variable: WebAssembly", { coWasm: false, coMang: true })).toBe('khong-ho-tro');
		expect(loai('WebAssembly SIMD is not supported in the current environment.')).toBe('khong-ho-tro');
	});
	it('loi la -> khac, chi tiet cat ngan', () => {
		const l = phanLoaiLoiMoHinh(new Error('x'.repeat(500)), { coWasm: true, coMang: true });
		expect(l.loai).toBe('khac');
		expect(l.chiTiet).toHaveLength(200);
	});
});

describe('ban va ONNX Runtime', () => {
	it('khop voi ban onnxruntime-web dang cai', () => {
		const ma = readFileSync('node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs', 'utf8');
		expect(vaOrt(ma)).toContain('[65536,16384,8192,4096]');
	});
	it('dong cap bo nho doi -> bao loi, khong lang le bo qua', () => {
		expect(() => vaOrt('ma khac')).toThrow(/va-ort/);
	});
});
