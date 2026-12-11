// Am bao cho trang Hoc: nguoi ky dung xa man hinh van biet ket qua (khong doc thanh tieng:
// giong doc co san tren may nghe kem va Windows khong co giong Viet -> da bo, 11/12/2026).
//  1) Am bao kieu tro choi: tep static/am-thanh/{dung,gan-dung,chua-dung}.mp3 (nhom chon,
//     da cat ngan + chinh am luong). Phat bang Web Audio (on dinh tren Safari/iOS sau khi
//     mo khoa). Chua nap duoc tep -> tu tao tieng "ting"/"bup" thay the.
// Bat / tat nho trong localStorage.
import type { MucDo } from './danh-gia';
import { DUONG_DAN } from './duong-dan';

const KHOA = 'vslink-am-thanh-v1';
const TEP: Record<MucDo, string> = { dung: 'dung.mp3', 'gan-dung': 'gan-dung.mp3', 'chua-dung': 'chua-dung.mp3' };

function docCaiDat(): boolean {
	try {
		return localStorage.getItem(KHOA) !== 'tat';
	} catch {
		return true;
	}
}

class AmThanh {
	bat = $state(true);
	private ctx: AudioContext | null = null;
	private dem: Partial<Record<MucDo, AudioBuffer>> = {};
	private tho: Partial<Record<MucDo, ArrayBuffer>> = {};
	private daKhoiTao = false;

	/** Goi mot lan khi trang Hoc mo (tren trinh duyet). */
	khoiTao() {
		if (this.daKhoiTao || typeof window === 'undefined') return;
		this.daKhoiTao = true;
		this.bat = docCaiDat();
		// tai truoc 3 tep (~70 KB), giai ma sau khi co AudioContext
		for (const m of Object.keys(TEP) as MucDo[]) {
			fetch(`${DUONG_DAN.amThanh}/${TEP[m]}`)
				.then((r) => (r.ok ? r.arrayBuffer() : null))
				.then((b) => {
					if (b) {
						this.tho[m] = b;
						this.giaiMa();
					}
				})
				.catch(() => {});
		}
		const moKhoa = () => this.moKhoa();
		window.addEventListener('pointerdown', moKhoa, { once: true, capture: true });
		window.addEventListener('keydown', moKhoa, { once: true, capture: true });
	}

	private giaiMa() {
		if (!this.ctx) return;
		for (const m of Object.keys(this.tho) as MucDo[]) {
			const b = this.tho[m];
			if (!b || this.dem[m]) continue;
			delete this.tho[m];
			this.ctx.decodeAudioData(b).then((x) => (this.dem[m] = x)).catch(() => {});
		}
	}

	doiBat() {
		this.bat = !this.bat;
		try {
			localStorage.setItem(KHOA, this.bat ? 'bat' : 'tat');
		} catch {
			/* bo qua */
		}
	}

	/** Safari/iOS: AudioContext chi chay sau mot thao tac cua nguoi dung. */
	private moKhoa() {
		try {
			this.ctx ??= new AudioContext();
			void this.ctx.resume();
			this.giaiMa();
		} catch {
			/* trinh duyet khong co Web Audio */
		}
	}

	/** Am bao theo muc do. Khong phu thuoc ngon ngu. */
	phatAmBao(muc: MucDo) {
		if (!this.bat) return;
		try {
			this.ctx ??= new AudioContext();
			if (this.ctx.state === 'suspended') void this.ctx.resume();
			this.giaiMa();
			const buf = this.dem[muc];
			if (buf) {
				const s = this.ctx.createBufferSource();
				s.buffer = buf;
				s.connect(this.ctx.destination);
				s.start();
			} else this.tieng(muc);
		} catch {
			/* khong co Web Audio: bo qua, van con chu tren man hinh */
		}
	}

	/** Du phong khi chua nap duoc tep: tu tao tieng. */
	private tieng(muc: MucDo) {
		const ctx = this.ctx!;
		const t = ctx.currentTime + 0.02;
		const not = (f: number, f2: number, bd: number, dai: number) => {
			const o = ctx.createOscillator();
			const g = ctx.createGain();
			o.frequency.setValueAtTime(f, bd);
			o.frequency.exponentialRampToValueAtTime(f2, bd + dai);
			g.gain.setValueAtTime(0.0001, bd);
			g.gain.exponentialRampToValueAtTime(0.3, bd + 0.01);
			g.gain.exponentialRampToValueAtTime(0.0001, bd + dai);
			o.connect(g).connect(ctx.destination);
			o.start(bd);
			o.stop(bd + dai + 0.02);
		};
		if (muc === 'dung') {
			not(880, 880, t, 0.14);
			not(1320, 1320, t + 0.12, 0.28);
		} else if (muc === 'gan-dung') not(988, 988, t, 0.25);
		else not(220, 110, t, 0.28);
	}

}

export const amThanh = new AmThanh();
