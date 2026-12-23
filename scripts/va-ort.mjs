// ONNX Runtime Web xin bo nho WebAssembly chia se voi muc tran 4 GB, ke ca khi chay 1 luong.
// Safari tren mot so iPad / iPhone tu choi ("RangeError: Out of memory") nen mo hinh khong
// nap duoc, du ca hai mo hinh chi dung ~80 MB. Ban va: bi tu choi thi xin 1 GB, 512 MB, 256 MB.
const CU = 'x=new WebAssembly.Memory({initial:256,maximum:65536,shared:!0})';
// don vi: trang 64 KB
const MOI =
	'x=(()=>{let e;for(const m of[65536,16384,8192,4096])try{return new WebAssembly.Memory({initial:256,maximum:m,shared:!0})}catch(l){e=l}throw e})()';

/**
 * Bao loi (dung build) neu ban onnxruntime-web moi doi dong nay: can xem lai ban va.
 * @param {string} ma
 */
export function vaOrt(ma) {
	if (ma.split(CU).length !== 2)
		throw new Error('[va-ort] khong tim thay dong cap bo nho trong ort-wasm-simd-threaded.mjs. Vua nang cap onnxruntime-web? Xem scripts/va-ort.mjs');
	return ma.replace(CU, () => MOI);
}
