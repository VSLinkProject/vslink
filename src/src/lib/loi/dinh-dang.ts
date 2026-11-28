// Dinh dang so kieu Viet Nam va cac cau thong bao dung chung cho Dich / Hoc / Do vui.
import type { ChatLuong } from './danh-gia';
import type { LyDoBo } from './cat-doan';
import { laEn, t } from '$lib/ngon-ngu.svelte';

/** 0.8234 -> "82%"; rat nho / rat lon thi ghi "<1%", ">99%" cho khoi hieu lam. */
export function phanTram(p: number): string {
	if (!Number.isFinite(p)) return '–';
	if (p <= 0) return '0%';
	if (p >= 1) return '100%';
	if (p >= 0.995) return '>99%';
	if (p < 0.005) return '<1%';
	return `${Math.round(p * 100)}%`;
}

/** 1.25 -> "1,3 giây" */
export function soGiay(s: number): string {
	return laEn() ? `${s.toFixed(1)} s` : `${s.toFixed(1).replace('.', ',')} giây`;
}

/** Ly do may cat doan bo mot lan ky (khong cham). */
export const LOI_BO: Record<LyDoBo, string> = {
	get 'qua-ngan'() {
		return t(
			'Động tác ngắn quá, Mèo chưa kịp nhìn. Ký chậm và rõ hơn một chút nhé.',
			'That was too short for Mèo to see. Sign a little slower and more clearly.'
		);
	},
	get 'it-cu-dong'() {
		return t(
			'Mèo thấy tay giơ lên nhưng gần như đứng yên. Ký hiệu cần có cử động, bạn thử lại nhé.',
			'Mèo saw your hands up but almost still. Signs need movement, please try again.'
		);
	}
};

/** Nhac ve cach ghi hinh neu doan vua ky co van de ro rang. */
export function goiYGhiHinh(c: ChatLuong): string | null {
	if (c.tiLeNguoi < 0.6)
		return t(
			'Mèo hay bị mất dấu bạn giữa chừng. Ngồi lùi ra một chút để camera thấy từ đầu đến bụng nhé.',
			'Mèo kept losing track of you. Sit back a little so the camera sees you from head to waist.'
		);
	if (Math.max(c.tiLeTayTrai, c.tiLeTayPhai) < 0.6)
		return t(
			'Mèo ít khi thấy rõ bàn tay. Thêm chút ánh sáng phía trước mặt và để tay trong khung hình nhé.',
			'Mèo rarely saw your hands clearly. Add some light in front of you and keep your hands in the frame.'
		);
	if (c.fps > 0 && c.fps < 8)
		return t(
			'Máy chạy hơi chậm nên Mèo nhìn được ít hình. Thử đóng bớt tab khác, hoặc dùng mục Tải video lên.',
			'Your device is running slowly, so Mèo saw few frames. Close other tabs, or use Upload video.'
		);
	return null;
}
