<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import Meo from '$lib/meo/Meo.svelte';
	import { tienDo } from '$lib/kho/tien-do.svelte';
	import Languages from '@lucide/svelte/icons/languages';
	import GraduationCap from '@lucide/svelte/icons/graduation-cap';
	import Gamepad2 from '@lucide/svelte/icons/gamepad-2';
	import Trophy from '@lucide/svelte/icons/trophy';
	import Camera from '@lucide/svelte/icons/camera';
	import Hand from '@lucide/svelte/icons/hand';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
	import MessagesSquare from '@lucide/svelte/icons/messages-square';
	import Users from '@lucide/svelte/icons/users';
	import MessageCircleHeart from '@lucide/svelte/icons/message-circle-heart';
	import Lightbulb from '@lucide/svelte/icons/lightbulb';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import Flame from '@lucide/svelte/icons/flame';
	import Clock from '@lucide/svelte/icons/clock';
	import { t as tt, laEn } from '$lib/ngon-ngu.svelte';

	onMount(() => tienDo.nap());
	const canOn = $derived(tienDo.daNap ? tienDo.canOn().length : 0);

	// Tu goi y cho lan dau: mo hinh nhan rat chac (p = 0,97) va co video mau da duyet.
	const TU_DAU_TIEN = 4; // Buổi sáng

	const TINH_NANG = $derived([
		{
			href: '/hoc/',
			icon: GraduationCap,
			ten: tt('Học 400 từ', 'Learn 400 signs'),
			mo_ta: tt('Xem video mẫu rồi ký lại. Mèo chấm từng lần và chỉ ra bàn tay hay đoạn nào cần sửa.', 'Watch a reference video, then sign it back. Mèo scores every try and points out which hand or which part to fix.'),
			mau: 'la'
		},
		{
			href: '/dich/',
			icon: Languages,
			ten: tt('Dịch từng từ', 'Translate single signs'),
			mo_ta: tt('Ký một từ trước camera, Mèo cho biết đó là từ gì. Có thể tải video lên thay cho camera.', 'Sign a word to the camera and Mèo tells you what it is. You can upload a video instead.'),
			mau: 'xanh'
		},
		{
			href: '/dich/?che=cau',
			icon: MessagesSquare,
			ten: tt('Ghép thành câu', 'Build a sentence'),
			mo_ta: tt('Ký lần lượt từng từ, Mèo sắp xếp lại thành một câu tiếng Việt hoàn chỉnh.', 'Sign word by word and Mèo arranges them into a complete Vietnamese sentence.'),
			mau: 'tim'
		},
		{
			href: '/do-vui/',
			icon: Gamepad2,
			ten: tt('Đố vui', 'Quiz'),
			mo_ta: tt('Xem ký hiệu rồi đoán nghĩa, hoặc thấy chữ rồi tự ký. Vài phút mỗi ngày là nhớ lâu.', 'Watch a sign and guess its meaning, or see a word and sign it. A few minutes a day helps you remember.'),
			mau: 'vang'
		},
		{
			href: '/tien-do/',
			icon: Trophy,
			ten: tt('Tiến độ', 'Progress'),
			mo_ta: tt('Theo dõi chuỗi ngày học và số từ đã thuộc. Mèo nhắc ôn đúng lúc bạn sắp quên.', 'Track your daily streak and the words you know. Mèo reminds you to review just before you forget.'),
			mau: 'hong'
		}
	]);
</script>

<svelte:head>
	<title>{tt('VSLink - Học Ngôn ngữ Ký hiệu Việt Nam cùng Mèo', 'VSLink - Learn Vietnamese Sign Language with Mèo')}</title>
</svelte:head>

<div class="khung-trang">
	<section class="hero">
		<div class="hero-chu">
			<p class="nhan-nho">{tt('Ngôn ngữ Ký hiệu Việt Nam', 'Vietnamese Sign Language')}</p>
			<h1>{tt('Tự học ký hiệu,', 'Learn signs on your own,')}<br /><span class="to-dam">{tt('Mèo chỉ chỗ cần sửa!', 'Mèo shows you what to fix!')}</span></h1>
			<p class="mo-ta">
				{#if laEn()}
					Learn <b>400 common signs</b> of Vietnamese Sign Language: watch a reference video, sign it back to your camera,
					and Mèo the dog tells you which hand or which part of the movement does not match yet. There is also a word-by-word translation mode.
				{:else}
					Học <b>400 từ</b> Ngôn ngữ Ký hiệu Việt Nam thông dụng: xem video mẫu, ký lại trước camera, và bạn chó Mèo
					cho biết bàn tay hay đoạn động tác nào chưa giống mẫu. Có thêm chế độ dịch từng từ.
				{/if}
			</p>
			<div class="nut-ds">
				<a class="nut lon" href="{base}/hoc/?tu={TU_DAU_TIEN}"><GraduationCap size={20} /> {tt('Học cùng Mèo', 'Learn with Mèo')}</a>
				<a class="nut phu lon" href="{base}/dich/"><Camera size={20} /> {tt('Thử dịch', 'Try translating')}</a>
			</div>
			<p class="goi-y-dau">
				{#if laEn()}
					First time? Press <b>Learn with Mèo</b> to practise <b lang="vi">“Buổi sáng”</b> (morning), or
					<a href="{base}/hoc/">pick another word from the library</a>.
				{:else}
					Lần đầu? Bấm <b>Học cùng Mèo</b> để tập từ <b>“Buổi sáng”</b>, hoặc
					<a href="{base}/hoc/">chọn từ khác trong thư viện</a>.
				{/if}
			</p>
			<p class="rieng-tu"><ShieldCheck size={18} /> {tt('Hình ảnh camera được xử lý ngay trên máy bạn, không gửi đi đâu.', 'Camera images are processed on your device and never sent anywhere.')}</p>
			{#if tienDo.soDaTap}
				<div class="quay-lai">
					<span><Flame size={16} /> {tt(`Chuỗi ${tienDo.chuoiNgay} ngày`, `${tienDo.chuoiNgay}-day streak`)}</span>
					{#if canOn}
						<a href="{base}/tien-do/"><Clock size={16} /> {tt(`${canOn} từ cần ôn hôm nay`, `${canOn} words to review today`)}</a>
					{:else}
						<span>{tt(`Đã thuộc ${tienDo.soDaThuoc} từ`, `${tienDo.soDaThuoc} words learned`)}</span>
					{/if}
				</div>
			{/if}
		</div>

		<div class="hero-meo" aria-hidden="false">
			<div class="nen-tron"></div>
			<span class="the-noi t1" lang="vi" title={laEn() ? 'Thank you' : undefined}>Cảm ơn</span>
			<span class="the-noi t2" lang="vi" title={laEn() ? 'Sorry' : undefined}>Xin lỗi</span>
			<span class="the-noi t3" lang="vi" title={laEn() ? 'Love' : undefined}>Yêu thương</span>
			<div class="meo-lon"><Meo tamTrang="vui" kichThuoc={200} /></div>
			<p class="bong-hero">
				{#if laEn()}
					Woof! I’m <b>Mèo</b>. Yes, a real dog, even though “Mèo” means “cat” in Vietnamese. I can sign both <span lang="vi">“Con chó”</span> (dog) and <span lang="vi">“Con mèo”</span> (cat)!
				{:else}
					Gâu! Mình là <b>Mèo</b>, chó thật đó, chỉ tên Mèo thôi. Mình ký được cả “Con chó” lẫn “Con mèo” nha!
				{/if}
			</p>
		</div>
	</section>

	<section class="buoc-lam">
		<h2>{tt('Bắt đầu trong 3 bước', 'Get started in 3 steps')}</h2>
		<ol>
			<li class="the">
				<span class="so">1</span>
				<GraduationCap size={26} />
				<h3>{tt('Xem video mẫu', 'Watch the reference')}</h3>
				<p>{tt('Chọn một từ, xem người ký mẫu. Có thể xem chậm 0,5× hoặc bật soi gương cho dễ bắt chước.', 'Pick a word and watch a signer. Slow it to 0.5× or mirror it to copy more easily.')}</p>
			</li>
			<li class="the">
				<span class="so">2</span>
				<Hand size={26} />
				<h3>{tt('Bật camera và ký lại', 'Turn on the camera and sign')}</h3>
				<p>{tt('Ngồi để camera thấy từ đầu đến bụng. Không cần bấm nút: Mèo tự biết lúc bạn bắt đầu và hạ tay.', 'Sit so the camera sees you from head to waist. No buttons: Mèo knows when you start and when you lower your hands.')}</p>
			</li>
			<li class="the">
				<span class="so">3</span>
				<Sparkles size={26} />
				<h3>{tt('Mèo nhận xét', 'Mèo gives feedback')}</h3>
				<p>{tt('Mèo chấm Đúng, Gần đúng hoặc Chưa đúng, và chỉ ra bàn tay hay đoạn nào cần sửa để bạn ký lại.', 'Mèo rates each try Correct, Almost or Not yet, and points out which hand or part to fix before you try again.')}</p>
			</li>
		</ol>
	</section>

	<h2 class="tieu-de-muc">{tt('Bạn có thể làm gì với VSLink?', 'What can you do with VSLink?')}</h2>
	<section class="tinh-nang">
		{#each TINH_NANG as t (t.href)}
			<a class="the o-tinh-nang" href="{base}{t.href}" data-mau={t.mau}>
				<span class="bieu-tuong"><t.icon size={26} /></span>
				<h3>{t.ten}</h3>
				<p>{t.mo_ta}</p>
				<span class="di">{tt('Mở', 'Open')} <ArrowRight size={16} /></span>
			</a>
		{/each}
	</section>

	<section class="hai-cot">
		<div class="the meo-nhin-ro">
			<h2><Lightbulb size={22} /> {tt('Để Mèo nhìn rõ', 'Help Mèo see clearly')}</h2>
			<ul>
				{#if laEn()}
				<li><b>Light in front of you.</b> Avoid sitting with your back to a window.</li>
				<li><b>Head to waist in frame.</b> Keep both elbows inside the picture.</li>
				<li><b>Start and end with your hands down.</b> That is how Mèo knows a word is finished.</li>
				<li><b>Sign clearly and not too fast</b>, as if showing a beginner.</li>
				{:else}
				<li><b>Ánh sáng phía trước mặt.</b> Tránh ngồi quay lưng ra cửa sổ.</li>
				<li><b>Thấy từ đầu đến bụng.</b> Cả hai khuỷu tay nằm trong khung hình.</li>
				<li><b>Bắt đầu và kết thúc với tay hạ xuống.</b> Mèo dựa vào đó để biết bạn ký xong một từ.</li>
				<li><b>Ký rõ và không quá nhanh</b>, như đang ký cho người mới học xem.</li>
				{/if}
			</ul>
		</div>
		<div class="ve-nhom">
			<a class="the o-lien-ket" href="{base}/gioi-thieu/">
				<span class="bieu-tuong" data-mau="xanh"><Users size={24} /></span>
				<span>
					<b>{tt('Về dự án VSLink', 'About VSLink')}</b>
					<small>{tt('Nhóm thực hiện, cách VSLink hoạt động và độ chính xác.', 'The team, how VSLink works, and how accurate it is.')}</small>
				</span>
				<ArrowRight size={18} />
			</a>
			<a class="the o-lien-ket" href="{base}/gop-y/">
				<span class="bieu-tuong" data-mau="hong"><MessageCircleHeart size={24} /></span>
				<span>
					<b>{tt('Góp ý cho nhóm', 'Send feedback')}</b>
					<small>{tt('Mèo đoán sai, gặp lỗi hay có ý tưởng mới? Nhóm luôn muốn nghe.', 'Wrong guess, a bug, or a new idea? The team would love to hear it.')}</small>
				</span>
				<ArrowRight size={18} />
			</a>
		</div>
	</section>
</div>

<style>
	.hero {
		display: grid;
		grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
		gap: 28px;
		align-items: center;
		padding: 18px 0 34px;
	}
	@media (max-width: 860px) {
		.hero {
			grid-template-columns: 1fr;
			padding-top: 0;
		}
	}
	h1 {
		font-size: clamp(2.2rem, 5.4vw, 3.6rem);
		margin-bottom: 14px;
	}
	.to-dam {
		color: var(--xanh);
		background: linear-gradient(transparent 62%, color-mix(in srgb, var(--vang) 35%, transparent) 62%);
		padding: 0 4px;
		border-radius: 4px;
	}
	.mo-ta {
		font-size: 1.12rem;
		color: var(--chu-phu);
		max-width: 52ch;
	}
	.nut-ds {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		margin-top: 8px;
	}
	.nut.lon {
		min-height: 52px;
		padding: 12px 24px;
		font-size: 1.05rem;
	}
	.quay-lai {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 18px;
	}
	.quay-lai > * {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 6px 12px;
		border-radius: 999px;
		background: var(--the);
		border: 1px solid var(--vien);
		font-weight: 750;
		font-size: 0.9rem;
		color: var(--chu-phu);
		text-decoration: none;
	}
	.quay-lai a {
		color: var(--vang-chu);
		border-color: color-mix(in srgb, var(--vang) 45%, transparent);
		background: var(--vang-nhat);
	}
	.hero-meo {
		position: relative;
		display: grid;
		justify-items: center;
		min-height: 360px;
		align-content: center;
	}
	.nen-tron {
		position: absolute;
		width: min(340px, 80vw);
		aspect-ratio: 1;
		border-radius: 50%;
		background: radial-gradient(circle at 35% 30%, var(--xanh-nhat-2), var(--xanh-nhat) 60%, transparent 72%);
		top: 50%;
		left: 50%;
		transform: translate(-50%, -58%);
	}
	.meo-lon {
		position: relative;
		animation: bong-benh 4s ease-in-out infinite;
	}
	@keyframes bong-benh {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-8px);
		}
	}
	.bong-hero {
		position: relative;
		margin: 14px 0 0;
		max-width: 340px;
		padding: 12px 16px;
		border-radius: 20px;
		background: var(--the);
		border: 1.5px solid var(--vien);
		box-shadow: var(--bong);
		font-weight: 650;
		text-align: center;
	}
	.bong-hero::before {
		content: '';
		position: absolute;
		top: -9px;
		left: 50%;
		width: 16px;
		height: 16px;
		background: inherit;
		border-left: inherit;
		border-top: inherit;
		transform: translateX(-50%) rotate(45deg);
		border-radius: 4px 0 0 0;
	}
	.the-noi {
		position: absolute;
		z-index: 1;
		padding: 7px 14px;
		border-radius: 999px;
		background: var(--the);
		border: 1.5px solid var(--vien);
		box-shadow: var(--bong-nhe);
		font-weight: 850;
		font-size: 0.92rem;
		animation: bong-benh 5s ease-in-out infinite;
	}
	.t1 {
		top: 8%;
		left: 6%;
		color: var(--xanh);
	}
	.t2 {
		top: 22%;
		right: 2%;
		color: var(--hong);
		animation-delay: -1.5s;
	}
	.t3 {
		top: 48%;
		left: 0;
		color: var(--xanh-la-chu);
		animation-delay: -3s;
	}
	@media (max-width: 520px) {
		.the-noi {
			display: none;
		}
	}
	.buoc-lam {
		margin-bottom: 40px;
	}
	.buoc-lam ol {
		list-style: none;
		margin: 16px 0 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 16px;
	}
	@media (max-width: 760px) {
		.buoc-lam ol {
			grid-template-columns: 1fr;
		}
	}
	.buoc-lam li {
		position: relative;
		color: var(--xanh);
	}
	.buoc-lam li h3 {
		margin-top: 10px;
		color: var(--chu);
	}
	.buoc-lam li p {
		margin: 0;
		color: var(--chu-phu);
	}
	.buoc-lam .so {
		position: absolute;
		top: 16px;
		right: 18px;
		font-size: 2.6rem;
		font-weight: 900;
		line-height: 1;
		color: var(--xanh-nhat-2);
	}
	.tinh-nang {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 16px;
		margin-bottom: 40px;
	}
	@media (max-width: 980px) {
		.tinh-nang {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 560px) {
		.tinh-nang {
			grid-template-columns: 1fr;
		}
	}
	.o-tinh-nang {
		display: grid;
		gap: 6px;
		align-content: start;
		color: var(--chu);
		text-decoration: none;
		transition:
			transform 0.15s ease,
			border-color 0.15s ease;
	}
	.o-tinh-nang:hover {
		transform: translateY(-3px);
		border-color: var(--xanh);
	}
	.o-tinh-nang h3 {
		margin: 6px 0 0;
	}
	.o-tinh-nang p {
		margin: 0;
		color: var(--chu-phu);
		font-size: 0.95rem;
	}
	.bieu-tuong {
		display: grid;
		place-items: center;
		width: 52px;
		height: 52px;
		border-radius: 16px;
	}
	[data-mau='xanh'] .bieu-tuong {
		background: var(--xanh-nhat);
		color: var(--xanh);
	}
	[data-mau='la'] .bieu-tuong {
		background: var(--xanh-la-nhat);
		color: var(--xanh-la-chu);
	}
	[data-mau='vang'] .bieu-tuong {
		background: var(--vang-nhat);
		color: var(--vang-chu);
	}
	[data-mau='hong'] .bieu-tuong {
		background: color-mix(in srgb, var(--hong) 16%, var(--the));
		color: var(--hong);
	}
	.di {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		margin-top: 6px;
		color: var(--xanh-chu);
		font-weight: 850;
	}
	.hai-cot {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
	}
	@media (max-width: 860px) {
		.hai-cot {
			grid-template-columns: 1fr;
		}
	}
	.hai-cot h2 {
		display: flex;
		align-items: center;
		gap: 8px;
		font-size: 1.3rem;
	}
	.meo-nhin-ro h2 :global(svg) {
		color: var(--xanh);
	}
	.meo-nhin-ro ul {
		margin: 0;
		padding-left: 1.2em;
		display: grid;
		gap: 8px;
		color: var(--chu-phu);
	}
	.meo-nhin-ro b {
		color: var(--chu);
	}
	.goi-y-dau {
		margin: 12px 0 0;
		color: var(--chu-phu);
		font-size: 0.95rem;
	}
	.goi-y-dau a {
		color: var(--xanh-chu);
		font-weight: 750;
	}
	.rieng-tu {
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 16px 0 0;
		color: var(--chu-phu);
		font-weight: 700;
		font-size: 0.95rem;
	}
	.rieng-tu :global(svg) {
		flex: none;
		color: var(--xanh-la-chu);
	}
	.tieu-de-muc {
		margin-bottom: 16px;
	}
	.ve-nhom {
		display: grid;
		gap: 16px;
		align-content: start;
	}
	.o-lien-ket {
		display: flex;
		align-items: center;
		gap: 14px;
		color: var(--chu);
		text-decoration: none;
		transition: border-color 0.15s ease;
	}
	.o-lien-ket:hover {
		border-color: var(--xanh);
	}
	.o-lien-ket > span:nth-child(2) {
		display: grid;
		gap: 2px;
		flex: 1;
	}
	.o-lien-ket small {
		color: var(--chu-phu);
		font-size: 0.92rem;
	}
	.o-lien-ket > :global(svg) {
		color: var(--xanh-chu);
		flex: none;
	}
	.o-lien-ket .bieu-tuong {
		flex: none;
	}
	[data-mau='tim'] .bieu-tuong {
		background: color-mix(in srgb, #8b6be0 16%, var(--the));
		color: #8b6be0;
	}
	.bieu-tuong[data-mau='xanh'] {
		background: var(--xanh-nhat);
		color: var(--xanh);
	}
	.bieu-tuong[data-mau='hong'] {
		background: color-mix(in srgb, var(--hong) 16%, var(--the));
		color: var(--hong);
	}
</style>
