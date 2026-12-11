// Am thanh cho trang Hoc: nguoi ky dung xa man hinh van biet ket qua.
//  1) Am bao kieu tro choi: tep static/am-thanh/{dung,gan-dung,chua-dung}.mp3 (nhom chon,
//     da cat ngan + chinh am luong). Phat bang Web Audio (on dinh tren Safari/iOS sau khi
//     mo khoa). Chua nap duoc tep -> tu tao tieng "ting"/"bup" thay the.
//  2) Doc loi nhan xet cua Meo bang giong doc CO SAN tren may (speechSynthesis).
//     iPad co giong tieng Viet (Linh). Windows + Chrome mac dinh KHONG co: cai them
//     Settings -> Time & language -> Speech -> Add voices -> Tieng Viet (Microsoft An).
//     - Safari co the chan doc tu dong (doc xay ra sau khi cho AI tra loi, khong ngay
//       sau mot lan cham) -> luon co nut "Nghe loi Meo" de bam doc lai.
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

function chonGiong(ma: 'vi' | 'en'): SpeechSynthesisVoice | null {
	const g = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(ma));
	return g.find((v) => v.localService && v.default) ?? g.find((v) => v.localService) ?? g[0] ?? null;
}

class AmThanh {
	bat = $state(true);
	/** may co giong doc tieng Viet / tieng Anh khong */
	coGiongVi = $state(false);
	coGiongEn = $state(false);
	private ctx: AudioContext | null = null;
	private dem: Partial<Record<MucDo, AudioBuffer>> = {};
	private tho: Partial<Record<MucDo, ArrayBuffer>> = {};
	private daKhoiTao = false;
	private cauCuoi: { cau: string; en: boolean } | null = null;

	/** Goi mot lan khi trang Hoc mo (tren trinh duyet). */
	khoiTao() {
		if (this.daKhoiTao || typeof window === 'undefined') return;
		this.daKhoiTao = true;
		this.bat = docCaiDat();
		if ('speechSynthesis' in window) {
			const capNhat = () => {
				this.coGiongVi = !!chonGiong('vi');
				this.coGiongEn = !!chonGiong('en');
			};
			capNhat();
			speechSynthesis.addEventListener?.('voiceschanged', capNhat);
		}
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
		if (!this.bat) this.dung();
	}

	/** Safari/iOS: AudioContext va giong doc chi chay sau mot thao tac cua nguoi dung. */
	private moKhoa() {
		try {
			this.ctx ??= new AudioContext();
			void this.ctx.resume();
			this.giaiMa();
		} catch {
			/* trinh duyet khong co Web Audio */
		}
		if ('speechSynthesis' in window) {
			const u = new SpeechSynthesisUtterance(' ');
			u.volume = 0;
			speechSynthesis.speak(u);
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

	/** Doc mot cau bang giong cua ngon ngu giao dien. Khong co giong do -> khong doc. */
	doc(cau: string, en = false) {
		this.cauCuoi = { cau, en };
		if (!this.bat || !cau.trim() || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
		const g = chonGiong(en ? 'en' : 'vi');
		if (!g) return;
		speechSynthesis.cancel();
		const u = new SpeechSynthesisUtterance(cau.replace(/[*_#`>]/g, ''));
		u.voice = g;
		u.lang = g.lang;
		speechSynthesis.speak(u);
	}

	/** Nut "Nghe loi Meo": doc lai ngay trong lan bam (Safari cho phep). */
	docLai() {
		if (this.cauCuoi) this.doc(this.cauCuoi.cau, this.cauCuoi.en);
	}

	/** Co doc duoc gi khong (de hien nut nghe lai). */
	docDuoc(en: boolean) {
		return en ? this.coGiongEn : this.coGiongVi;
	}

	/** Dung doc (nguoi dung ky lan moi, doi tu, roi trang). */
	dung() {
		if (typeof window !== 'undefined' && 'speechSynthesis' in window) speechSynthesis.cancel();
	}
}

export const amThanh = new AmThanh();
