// Chay mo hinh VSL400 (ONNX) ngay tren trinh duyet bang ONNX Runtime Web (WebAssembly).
// Mo hinh nho (3,5 trieu tham so, ~28 ms/lan tren trinh duyet, WASM 1 luong — do 9/12/2026) nen khong can WebGPU.
// Chuan hoa SPOTER nam SAN trong tep .onnx: chi can dua toa do tho [B, 60, 75, 2].
// Hai mo hinh (notebook 11, 12/2026), cung kien truc va cung dau vao / dau ra:
//   'hoc'  -> vsl400.onnx      (A2M: cham chat, dung cho Hoc, Do vui, cong cu)
//   'dich' -> vsl400-dich.onnx (A2MN: ben hon voi webcam yeu va mat tay ngan, nhung
//             de dai voi tu hai tay ky thieu tay -> chi dung de dich, khong de cham)
import type { InferenceSession } from 'onnxruntime-web';
import { DUONG_DAN } from './duong-dan';
import { phanLoaiLoiMoHinh, trangThaiMoHinh } from './loi-mo-hinh.svelte';
import { SO_DIEM, SO_KHUNG, SO_LOP } from './hang-so';

type Ort = typeof import('onnxruntime-web');

let ortHua: Promise<Ort> | null = null;
export type LoaiMoHinh = 'hoc' | 'dich';

const phienHua: Record<LoaiMoHinh, Promise<InferenceSession> | null> = { hoc: null, dich: null };
let hangDoi: Promise<unknown> = Promise.resolve();

function napOrt(): Promise<Ort> {
	ortHua ??= import('onnxruntime-web/wasm').then((ort) => {
		ort.env.wasm.wasmPaths = DUONG_DAN.ortWasm; // tu phuc vu, khong lay CDN
		ort.env.wasm.numThreads = 1; // GitHub Pages khong bat cross-origin isolation
		ort.env.logLevel = 'error';
		return ort as unknown as Ort;
	});
	return ortHua;
}

/** Nap mo hinh mot lan, dung chung cho moi trang. Loi thi lan sau thu lai. */
export function napMoHinh(loai: LoaiMoHinh = 'hoc'): Promise<InferenceSession> {
	let hua = phienHua[loai];
	if (!hua) {
		hua = napOrt().then((ort) =>
			ort.InferenceSession.create(loai === 'dich' ? DUONG_DAN.moHinhDich : DUONG_DAN.moHinh, {
				executionProviders: ['wasm'],
				graphOptimizationLevel: 'all'
			})
		);
		phienHua[loai] = hua;
		hua.then(
			() => (trangThaiMoHinh.loi = null),
			(e) => {
				phienHua[loai] = null;
				trangThaiMoHinh.loi = phanLoaiLoiMoHinh(e);
			}
		);
	}
	return hua;
}

/**
 * dauVao: [B, 60, 75, 2] phang. Tra ve xac suat [B, 400] phang (da softmax).
 * Cac lan goi duoc xep hang doi — ONNX Runtime Web khong cho chay chong len nhau.
 */
export function chayMoHinh(dauVao: Float32Array, loai: LoaiMoHinh = 'hoc'): Promise<Float32Array> {
	const viec = hangDoi.then(async () => {
		const [ort, phien] = await Promise.all([napOrt(), napMoHinh(loai)]);
		const B = dauVao.length / (SO_KHUNG * SO_DIEM * 2);
		if (!Number.isInteger(B) || B < 1) throw new Error(`Dau vao sai kich thuoc: ${dauVao.length}`);
		const ra = await phien.run({ keypoints: new ort.Tensor('float32', dauVao, [B, SO_KHUNG, SO_DIEM, 2]) });
		const p = ra.probs.data as Float32Array;
		if (p.length !== B * SO_LOP) throw new Error(`Dau ra sai kich thuoc: ${p.length}`);
		return p;
	});
	hangDoi = viec.then(
		() => (trangThaiMoHinh.loi = null),
		(e) => (trangThaiMoHinh.loi = phanLoaiLoiMoHinh(e))
	);
	return viec;
}
