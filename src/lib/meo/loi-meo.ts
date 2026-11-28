// Loi nhan xet soan san cua Meo, dung khi khong goi duoc Gemini (chua cau hinh,
// mat mang, het luot).
import type { DanhGiaPhan, DuKien, GiaiDoan, Phan } from '$lib/loi/danh-gia';
import { laEn, nghiaTu } from '$lib/ngon-ngu.svelte';
import { NHAN } from '$lib/loi/tu-vung';

// EN: giu ten tu VSL tieng Viet, kem nghia: “Buổi sáng” (morning)
const CHI_SO = new Map(NHAN.map((t, i) => [t, i]));
const tuEn = (tu: string) => {
	const i = CHI_SO.get(tu);
	return i === undefined ? `“${tu}”` : `“${tu}” (${nghiaTu(i).toLowerCase()})`;
};

export type TamTrang = 'cho' | 'nghe' | 'suy-nghi' | 'vui' | 'co-vu' | 'boi-roi' | 'ngu';

const PHAN_TRAM = (p: number) => `${Math.round(p * 100)}%`;
const TEN_TAY_VI: Record<Phan, string> = { tayTrai: 'bàn tay trái', tayPhai: 'bàn tay phải', canhTay: 'cánh tay' };
const TEN_TAY_EN: Record<Phan, string> = { tayTrai: 'left hand', tayPhai: 'right hand', canhTay: 'arm' };
const TEN_GIAI_DOAN_VI: Record<GiaiDoan, string> = { dau: 'đoạn đầu', giua: 'đoạn giữa', cuoi: 'đoạn cuối' };
const TEN_GIAI_DOAN_EN: Record<GiaiDoan, string> = { dau: 'beginning', giua: 'middle', cuoi: 'end' };
const TEN_TAY = (p: Phan) => (laEn() ? TEN_TAY_EN : TEN_TAY_VI)[p];
const TEN_GIAI_DOAN = (g: GiaiDoan) => (laEn() ? TEN_GIAI_DOAN_EN : TEN_GIAI_DOAN_VI)[g];

function chon<T>(ds: T[], r: () => number): T {
	return ds[Math.floor(r() * ds.length) % ds.length];
}

const MO_DAU_EN = {
	dung: [
		'Woof woof! My tail is wagging, that was {tu} ({p})!',
		'Spot on! Mèo is {p} sure this is {tu}.',
		'Pawsome! {tu}, {p} sure.'
	],
	'gan-dung': [
		'So close! Mèo thinks it looks like {doan}, but {tu} is also on Mèo’s list.',
		'Almost there! Mèo leans a little toward {doan} over {tu}.',
		'Mèo can sniff out {tu}, but {doan} is a step ahead.'
	],
	'chua-dung': [
		'Hmm, Mèo doesn’t recognize {tu} yet. It looks more like {doan}.',
		'Not yet! Mèo guessed {doan}, not {tu}.',
		'Mèo tilts its head… this movement looks more like {doan} than {tu}.'
	]
} as const;

const KET_EN = {
	dung: ['Sign another word for Mèo!', 'Here’s a tail wag for you!', 'Keep it up!'],
	'gan-dung': ['One more try and you’ve got it!', 'Watch the sample again and retry. Mèo will wait.'],
	'chua-dung': ['Watch the sample at 0.5× speed and try again.', 'No worries, Mèo chases the wrong tail sometimes too!']
} as const;

const MO_DAU = {
	dung: [
		'Gâu gâu! Đuôi Mèo vẫy tít rồi, đúng “{tu}” luôn ({p})!',
		'Chuẩn không cần chỉnh! Mèo chắc {p} đây là “{tu}”.',
		'Tuyệt cú mèo… à nhầm, tuyệt cú cún! “{tu}” chuẩn {p}.'
	],
	'gan-dung': [
		'Suýt trúng rồi! Mèo đang tưởng là “{doan}”, nhưng “{tu}” cũng nằm trong danh sách của Mèo.',
		'Gần lắm rồi nè! Mèo hơi nghiêng về “{doan}” hơn “{tu}” một chút.',
		'Mũi Mèo đánh hơi thấy “{tu}”, nhưng “{doan}” đang dẫn trước.'
	],
	'chua-dung': [
		'Hmm, Mèo chưa nhận ra “{tu}” — trông giống “{doan}” hơn.',
		'Chưa trúng nha! Mèo đoán ra “{doan}”, chưa nhận ra “{tu}”.',
		'Mèo nghiêng đầu mất rồi… động tác này giống “{doan}” hơn “{tu}”.'
	]
} as const;

const KET = {
	dung: ['Ký thêm từ khác cho Mèo xem nào!', 'Thưởng bạn một cái vẫy đuôi!', 'Cứ thế phát huy nhé!'],
	'gan-dung': ['Thử lại một lần nữa là trúng thôi!', 'Xem lại video mẫu rồi làm lại nha, Mèo ngồi đợi.'],
	'chua-dung': ['Xem video mẫu ở tốc độ 0,5× rồi thử lại nhé.', 'Không sao đâu, Mèo cũng từng đuổi nhầm đuôi mình mà!']
} as const;

function goiYPhan(ten: Phan, d: DanhGiaPhan): string | null {
	// "khong-thay" chi la it thay tay do trong khung hinh: tu chi dung mot tay thi
	// tay kia ha xuong la binh thuong -> chi nhac nhe, khong coi la loi.
		const en = laEn();
	if (d === 'khong-thay')
		return en
			? `Mèo can barely see your ${TEN_TAY(ten)}. If this word uses it, keep that hand inside the camera view.`
			: `Mèo ít thấy ${TEN_TAY(ten)} trong khung hình. Nếu từ này cần tay đó, nhớ để tay lọt vào camera nhé.`;
	if (ten === 'canhTay') {
		if (d === 'lech-nhieu')
			return en
				? 'Your hand position and path differ a lot from the sample: notice where the hand is placed relative to the body and which way it moves.'
				: 'Vị trí và đường đi của tay còn khác mẫu nhiều: để ý tay đặt ở đâu so với người và di chuyển theo hướng nào.';
		if (d === 'hoi-lech') return en ? 'Your hand position is slightly different from the sample.' : 'Vị trí tay hơi khác mẫu một chút.';
		return null;
	}
	if (d === 'lech-nhieu')
		return en
			? `The shape of your ${TEN_TAY(ten)} differs quite a lot from the sample. Look closely at the fingers in the video.`
			: `Hình dạng ${TEN_TAY(ten)} khác mẫu khá nhiều. Xem kỹ các ngón ở video mẫu nha.`;
	if (d === 'hoi-lech')
		return en
			? `The shape of your ${TEN_TAY(ten)} is slightly different from the sample.`
			: `Hình dạng ${TEN_TAY(ten)} hơi khác mẫu một chút.`;
	return null;
}

/** Cac y quan trong nhat, theo thu tu: phan lech nhieu -> hoi lech -> it thay tay -> giai doan -> toc do. */
export function cacY(d: DuKien): string[] {
	const y: string[] = [];
	const thuTu: DanhGiaPhan[] = ['lech-nhieu', 'hoi-lech', 'khong-thay'];
	const hang = (p: Phan) => {
		const k = thuTu.indexOf(d.boPhan[p]);
		return k < 0 ? thuTu.length : k;
	};
	const phan = (Object.keys(d.boPhan) as Phan[]).sort((a, b) => hang(a) - hang(b));
	if (d.mucDo !== 'dung') {
		for (const p of phan) {
			const g = goiYPhan(p, d.boPhan[p]);
			if (g) y.push(g);
			if (y.length >= 2) break;
		}
		if (d.giaiDoanLechNhat)
			y.push(
				laEn()
					? `The biggest difference is at the ${TEN_GIAI_DOAN(d.giaiDoanLechNhat)} of the movement.`
					: `Chỗ khác nhiều nhất là ${TEN_GIAI_DOAN(d.giaiDoanLechNhat)} của động tác.`
			);
	} else {
		// dung roi thi chi khen, khong bat loi
		const khop = phan.filter((p) => d.boPhan[p] === 'khop');
		if (khop.length) {
			const ten = TEN_TAY(khop[0]);
			y.push(laEn() ? `Your ${ten} matched the sample really well!` : `${ten[0].toUpperCase()}${ten.slice(1)} làm giống mẫu lắm!`);
		}
	}
	if (d.chatLuong.thoiLuong > 0 && d.chatLuong.thoiLuong < 0.8 && d.mucDo !== 'dung')
		y.push(laEn() ? 'You signed a bit fast. Slow down a little so Mèo can follow.' : 'Bạn ký hơi nhanh. Thử chậm lại một chút cho Mèo nhìn kịp.');
	return y.slice(0, 3);
}

export function tamTrangTuMucDo(m: DuKien['mucDo']): TamTrang {
	return m === 'dung' ? 'vui' : m === 'gan-dung' ? 'co-vu' : 'boi-roi';
}

export function cauMeoMau(d: DuKien, r: () => number = Math.random): string {
		const en = laEn();
	const dien = (s: string) =>
		s
			.replaceAll('{tu}', en ? tuEn(d.tuMucTieu) : d.tuMucTieu)
			.replaceAll('{doan}', en ? tuEn(d.tuDoan) : d.tuDoan)
			.replaceAll('{hang}', String(d.xepHang))
			.replaceAll('{p}', PHAN_TRAM(d.xacSuat));
	const phan = [
		dien(chon([...(en ? MO_DAU_EN : MO_DAU)[d.mucDo]], r)),
		...cacY(d),
		chon([...(en ? KET_EN : KET)[d.mucDo]], r)
	];
	return phan.join(' ');
}
