<!--
	Gop y va ho tro: nguoi dung gui gop y cho nhom (qua Worker -> Google Sheet), xem cach xu ly
	su co thuong gap, va tu kiem tra camera. Ngu canh (tu Meo vua doan, cau vua ghep) do trang
	Dich mang sang qua moGopY(), khong nam tren URL.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import BongMeo from '$lib/meo/BongMeo.svelte';
	import { napCauHinh } from '$lib/meo/hoi-meo';
	import { napHolistic } from '$lib/loi/nhan-dang';
	import { gopY, guiGopY, THE_LOAI, type TheLoai } from '$lib/gop-y/gop-y.svelte';
	import Send from '@lucide/svelte/icons/send';
	import Camera from '@lucide/svelte/icons/camera';
	import LifeBuoy from '@lucide/svelte/icons/life-buoy';
	import MessageCircleHeart from '@lucide/svelte/icons/message-circle-heart';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import X from '@lucide/svelte/icons/x';
	import { t as tt, laEn } from '$lib/ngon-ngu.svelte';

	const LOAI_EN: Record<TheLoai, string> = {
		'doan-sai': 'Wrong word guess',
		'cau-sai': 'Wrong sentence',
		'loi-web': 'Website bug',
		'de-xuat': 'Feature idea',
		khac: 'Other'
	};

	const nguCanh = $state(gopY.nguCanh);
	gopY.nguCanh = null; // dung mot lan

	let theLoai = $state<TheLoai>(nguCanh?.theLoai ?? 'de-xuat');
	let noiDung = $state('');
	let dungRa = $state('');
	let lienHe = $state('');
	let nguoiDiec = $state(false);
	let web = $state(''); // o bay chong spam, an voi nguoi dung
	let giuNguCanh = $state(true);
	let dangGui = $state(false);
	let ketQua = $state<'ok' | 'chua-cai-dat' | 'qua-nhieu' | 'loi' | null>(null);
	let api = $state<string | undefined>(undefined);

	const canDungRa = $derived(theLoai === 'doan-sai' || theLoai === 'cau-sai');
	const hopLe = $derived(noiDung.trim().length >= 3);

	async function gui(e: SubmitEvent) {
		e.preventDefault();
		if (!hopLe || dangGui) return;
		dangGui = true;
		const kq = await guiGopY(
			{ theLoai, noiDung, dungRa: canDungRa ? dungRa : '', lienHe, nguoiDiec, web },
			giuNguCanh ? nguCanh : null,
			{ api, trinhDuyet: navigator.userAgent }
		);
		ketQua = kq.ok ? 'ok' : kq.lyDo;
		dangGui = false;
	}

	function guiTiep() {
		ketQua = null;
		noiDung = '';
		dungRa = '';
	}

	// ---- tu kiem tra camera (phan danh cho nguoi dung cua trang kiem tra he thong cu) ----
	let camera = $state<{ dang: boolean; ok: boolean | null; chu: string }>({ dang: false, ok: null, chu: '' });
	async function kiemCamera() {
		camera = { dang: true, ok: null, chu: tt('Mèo đang mở camera…', 'Mèo is opening the camera…') };
		let stream: MediaStream | null = null;
		try {
			stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } } });
			const s = stream.getVideoTracks()[0].getSettings();
			camera.chu = tt('Camera đã bật. Mèo đang tải bộ nhận dáng người (lần đầu hơi lâu)…', 'Camera is on. Mèo is loading the pose detector (slower the first time)…');
			await napHolistic();
			camera = {
				dang: false,
				ok: true,
				chu: tt(`Mọi thứ đều ổn: camera ${s.width}×${s.height}${s.frameRate ? `, ${Math.round(s.frameRate)} hình/giây` : ''}. Bạn có thể dùng VSLink rồi!`, `All good: camera ${s.width}×${s.height}${s.frameRate ? `, ${Math.round(s.frameRate)} fps` : ''}. You are ready to use VSLink!`)
			};
		} catch (e) {
			const ten = (e as Error)?.name;
			camera = {
				dang: false,
				ok: false,
				chu:
					ten === 'NotAllowedError'
						? tt('Trình duyệt đang chặn camera. Bấm vào biểu tượng ổ khoá cạnh địa chỉ web, cho phép Camera rồi thử lại.', 'The browser is blocking the camera. Click the lock icon next to the address bar, allow Camera, then try again.')
						: ten === 'NotFoundError'
							? tt('Mèo không tìm thấy camera nào trên máy. Kiểm tra camera đã cắm hoặc đã bật chưa.', 'Mèo cannot find a camera. Check that one is plugged in and turned on.')
							: ten === 'NotReadableError'
								? tt('Camera đang được ứng dụng khác dùng (Zoom, Meet…). Tắt ứng dụng đó rồi thử lại.', 'The camera is in use by another app (Zoom, Meet…). Close that app and try again.')
								: tt('Camera chạy được nhưng Mèo chưa tải được bộ nhận dáng người. Kiểm tra mạng rồi thử lại.', 'The camera works but Mèo could not load the pose detector. Check your network and try again.')
			};
		} finally {
			stream?.getTracks().forEach((t) => t.stop());
		}
	}

	onMount(async () => {
		api = (await napCauHinh()).meo_api || undefined;
	});
</script>

<svelte:head><title>{tt('Góp ý và hỗ trợ', 'Feedback and help')} · VSLink</title></svelte:head>

<div class="khung-trang trang">
	<header>
		<p class="nhan-nho">{tt('Góp ý và hỗ trợ', 'Feedback and help')}</p>
		<h1>{tt('Nhóm VSLink luôn muốn nghe bạn', 'The VSLink team wants to hear from you')}</h1>
		<p class="mo-ta">
			{tt('Mèo đoán sai, web gặp lỗi hay bạn có ý tưởng mới? Gửi cho nhóm ở đây. Nếu muốn nhóm trả lời, hãy để lại email hoặc Zalo.', 'Wrong guess, a bug, or a new idea? Send it to the team here. Leave an email if you would like a reply.')}
		</p>
	</header>

	<section class="the" aria-labelledby="gui">
		<h2 id="gui"><MessageCircleHeart size={22} /> {tt('Gửi góp ý', 'Send feedback')}</h2>

		{#if ketQua === 'ok'}
			<BongMeo tamTrang="vui" cau={tt('Gâu! Nhóm đã nhận được góp ý của bạn. Cảm ơn bạn nhiều nha!', 'Woof! The team got your message. Thank you so much!')} />
			<div class="nut-ds">
				<button class="nut phu" onclick={guiTiep}>{tt('Gửi thêm góp ý', 'Send another')}</button>
				<a class="nut vien" href="{base}/">{tt('Về trang chủ', 'Back to home')}</a>
			</div>
		{:else}
			<form onsubmit={gui} data-testid="form-gop-y">
				<fieldset>
					<legend>{tt('Bạn muốn góp ý về điều gì?', 'What is it about?')}</legend>
					<div class="chip-ds">
						{#each THE_LOAI as l (l.ma)}
							<label class="chip" class:chon={theLoai === l.ma}>
								<input type="radio" name="the-loai" value={l.ma} bind:group={theLoai} class="an-di" />
								{laEn() ? LOAI_EN[l.ma] : l.ten}
							</label>
						{/each}
					</div>
				</fieldset>

				{#if nguCanh && giuNguCanh && ((nguCanh.tuDoan?.length ?? 0) > 0 || nguCanh.cau)}
					<div class="ngu-canh" data-testid="ngu-canh">
						<div>
							<b>{tt('Đính kèm kết quả vừa rồi', 'Attach the latest result')}</b>
							{#if nguCanh.tuDoan?.length}<span>{tt('Mèo đoán:', 'Mèo guessed:')} {nguCanh.tuDoan.join(', ')}</span>{/if}
							{#if nguCanh.cau}<span>{tt('Câu Mèo ghép:', 'Mèo’s sentence:')} “{nguCanh.cau}”</span>{/if}
						</div>
						<button type="button" class="nut-chu" onclick={() => (giuNguCanh = false)} aria-label={tt('Bỏ phần đính kèm', 'Remove attachment')}>
							<X size={16} />
						</button>
					</div>
				{/if}

				<label class="o-nhap">
					<span>{tt('Nội dung', 'Message')} <em>{tt('(bắt buộc)', '(required)')}</em></span>
					<textarea
						bind:value={noiDung}
						rows="5"
						maxlength="2000"
						required
						placeholder={theLoai === 'doan-sai'
							? tt('Ví dụ: Mình ký “Mẹ” nhưng Mèo đoán là “Bố”.', 'Example: I signed “Mẹ” (mother) but Mèo guessed “Bố” (father).')
							: theLoai === 'loi-web'
								? tt('Bạn đang làm gì thì gặp lỗi? Lỗi hiện ra như thế nào?', 'What were you doing when it happened? What did the error look like?')
								: tt('Bạn muốn nói gì với nhóm?', 'What would you like to tell the team?')}
						data-testid="noi-dung"
					></textarea>
				</label>

				{#if canDungRa}
					<label class="o-nhap">
						<span>{theLoai === 'cau-sai' ? tt('Câu đúng ra phải là', 'The correct sentence is') : tt('Từ đúng ra phải là', 'The correct word is')} <em>{tt('(không bắt buộc)', '(optional)')}</em></span>
						<input type="text" bind:value={dungRa} maxlength="200" />
					</label>
				{/if}

				<label class="o-nhap">
					<span>{tt('Email hoặc Zalo để nhóm trả lời', 'Email for a reply')} <em>{tt('(không bắt buộc)', '(optional)')}</em></span>
					<input type="text" bind:value={lienHe} maxlength="200" autocomplete="email" />
				</label>

				<label class="cong-tac">
					<input type="checkbox" bind:checked={nguoiDiec} />
					<span>{tt('Tôi là người Điếc hoặc khiếm thính', 'I am Deaf or hard of hearing')} <small>{tt('(không bắt buộc, giúp nhóm hiểu người dùng hơn)', '(optional, helps the team understand its users)')}</small></span>
				</label>

				<label class="bay" aria-hidden="true">Đừng điền ô này <input type="text" tabindex="-1" bind:value={web} autocomplete="off" /></label>

				{#if ketQua === 'chua-cai-dat'}
					<p class="canh-bao" role="alert">
						{tt('Kênh góp ý đang được nhóm cài đặt, chưa gửi được lúc này. Bạn quay lại sau giúp Mèo nhé.', 'The feedback channel is still being set up and cannot send right now. Please come back later.')}
					</p>
				{:else if ketQua === 'qua-nhieu'}
					<p class="canh-bao" role="alert">{tt('Bạn vừa gửi khá nhiều góp ý. Đợi vài phút rồi gửi tiếp nhé.', 'You have sent several messages. Please wait a few minutes before sending more.')}</p>
				{:else if ketQua === 'loi'}
					<p class="canh-bao" role="alert">{tt('Chưa gửi được, có thể do mạng. Nội dung vẫn còn đây, bạn bấm gửi lại nhé.', 'Could not send, perhaps a network issue. Your message is still here, please try again.')}</p>
				{/if}

				<p class="nho">{tt('Góp ý chỉ gồm những gì bạn viết ở trên và kết quả đính kèm. VSLink không gửi hình ảnh camera.', 'Your message contains only what you wrote above and the attached result. VSLink never sends camera images.')}</p>
				<button class="nut" type="submit" disabled={!hopLe || dangGui} data-testid="gui-gop-y">
					<Send size={18} />
					{dangGui ? tt('Đang gửi…', 'Sending…') : tt('Gửi góp ý', 'Send feedback')}
				</button>
			</form>
		{/if}
	</section>

	<section class="the" aria-labelledby="ho-tro">
		<h2 id="ho-tro"><LifeBuoy size={22} /> {tt('Gặp sự cố?', 'Having trouble?')}</h2>
		<details>
			<summary>{tt('Camera không bật được', 'The camera will not turn on')}</summary>
			<p>
				{tt('Trình duyệt cần bạn cho phép dùng camera. Bấm vào biểu tượng ổ khoá cạnh địa chỉ web, chọn cho phép Camera rồi tải lại trang. Nếu camera đang mở trong ứng dụng khác (Zoom, Meet…), hãy tắt ứng dụng đó trước.', 'Your browser needs permission to use the camera. Click the lock icon next to the address bar, allow Camera, then reload the page. If another app (Zoom, Meet…) is using the camera, close it first.')}
			</p>
		</details>
		<details>
			<summary>{tt('Mèo hay đoán sai', 'Mèo often guesses wrong')}</summary>
			<p>
				{tt('Ngồi đủ sáng, ánh sáng từ phía trước mặt. Lùi ra để camera thấy bạn từ đầu đến bụng. Giơ tay lên ký rồi hạ hẳn tay xuống sau mỗi từ. Bạn cũng có thể xem video mẫu ở mục Học để ký giống cách Mèo đã học.', 'Sit in good light, coming from in front of you. Move back so the camera sees you from head to waist. Raise your hands to sign, then lower them fully after each word. You can also watch the reference videos in Learn to sign the way Mèo learned.')}
			</p>
		</details>
		<details>
			<summary>{tt('Web chạy chậm hoặc giật', 'The site is slow or choppy')}</summary>
			<p>
				{tt('Một số máy yếu xử lý camera chậm. Hãy đóng bớt các thẻ khác, hoặc dùng “Tải video lên” ở trang Dịch: Mèo xem từng hình trong video nên không phụ thuộc tốc độ máy.', 'Some slower computers process the camera slowly. Close other tabs, or use “Video” upload on the Translate page: Mèo reads every frame of the video, so speed does not matter.')}
			</p>
		</details>
		<details>
			<summary>{tt('Video quay bằng điện thoại không mở được', 'A phone video will not open')}</summary>
			<p>{tt('Một số điện thoại quay video định dạng HEVC. Hãy quay lại ở chế độ H.264 hoặc gửi video dạng .mp4, .webm.', 'Some phones record in HEVC. Record again in H.264 mode, or send an .mp4 or .webm file.')}</p>
		</details>

		<div class="kiem-camera">
			<div>
				<b>{tt('Tự kiểm tra camera', 'Check your camera')}</b>
				<span class="nho">{tt('Mèo thử mở camera và tải bộ nhận dáng người trên máy bạn.', 'Mèo tries to open your camera and load the pose detector on your device.')}</span>
			</div>
			<button class="nut phu" onclick={kiemCamera} disabled={camera.dang} data-testid="kiem-camera">
				<Camera size={18} />
				{camera.dang ? tt('Đang kiểm tra…', 'Checking…') : tt('Kiểm tra camera', 'Check camera')}
			</button>
			{#if camera.chu}
				<p class="kq-camera" class:ok={camera.ok === true} class:loi={camera.ok === false} role="status">
					{#if camera.ok === true}<CircleCheck size={20} />{:else if camera.ok === false}<CircleX size={20} />{/if}
					{camera.chu}
				</p>
			{/if}
		</div>
	</section>
</div>

<style>
	.trang {
		display: grid;
		gap: 20px;
		max-width: 820px;
	}
	.mo-ta {
		font-size: 1.08rem;
		color: var(--chu-phu);
		max-width: 62ch;
	}
	h2 {
		display: flex;
		align-items: center;
		gap: 10px;
		font-size: 1.3rem;
		margin-top: 0;
	}
	h2 :global(svg) {
		color: var(--xanh);
		flex: none;
	}
	form {
		display: grid;
		gap: 16px;
	}
	fieldset {
		border: 0;
		margin: 0;
		padding: 0;
	}
	legend {
		font-weight: 800;
		margin-bottom: 8px;
	}
	.chip-ds {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.chip-ds .chip {
		cursor: pointer;
	}
	.chip.chon {
		background: var(--nut);
		border-color: var(--nut);
		color: #fff;
	}
	.chip:focus-within {
		outline: 3px solid var(--xanh);
		outline-offset: 2px;
	}
	.o-nhap {
		display: grid;
		gap: 6px;
		font-weight: 800;
	}
	.o-nhap em {
		font-style: normal;
		font-weight: 650;
		color: var(--chu-phu);
	}
	textarea,
	input[type='text'] {
		width: 100%;
		padding: 12px 14px;
		border-radius: var(--bo-nho);
		border: 1.5px solid var(--vien);
		background: var(--nen);
		color: var(--chu);
		font: inherit;
		font-weight: 600;
	}
	textarea:focus,
	input[type='text']:focus {
		outline: 3px solid color-mix(in srgb, var(--xanh) 45%, transparent);
		border-color: var(--xanh);
	}
	textarea {
		resize: vertical;
		min-height: 120px;
	}
	.ngu-canh {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 12px 14px;
		border-radius: var(--bo-nho);
		background: var(--xanh-nhat);
	}
	.ngu-canh div {
		display: grid;
		gap: 2px;
	}
	.ngu-canh span {
		color: var(--chu-phu);
		font-weight: 650;
	}
	.nut-chu {
		display: inline-grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--chu-phu);
		cursor: pointer;
	}
	.cong-tac {
		display: flex;
		gap: 10px;
		align-items: flex-start;
		cursor: pointer;
		font-weight: 700;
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
		font-weight: 600;
	}
	.bay {
		position: absolute;
		left: -9999px;
		width: 1px;
		height: 1px;
		overflow: hidden;
	}
	.canh-bao {
		margin: 0;
		padding: 10px 14px;
		border-radius: var(--bo-nho);
		background: var(--vang-nhat);
		font-weight: 650;
	}
	.nho {
		margin: 0;
		color: var(--chu-phu);
		font-size: 0.9rem;
	}
	form .nut {
		justify-self: start;
	}
	.nut-ds {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 14px;
	}
	details {
		border-top: 1px solid var(--vien);
		padding: 12px 0;
	}
	details:last-of-type {
		border-bottom: 1px solid var(--vien);
	}
	summary {
		cursor: pointer;
		font-weight: 800;
	}
	details p {
		margin: 8px 0 0;
		color: var(--chu-phu);
	}
	.kiem-camera {
		display: grid;
		grid-template-columns: 1fr auto;
		gap: 10px 16px;
		align-items: center;
		margin-top: 18px;
		padding: 14px;
		border-radius: var(--bo-vua);
		background: var(--xanh-nhat);
	}
	.kiem-camera > div {
		display: grid;
	}
	.kq-camera {
		grid-column: 1 / -1;
		display: flex;
		align-items: flex-start;
		gap: 8px;
		margin: 0;
		font-weight: 700;
	}
	.kq-camera :global(svg) {
		flex: none;
		margin-top: 2px;
	}
	.kq-camera.ok {
		color: var(--xanh-la-chu);
	}
	.kq-camera.loi {
		color: var(--do-chu);
	}
	@media (max-width: 560px) {
		.kiem-camera {
			grid-template-columns: 1fr;
		}
		.kiem-camera .nut {
			justify-self: start;
		}
	}
</style>
