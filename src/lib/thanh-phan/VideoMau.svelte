<!--
	Video mau cua mot tu (Tu dien Ngon ngu ky hieu — QIPEDC). ds[0] = cach ky Meo cham,
	cac phan tu sau = cach ky khac (mien Bac / Trung / Nam) de nguoi hoc biet them.
	Lap lai, chinh toc do, lat soi guong. Chua co video da duyet -> khung xuong mau VSL400
	(neu da kiem chung, can prop i), khong co nua thi bao ro, khong doan bua.
	anTen = true (Do vui): video QIPEDC in san TEN TU o goc tren ben phai -> cat han goc do
	khoi video (clip-path, toa do cua chinh video nen soi guong van dung) va phu them mot o
	cung mau nen. Khung bam dung ti le video de phan tram khop goc that, khong bi vien den.
-->
<script lang="ts">
	import { untrack } from 'svelte';
	import ArrowLeftRight from '@lucide/svelte/icons/arrow-left-right';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import VideoOff from '@lucide/svelte/icons/video-off';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import { nhanVideo, TEN_MIEN, type VideoMau } from '$lib/loi/video-mau';
	import { napKhungMau, type KhungMau } from '$lib/loi/khung-mau';
	import KhungXuong from './KhungXuong.svelte';
	import { t as tt, laEn } from '$lib/ngon-ngu.svelte';

	let {
		ds,
		tu,
		i = undefined,
		canhBao = null,
		guongMacDinh = false,
		anTen = false,
		tamDung = false
	}: {
		ds: VideoMau[];
		tu: string;
		/** chi so tu (0..399): co thi duoc dung khung xuong mau khi chua co video */
		i?: number;
		canhBao?: string | null;
		guongMacDinh?: boolean;
		/** che ten tu in san tren video (dung cho cau hoi doan nghia) */
		anTen?: boolean;
		/** true khi nguoi dung dang ky / dang cham: tu dung video mau cho camera chay muot hon
		 *  (do 11/12/2026: video mau dang phat lam camera trang Hoc tut tu ~13 xuong ~8-9 hinh/giay).
		 *  Khong tu phat lai: nguoi dung bam "Xem lai video mau". */
		tamDung?: boolean;
	} = $props();

	const TOC_DO = [0.5, 0.75, 1];
	let daTuDung = $state(false);
	let video: HTMLVideoElement | undefined = $state();
	let tocDo = $state(1);
	// svelte-ignore state_referenced_locally
	let guong = $state(guongMacDinh);
	let chon = $state(0);
	let trangThai = $state<'tai' | 'chay' | 'loi'>('tai');
	let tiLe = $state('16 / 9');
	let tiLeSo = $state(16 / 9);

	const hienTai = $derived(ds[Math.min(chon, ds.length - 1)] as VideoMau | undefined);
	const src = $derived(hienTai?.url ?? '');

	// chua co video -> thu khung xuong mau VSL400 (chi ban da kiem chung)
	let khungMau = $state<KhungMau | null>(null);
	let dangTaiKhung = $state(false);
	let dungKhung = $state(false);
	$effect(() => {
		const so = i;
		const coVideo = ds.length > 0;
		khungMau = null;
		dungKhung = false;
		if (coVideo || so === undefined) {
			dangTaiKhung = false;
			return;
		}
		let huy = false;
		dangTaiKhung = true;
		napKhungMau(so).then((k) => {
			if (huy) return;
			khungMau = k;
			dangTaiKhung = false;
		});
		return () => {
			huy = true;
		};
	});
	const laKhung = $derived(!hienTai && !!khungMau);

	// doi tu -> ve video chinh; doi video -> tai lai
	$effect(() => {
		void ds;
		chon = 0;
	});
	$effect(() => {
		void src;
		trangThai = 'tai';
	});
	$effect(() => {
		if (video) video.playbackRate = tocDo;
	});

	$effect(() => {
		if (!tamDung) return;
		untrack(() => {
			if (video && !video.paused) {
				video.pause();
				daTuDung = true;
			}
			if (laKhung && !dungKhung) {
				dungKhung = true;
				daTuDung = true;
			}
		});
	});
	// doi tu / doi video -> bo trang thai tu dung
	$effect(() => {
		void src;
		daTuDung = false;
	});
	function phatLai() {
		daTuDung = false;
		if (video) void video.play();
		dungKhung = false;
	}

	function daCoKichThuoc() {
		if (!video) return;
		if (video.videoWidth && video.videoHeight) {
			tiLe = `${video.videoWidth} / ${video.videoHeight}`;
			tiLeSo = video.videoWidth / video.videoHeight;
		}
		video.playbackRate = tocDo; // tai nguon moi thi trinh duyet dat lai toc do
	}
</script>

<div class="video-mau">
	{#if ds.length > 1}
		<div class="tab-cach" role="tablist" aria-label={tt('Các cách ký', 'Signing variants')}>
			{#each ds as v, k (v.url)}
				<button role="tab" aria-selected={chon === k} class:chinh={k === 0} onclick={() => (chon = k)}>
					{nhanVideo(v, k)}
				</button>
			{/each}
		</div>
	{/if}

	<div
		class="khung"
		class:an-ten={anTen && !!hienTai}
		style:aspect-ratio={laKhung ? '1 / 1' : tiLe}
		style:--ti-le={tiLeSo}
	>
		{#if laKhung && khungMau}
			<KhungXuong khung={khungMau} {tu} {tocDo} {guong} dung={dungKhung} />
			<span class="nhan-mo-phong">{tt('Mô phỏng', 'Simulation')} · VSL400</span>
		{:else if !hienTai && dangTaiKhung}
			<div class="dang-tai" aria-hidden="true"><span></span></div>
		{:else if !hienTai}
			<div class="loi">
				<VideoOff size={28} />
				<p>{tt(`Video mẫu của “${tu}” đang được nhóm duyệt lại cho đúng cách ký.`, `The sample video for “${tu}” is being reviewed by our team.`)}</p>
				<a href="https://qipedc.moet.gov.vn/dictionary" target="_blank" rel="noopener noreferrer" class="nut nho vien">
					{tt('Tra từ điển QIPEDC', 'Open QIPEDC dictionary')} <ExternalLink size={14} />
				</a>
			</div>
		{:else if trangThai === 'loi'}
			<div class="loi">
				<VideoOff size={28} />
				<p>{anTen ? tt('Chưa tải được video.', 'Could not load the video.') : tt(`Chưa tải được video mẫu của “${tu}”.`, `Could not load the sample video for “${tu}”.`)}</p>
				<a href={src} target="_blank" rel="noopener noreferrer" class="nut nho vien">
					{tt('Mở video ở tab mới', 'Open video in a new tab')} <ExternalLink size={14} />
				</a>
			</div>
		{:else}
			<video
				bind:this={video}
				{src}
				class:guong
				class:cat-ten={anTen}
				autoplay
				muted
				loop
				playsinline
				preload="auto"
				onloadedmetadata={daCoKichThuoc}
				onplaying={() => (trangThai = 'chay')}
				onerror={() => (trangThai = 'loi')}
				aria-label={anTen ? tt('Video ký hiệu cần đoán', 'Sign video to guess') : tt(`Video mẫu ký hiệu “${tu}”`, `Sample video of the sign “${tu}”`)}
			></video>
			{#if anTen}
				<div class="che-ten" class:guong aria-hidden="true" data-testid="che-ten"></div>
			{/if}
			{#if trangThai === 'tai'}
				<div class="dang-tai" aria-hidden="true"><span></span></div>
			{/if}
		{/if}
		{#if daTuDung}
			<button class="phat-lai" onclick={phatLai}>
				<Play size={16} /> {tt('Xem lại video mẫu', 'Replay sample')}
			</button>
		{/if}
	</div>

	{#if hienTai || laKhung}
		<div class="dieu-khien">
			<div class="nhom" role="group" aria-label={tt('Tốc độ phát video mẫu', 'Playback speed')}>
				{#each TOC_DO as t (t)}
					<button class="chip" aria-pressed={tocDo === t} onclick={() => (tocDo = t)}>
						{laEn() ? String(t) : String(t).replace('.', ',')}×
					</button>
				{/each}
			</div>
			{#if laKhung}
				<button class="chip" aria-pressed={dungKhung} onclick={() => (dungKhung = !dungKhung)}>
					{#if dungKhung}<Play size={15} /> {tt('Phát tiếp', 'Play')}{:else}<Pause size={15} /> {tt('Tạm dừng', 'Pause')}{/if}
				</button>
			{/if}
			<button
				class="chip"
				aria-pressed={guong}
				onclick={() => (guong = !guong)}
				title={tt('Lật như soi gương: tay phải người mẫu nằm bên phải màn hình, dễ bắt chước hơn', 'Flip like a mirror: the signer’s right hand appears on the right, easier to copy')}
			>
				<ArrowLeftRight size={15} /> {tt('Soi gương', 'Mirror')}
			</button>
		</div>
	{/if}
	{#if canhBao}
		<p class="canh-bao"><TriangleAlert size={15} /> {canhBao}</p>
	{/if}
	{#if laKhung && khungMau}
		<p class="nguon" data-testid="nguon-khung-xuong">
			{#if laEn()}
				No real video yet for this word. This is the <b>real</b> movement of a signer from the VSL400 dataset — the most
				typical{khungMau.muc.so_mau ? ` of ${khungMau.muc.so_mau}` : ''} recordings that Mèo recognizes correctly — drawn as a
				skeleton, so it matches how Mèo grades. No facial expression.
			{:else}
				Chưa có video thật cho từ này. Đây là chuyển động <b>thật</b> của một người ký trong bộ dữ liệu VSL400 — lần
				ký tiêu biểu nhất{khungMau.muc.so_mau ? ` trong ${khungMau.muc.so_mau} lần ký` : ''} mà Mèo nhận ra đúng — vẽ lại
				bằng khung xương, nên đúng cách Mèo chấm. Không có nét mặt.
			{/if}
		</p>
	{/if}
	{#if hienTai}
		<p class="nguon">
			{hienTai.nguon === 'cu'
				? tt('Video mẫu', 'Sample video')
				: tt('Video mẫu: Từ điển Ngôn ngữ ký hiệu, dự án QIPEDC, Bộ GD&ĐT', 'Sample video: Vietnamese Sign Language Dictionary, QIPEDC project, Ministry of Education and Training')}{hienTai.mien
				? ` · ${tt('Ký hiệu', 'Sign variant:')} ${TEN_MIEN[hienTai.mien]}`
				: ''}
		</p>
	{/if}
</div>

<style>
	.phat-lai {
		position: absolute;
		left: 50%;
		bottom: 10px;
		transform: translateX(-50%);
		z-index: 3;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 6px 12px;
		border: 0;
		border-radius: 999px;
		background: rgba(15, 28, 46, 0.85);
		color: #fff;
		font: inherit;
		font-size: 0.85rem;
		cursor: pointer;
	}
	.video-mau {
		margin: 0;
	}
	.tab-cach {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-bottom: 10px;
	}
	.tab-cach button {
		border: 1.5px solid var(--vien);
		background: var(--the);
		color: var(--chu-phu);
		border-radius: 999px;
		padding: 5px 12px;
		font-weight: 800;
		font-size: 0.82rem;
		cursor: pointer;
	}
	.tab-cach button[aria-selected='true'] {
		background: var(--nut);
		border-color: var(--nut);
		color: #fff;
	}
	.khung {
		position: relative;
		width: 100%;
		max-height: 46vh;
		border-radius: var(--bo-vua);
		overflow: hidden;
		background: #0f1c2e;
	}
	video {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	video.guong {
		transform: scaleX(-1);
	}
	/* Do vui: an ten tu QIPEDC in o goc tren phai (30% ngang x 17% doc) */
	.khung.an-ten {
		max-width: calc(46vh * var(--ti-le));
		margin-inline: auto;
		background: #186e8f;
		isolation: isolate;
	}
	video.cat-ten {
		object-fit: fill;
		clip-path: polygon(0 0, 70% 0, 70% 17%, 100% 17%, 100% 100%, 0 100%);
	}
	.che-ten {
		position: absolute;
		top: 0;
		right: 0;
		width: 30%;
		height: 17%;
		background: #186e8f;
		pointer-events: none;
		z-index: 2;
	}
	.che-ten.guong {
		right: auto;
		left: 0;
	}
	.dang-tai {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		background: linear-gradient(110deg, #13233a 30%, #1c3150 50%, #13233a 70%);
		background-size: 250% 100%;
		animation: sang 1.4s linear infinite;
	}
	.dang-tai span {
		width: 34px;
		height: 34px;
		border-radius: 50%;
		border: 4px solid rgba(255, 255, 255, 0.25);
		border-top-color: #fff;
		animation: xoay 0.9s linear infinite;
	}
	@keyframes sang {
		to {
			background-position: -150% 0;
		}
	}
	@keyframes xoay {
		to {
			transform: rotate(1turn);
		}
	}
	.loi {
		position: absolute;
		inset: 0;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 8px;
		padding: 16px;
		text-align: center;
		color: #e6eefa;
		font-weight: 700;
	}
	.loi p {
		margin: 0;
		max-width: 36ch;
	}
	.loi .nut {
		color: #fff;
		border-color: rgba(255, 255, 255, 0.35);
	}
	.dieu-khien {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 8px;
		margin-top: 10px;
	}
	.nhom {
		display: flex;
		gap: 6px;
	}
	.chip {
		font-variant-numeric: tabular-nums;
	}
	.canh-bao {
		display: flex;
		align-items: center;
		gap: 6px;
		margin: 8px 0 0;
		padding: 6px 10px;
		border-radius: var(--bo-nho);
		background: var(--vang-nhat);
		color: var(--vang-chu);
		font-size: 0.82rem;
		font-weight: 750;
	}
	.nhan-mo-phong {
		position: absolute;
		top: 10px;
		left: 10px;
		padding: 3px 10px;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.14);
		color: #e6eefa;
		font-size: 0.75rem;
		font-weight: 800;
		pointer-events: none;
	}
	.dieu-khien .chip {
		display: inline-flex;
		align-items: center;
		gap: 5px;
	}
	.nguon {
		margin: 8px 0 0;
		font-size: 0.78rem;
		color: var(--chu-phu);
	}
</style>
