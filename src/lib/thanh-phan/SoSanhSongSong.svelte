<!--
	W8 — Xem song song: khung xuong CUA MINH (lan vua ky) canh khung xuong MAU, phat cung
	nhip (ca hai deu 60 khung, chia deu thoi gian) va lap lai.
	To mau = GOP 2 phieu, phieu nao bao lech thi nghe phieu do:
	  A = che bot cua mo hinh (danh-gia.ts)
	  B = khoang cach khung xuong toi mau sau chuan hoa + DTW (so-sanh-b.ts), muc MUC_B (hang-so.ts)
	Hieu chinh 12/12 (93 lan ky co nhan): B chi dung cho canhTay, doan giua, doan cuoi.
	  Tay trai / tay phai: chi A (B khong tach duoc sai hinh tay). Doan dau: chi A.
	  do = khac nhieu · vang = hoi khac · xanh = binh thuong · xam = khong thay tay · khong to = chua ro
	  Mo hinh cham "Dung" -> khong to do (ha xuong vang) de khong mau thuan voi loi nhan xet.
	Ca hai khung xuong dua ve cung "khung hien thi": giua hai vai o (0,5; 0,5), rong vai 0,30
	(giong cach xuat khung mau). Mac dinh KHONG lat guong (giong du lieu); co nut soi guong.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { ButVe } from '$lib/loi/ve';
	import { tuTheTai, type KhungMau } from '$lib/loi/khung-mau';
	import { GIAI_DOAN, type DanhGiaPhan, type DuKien, type Phan } from '$lib/loi/danh-gia';
	import { t, laEn } from '$lib/ngon-ngu.svelte';
	import { chuanHoa, kcB } from '$lib/loi/so-sanh-b';
	import { MUC_B, NGUONG_B } from '$lib/loi/hang-so';
	import FlipHorizontal from '@lucide/svelte/icons/flip-horizontal-2';
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';

	let {
		cuaMinh,
		giayMinh,
		mau,
		duKien
	}: { cuaMinh: Float32Array; giayMinh: number; mau: KhungMau; duKien: DuKien } = $props();

	const SO_DIEM = 75;
	const VAI_HIEN_THI = 0.3;
	const GIU_DAU = 0.3;
	const GIU_CUOI = 0.6;

	/** Dua lan ky cua minh (60 x 75 x 2, toa do khung vuong, 0 = khong co) ve khung hien thi. */
	function dungKhungMinh(xy: Float32Array, giay: number): KhungMau {
		const soKhung = xy.length / (SO_DIEM * 2);
		const co = new Uint8Array(soKhung * SO_DIEM);
		for (let k = 0; k < co.length; k++) co[k] = xy[2 * k] !== 0 || xy[2 * k + 1] !== 0 ? 1 : 0;
		const cx: number[] = [];
		const cy: number[] = [];
		const rv: number[] = [];
		for (let f = 0; f < soKhung; f++) {
			const a = f * SO_DIEM + 11;
			const b = f * SO_DIEM + 12;
			if (!co[a] || !co[b]) continue;
			cx.push((xy[2 * a] + xy[2 * b]) / 2);
			cy.push((xy[2 * a + 1] + xy[2 * b + 1]) / 2);
			rv.push(Math.hypot(xy[2 * a] - xy[2 * b], xy[2 * a + 1] - xy[2 * b + 1]));
		}
		const tv = (v: number[], md: number) => (v.length ? [...v].sort((p, q) => p - q)[v.length >> 1] : md);
		const x0 = tv(cx, 0.5);
		const y0 = tv(cy, 0.5);
		const s = VAI_HIEN_THI / Math.max(tv(rv, VAI_HIEN_THI), 1e-3);
		const ra = new Float32Array(xy.length);
		for (let k = 0; k < co.length; k++) {
			if (!co[k]) continue;
			ra[2 * k] = 0.5 + (xy[2 * k] - x0) * s;
			ra[2 * k + 1] = 0.5 + (xy[2 * k + 1] - y0) * s;
		}
		return {
			soKhung,
			soDiem: SO_DIEM,
			xy: ra,
			co,
			giay: Math.min(Math.max(giay, 0.3), 20),
			muc: { kiem_chung: true, giay }
		};
	}

	const minh = $derived(dungKhungMinh(cuaMinh, giayMinh));

	type Mau = 'do' | 'vang' | 'xanh' | 'xam' | 'chua-ro';
	const MAU_TO: Record<Mau, string> = { do: '#ff4d4f', vang: '#ffc53d', xanh: '#3ddc84', xam: '#8b95a5', 'chua-ro': 'transparent' };

	// B: ti so khoang cach / nguong (NaN = mau khong dung phan do)
	const tiSo = $derived.by(() => {
		const b = kcB(chuanHoa(cuaMinh), chuanHoa(mau.xy));
		return {
			tayTrai: b.tayTrai / NGUONG_B.tayTrai,
			tayPhai: b.tayPhai / NGUONG_B.tayPhai,
			canhTay: b.canhTay / NGUONG_B.canhTay,
			dau: b.dau / NGUONG_B.dau,
			giua: b.giua / NGUONG_B.giua,
			cuoi: b.cuoi / NGUONG_B.cuoi
		};
	});
	const capDung = (m: Mau): Mau => (m === 'do' && duKien.mucDo === 'dung' ? 'vang' : m);
	/** Muc theo B cho 1 tin hieu (null = khong dung B cho tin hieu nay). */
	const mucB = (ten: keyof typeof NGUONG_B, r: number): Mau | null => {
		const m = MUC_B[ten];
		if (!m || !Number.isFinite(r)) return null;
		return r > m.do ? 'do' : r > m.vang ? 'vang' : 'xanh';
	};
	const muc = { do: 3, vang: 2, xanh: 1, xam: 0, 'chua-ro': 0 } as const;
	const nangHon = (a: Mau, b: Mau | null): Mau => (b && muc[b] > muc[a] ? b : a);
	const mauPhan = (p: Phan, a: DanhGiaPhan): Mau => {
		if (a === 'khong-thay') return 'xam';
		let m: Mau = a === 'lech-nhieu' ? 'do' : a === 'hoi-lech' ? 'vang' : a === 'khop' ? 'xanh' : 'chua-ro';
		const b = mucB(p, tiSo[p]);
		if (b === 'xanh' && m === 'chua-ro') m = 'xanh'; // B thay binh thuong -> du can cu de noi "giong"
		m = nangHon(m, b);
		return capDung(m);
	};
	const mauBoPhan = $derived({
		tayTrai: mauPhan('tayTrai', duKien.boPhan.tayTrai),
		tayPhai: mauPhan('tayPhai', duKien.boPhan.tayPhai),
		canhTay: mauPhan('canhTay', duKien.boPhan.canhTay)
	} as Record<Phan, Mau>);
	const mauGiaiDoan = $derived(
		Object.fromEntries(
			GIAI_DOAN.map((g) => {
				let m: Mau = duKien.giaiDoanLechNhat === g ? 'do' : 'chua-ro';
				m = nangHon(m, mucB(g, tiSo[g]));
				return [g, capDung(m)];
			})
		) as Record<(typeof GIAI_DOAN)[number], Mau>
	);
	const soLan = (r: number, ten: keyof typeof NGUONG_B) =>
		MUC_B[ten] && Number.isFinite(r) ? ` · ${laEn() ? r.toFixed(1) : r.toFixed(1).replace('.', ',')}× ${t('mức thường', 'normal')}` : '';

	let guong = $state(false);
	let dung = $state(false);
	let u = $state(0); // vi tri phat 0..1 (dung cho thanh thoi gian)
	let cvMinh: HTMLCanvasElement | undefined = $state();
	let cvMau: HTMLCanvasElement | undefined = $state();

	/** Quang mau sau cac bo phan (ve SAU but ve nhung nam DUOI net nho destination-over). */
	function veQuang(ctx: CanvasRenderingContext2D, k: KhungMau, uu: number, mauBP: Record<Phan, Mau>) {
		const kq = tuTheTai(k, uu);
		const { width: w, height: h } = ctx.canvas;
		const s = Math.max(1.5, w / 480) * 1.6;
		ctx.save();
		ctx.globalCompositeOperation = 'destination-over';
		ctx.globalAlpha = 0.55;
		ctx.lineCap = 'round';
		const pose = kq.poseLandmarks?.[0];
		const coDiem = (i: number) => !!pose?.[i] && (pose[i].visibility ?? 0) > 0;
		if (pose) {
			ctx.strokeStyle = MAU_TO[mauBP.canhTay];
			ctx.lineWidth = s * 9;
			ctx.beginPath();
			for (const [a, b] of [[11, 13], [13, 15], [12, 14], [14, 16]] as [number, number][]) {
				if (!coDiem(a) || !coDiem(b)) continue;
				ctx.moveTo(pose[a].x * w, pose[a].y * h);
				ctx.lineTo(pose[b].x * w, pose[b].y * h);
			}
			ctx.stroke();
		}
		const tay = (ds: { x: number; y: number }[] | undefined, mau: Mau) => {
			if (!ds?.length) return;
			let x = 0, y = 0, r = 0;
			for (const p of ds) { x += p.x; y += p.y; }
			x /= ds.length; y /= ds.length;
			for (const p of ds) r = Math.max(r, Math.hypot((p.x - x) * w, (p.y - y) * h));
			ctx.fillStyle = MAU_TO[mau];
			ctx.beginPath();
			ctx.arc(x * w, y * h, r + s * 6, 0, Math.PI * 2);
			ctx.fill();
		};
		tay(kq.leftHandLandmarks?.[0], mauBP.tayTrai);
		tay(kq.rightHandLandmarks?.[0], mauBP.tayPhai);
		ctx.restore();
	}

	onMount(() => {
		const butMinh = new ButVe(1);
		const butMau = new ButVe(1);
		const ctxMinh = cvMinh!.getContext('2d')!;
		const ctxMau = cvMau!.getContext('2d')!;
		const ro = new ResizeObserver(() => {
			for (const c of [cvMinh!, cvMau!]) {
				const r = c.getBoundingClientRect();
				const dpr = Math.min(window.devicePixelRatio || 1, 2);
				c.width = Math.max(1, Math.round(r.width * dpr));
				c.height = Math.max(1, Math.round(r.height * dpr));
			}
		});
		ro.observe(cvMinh!);
		ro.observe(cvMau!);
		let raf = 0;
		let truoc = performance.now();
		let e = 0;
		const ve = (bayGio: number) => {
			const dt = Math.min((bayGio - truoc) / 1000, 0.1);
			truoc = bayGio;
			// cung nhip: ca hai chay het trong thoi gian cua lan ky DAI hon, tren cung truc 0..1
			const dai = Math.max(minh.giay, mau.giay);
			const tong = GIU_DAU + dai + GIU_CUOI;
			if (!dung) e = (e + dt) % tong;
			u = Math.min(Math.max((e - GIU_DAU) / dai, 0), 1);
			butMinh.ve(ctxMinh, tuTheTai(minh, u), 'day-du', { dauTron: true, dayNet: 1.6 });
			veQuang(ctxMinh, minh, u, mauBoPhan);
			butMau.ve(ctxMau, tuTheTai(mau, u), 'day-du', { dauTron: true, dayNet: 1.6 });
			raf = requestAnimationFrame(ve);
		};
		raf = requestAnimationFrame(ve);
		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
		};
	});

	const TEN_GD = $derived({ dau: t('Đầu', 'Start'), giua: t('Giữa', 'Middle'), cuoi: t('Cuối', 'End') });
	const CHU: Record<Mau, string> = $derived({
		do: t('khác mẫu nhiều', 'very different'),
		vang: t('hơi khác', 'slightly off'),
		xanh: t('giống mẫu', 'matches'),
		xam: t('không thấy', 'not seen'),
		'chua-ro': t('chưa rõ', 'unclear')
	});
	const khongChiRa = $derived(
		duKien.mucDo !== 'dung' &&
			![...Object.values(mauBoPhan), ...Object.values(mauGiaiDoan)].some((m) => m === 'do' || m === 'vang')
	);
</script>

<div class="song-song">
	<div class="hai-khung" class:guong>
		<figure>
			<canvas bind:this={cvMinh} aria-label={t('Khung xương lần ký của bạn', 'Your skeleton')}></canvas>
			<figcaption>{t('Bạn', 'You')}</figcaption>
		</figure>
		<figure>
			<canvas bind:this={cvMau} aria-label={t('Khung xương mẫu', 'Reference skeleton')}></canvas>
			<figcaption>{t('Mẫu', 'Reference')}</figcaption>
		</figure>
	</div>

	<div class="thanh" aria-label={t('Thời gian lần ký', 'Sign timeline')}>
		{#each GIAI_DOAN as g (g)}
			<span class="doan" data-mau={mauGiaiDoan[g]}>{TEN_GD[g]}</span>
		{/each}
		<span class="kim" style="left: {u * 100}%"></span>
	</div>

	{#if khongChiRa}
		<p class="canh-bao">
			{t(
				'Mèo chấm chưa đúng nhưng chưa chỉ ra được phần nào khác mẫu. Hãy so trực tiếp hai khung xương.',
				'Mèo marked this as not yet correct but could not point to a specific part. Compare the two skeletons directly.'
			)}
		</p>
	{/if}
	<ul class="chu-thich">
		<li><i style="background:{MAU_TO[mauBoPhan.tayTrai]}"></i>{t('Tay trái', 'Left hand')}: {CHU[mauBoPhan.tayTrai]}{soLan(tiSo.tayTrai, 'tayTrai')}</li>
		<li><i style="background:{MAU_TO[mauBoPhan.tayPhai]}"></i>{t('Tay phải', 'Right hand')}: {CHU[mauBoPhan.tayPhai]}{soLan(tiSo.tayPhai, 'tayPhai')}</li>
		<li><i style="background:{MAU_TO[mauBoPhan.canhTay]}"></i>{t('Cánh tay', 'Arms')}: {CHU[mauBoPhan.canhTay]}{soLan(tiSo.canhTay, 'canhTay')}</li>
	</ul>

	<div class="nut-hang">
		<button class="nut phu" onclick={() => (dung = !dung)}>
			{#if dung}<Play size={16} /> {t('Phát', 'Play')}{:else}<Pause size={16} /> {t('Dừng', 'Pause')}{/if}
		</button>
		<button class="nut phu" aria-pressed={guong} onclick={() => (guong = !guong)}>
			<FlipHorizontal size={16} /> {t('Soi gương', 'Mirror')}
		</button>
	</div>
	<p class="ghi-chu">
		{t(
			'Màu gộp hai cách: Mèo thử che từng phần rồi chấm lại; với cánh tay và đoạn giữa/cuối còn đo khung xương của bạn lệch mẫu bao nhiêu. Bên nào thấy lệch thì tô theo bên đó. Lỗi hình bàn tay Mèo còn hay bỏ sót.',
			'Colours combine two checks: Mèo hides each part and re-scores; for arms and the middle/end it also measures how far your skeleton is from the reference. Either one flagging a part colours it. Mèo still often misses hand-shape mistakes.'
		)}
	</p>
</div>

<style>
	.song-song {
		display: grid;
		gap: 10px;
	}
	.hai-khung {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
	}
	figure {
		margin: 0;
		position: relative;
	}
	canvas {
		width: 100%;
		aspect-ratio: 1 / 1;
		display: block;
		border-radius: 12px;
		background: radial-gradient(circle at 50% 38%, #1c3150 0%, #0f1c2e 70%);
	}
	.guong canvas {
		transform: scaleX(-1);
	}
	figcaption {
		position: absolute;
		top: 8px;
		left: 10px;
		font-size: 0.8rem;
		font-weight: 700;
		color: #fff;
		background: rgba(0, 0, 0, 0.35);
		padding: 2px 8px;
		border-radius: 999px;
	}
	.thanh {
		position: relative;
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 3px;
		font-size: 0.75rem;
		text-align: center;
	}
	.doan {
		padding: 3px 0;
		border-radius: 6px;
		background: rgba(139, 149, 165, 0.25);
	}
	.doan[data-mau='do'] {
		background: #ff4d4f;
		color: #fff;
		font-weight: 700;
	}
	.doan[data-mau='vang'] {
		background: #ffc53d;
		color: #1a1a1a;
		font-weight: 700;
	}
	.doan[data-mau='xanh'] {
		background: rgba(61, 220, 132, 0.35);
	}
	.kim {
		position: absolute;
		top: -3px;
		bottom: -3px;
		width: 2px;
		background: currentColor;
		transform: translateX(-1px);
		pointer-events: none;
	}
	.chu-thich {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 14px;
		list-style: none;
		padding: 0;
		margin: 0;
		font-size: 0.85rem;
	}
	.chu-thich i {
		display: inline-block;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		margin-right: 6px;
	}
	.nut-hang {
		display: flex;
		gap: 8px;
	}
	.canh-bao {
		margin: 0;
		font-size: 0.85rem;
		color: #ffc53d;
	}
	.chu-thich i[style*='transparent'] {
		border: 1px dashed currentColor;
	}
	.ghi-chu {
		margin: 0;
		font-size: 0.75rem;
		opacity: 0.7;
	}
</style>
