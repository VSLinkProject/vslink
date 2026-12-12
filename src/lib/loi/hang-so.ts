// Hang so thuan (khong phu thuoc SvelteKit) — dung duoc ca trong unit test.

// ---- Dau vao mo hinh (xem tien_xu_ly.json cua notebook) --------------------
export const SO_KHUNG = 60;
export const SO_DIEM = 75; // 33 pose + 21 tay trai + 21 tay phai
export const SO_LOP = 400;

// Du lieu VSL400 quay khung VUONG (1080 x 1080). Suy ra tu chinh keypoint: ti le
// (vai -> hong) / (be ngang vai) trong toa do chuan hoa chi hop ly khi rong = cao.
// Webcam thuong 16:9 hoac 4:3 -> phai dua toa do ve khung vuong, neu khong hinh
// dang nguoi bi keo dan theo chieu ngang va mo hinh doan sai.
export const TI_LE_KHUNG_HUAN_LUYEN = 1; // rong / cao

// ---- May trang thai cat doan: moi nguong tinh bang GIAY, khong bang so khung
// (bai hoc cua ban Gradio truoc: dem khung thi phu thuoc toc do may).
export const CAT_DOAN = {
	tocNguong: 0.3, // be-ngang-vai / giay; duoi muc nay coi la dung yen
	giayYen: 0.55, // dung yen bao lau thi het ky hieu
	giayHa: 0.2, // tay ha bao lau thi het ky hieu
	giayMat: 0.6, // mat dau nguoi bao lau thi cat doan
	giayToiThieu: 0.45, // doan ngan hon: bo
	// Cong chat luong W4 (12/12/2026): CA DOAN (tinh ca dem truoc + duoi) ngan hon muc nay -> bo, bao ky lai.
	// Test VSL400 cat kieu web (9.227 video): doan < 0,8 s chiem 0,8% va mo hinh chi dung 49%
	// (doan >= 0,8 s: 88%). 0,8-1,0 s dung 72% -> khong chan (chan 4,2% de doi lay +1 diem la qua tay).
	giayDoanToiThieu: 0.8,
	giayDong: 0.35, // trong doan phai co ngan nay giay cu dong that
	giayToiDa: 6.0, // tran an toan
	giayNghi: 0.8, // nghi sau khi cham
	giayDemTruoc: 0.25, // giu san truoc luc kich hoat (may chi biet da bat dau khi da thay dong)
	giayDuoi: 0.25, // chua lai sau cu dong cuoi cung. 0,1 -> 0,25 (11/12/2026): cac khung nay da co san luc may biet ky xong, nguoi dung khong cho them; +0,7 diem (FPS 30) / +1,1 (FPS 25) tren test VSL400 cat kieu web (W3b)
	khungToiThieu: 5,
	fpsCanhBao: 6 // duoi muc nay: bao may cham, goi y tai video len
} as const;

// ---- Danh gia bai tap --------------------------------------------------------
export const DANH_GIA = {
	hangDung: 1, // hang 1 = dung
	hangGanDung: 5, // hang 2..5 = gan dung
	nguongChuaChac: 0.35, // Thong dich: xac suat top-1 duoi muc nay -> "chua chac"
	// Phan tich che bot (occlusion): ti so xac suat tu muc tieu khi bo mot phan
	lechNhieu: Math.log(2), // bo phan do di ma xac suat tang gap doi -> lech nhieu
	hoiLech: Math.log(1.3),
	hopMau: -Math.log(2), // bo di ma xac suat giam mot nua -> phan nay khop mau
	xacSuatToiThieu: 0.02,
	tayVangNhieu: 0.4 // mat dau tay tren 40 % so khung -> canh bao ghi hinh
} as const;

// W8 cach B (so-sanh-b.ts): khoang cach khung xuong minh <-> mau, chia cho p90 cua cac lan
// mo hinh nhan DUNG o test VSL400 (notebook W8, 11/12/2026, 9.086 video) -> "ti so".
export const NGUONG_B = {
	tayTrai: 0.5522,
	tayPhai: 0.5667,
	canhTay: 0.0678,
	dau: 0.1261,
	giua: 0.1576,
	cuoi: 0.1444
} as const;

// Muc to mau theo ti so B — hieu chinh 12/12/2026 tren 93 lan ky co nhan (1 nguoi, 5 tu,
// trang /kiem-tra/hieu-chinh): 24 dung, 9 sai tay trai, 14 sai tay phai, 19 sai vi tri,
// 10 sai chuyen dong, 17 tu khac. Chon de lan ky dung gan nhu khong bi to:
//   canhTay: AUC 0,96 (sai vi tri) · vang > 1,2 (dung 4%, bat 89%) · do > 1,6 (dung 0%, bat 63%)
//   giua:    AUC 0,98 (sai chuyen dong) · vang > 1,1 (dung 0%, bat 80%) · do > 1,4
//   cuoi:    AUC 0,86 · vang > 1,3 (dung 0%, bat 40%) · do > 1,6
// KHONG dung B cho: tayTrai / tayPhai (ti so lan sai van < 1,1 -> chi dung A),
//                   dau (lan ky dung cung hay > 1,5: 37% -> chi dung A).
// Han che: nguong chon tren chinh du lieu nay (1 nguoi) -> can kiem lai o thuc nghiem B.
export const MUC_B: Partial<Record<keyof typeof NGUONG_B, { vang: number; do: number }>> = {
	canhTay: { vang: 1.2, do: 1.6 },
	giua: { vang: 1.1, do: 1.4 },
	cuoi: { vang: 1.3, do: 1.6 }
};
