<!--
	Thong dich: ky truc tiep truoc camera (tu cat doan) hoac tai video len.
	Moi xu ly deu tren may nguoi dung: MediaPipe -> 60 khung -> mo hinh ONNX -> top 5.
	Ba che do: Ky tung tu · Ghep cau (gom top-3 cua tung tu, nghi 3 giay -> Worker/Gemini ghep thanh
	cau, src/lib/cau/ghep-cau.ts; khong co Worker thi noi tu) · Tai video len.
	Loi tren man hinh noi ve KET QUA, khong noi ve cong nghe (AI hay khong) — phan do o /gioi-thieu/.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import BangLoiMoHinh from '$lib/thanh-phan/BangLoiMoHinh.svelte';
	import KhungCamera from '$lib/thanh-phan/KhungCamera.svelte';
	import Top5 from '$lib/thanh-phan/Top5.svelte';
	import BongMeo from '$lib/meo/BongMeo.svelte';
	import { PhienCamera } from '$lib/loi/camera.svelte';
	import type { KhungVao } from '$lib/loi/cat-doan';
	import { doChatLuong, topK, type ChatLuong, type DuDoan } from '$lib/loi/danh-gia';
	import { goiYGhiHinh, LOI_BO, phanTram, soGiay } from '$lib/loi/dinh-dang';
	import { DANH_GIA } from '$lib/loi/hang-so';
	import { dongGoi, noiSuy } from '$lib/loi/lay-mau';
	import { chayMoHinh } from '$lib/loi/mo-hinh';
	import { NHAN } from '$lib/loi/tu-vung';
	import { docVideo, LoiMediaPipe } from '$lib/loi/video-tai-len';
	import { napCauHinh } from '$lib/meo/hoi-meo';
	import { ghepCau, themTu, TOI_DA_TU, tuDaDoi, type KetQuaCau, type TuTrongCau } from '$lib/cau/ghep-cau';
	import { moGopY } from '$lib/gop-y/gop-y.svelte';
	import { t as tt, laEn, nghiaTu } from '$lib/ngon-ngu.svelte';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import MessagesSquare from '@lucide/svelte/icons/messages-square';
	import MessageCircleWarning from '@lucide/svelte/icons/message-circle-warning';
	import X from '@lucide/svelte/icons/x';
	import Camera from '@lucide/svelte/icons/camera';
	import Upload from '@lucide/svelte/icons/upload';
	import GraduationCap from '@lucide/svelte/icons/graduation-cap';
	import RotateCw from '@lucide/svelte/icons/rotate-cw';
	import Trash from '@lucide/svelte/icons/trash';

	type KetQua = { top: DuDoan[]; chatLuong: ChatLuong; nguon: 'camera' | 'video' };

	type Che = 'truc-tiep' | 'cau' | 'video';
	let che = $state<Che>('truc-tiep');
	let giaLap = $state(false);
	let ketQua = $state<KetQua | null>(null);
	let thongBao = $state<string | null>(null);
	let loiCham = $state<string | null>(null);
	let lichSu = $state<{ i: number; tu: string; p: number; id: number }[]>([]);

	// ---- ghep cau --------------------------------------------------------------
	const CHO_GHEP_MS = 3000; // nghi bao lau sau tu cuoi thi tu ghep cau
	const cheDoCau = $derived(che === 'cau');
	let moChon = $state<number | null>(null); // id cua tu dang mo bang doi tu
	let dayCau = $state<TuTrongCau[]>([]);
	let ketQuaCau = $state<KetQuaCau | null>(null);
	let dangGhep = $state(false);
	let henGhep: ReturnType<typeof setTimeout> | undefined;
	let lanGhep = 0; // bo ket qua cu neu day tu da doi trong luc cho Gemini
	const doiTu = $derived(ketQuaCau ? tuDaDoi(dayCau, ketQuaCau.chon) : []);

	function huyHen() {
		if (henGhep) clearTimeout(henGhep);
		henGhep = undefined;
	}

	async function ghep() {
		huyHen();
		if (!dayCau.length) return;
		const lan = ++lanGhep;
		dangGhep = true;
		try {
			const { meo_api } = await napCauHinh();
			const kq = await ghepCau(dayCau, { api: meo_api });
			if (lan === lanGhep) ketQuaCau = kq;
		} finally {
			if (lan === lanGhep) dangGhep = false;
		}
	}

	function doiDayCau(moi: TuTrongCau[]) {
		lanGhep++;
		dangGhep = false;
		huyHen();
		dayCau = moi;
		ketQuaCau = null;
		if (!moi.some((t) => t.id === moChon)) moChon = null;
	}

	/** Nguoi dung tu chon lai mot tu (khi Meo nhan nham): giu dung tu do, ghep lai cau. */
	function chonTu(id: number, u: DuDoan) {
		doiDayCau(dayCau.map((t) => (t.id === id ? { ...t, ungVien: [{ ...u, p: 1 }] } : t)));
		moChon = null;
		ghep();
	}

	// ---- cham mot doan ky hieu ------------------------------------------------
	async function cham(khung: KhungVao[], thoiLuong: number, nguon: KetQua['nguon']) {
		const kp = khung.map((k) => k.kp);
		try {
			// camera chay khong deu -> noi suy theo thoi gian; video tai len deu -> lay nhu notebook
			const p = await chayMoHinh(nguon === 'camera' ? noiSuy(khung) : dongGoi(kp), 'dich');
			const top = topK(p, NHAN, 5);
			ketQua = { top, chatLuong: doChatLuong(kp, thoiLuong), nguon };
			thongBao = null;
			loiCham = null;
			lichSu = [{ i: top[0].i, tu: top[0].tu, p: top[0].p, id: Date.now() }, ...lichSu].slice(0, 12);
			if (cheDoCau) {
				doiDayCau(themTu(dayCau, top));
				if (nguon === 'camera') henGhep = setTimeout(ghep, CHO_GHEP_MS);
			}
		} catch (e) {
			console.error(e);
			loiCham = tt('Mèo chưa đoán được. Xem cách sửa ở bảng màu vàng nhé.', 'Mèo cannot guess yet. See the yellow panel for how to fix it.');
		}
	}

	const phien = new PhienCamera({
		onBatDau: () => {
			thongBao = null;
			huyHen(); // dang ky tu tiep theo -> chua ghep
		},
		onDoan: (khung, thoiLuong) => cham(khung, thoiLuong, 'camera'),
		onBo: (lyDo) => {
			thongBao = LOI_BO[lyDo];
		}
	}, 'dich');

	const dangCham = $derived(che !== 'video' && phien.pha === 'dang-cham');
	const dau = $derived(ketQua?.top[0] ?? null);
	const chuaChac = $derived(!!dau && dau.p < DANH_GIA.nguongChuaChac);
	const goiY = $derived(ketQua ? goiYGhiHinh(ketQua.chatLuong) : null);

	// ---- tai video len --------------------------------------------------------
	let tep = $state<File | null>(null);
	let urlXem = $state<string | null>(null);
	let latGuong = $state(false);
	let tienTrinh = $state(0);
	let dangDoc = $state(false);
	let loiVideo = $state<string | null>(null);
	let doanCat = $state<{ tu: number; den: number } | null>(null);
	let dangKeo = $state(false);

	function nhanTep(f: File | undefined | null) {
		if (!f) return;
		if (!f.type.startsWith('video/') && !/\.(mp4|webm|mov|m4v|ogv)$/i.test(f.name)) {
			loiVideo = tt('Tệp này không phải video. Chọn tệp .mp4, .webm hoặc .mov nhé.', 'This file is not a video. Please choose an .mp4, .webm or .mov file.');
			return;
		}
		if (urlXem) URL.revokeObjectURL(urlXem);
		tep = f;
		urlXem = URL.createObjectURL(f);
		xuLyVideo();
	}

	async function xuLyVideo() {
		if (!tep || dangDoc) return;
		dangDoc = true;
		loiVideo = null;
		tienTrinh = 0;
		ketQua = null;
		doanCat = null;
		try {
			const kq = await docVideo(tep, { latGuong, onTienTrinh: (p) => (tienTrinh = p) });
			const coNguoi = kq.khung.filter((k) => k.tinHieu.coNguoi).length;
			if (kq.khung.length < 5 || coNguoi < kq.khung.length * 0.3) {
				loiVideo = tt('Mèo không thấy rõ người trong video. Quay sao cho thấy từ đầu đến bụng và đủ sáng nhé.', 'Mèo cannot see the signer clearly. Film from head to waist with enough light.');
				return;
			}
			doanCat = { tu: kq.catTu, den: kq.catDen };
			await cham(kq.khung, kq.thoiLuong, 'video');
		} catch (e) {
			console.error(e);
			loiVideo =
				e instanceof LoiMediaPipe
					? tt('Mèo chưa tải được bộ nhận dáng người. Kiểm tra mạng rồi bấm “Đoán lại” nhé.', 'Mèo could not load the pose detector. Check your network, then press “Guess again”.')
					: tt(`Mèo không đọc được video này (${(e as Error)?.message ?? e}). Thử video .mp4 hoặc .webm khác nhé.`, `Mèo could not read this video (${(e as Error)?.message ?? e}). Try another .mp4 or .webm file.`);
		} finally {
			dangDoc = false;
		}
	}

	function doiChe(c: Che) {
		if ((c === 'cau') !== (che === 'cau')) doiDayCau([]);
		che = c;
		thongBao = null;
	}

	const TIEU_DE: Record<Che, { h1: string; mo_ta: string }> = $derived({
		'truc-tiep': {
			h1: tt('Bạn ký, Mèo đoán!', 'You sign, Mèo guesses!'),
			mo_ta: tt('Giơ tay lên ký một từ rồi hạ tay xuống. Mèo tự biết lúc bạn bắt đầu và kết thúc, không cần bấm nút.', 'Raise your hands, sign one word, then lower them. Mèo knows when you start and stop, no button needed.')
		},
		cau: {
			h1: tt('Ký từng từ, Mèo ghép thành câu', 'Sign word by word, Mèo builds a sentence'),
			mo_ta: tt('Ký lần lượt từng từ và hạ tay xuống giữa các từ. Nghỉ 3 giây là Mèo sắp xếp thành một câu tiếng Việt.', 'Sign one word at a time, lowering your hands between words. Pause for 3 seconds and Mèo arranges them into a Vietnamese sentence.')
		},
		video: {
			h1: tt('Gửi video, Mèo đoán!', 'Send a video, Mèo guesses!'),
			mo_ta: tt('Chọn một video ngắn quay một từ ký hiệu. Video chỉ được xử lý trên máy bạn.', 'Choose a short video of one sign. The video is processed only on your device.')
		}
	});

	onMount(() => {
		giaLap = page.url.searchParams.has('gia-lap');
		const c = page.url.searchParams.get('che');
		if (c === 'video' || c === 'cau') che = c;
		return () => {
			if (urlXem) URL.revokeObjectURL(urlXem);
			huyHen();
		};
	});
</script>

<svelte:head><title>{tt('Dịch ký hiệu', 'Translate signs')} · VSLink</title></svelte:head>

<div class="khung-trang">
	<header class="dau-trang">
		<div>
			<p class="nhan-nho">{tt('Thông dịch', 'Translate')}</p>
			<h1>{TIEU_DE[che].h1}</h1>
			<p class="phu-de">{TIEU_DE[che].mo_ta}</p>
		</div>
		<div class="tab" role="tablist" aria-label={tt('Cách dịch', 'Translation mode')}>
			<button role="tab" aria-selected={che === 'truc-tiep'} onclick={() => doiChe('truc-tiep')}>
				<Camera size={18} /> {tt('Từng từ', 'Single word')}
			</button>
			<button role="tab" aria-selected={che === 'cau'} onclick={() => doiChe('cau')} data-testid="che-cau">
				<MessagesSquare size={18} /> {tt('Ghép câu', 'Sentence')}
			</button>
			<button role="tab" aria-selected={che === 'video'} onclick={() => doiChe('video')}>
				<Upload size={18} /> Video
			</button>
		</div>
	</header>

	<div class="luoi">
		<section class="the cot-nhap">
			{#if che !== 'video'}
				{#if giaLap}
					<p class="gia-lap">{tt('Chế độ giả lập: một “người que” tự ký để thử cả luồng xử lý, không dùng camera.', 'Simulation mode: a stick figure signs by itself to test the whole pipeline, no camera used.')}</p>
				{/if}
				<KhungCamera
					{phien}
					{giaLap}
					goiY={cheDoCau ? (dayCau.length ? tt('Ký từ tiếp theo nhé!', 'Sign the next word!') : tt('Giơ tay lên và ký từ đầu tiên nhé!', 'Raise your hands and sign the first word!')) : undefined}
				>
					{#if cheDoCau}
						{#if dayCau.length}
							<!-- phu de tren camera: nguoi dang ky thay ngay day tu va cau, khong phai cuon -->
							<div class="phu-de-cau" data-testid="phu-de-cau">
								<span class="tu-cam">{dayCau.map((t) => t.ungVien[0].tu).join(' · ')}</span>
								{#if dangGhep}
									<span class="cau-cam">{tt('Mèo đang ghép câu…', 'Mèo is building the sentence…')}</span>
								{:else if ketQuaCau}
									<span class="cau-cam">{ketQuaCau.cau}</span>
								{/if}
							</div>
						{/if}
					{:else if ketQua && dau && ketQua.nguon === 'camera' && phien.pha !== 'dang-ky'}
						{#key ketQua}
							<div class="phu-de-cam" class:chua-chac={chuaChac} in:fly={{ y: 16, duration: 250 }}>
								{dau.tu} <small>{phanTram(dau.p)}</small>
							</div>
						{/key}
					{/if}
				</KhungCamera>
			{:else}
				<div class="tai-len">
					<label
						class="vung-tha"
						class:keo={dangKeo}
						ondragover={(e) => {
							e.preventDefault();
							dangKeo = true;
						}}
						ondragleave={() => (dangKeo = false)}
						ondrop={(e) => {
							e.preventDefault();
							dangKeo = false;
							nhanTep(e.dataTransfer?.files?.[0]);
						}}
					>
						<input
							type="file"
							accept="video/*"
							class="an-di"
							data-testid="chon-video"
							onchange={(e) => nhanTep(e.currentTarget.files?.[0])}
						/>
						<Upload size={30} />
						<b>{tt('Chọn video hoặc kéo thả vào đây', 'Choose a video or drop it here')}</b>
						<small>{tt('Video ngắn 1–12 giây, quay một từ, thấy từ đầu đến bụng. Video không rời khỏi máy bạn.', 'A 1–12 second clip of one sign, head to waist in frame. The video never leaves your device.')}</small>
					</label>
					<label class="cong-tac">
						<input type="checkbox" bind:checked={latGuong} />
						<span>
							{#if laEn()}<b>Mirrored</b> video{:else}Video quay kiểu <b>soi gương</b>{/if}
							<small>{tt('Bật nếu chữ trong video bị ngược (camera trước của một số điện thoại).', 'Turn on if text in the video appears reversed (some phone front cameras).')}</small>
						</span>
					</label>
					{#if urlXem}
						<!-- svelte-ignore a11y_media_has_caption -->
						<video src={urlXem} controls muted playsinline class="xem-lai" class:guong={latGuong}></video>
					{/if}
					{#if dangDoc}
						<div class="tien-trinh" role="status">
							<progress value={tienTrinh} max="1"></progress>
							<span>{tt('Mèo đang xem từng hình…', 'Mèo is watching frame by frame…')} {Math.round(tienTrinh * 100)}%</span>
						</div>
					{/if}
					{#if doanCat && !dangDoc}
						<p class="nho">{tt(`Mèo cắt đoạn ký từ giây ${soGiay(doanCat.tu)} đến ${soGiay(doanCat.den)}.`, `Mèo trimmed the sign from ${soGiay(doanCat.tu)} to ${soGiay(doanCat.den)}.`)}</p>
					{/if}
					<BangLoiMoHinh />
					{#if loiVideo}<p class="loi">{loiVideo}</p>{/if}
					{#if tep && !dangDoc}
						<button class="nut phu" onclick={xuLyVideo}><RotateCw size={18} /> {tt('Đoán lại', 'Guess again')}</button>
					{/if}
				</div>
			{/if}
		</section>

		<section class="the cot-ket-qua" aria-live="polite" data-testid="ket-qua-dich">
			{#if cheDoCau}
				{#if loiCham}
					<BongMeo tamTrang="boi-roi" cau={loiCham} />
				{:else if thongBao}
					<BongMeo tamTrang="boi-roi" cau={thongBao} />
				{/if}
				<div class="khung-cau" data-testid="khung-cau">
					{#if dayCau.length}
						<ol class="day-cau" aria-label={tt('Các từ đã ký', 'Signed words')}>
							{#each dayCau as t, k (t.id)}
								<li
									class="chip"
									class:chua-chac={t.ungVien[0].p < DANH_GIA.nguongChuaChac}
									class:dang-mo={moChon === t.id}
								>
									<button
										class="tu-nut"
										onclick={() => (moChon = moChon === t.id ? null : t.id)}
										aria-expanded={moChon === t.id}
										aria-label={tt(`Từ thứ ${k + 1}: ${t.ungVien[0].tu}. Bấm để đổi từ khác`, `Word ${k + 1}: ${t.ungVien[0].tu}. Click to change it`)}
									>
										<span class="so">{k + 1}</span>
										{t.ungVien[0].tu}{#if laEn()}<small class="nghia">{nghiaTu(t.ungVien[0].i)}</small>{/if}
									</button>
									<button
										class="xoa-tu"
										onclick={() => doiDayCau(dayCau.filter((x) => x.id !== t.id))}
										aria-label={tt(`Bỏ từ ${t.ungVien[0].tu}`, `Remove ${t.ungVien[0].tu}`)}><X size={14} /></button
									>
								</li>
							{/each}
						</ol>
						{#each dayCau.filter((t) => t.id === moChon) as t (t.id)}
							<div class="doi-tu" data-testid="doi-tu">
								{#if t.ungVien.length > 1}
									<span>{tt(`Không phải “${t.ungVien[0].tu}”? Chọn từ đúng:`, `Not “${t.ungVien[0].tu}”? Pick the right word:`)}</span>
									<div class="chip-ds">
										{#each t.ungVien.slice(1) as u (u.i)}
											<button class="chip" onclick={() => chonTu(t.id, u)} title={laEn() ? nghiaTu(u.i) : undefined}>{u.tu}</button>
										{/each}
									</div>
								{:else}
									<span>{tt('Bạn đã chọn từ này. Nếu vẫn chưa đúng, bấm × để bỏ rồi ký lại.', 'You picked this word. If it is still wrong, press × to remove it and sign again.')}</span>
								{/if}
							</div>
						{/each}
						{#if dayCau.length >= TOI_DA_TU}<p class="nho">{tt(`Đã đủ ${TOI_DA_TU} từ. Bấm “Dịch thành câu” nhé.`, `That is ${TOI_DA_TU} words, the maximum. Press “Make a sentence”.`)}</p>{/if}
					{/if}

					{#if dangGhep}
						<p class="nho" role="status">{tt('Mèo đang ghép câu…', 'Mèo is building the sentence…')}</p>
					{:else if ketQuaCau}
						<p class="cau-lon" data-testid="cau-ghep" lang="vi">{ketQuaCau.cau}</p>
						{#if laEn()}<p class="nho">Word by word: {dayCau.map((t) => nghiaTu(t.ungVien[0].i)).join(" · ")}</p>{/if}
						{#if ketQuaCau.nguon === 'noi' && dayCau.length > 1}
							<p class="nho" data-testid="cau-chua-sap-xep">
								{tt('Mèo chưa sắp xếp được thành câu lúc này. Đây là các từ theo thứ tự bạn ký.', 'Mèo could not arrange a sentence right now. These are the words in the order you signed them.')}
							</p>
						{/if}
						{#each doiTu as d (d.thay)}
							<p class="canh-bao">
								{tt(`Mèo chọn “${d.tu}” thay cho “${d.thay}” cho hợp nghĩa. Nếu chưa đúng, bấm vào từ đó để đổi.`, `Mèo chose “${d.tu}” instead of “${d.thay}” so the sentence makes sense. If that is wrong, click the word to change it.`)}
							</p>
						{/each}
					{:else if !dayCau.length}
						<BongMeo tamTrang={phien.pha === 'dang-ky' ? 'nghe' : 'cho'}>
							<p class="meo-noi">{tt('Mèo sẵn sàng ghép câu rồi!', 'Mèo is ready to build a sentence!')}</p>
						</BongMeo>
						<ol class="buoc">
							{#if laEn()}
							<li><b>Sign one word at a time</b>, lowering your hands after each.</li>
							<li><b>Pause for 3 seconds.</b> Mèo arranges the words into a sentence.</li>
							<li><b>Click a word</b> if Mèo got it wrong, then pick the right one.</li>
							{:else}
							<li><b>Ký từng từ</b>, hạ tay xuống sau mỗi từ.</li>
							<li><b>Nghỉ 3 giây.</b> Mèo sẽ sắp xếp các từ thành câu.</li>
							<li><b>Bấm vào một từ</b> nếu Mèo nhận nhầm để chọn từ đúng.</li>
							{/if}
						</ol>
					{/if}

					{#if dayCau.length}
						<div class="nut-cau">
							<button class="nut" onclick={ghep} disabled={dangGhep} data-testid="dich-thanh-cau">
								<Sparkles size={18} /> {tt('Dịch thành câu', 'Make a sentence')}
							</button>
							<button class="nut vien" onclick={() => doiDayCau([])}>
								<Trash size={16} /> {tt('Làm lại', 'Start over')}
							</button>
						</div>
					{/if}
				</div>
				{#if ketQuaCau}
					<button
						class="nut-chu gop-y"
						onclick={() =>
							moGopY({
								trang: 'ghep-cau',
								theLoai: 'cau-sai',
								tuDoan: dayCau.map((t) => t.ungVien[0].tu),
								cau: ketQuaCau?.cau
							})}
					>
						<MessageCircleWarning size={16} /> {tt('Câu chưa đúng? Báo cho nhóm', 'Wrong sentence? Tell the team')}
					</button>
				{/if}
			{:else if loiCham}
				<BongMeo tamTrang="boi-roi" cau={loiCham} />
			{:else if dangCham || dangDoc}
				<BongMeo tamTrang="suy-nghi" dangNghi />
				<p class="giua phu-de">{dangDoc ? tt('Mèo đang xem video của bạn…', 'Mèo is watching your video…') : tt('Mèo đang đoán…', 'Mèo is guessing…')}</p>
			{:else if thongBao}
				<BongMeo tamTrang="boi-roi" cau={thongBao} />
			{:else if ketQua && dau}
				<BongMeo tamTrang={chuaChac ? 'boi-roi' : 'vui'}>
					<p class="meo-noi">{chuaChac ? tt('Hmm… Mèo chưa chắc lắm, có lẽ là', 'Hmm… Mèo is not sure, maybe') : tt('Gâu! Mèo đoán bạn vừa ký', 'Woof! Mèo thinks you signed')}</p>
					<p class="tu-lon" data-testid="tu-doan" lang="vi">{dau.tu}</p>
					{#if laEn()}<p class="nghia-lon">“{nghiaTu(dau.i)}”</p>{/if}
					<p class="do-chac">{tt('Mèo chắc', 'Confidence')} {phanTram(dau.p)}</p>
				</BongMeo>
				{#if chuaChac}
					<p class="canh-bao">
						{tt('Mèo chưa chắc lắm, có thể là một trong các từ dưới đây. Thử ký chậm và rõ hơn, hoặc xem video mẫu ở mục Học.', 'Mèo is not sure. It may be one of the words below. Try signing slower and more clearly, or watch the reference video in Learn.')}
					</p>
				{/if}
				{#if goiY}<p class="canh-bao">{goiY}</p>{/if}
				<h2 class="tieu-de-nho">{tt('5 từ Mèo nghĩ tới', 'Mèo’s top 5 guesses')}</h2>
				<Top5 ds={ketQua.top} lienKet />
				<div class="nut-cau">
					<a class="nut vien hoc-tu" href="{base}/hoc/?tu={dau.i}">
						<GraduationCap size={18} /> {tt(`Học ký “${dau.tu}” cho chuẩn`, `Learn to sign “${dau.tu}” properly`)}
					</a>
					<button
						class="nut-chu gop-y"
						onclick={() => moGopY({ trang: 'dich', theLoai: 'doan-sai', tuDoan: ketQua?.top.map((t) => t.tu) ?? [] })}
					>
						<MessageCircleWarning size={16} /> {tt('Mèo đoán sai? Báo cho nhóm', 'Wrong guess? Tell the team')}
					</button>
				</div>
			{:else}
				<BongMeo tamTrang={phien.pha === 'dang-ky' ? 'nghe' : 'cho'}>
					<p class="meo-noi">
						{phien.pha === 'dang-ky' ? tt('Mèo đang nhìn đây, cứ ký tiếp đi…', 'Mèo is watching, keep signing…') : tt('Mèo sẵn sàng rồi! Làm theo 3 bước nhé:', 'Mèo is ready! Follow 3 steps:')}
					</p>
				</BongMeo>
				{#if che === 'video'}
					<ol class="buoc">
						{#if laEn()}
						<li><b>Choose a video</b> of one sign, signer visible from head to waist.</li>
						<li><b>Wait while Mèo watches</b> every frame.</li>
						<li><b>See the result</b> with Mèo’s top 5 guesses.</li>
						{:else}
						<li><b>Chọn video</b> quay một từ, thấy người ký từ đầu đến bụng.</li>
						<li><b>Chờ Mèo xem</b> từng hình trong video.</li>
						<li><b>Xem kết quả</b> với 5 từ Mèo nghĩ tới.</li>
						{/if}
					</ol>
				{:else}
					<ol class="buoc">
						{#if laEn()}
						<li><b>Turn on the camera</b> and sit back so it sees you from head to waist.</li>
						<li><b>Raise your hands and sign</b> one of the 400 words Mèo knows.</li>
						<li><b>Lower your hands.</b> Mèo guesses and shows 5 possibilities.</li>
						{:else}
						<li><b>Bật camera</b>, ngồi lùi ra để camera thấy bạn từ đầu đến bụng.</li>
						<li><b>Giơ tay lên và ký</b> một từ trong 400 từ Mèo biết.</li>
						<li><b>Hạ tay xuống.</b> Mèo tự đoán và cho xem 5 khả năng.</li>
						{/if}
					</ol>
				{/if}
			{/if}

			{#if lichSu.length && !cheDoCau}
				<div class="lich-su">
					<div class="lich-su-dau">
						<h2 class="tieu-de-nho">{tt('Vừa dịch', 'Recent')}</h2>
						<button class="nut-chu" onclick={() => (lichSu = [])} aria-label={tt('Xoá lịch sử', 'Clear history')}><Trash size={15} /> {tt('Xoá', 'Clear')}</button>
					</div>
					<div class="chip-ds">
						{#each lichSu as l (l.id)}
							<a class="chip" href="{base}/hoc/?tu={l.i}" title={laEn() ? `${nghiaTu(l.i)} · learn this sign` : `Học từ “${l.tu}”`}>
								{l.tu} <small>{phanTram(l.p)}</small>
							</a>
						{/each}
					</div>
				</div>
			{/if}
		</section>
	</div>
</div>

<style>
	.dau-trang {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 16px;
		margin-bottom: 20px;
	}
	.dau-trang .phu-de {
		max-width: 60ch;
		margin: 0;
	}
	.tab {
		display: inline-flex;
		padding: 5px;
		gap: 4px;
		border-radius: 999px;
		background: var(--the);
		border: 1px solid var(--vien);
		box-shadow: var(--bong-nhe);
	}
	.tab button {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		border: 0;
		background: transparent;
		padding: 9px 16px;
		border-radius: 999px;
		font-weight: 800;
		color: var(--chu-phu);
		cursor: pointer;
	}
	.tab button[aria-selected='true'] {
		background: var(--nut);
		color: #fff;
	}
	.luoi {
		display: grid;
		gap: 20px;
		grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
		align-items: start;
	}
	@media (max-width: 900px) {
		.luoi {
			grid-template-columns: 1fr;
		}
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
		background: color-mix(in srgb, var(--xanh-dam) 88%, transparent);
		color: #fff;
		font-size: clamp(1.2rem, 3vw, 1.7rem);
		font-weight: 900;
		box-shadow: 0 8px 24px -10px rgba(0, 0, 0, 0.5);
		backdrop-filter: blur(6px);
	}
	.phu-de-cam small {
		font-size: 0.6em;
		font-weight: 800;
		opacity: 0.85;
	}
	.phu-de-cam.chua-chac {
		background: color-mix(in srgb, #6b5a2e 85%, transparent);
	}
	.cot-ket-qua {
		display: grid;
		gap: 14px;
		min-height: 320px;
		align-content: start;
	}
	@media (max-width: 900px) {
		/* dien thoai: cot ket qua nam duoi camera, khong can chieu cao toi thieu (tranh khoang trang) */
		.cot-ket-qua {
			min-height: 0;
		}
	}
	.meo-noi {
		margin: 0;
		font-weight: 750;
	}
	.tu-lon {
		margin: 2px 0 0;
		font-size: clamp(1.8rem, 4vw, 2.5rem);
		font-weight: 900;
		line-height: 1.15;
		color: var(--xanh-dam);
		letter-spacing: -0.01em;
	}
	.nghia-lon {
		margin: 2px 0 0;
		font-size: 1.05rem;
		font-weight: 800;
		color: var(--chu-phu);
	}
	.nghia {
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--chu-phu);
		margin-left: 2px;
	}
	.do-chac {
		margin: 2px 0 0;
		color: var(--chu-phu);
		font-weight: 750;
	}
	.giua {
		text-align: center;
		margin: 0;
	}
	.canh-bao {
		margin: 0;
		padding: 10px 14px;
		border-radius: var(--bo-nho);
		background: var(--vang-nhat);
		font-size: 0.92rem;
		font-weight: 650;
	}
	.tieu-de-nho {
		font-size: 0.95rem;
		margin: 4px 0 0;
		color: var(--chu-phu);
		font-weight: 850;
	}
	.hoc-tu {
		justify-self: start;
	}
	.buoc {
		margin: 0;
		padding-left: 1.3em;
		display: grid;
		gap: 8px;
		color: var(--chu-phu);
	}
	.buoc b {
		color: var(--chu);
	}
	.khung-cau {
		display: grid;
		gap: 10px;
		padding: 14px;
		border-radius: var(--bo-vua);
		background: var(--xanh-nhat);
		border: 1px solid color-mix(in srgb, var(--xanh) 25%, transparent);
	}
	.day-cau {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.day-cau .chip {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		padding: 0 4px 0 0;
	}
	.day-cau .chip.dang-mo {
		border-color: var(--xanh);
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--xanh) 35%, transparent);
	}
	.tu-nut {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 6px 4px 6px 12px;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		font-weight: 800;
		cursor: pointer;
	}
	.doi-tu {
		display: grid;
		gap: 8px;
		padding: 10px 12px;
		border-radius: var(--bo-nho);
		background: var(--the);
		border: 1px solid var(--vien);
		font-weight: 700;
	}
	.chip-ds button.chip {
		cursor: pointer;
		font: inherit;
		font-weight: 800;
	}
	.nut-chu.gop-y {
		justify-self: start;
		color: var(--xanh-chu);
		padding: 6px 0;
	}
	/* phu de tren camera o che do ghep cau */
	.phu-de-cau {
		display: grid;
		gap: 4px;
		justify-items: center;
		max-width: 100%;
		padding: 10px 16px;
		border-radius: 18px;
		background: color-mix(in srgb, var(--xanh-dam) 88%, transparent);
		color: #fff;
		text-align: center;
		box-shadow: 0 8px 24px -10px rgba(0, 0, 0, 0.5);
		backdrop-filter: blur(6px);
	}
	.tu-cam {
		font-weight: 800;
		font-size: 0.95rem;
		opacity: 0.9;
	}
	.cau-cam {
		font-weight: 900;
		font-size: clamp(1.1rem, 3vw, 1.5rem);
		line-height: 1.25;
	}
	.day-cau .chip.chua-chac {
		background: var(--vang-nhat);
	}
	.day-cau .so {
		font-size: 0.75rem;
		font-weight: 850;
		color: var(--chu-phu);
	}
	.xoa-tu {
		display: inline-grid;
		place-items: center;
		width: 22px;
		height: 22px;
		margin-right: -4px;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--chu-phu);
		cursor: pointer;
	}
	.xoa-tu:hover {
		background: color-mix(in srgb, var(--chu) 10%, transparent);
	}
	.cau-lon {
		margin: 0;
		font-size: clamp(1.3rem, 3vw, 1.7rem);
		font-weight: 900;
		line-height: 1.25;
		color: var(--xanh-dam);
	}
	.nut-cau {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.lich-su {
		border-top: 1px dashed var(--vien);
		padding-top: 12px;
		display: grid;
		gap: 8px;
	}
	.lich-su-dau {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.nut-chu {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		border: 0;
		background: none;
		color: var(--chu-phu);
		font-weight: 750;
		cursor: pointer;
	}
	.chip-ds {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.chip-ds .chip {
		text-decoration: none;
		color: var(--chu);
	}
	.chip small {
		color: var(--chu-phu);
		font-weight: 700;
	}
	/* ---- tai video ---- */
	.tai-len {
		display: grid;
		gap: 14px;
	}
	.vung-tha {
		display: grid;
		justify-items: center;
		gap: 6px;
		padding: 34px 20px;
		border-radius: var(--bo);
		border: 2.5px dashed color-mix(in srgb, var(--xanh) 45%, transparent);
		background: var(--xanh-nhat);
		color: var(--xanh-dam);
		text-align: center;
		cursor: pointer;
		transition: background 0.15s ease;
	}
	.vung-tha:hover,
	.vung-tha.keo {
		background: var(--xanh-nhat-2);
	}
	.vung-tha:focus-within {
		outline: 3px solid var(--xanh);
		outline-offset: 2px;
	}
	.vung-tha small {
		color: var(--chu-phu);
		max-width: 44ch;
	}
	.cong-tac {
		display: flex;
		gap: 10px;
		align-items: flex-start;
		cursor: pointer;
	}
	.cong-tac input {
		width: 20px;
		height: 20px;
		margin-top: 2px;
		accent-color: var(--xanh);
	}
	.cong-tac small {
		display: block;
		color: var(--chu-phu);
	}
	.xem-lai {
		width: 100%;
		max-height: 50vh;
		border-radius: var(--bo-vua);
		background: #0f1c2e;
	}
	.xem-lai.guong {
		transform: scaleX(-1);
	}
	.tien-trinh {
		display: grid;
		gap: 6px;
		font-weight: 750;
	}
	progress {
		width: 100%;
		height: 12px;
		accent-color: var(--xanh);
	}
	.nho {
		margin: 0;
		color: var(--chu-phu);
		font-size: 0.9rem;
	}
	.loi {
		margin: 0;
		color: var(--do-chu);
		font-weight: 750;
	}
</style>
