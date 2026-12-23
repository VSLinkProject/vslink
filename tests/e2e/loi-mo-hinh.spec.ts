// Gia lap Safari tren iPad tu choi cap vung nho chia se lon cho ONNX Runtime.
import { expect, test, type Page } from '@playwright/test';
import { anh, chuanBi } from './chung';

const gioiHan = (page: Page, mb: number) =>
	page.addInitScript((tran) => {
		const Goc = WebAssembly.Memory;
		WebAssembly.Memory = new Proxy(Goc, {
			construct(G, [o]) {
				if (o.shared && o.maximum > tran) throw new RangeError('Out of memory');
				return new G(o);
			}
		});
	}, mb * 16);

test('may chi cho 256 MB: web tu xin lai, van dich duoc', async ({ page }) => {
	const loi = await chuanBi(page);
	await gioiHan(page, 256);
	await page.goto('dich/?gia-lap=1');
	await page.getByRole('button', { name: 'Bật camera' }).click();
	await expect(page.getByTestId('tu-doan')).toBeVisible({ timeout: 40_000 });
	await expect(page.getByTestId('loi-mo-hinh')).toHaveCount(0);
	expect(loi).toEqual([]);
});

test('may khong cho muc nao: hien huong dan bo nho, Thu lai tai lai trang', async ({ page }, info) => {
	await gioiHan(page, 0);
	await page.goto('hoc/?tu=0&gia-lap=1');
	await page.getByRole('button', { name: 'Bật camera' }).click();
	const bang = page.getByTestId('loi-mo-hinh');
	await expect(bang).toHaveAttribute('data-loai', 'bo-nho');
	await expect(bang).toContainText('ONNX-BONHO');
	await anh(page, info, 'loi-bo-nho', { cuonToi: bang });
	const taiLai = page.waitForEvent('load');
	await bang.getByRole('button', { name: 'Thử lại' }).click();
	await taiLai;
	await expect(bang).toHaveCount(0);
});

test('khong tai duoc mo hinh: hien huong dan mang', async ({ page }) => {
	await page.route('**/models/*.onnx', (r) => r.abort());
	await page.goto('do-vui/?kieu=ky&gia-lap=1');
	await page.getByRole('button', { name: 'Bật camera' }).click();
	await expect(page.getByTestId('loi-mo-hinh')).toHaveAttribute('data-loai', 'mang');
});

test('khong co WebAssembly (Che do phong toa): hien huong dan trinh duyet', async ({ page }) => {
	await page.addInitScript(() => {
		// @ts-expect-error gia lap trinh duyet bo WebAssembly
		delete globalThis.WebAssembly;
	});
	await page.goto('dich/?gia-lap=1&lang=en');
	await page.getByRole('button', { name: 'Turn on camera' }).click();
	const bang = page.getByTestId('loi-mo-hinh');
	await expect(bang).toHaveAttribute('data-loai', 'khong-ho-tro');
	await expect(bang).toContainText('Lockdown Mode');
});
