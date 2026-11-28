# Skill catalog — data/skills.json

Ekspor ringkas library skill yang dikumpulkan Kuro (`~/workspace/custom-skills/`)
untuk dipakai TransKuroGate: katalog skill di halaman skill + taksonomi untuk
`registerSkill` on-chain (slug yang didaftarkan harus ada di katalog ini).

## Isi

- `skills.json` — `{ count, skills: [{ slug, name, description, category }] }`
  - `slug`: nama direktori skill (stabil, dipakai sebagai `skillSlug` on-chain).
  - `name`: judul skill (atau nama bila tidak ada judul).
  - `description`: kalimat pertama deskripsi, maks ~180 karakter.
  - `category`: kategori dari `skill.yaml`, atau `"Umum"` bila tidak ada.
- `export_skills.py` — skrip ekspor (jalankan ulang untuk memperbarui).

## Filter (teknologi / programming / komputer)

Kategori di `skill.yaml` tidak bisa diandalkan: 2.251 dari 4.181 file tidak punya
kategori, dan `"Work and knowledge"` adalah catch-all. Jadi filter memakai
kata kunci pada slug + judul + deskripsi + kategori (token pendek dicocokkan
dengan word-boundary, istilah panjang sebagai substring). Daftar lengkap ada
di `export_skills.py` (`SHORT` + `LONG`).

Hasil terakhir (2026-11-19, setelah refresh batch 3): **3.755 dari 4.184 skill**
diekspor (960 KB).
Filter ini keyword-based dan approximatif — beberapa skill non-teknologi bisa
lolos (mis. yang deskripsinya menyebut "data"/"API"), dan beberapa skill
teknologi yang deskripsinya tidak mengandung kata kunci bisa terlewat.
Frontend menyediakan pencarian, jadi noise kecil tidak masalah.

## Memperbarui

```bash
python3 export_skills.py   # dari direktori ini; tulis ulang skills.json
```

Jalankan ulang setiap batch skill baru terpasang, lalu rebuild frontend.
