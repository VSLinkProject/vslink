<!--
	Bảng hướng dẫn khi mô hình ký hiệu (ONNX) không nạp / không chạy được.
	"Thử lại" tải lại cả trang: ONNX Runtime đã khởi động hỏng thì gọi lại vẫn hỏng.
-->
<script lang="ts">
	import { trangThaiMoHinh } from '$lib/loi/loi-mo-hinh.svelte';
	import { t } from '$lib/ngon-ngu.svelte';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';

	const loi = $derived(trangThaiMoHinh.loi);
	const noiDung = $derived.by(() => {
		switch (loi?.loai) {
			case 'bo-nho':
				return {
					tieuDe: t('Máy chưa đủ bộ nhớ để Mèo chấm', 'Not enough memory for Mèo to grade'),
					buoc: [
						t('Đóng bớt các tab và ứng dụng khác.', 'Close other tabs and apps.'),
						t('Bấm Thử lại.', 'Press Try again.'),
						t('Nếu vẫn lỗi, khởi động lại máy hoặc dùng máy khác.', 'If it still fails, restart your device or use another one.')
					]
				};
			case 'mang':
				return {
					tieuDe: t('Mèo chưa tải được phần chấm', 'Mèo could not download the grading model'),
					buoc: [t('Kiểm tra Wi-Fi hoặc 4G.', 'Check your Wi-Fi or mobile data.'), t('Bấm Thử lại.', 'Press Try again.')]
				};
			case 'khong-ho-tro':
				return {
					tieuDe: t('Trình duyệt này chưa chạy được phần chấm', 'This browser cannot run the grading model'),
					buoc: [
						t('Cập nhật hệ điều hành và trình duyệt lên bản mới.', 'Update your operating system and browser.'),
						t('Nếu iPhone, iPad hoặc máy Mac đang bật Chế độ phong tỏa, phần chấm sẽ không chạy. Hãy dùng máy khác, hoặc tắt chế độ này nếu bạn không cần.', 'If Lockdown Mode is on (iPhone, iPad or Mac), grading cannot run. Use another device, or turn the mode off if you do not need it.'),
						t('Bấm Thử lại.', 'Press Try again.')
					]
				};
			default:
				return {
					tieuDe: t('Mèo chưa chấm được', 'Mèo cannot grade right now'),
					buoc: [t('Bấm Thử lại.', 'Press Try again.'), t('Nếu vẫn lỗi, chụp bảng này gửi nhóm ở trang Góp ý.', 'If it still fails, send the team a screenshot of this panel from the Feedback page.')]
				};
		}
	});
</script>

{#if loi}
	<div class="bang-loi" role="alert" data-testid="loi-mo-hinh" data-loai={loi.loai}>
		<b>{noiDung.tieuDe}</b>
		<ol>
			{#each noiDung.buoc as b (b)}<li>{b}</li>{/each}
		</ol>
		<button class="nut" onclick={() => location.reload()}><RotateCcw size={18} /> {t('Thử lại', 'Try again')}</button>
		<p>{t('Mã lỗi', 'Error code')}: <b>{loi.ma}</b> <code>{loi.chiTiet}</code></p>
	</div>
{/if}

<style>
	.bang-loi {
		margin-top: 12px;
		padding: 14px 16px;
		border-radius: var(--bo-nho);
		background: var(--vang-nhat);
		color: var(--chu);
	}
	ol {
		margin: 8px 0 12px;
		padding-left: 22px;
	}
	p {
		margin: 12px 0 0;
		font-size: 0.8rem;
		color: var(--chu-phu);
		overflow-wrap: anywhere;
	}
</style>
