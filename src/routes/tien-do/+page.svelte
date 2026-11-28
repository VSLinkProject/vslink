<!--
	Tien do: chuoi ngay, so tu da thuoc, lich 4 tuan, tu den han on, hop Leitner,
	tien do tung chu de. Du lieu chi nam tren may nay (localStorage).
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { HOP_CAO_NHAT, HOP_THUOC, KHOANG_ON, ngayKhoa, tienDo } from '$lib/kho/tien-do.svelte';
	import { TU_VUNG } from '$lib/loi/tu-vung';
	import { phanTram } from '$lib/loi/dinh-dang';
	import BongMeo from '$lib/meo/BongMeo.svelte';
	import Flame from '@lucide/svelte/icons/flame';
	import Star from '@lucide/svelte/icons/star';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Target from '@lucide/svelte/icons/target';
	import Clock from '@lucide/svelte/icons/clock';
	import Trash from '@lucide/svelte/icons/trash';
	import { t as tt, laEn, nghiaTu, tenChuDe } from '$lib/ngon-ngu.svelte';

	const NGAY_MS = 86_400_000;
	const THU = $derived(laEn() ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] : ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']);

	let bayGio = $state(Date.now());
	onMount(() => {
		tienDo.nap();
		bayGio = Date.now();
	});

	const canOn = $derived(tienDo.daNap ? tienDo.canOn(bayGio) : []);
	const sapToi = $derived(
		Object.values(tienDo.tu).filter((b) => b.hanOn > bayGio && b.hanOn <= bayGio + 7 * NGAY_MS).length
	);

	/** 4 tuan gan nhat, bat dau tu thu Hai, 7 cot. */
	const lich = $derived.by(() => {
		const homNay = new Date(bayGio);
		homNay.setHours(12, 0, 0, 0);
		const thu = (homNay.getDay() + 6) % 7; // 0 = thu Hai
		const dau = homNay.getTime() - (thu + 21) * NGAY_MS;
		return Array.from({ length: 28 }, (_, j) => {
			const t = dau + j * NGAY_MS;
			const khoa = ngayKhoa(t);
			const so = tienDo.ngay[khoa] ?? 0;
			return { khoa, ngay: new Date(t).getDate(), so, tuongLai: t > homNay.getTime(), homNay: khoa === ngayKhoa(bayGio) };
		});
	});
	const mucLich = (so: number) => (so === 0 ? 0 : so < 5 ? 1 : so < 15 ? 2 : 3);

	const hop = $derived.by(() => {
		const dem = Array.from({ length: HOP_CAO_NHAT + 1 }, () => 0);
		for (const b of Object.values(tienDo.tu)) dem[b.hop]++;
		return dem;
	});
	const hopMax = $derived(Math.max(1, ...hop.slice(1)));

	const chuDe = $derived(
		TU_VUNG.chu_de.map((c) => {
			const tu = TU_VUNG.tu.filter((t) => t.chu_de === c.ma);
			const thuoc = tu.filter((t) => (tienDo.tu[t.i]?.hop ?? 0) >= HOP_THUOC).length;
			const tap = tu.filter((t) => tienDo.tu[t.i]).length;
			return { ...c, tong: tu.length, thuoc, tap };
		})
	);

	const loiMeo = $derived.by(() => {
		if (!tienDo.soDaTap) return tt('Chưa có gì ở đây cả… Học từ đầu tiên với Mèo nhé! Mèo sẽ ghi lại và nhắc bạn ôn đúng lúc.', 'Nothing here yet… Learn your first word with Mèo! Mèo will keep track and remind you to review on time.');
		if (canOn.length) return tt(`Hôm nay có ${canOn.length} từ đến hạn ôn. Ôn đúng lúc là nhớ lâu nhất đó!`, `${canOn.length} words are due for review today. Reviewing on time helps you remember longest!`);
		if (tienDo.chuoiNgay >= 3) return tt(`Chuỗi ${tienDo.chuoiNgay} ngày liền! Mèo tự hào về bạn ghê.`, `${tienDo.chuoiNgay} days in a row! Mèo is so proud of you.`);
		return tt('Không có từ nào đến hạn. Học thêm từ mới hoặc chơi đố vui nha!', 'Nothing due right now. Learn a new word or play a quiz!');
	});

	function xoa() {
		if (confirm(tt('Xoá toàn bộ tiến độ học trên máy này? Không lấy lại được đâu nhé.', 'Delete all learning progress on this device? This cannot be undone.'))) tienDo.xoaHet();
	}
</script>

<svelte:head><title>{tt('Tiến độ', 'Progress')} · VSLink</title></svelte:head>

<div class="khung-trang">
	<header class="dau-trang">
		<div>
			<p class="nhan-nho">{tt('Tiến độ', 'Progress')}</p>
			<h1>{tt('Hành trình của bạn', 'Your journey')}</h1>
		</div>
		<div class="loi-meo">
			<BongMeo tamTrang={canOn.length ? 'co-vu' : tienDo.soDaTap ? 'vui' : 'cho'} kichThuoc={82} cau={loiMeo} />
		</div>
	</header>

	<div class="so-lieu">
		<div class="the o-so lua">
			<Flame size={26} />
			<b data-testid="chuoi-ngay">{tienDo.chuoiNgay}</b>
			<span>{tt('ngày liên tiếp', 'day streak')}</span>
		</div>
		<div class="the o-so vang">
			<Star size={26} />
			<b>{tienDo.soDaThuoc}<small>/400</small></b>
			<span>{tt('từ đã thuộc', 'words learned')}</span>
		</div>
		<div class="the o-so xanh">
			<BookOpen size={26} />
			<b>{tienDo.soDaTap}</b>
			<span>{tt('từ đã tập', 'words practised')}</span>
		</div>
		<div class="the o-so la">
			<Target size={26} />
			<b>{tienDo.tongLuot ? phanTram(tienDo.tiLeDung) : '–'}</b>
			<span>{tt('ký đúng', 'correct')} · {tienDo.tongLuot} {tt('lượt', 'tries')}</span>
		</div>
	</div>

	<div class="luoi">
		<section class="the">
			<h2>{tt('Cần ôn hôm nay', 'Due for review today')}</h2>
			{#if canOn.length}
				<div class="chip-ds">
					{#each canOn.slice(0, 40) as i (i)}
						<a class="chip" href="{base}/hoc/?tu={i}"><Clock size={14} /> <span lang="vi">{TU_VUNG.tu[i].tu}</span>{#if laEn()}<small>{nghiaTu(i)}</small>{/if}</a>
					{/each}
					{#if canOn.length > 40}<span class="chip">+{canOn.length - 40} {tt('từ', 'more')}</span>{/if}
				</div>
				<a class="nut on-ngay" href="{base}/hoc/?tu={canOn[0]}">{tt('Ôn ngay', 'Review now')}</a>
			{:else}
				<p class="phu-de">{tt('Không có từ nào đến hạn.', 'Nothing due right now.')} {#if sapToi}{tt(`Có ${sapToi} từ sẽ đến hạn trong 7 ngày tới.`, `${sapToi} words will be due in the next 7 days.`)}{/if}</p>
				<a class="nut phu" href="{base}/hoc/">{tt('Học từ mới', 'Learn new words')}</a>
			{/if}
		</section>

		<section class="the">
			<h2>{tt('4 tuần gần đây', 'Last 4 weeks')}</h2>
			<div class="lich" role="img" aria-label={tt('Số lượt học mỗi ngày trong 4 tuần gần đây', 'Practice tries per day over the last 4 weeks')}>
				{#each THU as t (t)}<span class="thu">{t}</span>{/each}
				{#each lich as o (o.khoa)}
					<span
						class="o-ngay muc-{mucLich(o.so)}"
						class:tuong-lai={o.tuongLai}
						class:hom-nay={o.homNay}
						title={`${o.khoa}: ${o.so} ${tt('lượt', 'tries')}`}
					>{o.ngay}</span>
				{/each}
			</div>
			<p class="chu-thich">
				<span class="o-ngay muc-0"></span> {tt('không học', 'none')}
				<span class="o-ngay muc-1"></span> {tt('ít', 'a little')}
				<span class="o-ngay muc-3"></span> {tt('chăm chỉ', 'a lot')}
			</p>
		</section>

		<section class="the">
			<h2>{tt('Hộp ôn tập', 'Review boxes')}</h2>
			<p class="phu-de">
				{tt(`Ký đúng thì từ lên hộp cao hơn và được hẹn ôn thưa dần; ký sai thì về hộp 1 để ôn lại ngày mai. Từ hộp ${HOP_THUOC} trở lên được coi là đã thuộc.`, `Sign a word correctly and it moves up a box, with reviews spaced further apart; get it wrong and it goes back to box 1 for tomorrow. Words in box ${HOP_THUOC} or higher count as learned.`)}
			</p>
			<div class="hop">
				{#each hop.slice(1) as so, j (j)}
					<div class="cot-hop">
						<span class="so">{so}</span>
						<span class="cot" style:height="{(so / hopMax) * 100}%" class:thuoc={j + 1 >= HOP_THUOC}></span>
						<span class="ten">{tt('Hộp', 'Box')} {j + 1}</span>
						<small>{KHOANG_ON[j + 1]} {tt('ngày', KHOANG_ON[j + 1] === 1 ? 'day' : 'days')}</small>
					</div>
				{/each}
			</div>
			<p class="nguon">
				{#if laEn()}The Leitner box method (S. Leitner, <i>So lernt man lernen</i>, 1972) builds on the spacing effect
				(Cepeda et al., <i>Psychological Bulletin</i>, 2006).{:else}Phương pháp hộp Leitner (S. Leitner, <i>So lernt man lernen</i>, 1972) dựa trên hiệu ứng ôn giãn cách
				(Cepeda và cộng sự, <i>Psychological Bulletin</i>, 2006).{/if}
			</p>
		</section>

		<section class="the">
			<h2>{tt('Theo chủ đề', 'By topic')}</h2>
			<ul class="chu-de">
				{#each chuDe as c (c.ma)}
					<li>
						<span class="ten">{tenChuDe(c.ma, c.ten)}</span>
						<span class="thanh" aria-hidden="true">
							<i class="tap" style:width="{(c.tap / c.tong) * 100}%"></i>
							<i class="thuoc" style:width="{(c.thuoc / c.tong) * 100}%"></i>
						</span>
						<span class="so">{c.thuoc}/{c.tong}</span>
					</li>
				{/each}
			</ul>
			<p class="chu-thich">
				<span class="mau thuoc"></span> {tt('đã thuộc', 'learned')} <span class="mau tap"></span> {tt('đã tập', 'practised')}
			</p>
		</section>
	</div>

	<section class="rieng-tu">
		<p>
			{tt('Tiến độ chỉ lưu trên trình duyệt của máy này (không cần tài khoản, không gửi đi đâu). Xoá dữ liệu trình duyệt là mất tiến độ.', 'Progress is stored only in this browser (no account, nothing sent anywhere). Clearing browser data will erase it.')}
		</p>
		<button class="nut vien nho" onclick={xoa} disabled={!tienDo.soDaTap && !Object.keys(tienDo.ngay).length}>
			<Trash size={16} /> {tt('Xoá tiến độ', 'Delete progress')}
		</button>
	</section>
</div>

<style>
	.chip small {
		margin-left: 4px;
		font-weight: 700;
		color: var(--chu-phu);
	}
	.dau-trang {
		display: grid;
		grid-template-columns: auto minmax(0, 520px);
		justify-content: space-between;
		align-items: end;
		gap: 18px;
		margin-bottom: 18px;
	}
	@media (max-width: 820px) {
		.dau-trang {
			grid-template-columns: 1fr;
		}
	}
	.so-lieu {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 14px;
		margin-bottom: 18px;
	}
	@media (max-width: 820px) {
		.so-lieu {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	.o-so {
		display: grid;
		gap: 2px;
		padding: 16px 18px;
	}
	.o-so b {
		font-size: 2rem;
		font-weight: 900;
		line-height: 1.1;
		color: var(--chu);
	}
	.o-so b small {
		font-size: 1rem;
		color: var(--chu-phu);
	}
	.o-so span {
		color: var(--chu-phu);
		font-weight: 750;
		font-size: 0.9rem;
	}
	.o-so.lua :global(svg) {
		color: #f76b15;
	}
	.o-so.vang :global(svg) {
		color: var(--vang-chu);
	}
	.o-so.xanh :global(svg) {
		color: var(--xanh);
	}
	.o-so.la :global(svg) {
		color: var(--xanh-la-chu);
	}
	.luoi {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 18px;
		align-items: start;
	}
	@media (max-width: 900px) {
		.luoi {
			grid-template-columns: 1fr;
		}
	}
	h2 {
		font-size: 1.2rem;
	}
	.chip-ds {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.chip-ds a {
		text-decoration: none;
		color: var(--vang-chu);
		border-color: color-mix(in srgb, var(--vang) 45%, transparent);
		background: var(--vang-nhat);
	}
	.on-ngay {
		margin-top: 14px;
	}
	.lich {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 6px;
		max-width: 420px;
	}
	.thu {
		text-align: center;
		font-size: 0.75rem;
		font-weight: 800;
		color: var(--chu-phu);
	}
	.o-ngay {
		display: grid;
		place-items: center;
		aspect-ratio: 1;
		border-radius: 9px;
		font-size: 0.78rem;
		font-weight: 800;
		color: var(--chu-phu);
		background: var(--nen-2);
	}
	.o-ngay.muc-1 {
		background: color-mix(in srgb, var(--xanh) 25%, var(--the));
		color: var(--xanh-dam);
	}
	.o-ngay.muc-2 {
		background: color-mix(in srgb, var(--xanh) 55%, var(--the));
		color: #fff;
	}
	.o-ngay.muc-3 {
		background: var(--nut);
		color: #fff;
	}
	.o-ngay.tuong-lai {
		opacity: 0.35;
	}
	.o-ngay.hom-nay {
		box-shadow: 0 0 0 2px var(--vang);
	}
	.chu-thich {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 6px;
		margin: 12px 0 0;
		font-size: 0.8rem;
		color: var(--chu-phu);
		font-weight: 700;
	}
	.chu-thich .o-ngay {
		width: 14px;
		height: 14px;
		border-radius: 4px;
		margin-left: 6px;
	}
	.hop {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 10px;
		align-items: end;
		height: 170px;
	}
	.cot-hop {
		display: grid;
		grid-template-rows: auto 1fr auto auto;
		justify-items: center;
		height: 100%;
		font-weight: 800;
	}
	.cot-hop .cot {
		align-self: end;
		width: 70%;
		min-height: 4px;
		border-radius: 10px 10px 4px 4px;
		background: color-mix(in srgb, var(--xanh) 45%, var(--the));
		transition: height 0.4s ease;
	}
	.cot-hop .cot.thuoc {
		background: var(--xanh-la);
	}
	.cot-hop .so {
		font-size: 0.9rem;
	}
	.cot-hop .ten {
		font-size: 0.8rem;
		margin-top: 4px;
	}
	.cot-hop small {
		font-size: 0.72rem;
		color: var(--chu-phu);
	}
	.nguon {
		margin: 12px 0 0;
		font-size: 0.78rem;
		color: var(--chu-phu);
	}
	.chu-de {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.chu-de li {
		display: grid;
		grid-template-columns: minmax(0, 10em) 1fr 3.4em;
		align-items: center;
		gap: 10px;
		font-weight: 750;
		font-size: 0.92rem;
	}
	.chu-de .ten {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.chu-de .thanh {
		position: relative;
		height: 10px;
		border-radius: 999px;
		background: var(--nen-2);
		overflow: hidden;
	}
	.chu-de .thanh i {
		position: absolute;
		left: 0;
		top: 0;
		bottom: 0;
		border-radius: inherit;
	}
	.chu-de .thanh i.tap,
	.mau.tap {
		background: color-mix(in srgb, var(--xanh) 35%, var(--the));
	}
	.chu-de .thanh i.thuoc,
	.mau.thuoc {
		background: var(--xanh-la);
	}
	.chu-de .so {
		text-align: right;
		color: var(--chu-phu);
		font-variant-numeric: tabular-nums;
	}
	.mau {
		display: inline-block;
		width: 14px;
		height: 10px;
		border-radius: 999px;
	}
	.rieng-tu {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		margin-top: 22px;
		color: var(--chu-phu);
		font-size: 0.9rem;
	}
	.rieng-tu p {
		margin: 0;
		max-width: 70ch;
	}
</style>
