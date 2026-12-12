"""Doc keypoint tho cua web thuc nghiem (W5).

Nguon vao (mot trong hai):
  1. Trang "keypoint" cua Google Sheet -> File > Download > CSV.
  2. Tep .json du phong tai o /quan-tri/ ("Tai keypoint (.json)").
Ra: dict  id -> (t, kp)
  t  : (T,)       giay, tinh tu khung dau cua lan ky
  kp : (T, 75, 2) toa do khung huan luyen (giong web): 33 than + 21 tay trai + 21 tay phai,
                  0 = khong bat duoc diem.
id trung voi cot id cua trang du_lieu (dong su_kien "ky" / "ky-lai") -> noi bang de biet
tu, hang, p, fps, dieu kien...

Dung:
  python doc_keypoint.py keypoint.csv          # in tom tat
  from doc_keypoint import doc; d = doc("keypoint.csv")
"""
import base64
import json
import sys

import numpy as np


def giai_ma(s: str):
    """Mot chuoi base64 (da ghep du manh, bo tien to 'b64:') -> (t, kp)."""
    b = base64.b64decode(s)
    if b[:2] != b"VK":
        raise ValueError("khong phai keypoint VSLink")
    so_diem = b[3]
    n = int.from_bytes(b[4:8], "little")
    kieu = np.dtype([("t", "<u4"), ("kp", "<i2", (so_diem, 2))])
    a = np.frombuffer(b, dtype=kieu, count=n, offset=8)
    return a["t"] / 1000.0, a["kp"].astype(np.float32) / 10000.0


def _bo_dau(x: str) -> str:
    return x[4:] if x.startswith("b64:") else x


def doc(duong_dan: str):
    if duong_dan.lower().endswith(".json"):
        with open(duong_dan, encoding="utf-8") as f:
            return {b["id"]: giai_ma(_bo_dau(b["du_lieu"])) for b in json.load(f)}
    import pandas as pd

    d = pd.read_csv(duong_dan, dtype={"id": str, "du_lieu": str})
    d = d.drop_duplicates(["id", "phan"]).sort_values(["id", "phan"])
    ra = {}
    for id_, g in d.groupby("id"):
        if len(g) != int(g["tong"].iloc[0]):
            print(f"[bo qua] {id_}: thieu manh ({len(g)}/{int(g['tong'].iloc[0])})")
            continue
        ra[id_] = giai_ma("".join(_bo_dau(x) for x in g["du_lieu"]))
    return ra


if __name__ == "__main__":
    d = doc(sys.argv[1])
    if not d:
        sys.exit("Khong co lan ky nao.")
    T = np.array([len(t) for t, _ in d.values()])
    thay = np.array([((kp[:, 33:75] != 0).any(axis=2)).mean() for _, kp in d.values()])
    print(f"{len(d)} lan ky · so khung trung vi {np.median(T):.0f} · thay diem ban tay {thay.mean():.0%} (trung binh)")
