/**
 * Nhan du lieu thuc nghiem VSLink va ghi vao Google Sheet.
 * Cach cai (lam MOT lan):
 *   1. Tao Google Sheet moi (rieng cho thuc nghiem, KHONG dung chung sheet gop y).
 *   2. Extensions -> Apps Script -> dan toan bo tep nay -> Save.
 *   3. Deploy -> New deployment -> Web app
 *        Execute as: Me   ·   Who has access: Anyone
 *   4. Chep "Web app URL" (https://script.google.com/macros/s/.../exec) vao
 *      static/cau-hinh.json -> "ghi_api" (hoac bien GHI_API cua repo tren GitHub).
 * Moi dong co cot id: gui lai (mat mang roi gui tiep) khong bi ghi trung.
 *
 * W5 (12/12/2026): keypoint tho cua moi lan ky di DUONG RIENG -> trang "keypoint"
 * (moi lan ky 1-2 dong, moi o <= 45.000 ky tu, vi Google Sheet chi chua 50.000 ky tu / o;
 * bang du_lieu van cat o 500 ky tu nhu cu). Sau khi dan ban nay: Deploy -> Manage deployments
 * -> sua (but chi) -> Version: New version -> Deploy. URL giu nguyen.
 */
var TEN_TRANG = 'du_lieu';
var TEN_KP = 'keypoint';
var COT_KP = ['id', 'phan', 'tong', 'ma', 'phien', 'may', 'luc', 'tu_i', 'du_lieu', 'nhan_luc'];
var MAU_KP = /^b64:[A-Za-z0-9+\/=]{0,45000}$/;
var COT = ['id', 'luc', 'ma', 'loai_ma', 'nhom', 'may', 'phien', 'buoc', 'su_kien', 'lan', 'bo', 'dieu_kien', 'tu_i', 'tu',
  'chon_i', 'chon', 'dung', 'hang', 'p', 'top1', 'top5', 'tu_doan', 'cau', 'diem', 'ms', 'thoi_luong', 'fps', 'ghi_chu',
  'nhan_luc'];

function traVe(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return traVe({ ok: true, ten: 'vslink-thuc-nghiem' });
}

function doPost(e) {
  var khoa = LockService.getScriptLock();
  khoa.waitLock(20000);
  try {
    var vao = JSON.parse(e.postData.contents || '{}');
    var ds = Array.isArray(vao.dong) ? vao.dong.slice(0, 500) : [];
    var trang = SpreadsheetApp.getActive().getSheetByName(TEN_TRANG) || SpreadsheetApp.getActive().insertSheet(TEN_TRANG);
    if (trang.getLastRow() === 0) trang.appendRow(COT);
    var n = trang.getLastRow();
    var daCo = {};
    if (n > 1) trang.getRange(2, 1, n - 1, 1).getValues().forEach(function (r) { daCo[r[0]] = true; });
    var bayGio = new Date();
    var moi = [];
    ds.forEach(function (d) {
      if (!d || typeof d.id !== 'string' || daCo[d.id]) return;
      daCo[d.id] = true;
      moi.push(COT.map(function (c) {
        if (c === 'nhan_luc') return bayGio;
        var v = d[c];
        if (v === null || v === undefined) return '';
        if (typeof v === 'boolean') return v ? 1 : 0;
        return typeof v === 'string' ? v.slice(0, 500) : v;
      }));
    });
    if (moi.length) trang.getRange(n + 1, 1, moi.length, COT.length).setValues(moi);
    var themKp = ghiKeypoint(Array.isArray(vao.kp) ? vao.kp.slice(0, 20) : [], bayGio);
    return traVe({ ok: true, them: moi.length, them_kp: themKp });
  } catch (err) {
    return traVe({ ok: false, loi: String(err) });
  } finally {
    khoa.releaseLock();
  }
}

/** W5: ghi cac manh keypoint (id + phan khong trung). Chi nhan chuoi base64 co tien to "b64:". */
function ghiKeypoint(ds, bayGio) {
  if (!ds.length) return 0;
  var ss = SpreadsheetApp.getActive();
  var trang = ss.getSheetByName(TEN_KP) || ss.insertSheet(TEN_KP);
  if (trang.getLastRow() === 0) trang.appendRow(COT_KP);
  var n = trang.getLastRow();
  var daCo = {};
  if (n > 1) trang.getRange(2, 1, n - 1, 2).getValues().forEach(function (r) { daCo[r[0] + '#' + r[1]] = true; });
  var chu = function (v, dai) { return typeof v === 'string' ? v.slice(0, dai) : ''; };
  var moi = [];
  ds.forEach(function (k) {
    if (!k || typeof k.id !== 'string' || typeof k.du_lieu !== 'string' || !MAU_KP.test(k.du_lieu)) return;
    var phan = Number(k.phan) || 0;
    var khoa = k.id.slice(0, 80) + '#' + phan;
    if (daCo[khoa]) return;
    daCo[khoa] = true;
    moi.push([k.id.slice(0, 80), phan, Number(k.tong) || 1, chu(k.ma, 20), chu(k.phien, 40), chu(k.may, 20),
      chu(k.luc, 40), typeof k.tu_i === 'number' ? k.tu_i : '', k.du_lieu, bayGio]);
  });
  if (moi.length) {
    trang.getRange(n + 1, 1, moi.length, COT_KP.length).setNumberFormat('@').setValues(moi);
  }
  return moi.length;
}
