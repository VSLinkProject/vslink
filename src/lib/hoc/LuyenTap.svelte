<!--
	Tap mot tu: video mau + camera. Moi lan ky: mo hinh chay batch che bot (7 bien the)
	-> danhGia (dung / gan dung / chua dung + bo phan + giai doan) -> Mèo dien giai.
	Ket luan dung / sai LUON do mo hinh quyet dinh; LLM chi dien dat lai.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import { fly } from 'svelte/transition';
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import KhungCamera from '$lib/thanh-phan/KhungCamera.svelte';
	import VideoMau from '$lib/thanh-phan/VideoMau.svelte';
	import Top5 from '$lib/thanh-phan/Top5.svelte';
	import BoPhan from '$lib/thanh-phan/BoPhan.svelte';
	import BongMeo from '$lib/meo/BongMeo.svelte';
	import { PhienCamera } from '$lib/loi/camera.svelte';
	import type { KhungVao } from '$lib/loi/cat-doan';
	import { danhGia, doChatLuong, taoBatchCheBot, topK, type DuDoan, type DuKien } from '$lib/loi/danh-gia';
	import { goiYGhiHinh, LOI_BO, phanTram } from '$lib/loi/dinh-dang';
	import { chayMoHinh } from '$lib/loi/mo-hinh';
	import { noiSuy } from '$lib/loi/lay-mau';
	import { napVideoMau, videoCua, type TepVideoMau } from '$lib/loi/video-mau';
	import { NHAN, TEN_CHU_DE, TU_VUNG, tuTheoChuDe, type Tu } from '$lib/loi/tu-vung';
	import { HOP_CAO_NHAT, HOP_THUOC, KHOANG_ON, tienDo } from '$lib/kho/tien-do.svelte';
	import { hoiMeo, type LoiMeo } from '$lib/meo/hoi-meo';
	import { amThanh } from '$lib/loi/am-thanh.svelte';
	import { napKhungMau, type KhungMau } from '$lib/loi/khung-mau';
	import SoSanhSongSong from '$lib/thanh-phan/SoSanhSongSong.svelte';
	import Columns2 from '@lucide/svelte/icons/columns-2';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import VolumeX from '@lucide/svelte/icons/volume-x';
	import { tamTrangTuMucDo, type TamTrang } from '$lib/meo/loi-meo';
	import { t, laEn, nghiaTu, tenChuDe } from '$lib/ngon-ngu.svelte';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import SkipForward from '@lucide/svelte/icons/skip-forward';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Star from '@lucide/svelte/icons/star';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import Target from '@lucide/svelte/icons/target';
	import CircleQuestionMark from '@lucide/svelte/icons/circle-question-mark';

	let { tu, giaLap = false }: { tu: Tu; giaLap?: boolean } = $props();

	let tepVideo = $state<TepVideoMau>({ phien_ban: 0, tu: {} });
	napVideoMau().then((t) => (tepVideo = t));
	const video = $derived(videoCua(tepVideo, tu));

	/** dangPhanTich: da co dung/sai (ban goc), dang cho 6 ban che bot de xet tung bo phan */
	type KetQua = { id: number; duKien: DuKien; top: DuDoan[]; loiMeo: LoiMeo | null; dangPhanTich: boolean; goc60: Float32Array; giay: number };
	let ketQua = $state<KetQua | null>(null);
	let thongBao = $state<string | null>(null);
	let loiCham = $state<string | null>(null);
	let soLan = $state(0);
	/** hop cua tu luc bat dau buoi tap (xem capNhatBanGhi) */
	let hopGoc: number | null = null;
	let dem = 0;

	// W8: khung xuong mau cua tu dang hoc (null = tu chua co mau da kiem chung)
	let khungMauTu = $state<KhungMau | null>(null);
	let moSoSanh = $state(false);
	$effect(() => {
		void ketQua?.id; // lan ky moi -> dong bang so sanh
		moSoSanh = false;
	});
	$effect(() => {
		const i = tu.i;
		khungMauTu = null;
		napKhungMau(i).then((k) => {
			if (tu.i === i) khungMauTu = k;
		});
	});

	// Am bao + doc loi Meo (W2). Roi trang -> dung doc.
	$effect(() => {
		amThanh.khoiTao();
	});

	async function cham(khung: KhungVao[], thoiLuong: number) {
		const id = ++dem;
		const muc = tu;
		const kp = khung.map((k) => k.kp);
		const baoLoi = (e: unknown) => {
			console.error(e);
			loiCham = t('Mèo chưa sẵn sàng nhận dạng, có thể do mạng yếu khi tải lần đầu. Tải lại trang rồi thử nhé.', 'Mèo isn’t ready to recognize signs yet, maybe the network was slow on first load. Reload the page and try again.');
		};
		const chatLuong = doChatLuong(kp, thoiLuong);
		const lo7 = taoBatchCheBot(noiSuy(khung));
		const moi = lo7.length / 7;
		// 1) Ban goc truoc (~28 ms) -> bao dung/sai ngay. Chay ca lo 7 mat ~187 ms (do 9/12/2026).
		let p0: Float32Array;
		try {
			p0 = await chayMoHinh(lo7.slice(0, moi));
		} catch (e) {
			baoLoi(e);
			return;
		}
		if (id !== dem || muc.i !== tu.i) return; // da doi tu trong luc cham
		// muc do / tu doan / top 5 chi dung ban goc -> chep p0 cho du 7 ban de dung lai danhGia
		const tam = new Float32Array(7 * p0.length);
		for (let b = 0; b < 7; b++) tam.set(p0, b * p0.length);
		ketQua = { id, duKien: danhGia(tam, muc.i, NHAN, chatLuong), top: topK(p0, NHAN, 5), loiMeo: null, dangPhanTich: true, goc60: lo7.slice(0, moi), giay: thoiLuong };
		thongBao = null;
		loiCham = null;
		amThanh.phatAmBao(ketQua.duKien.mucDo); // nguoi dung xa man hinh: nghe "ting" / "bup" ngay
		// ghi tien do ngay khi co dung/sai (chi phu thuoc ban goc) -> buoc che bot co loi cung khong mat lan ky
		hopGoc ??= tienDo.hop(muc.i);
		tienDo.ghi(muc.i, ketQua.duKien.mucDo === 'dung', { hopGoc });
		soLan++;
		// cho trinh duyet VE ket qua truoc khi ONNX chiem luong chinh ~160 ms
		await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
		// 2) Sau ban che bot -> xet tung bo phan, giai doan
		let p6: Float32Array;
		try {
			p6 = await chayMoHinh(lo7.slice(moi));
		} catch (e) {
			baoLoi(e);
			return;
		}
		if (id !== dem || muc.i !== tu.i) return;
		const probs = new Float32Array(7 * p0.length);
		probs.set(p0);
		probs.set(p6, p0.length);
		const duKien = danhGia(probs, muc.i, NHAN, chatLuong);
		ketQua = { id, duKien, top: topK(p0, NHAN, 5), loiMeo: null, dangPhanTich: false, goc60: lo7.slice(0, moi), giay: thoiLuong };
		// Meo noi sau (AI co the mat vai giay) — camera khong phai cho
		hoiMeo(duKien).then((l) => {
			if (ketQua?.id !== id) return;
			ketQua.loiMeo = l;
		});
	}

	const phien = new PhienCamera({
		onBatDau: () => {
			thongBao = null;
		},
		onDoan: (khung, thoiLuong) => cham(khung, thoiLuong),
		onBo: (lyDo) => {
			thongBao = LOI_BO[lyDo];
		}
	});

	// Doi tu (bam tu tiep theo) -> bo ket qua cu; camera van chay, cat doan lam lai.
	$effect(() => {
		void tu.i;
		untrack(() => {
			dem++;
			ketQua = null;
			thongBao = null;
			loiCham = null;
			soLan = 0;
			hopGoc = null;
			phien.datLai();
		});
	});

	const hauTo = $derived(giaLap ? '&gia-lap=1' : '');
	const cungChuDe = $derived(tuTheoChuDe(tu.chu_de));
	const viTri = $derived(cungChuDe.findIndex((t) => t.i === tu.i));
	const tuTruoc = $derived(cungChuDe[(viTri - 1 + cungChuDe.length) % cungChuDe.length]);
	const tuSau = $derived(cungChuDe[(viTri + 1) % cungChuDe.length]);
	const banGhi = $derived(tienDo.tu[tu.i]);
	const d = $derived(ketQua?.duKien ?? null);
	const goiY = $derived(d ? goiYGhiHinh(d.chatLuong) : null);

	const tamTrang = $derived.by((): TamTrang => {
		if (loiCham || thongBao) return 'boi-roi';
		if (ketQua) return ketQua.loiMeo ? tamTrangTuMucDo(ketQua.duKien.mucDo) : 'suy-nghi';
		if (phien.pha === 'dang-cham') return 'suy-nghi';
		if (phien.pha === 'dang-ky') return 'nghe';
		return 'cho';
	});

	/** Tu nen tap tiep: tu den han on -> tu chua thuoc cung chu de -> tu chua hoc. */
	function tuKeTiep(): number {
		const can = tienDo.canOn().filter((j) => j !== tu.i);
		if (can.length) return can[0];
		for (let s = 1; s < cungChuDe.length; s++) {
			const t = cungChuDe[(viTri + s) % cungChuDe.length];
			if (!tienDo.daThuoc(t.i)) return t.i;
		}
		const chua = TU_VUNG.tu.find((t) => !tienDo.tu[t.i] && t.i !== tu.i);
		return chua?.i ?? (tu.i + 1) % TU_VUNG.tu.length;
	}

	function thuLai() {
		dem++;
		ketQua = null;
		thongBao = null;
		phien.datLai();
	}
</script>

<div class="khung-trang">
	<nav class="dieu-huong-tu" aria-label={t('Chuyển từ', 'Switch word')}>
		<a class="nut vien nho" href="{base}/hoc/{giaLap ? '?gia-lap=1' : ''}"><ArrowLeft size={16} /> {t('Thư viện', 'Library')}</a>
		<div class="truoc-sau">
			<a class="nut-tron" href="{base}/hoc/?tu={tuTruoc.i}{hauTo}" aria-label="{t('Từ trước', 'Previous')}: {tuTruoc.tu}" title={tuTruoc.tu}>
				<ChevronLeft size={20} />
			</a>
			<span>{viTri + 1}/{cungChuDe.length} · {tenChuDe(tu.chu_de, TEN_CHU_DE[tu.chu_de])}</span>
			<a class="nut-tron" href="{base}/hoc/?tu={tuSau.i}{hauTo}" aria-label="{t('Từ sau', 'Next')}: {tuSau.tu}" title={tuSau.tu}>
				<ChevronRight size={20} />
			</a>
		</div>
	</nav>

	<header class="tieu-de">
		<p class="nhan-nho">{t('Tập ký', 'Practice')}</p>
		<h1 data-testid="tu-dang-tap">{tu.tu}</h1>
		{#if laEn()}<p class="nghia-en" lang="en">“{nghiaTu(tu.i)}” in Vietnamese Sign Language</p>{/if}
		<div class="hop" aria-label="{t('Tiến độ từ này: hộp', 'Progress for this word: box')} {banGhi?.hop ?? 0}/{HOP_CAO_NHAT}">
			{#each { length: HOP_CAO_NHAT } as _, k (k)}<i class:day={k < (banGhi?.hop ?? 0)}></i>{/each}
			<span>
				{#if !banGhi}{t('Từ mới', 'New word')}
				{:else if banGhi.hop >= HOP_THUOC}{t('Đã thuộc', 'Learned')} · {banGhi.dung}/{banGhi.luot} {t('lần đúng', 'correct')}
				{:else}{t('Đang học', 'Learning')} · {banGhi.dung}/{banGhi.luot} {t('lần đúng', 'correct')}{/if}
			</span>
		</div>
	</header>

	<div class="luoi">
		<section class="the o-mau" aria-label={t('Video mẫu', 'Sample video')}>
			<h2 class="tieu-de-nho">1 · {t('Xem mẫu', 'Watch the sample')}</h2>
			<VideoMau ds={video.ds} tu={tu.tu} i={tu.i} canhBao={video.canhBao} tamDung={phien.pha === 'dang-ky' || phien.pha === 'dang-cham'} />
		</section>

		<section class="the o-cam" aria-label={t('Camera của bạn', 'Your camera')}>
			<h2 class="tieu-de-nho">2 · {t('Ký lại trước camera', 'Sign it in front of the camera')}</h2>
			{#if giaLap}
				<p class="gia-lap">{t('Chế độ giả lập: “người que” tự ký một động tác cố định để thử luồng chấm, không dùng camera.', 'Simulation mode: a stick figure performs a fixed movement to test the grading flow, without a camera.')}</p>
			{/if}
			<KhungCamera {phien} {giaLap} goiY={t(`Giơ tay lên và ký “${tu.tu}” nhé!`, `Raise your hands and sign “${tu.tu}”!`)}>
				{#if ketQua && phien.pha !== 'dang-ky'}
					{#key ketQua.id}
						<div class="phu-de-cam" data-muc={ketQua.duKien.mucDo} in:fly={{ y: 16, duration: 250 }}>
							{#if ketQua.duKien.mucDo === 'dung'}{t('Đúng rồi!', 'Correct!')}
							{:else if ketQua.duKien.mucDo === 'gan-dung'}{t('Gần đúng · Mèo phân vân với', 'Almost · Mèo is torn with')} “{ketQua.duKien.tuDoan}”
							{:else}{t('Chưa đúng · Mèo thấy giống', 'Not yet · Mèo sees')} “{ketQua.duKien.tuDoan}”{/if}
						</div>
					{/key}
				{/if}
			</KhungCamera>
		</section>

		<section class="the o-kq" aria-live="polite" data-testid="ket-qua-hoc">
			<div class="tieu-de-hang">
				<h2 class="tieu-de-nho">3 · {t('Mèo nhận xét', 'Mèo’s feedback')}</h2>
				<button
					class="nut-loa"
					class:tat={!amThanh.bat}
					onclick={() => amThanh.doiBat()}
					aria-pressed={amThanh.bat}
					title={amThanh.bat ? t('Âm báo đúng / sai đang bật', 'Sound cues on') : t('Âm báo đang tắt', 'Sound cues off')}
				>
					{#if amThanh.bat}<Volume2 size={18} />{:else}<VolumeX size={18} />{/if}
					<span>{amThanh.bat ? t('Âm thanh', 'Sound') : t('Tắt tiếng', 'Muted')}</span>
				</button>
			</div>
			{#if loiCham}
				<BongMeo tamTrang="boi-roi" cau={loiCham} />
			{:else if ketQua && d}
				<div class="ket-luan" data-muc={d.mucDo} data-testid="ket-luan">
					{#if d.mucDo === 'dung'}
						<Star size={22} /> {t('Đúng rồi!', 'Correct!')} <small>{t('Mèo chắc', 'Mèo is')} {phanTram(d.xacSuat)}{laEn() ? ' sure' : ''}</small>
					{:else if d.mucDo === 'gan-dung'}
						<Sparkles size={22} /> {t('Gần đúng', 'Almost')} <small>“{d.tuMucTieu}” {t('nằm trong 5 từ Mèo nghĩ tới', 'is in Mèo’s top 5 guesses')}</small>
					{:else}
						<Target size={22} /> {t('Chưa đúng', 'Not yet')} <small>{t('Mèo thấy giống', 'Mèo sees')} “{d.tuDoan}”{t(' hơn', ' instead')}</small>
					{/if}
				</div>
				<BongMeo {tamTrang} dangNghi={!ketQua.loiMeo} cau={ketQua.loiMeo?.cau ?? ''} nguon={ketQua.loiMeo?.nguon ?? null} />
				{#if thongBao}<p class="canh-bao">{thongBao}</p>{/if}
				{#if goiY}<p class="canh-bao">{goiY}</p>{/if}
				{#if banGhi}
					<p class="hen-on">
						{#if d.mucDo === 'dung'}
							{#if laEn()}Mèo will remind you to review this word in <b>{KHOANG_ON[banGhi.hop]} days</b>.{:else}Mèo hẹn bạn ôn lại từ này sau <b>{KHOANG_ON[banGhi.hop]} ngày</b>.{/if}
						{:else}
							{#if laEn()}Mèo will remind you to review this word <b>tomorrow</b>. Sign it correctly once to move up a box!{:else}Mèo sẽ nhắc bạn ôn lại từ này <b>ngày mai</b>. Ký đúng một lần là lên hộp mới!{/if}
						{/if}
					</p>
				{/if}
				<div class="nut-ds">
					<button class="nut phu" onclick={thuLai}><RotateCcw size={18} /> {t('Thử lại', 'Try again')}</button>
					{#if khungMauTu && !ketQua.dangPhanTich}
						<button class="nut phu" aria-expanded={moSoSanh} onclick={() => (moSoSanh = !moSoSanh)}>
							<Columns2 size={18} /> {moSoSanh ? t('Ẩn so sánh', 'Hide comparison') : t('Xem lại: bạn và mẫu', 'Replay: you vs reference')}
						</button>
					{/if}
					<button class="nut" onclick={() => goto(`${base}/hoc/?tu=${tuKeTiep()}${hauTo}`)}>
						{t('Từ tiếp theo', 'Next word')} <SkipForward size={18} />
					</button>
				</div>
				{#if moSoSanh && khungMauTu && !ketQua.dangPhanTich}
					{#key ketQua.id}
						<SoSanhSongSong cuaMinh={ketQua.goc60} giayMinh={ketQua.giay} mau={khungMauTu} duKien={d} />
					{/key}
				{/if}

				<details class="chi-tiet" open>
					<summary>{t('Mèo nhìn thấy gì?', 'What did Mèo see?')}</summary>
					<div class="hai-cot">
						<div>
							<h3>{t('5 từ Mèo nghĩ tới', 'Mèo’s top 5 guesses')}</h3>
							<Top5 ds={ketQua.top} mucTieu={{ i: tu.i, tu: tu.tu, hang: d.xepHang, p: d.xacSuat }} />
						</div>
						<div>
							<h3>{t('Phần nào khác mẫu?', 'Which part differs from the sample?')}</h3>
							{#if ketQua.dangPhanTich}<p class="dang-phan-tich">{t('Đang xem từng bộ phận…', 'Checking each part…')}</p>{:else}<BoPhan duKien={d} />{/if}
						</div>
					</div>
				</details>
			{:else}
				<BongMeo {tamTrang}>
					<p>
						{#if thongBao}{thongBao}
						{:else if phien.pha === 'dang-ky'}{t('Mèo đang nhìn… ký xong thì hạ tay xuống nhé!', 'Mèo is watching… lower your hands when you finish!')}
						{:else if phien.pha === 'dang-cham'}{t('Để Mèo xem nào…', 'Let Mèo take a look…')}
						{:else if laEn()}Watch the sample a few times, then turn on the camera and sign “<b>{tu.tu}</b>” for Mèo to grade!
						{:else}Xem video mẫu vài lần, rồi bật camera và ký “<b>{tu.tu}</b>” cho Mèo chấm nha!{/if}
					</p>
				</BongMeo>
				<ul class="meo-nho">
					<li>{t('Để camera thấy từ đầu đến bụng, cả hai khuỷu tay.', 'Let the camera see you from head to waist, including both elbows.')}</li>
					<li>{#if laEn()}Turn on <b>Mirror</b> on the sample video to copy it more easily.{:else}Bật <b>Soi gương</b> ở video mẫu để bắt chước dễ hơn.{/if}</li>
					<li>{t('Bắt đầu và kết thúc với hai tay hạ xuống.', 'Start and end with both hands down.')}</li>
				</ul>
			{/if}

			<details class="cach-cham">
				<summary><CircleQuestionMark size={16} /> {t('Mèo chấm thế nào?', 'How does Mèo grade?')}</summary>
				<ul>
					<li>
						{#if laEn()}
							<b>Correct:</b> Mèo's first guess is “{tu.tu}”. <b>Almost:</b> “{tu.tu}” is in Mèo's top 5 guesses.
							<b>Not yet:</b> Mèo doesn't recognize it yet.
						{:else}
							<b>Đúng:</b> Mèo nhận ra “{tu.tu}” ngay lần đầu. <b>Gần đúng:</b> “{tu.tu}” nằm trong 5 từ Mèo nghĩ tới.
							<b>Chưa đúng:</b> Mèo chưa nhận ra.
						{/if}
					</li>
					<li>
						{#if laEn()}
							<b>Which hand or segment differs:</b> Mèo hides the left hand, the right hand, the arm, and the beginning,
							middle and end of the movement one at a time. If hiding a part makes Mèo recognize “{tu.tu}” more clearly, that
							part differs from the sample.
						{:else}
							<b>Bàn tay hay đoạn nào khác mẫu:</b> Mèo thử che lần lượt bàn tay trái, bàn tay phải, cánh tay, và từng đoạn
							đầu, giữa, cuối của động tác. Che phần nào mà Mèo lại nhận ra “{tu.tu}” rõ hơn thì phần đó đang khác mẫu.
						{/if}
					</li>
					<li>
						{t(
							'Với video quay chuẩn, Mèo đoán đúng khoảng 9 trên 10 lần. Ở nhà, ánh sáng và góc máy khác nên Mèo có thể nhầm nhiều hơn.',
							'On studio-recorded videos, Mèo is right about 9 times out of 10. At home, lighting and camera angles differ, so Mèo can make more mistakes.'
						)}
					</li>
					<li><a href="{base}/gioi-thieu/">{t('Tìm hiểu thêm về cách VSLink hoạt động', 'Learn more about how VSLink works')}</a></li>
				</ul>
			</details>
		</section>
	</div>
</div>

<style>
	.dieu-huong-tu {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		margin-bottom: 10px;
		flex-wrap: wrap;
	}
	.truoc-sau {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		font-weight: 750;
		color: var(--chu-phu);
		font-size: 0.9rem;
	}
	.nut-tron {
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		border-radius: 50%;
		background: var(--the);
		border: 1.5px solid var(--vien);
		color: var(--chu);
	}
	.nut-tron:hover {
		border-color: var(--xanh);
		color: var(--xanh);
	}
	.tieu-de {
		margin-bottom: 16px;
	}
		.nghia-en {
		margin: -4px 0 6px;
		color: var(--chu-phu);
		font-weight: 700;
	}
	.tieu-de h1 {
		margin-bottom: 6px;
	}
	.hop {
		display: flex;
		align-items: center;
		gap: 5px;
		color: var(--chu-phu);
		font-weight: 750;
		font-size: 0.9rem;
	}
	.hop i {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		background: var(--vien);
	}
	.hop i.day {
		background: var(--xanh);
	}
	.hop span {
		margin-left: 6px;
	}
	.luoi {
		display: grid;
		gap: 20px;
		grid-template-areas: 'mau' 'cam' 'kq';
	}
	@media (min-width: 980px) {
		.luoi {
			grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
			grid-template-rows: auto 1fr;
			grid-template-areas: 'cam mau' 'cam kq';
			align-items: start;
		}
		.o-cam {
			position: sticky;
			top: 80px;
		}
	}
	.o-mau {
		grid-area: mau;
	}
	.o-cam {
		grid-area: cam;
	}
	.o-kq {
		grid-area: kq;
		display: grid;
		gap: 14px;
		align-content: start;
	}
	.tieu-de-nho {
		font-size: 0.95rem;
		margin: 0 0 12px;
		color: var(--chu-phu);
		font-weight: 850;
	}
	.o-kq .tieu-de-nho {
		margin: 0;
	}
	.tieu-de-hang {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}
	.nut-loa {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 4px 10px;
		border-radius: 999px;
		border: 1px solid var(--vien, currentColor);
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 0.85rem;
		cursor: pointer;
	}
	.nut-loa.tat {
		opacity: 0.6;
	}
	.gia-lap {
		margin: 0 0 12px;
		padding: 8px 12px;
		border-radius: var(--bo-nho);
		background: var(--vang-nhat);
		font-size: 0.9rem;
		font-weight: 700;
	}
	.phu-de-cam {
		padding: 8px 18px;
		border-radius: 999px;
		color: #fff;
		font-size: clamp(1.05rem, 2.6vw, 1.4rem);
		font-weight: 900;
		box-shadow: 0 8px 24px -10px rgba(0, 0, 0, 0.5);
		background: color-mix(in srgb, #b3261e 85%, transparent);
	}
	.phu-de-cam[data-muc='dung'] {
		background: color-mix(in srgb, #1b8a5a 90%, transparent);
	}
	.phu-de-cam[data-muc='gan-dung'] {
		background: color-mix(in srgb, #b7791f 90%, transparent);
	}
	.ket-luan {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		padding: 12px 16px;
		border-radius: var(--bo-vua);
		font-size: 1.35rem;
		font-weight: 900;
	}
	.ket-luan small {
		font-size: 0.9rem;
		font-weight: 750;
		color: var(--chu-phu);
	}
	.ket-luan[data-muc='dung'] {
		background: var(--xanh-la-nhat);
		color: var(--xanh-la-chu);
	}
	.ket-luan[data-muc='gan-dung'] {
		background: var(--vang-nhat);
		color: var(--vang-chu);
	}
	.ket-luan[data-muc='chua-dung'] {
		background: var(--do-nhat);
		color: var(--do-chu);
	}
	.canh-bao {
		margin: 0;
		padding: 10px 14px;
		border-radius: var(--bo-nho);
		background: var(--vang-nhat);
		font-size: 0.92rem;
		font-weight: 650;
	}
	.hen-on {
		margin: 0;
		color: var(--chu-phu);
		font-weight: 650;
		font-size: 0.92rem;
	}
	.nut-ds {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	details {
		border-top: 1px dashed var(--vien);
		padding-top: 10px;
	}
	summary {
		display: flex;
		align-items: center;
		gap: 6px;
		cursor: pointer;
		font-weight: 850;
		color: var(--xanh-dam);
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary::after {
		content: '▾';
		margin-left: 4px;
		transition: transform 0.15s ease;
	}
	details[open] > summary::after {
		transform: rotate(180deg);
	}
	.hai-cot {
		display: grid;
		gap: 18px;
		margin-top: 12px;
	}
	.hai-cot h3 {
		font-size: 0.95rem;
		color: var(--chu-phu);
		margin-bottom: 8px;
	}
	.meo-nho {
		margin: 0;
		padding-left: 1.2em;
		color: var(--chu-phu);
		display: grid;
		gap: 4px;
		font-size: 0.92rem;
	}
	.cach-cham ul {
		margin: 10px 0 0;
		padding-left: 1.2em;
		display: grid;
		gap: 8px;
		color: var(--chu-phu);
		font-size: 0.9rem;
	}
	.cach-cham b {
		color: var(--chu);
	}
</style>
