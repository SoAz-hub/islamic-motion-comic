# AI Islamic Motion Comic

Menukar panel komik statik kepada video MP4 (menegak 1080×1920, 30 FPS) dengan intro muka depan (`public/intro/cover.jpeg`), gerakan kamera, suara, subtitle dan muzik latar. Ilustrasi asal tidak dijana semula.

## Arahan

| Arahan | Kegunaan |
|---|---|
| `npm install` | Pasang keperluan projek (sekali sahaja) |
| `npm run dev` | Buka editor pratonton Remotion |
| `npm run preview -- babak-06` | MP4 kecil untuk semakan pantas |
| `npm run render -- babak-06` | MP4 kualiti penuh |
| `npm run combine` | Gabungkan semua babak yang sudah dirender menjadi satu MP4 |
| `npm run validate` | Semak gambar, dialog dan audio |
| `npm run panels -- babak-06` | Ambil panel daripada halaman komik penuh |
| `npm run tts -- babak-06` | Tunjuk anggaran kos suara (tiada kredit digunakan) |
| `npm run tts -- babak-06 --confirm` | Jana suara yang belum ada (**menggunakan kredit**) |

Video disimpan dalam `renders/`. Nama fail berakhir `-draf` jika ada dialog tanpa suara.

## Tambah episod baharu

1. Salin folder `episodes/babak-06` dan namakan semula, contohnya `episodes/babak-07`.
2. Kosongkan `panels/`, `audio/` dan `source/`.
3. Masukkan gambar:
   - **Panel berasingan:** letak dalam `panels/` dan buang bahagian `crop` dalam `episode.json`.
   - **Satu halaman penuh:** letak dalam `source/`, isi kedudukan `crop`, kemudian jalankan `npm run panels -- babak-07`.
4. Ubah `episode.json`: `id` (sama dengan nama folder), tajuk, dialog dan watak.
5. Jalankan `npm run tts -- babak-07` untuk melihat anggaran, kemudian tambah `--confirm`.
6. Jalankan `npm run render -- babak-07`.

Dalam Claude Code, anda boleh minta sahaja: *"Buat episod baharu daripada gambar ini."*

## Tetapan setiap panel

```json
{
  "id": "panel-01",
  "panel": "panel-01.jpg",
  "camera": { "movement": "zoom-in", "zoom": 1.25 },
  "transition": "fade",
  "dialogue": [
    {
      "id": "p01-01-hikam",
      "character": "hikam",
      "text": "Dialog di sini.",
      "focus": { "x": 0.45, "y": 0.35, "zoom": 1.3 }
    }
  ]
}
```

- **movement:** `static`, `zoom-in`, `zoom-out`, `pan-left`, `pan-right`, `pan-up`, `pan-down`. Gerakan penuh digunakan apabila dialog tiada `focus`.
- **focus:** arah kamera semasa dialog. `x` 0 = kiri, 1 = kanan; `y` 0 = atas, 1 = bawah; `zoom` 1 = seluruh panel.
- **transition:** `cut`, `fade`, `slide-left`, `slide-up`, `zoom-blur`.
- **subtitle** (pilihan): teks skrin jika berbeza daripada dialog.
- **ttsText** (pilihan): ejaan khas untuk membetulkan sebutan AI.
- **audioFile**, **audioDuration** dan **audioGainDb** diisi secara automatik. Tempoh panel mengikut tempoh audio.

## Guna rakaman suara sendiri

Letak fail dalam `episodes/<episod>/audio/` dengan nama yang sama seperti ID dialog, contohnya `p01-01-hikam.mp3`. MP3, WAV dan M4A diterima. Untuk menjana semula satu suara, padam failnya dahulu.

## API key

Salin `.env.example` kepada `.env` dan isi key di situ. Fail `.env` tidak dihantar ke GitHub, dan key tidak pernah dimasukkan ke dalam video atau kod paparan. Render tidak memerlukan API key.

## Render di GitHub

Tab **Actions → Render MP4 → Run workflow**. Apabila siap, muat turun video di bahagian **Artifacts**.

## Bunyi dan lesen

- Muzik latar dan bunyi transisi dijana oleh `scripts/make-sound.ts`, jadi tiada isu hak cipta.
- Remotion percuma untuk individu, organisasi bukan untung dan syarikat sehingga 3 pekerja. Syarikat lebih besar memerlukan lesen.
- Semak syarat pelan ElevenLabs anda sebelum menerbitkan video secara komersial.
