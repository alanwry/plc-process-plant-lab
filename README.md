# PLC Process Plant Lab

Platform web interaktif berbahasa Indonesia untuk belajar pemrograman **PLC dari Basic sampai Menengah** dengan studi kasus **Process Plant pertambangan** (konveyor, *sump tank*, pompa *slurry duty/standby*, *interlock*, alarm, scaling **4–20 mA**, dan tuning **PID**).

## Fitur Utama

- **Multi-PLC Addressing Switcher** — Pilih platform PLC di pojok kanan atas dan seluruh alamat Ladder Diagram, Structured Text, FBD, serta tabel I/O otomatis menyesuaikan:
  - **Mitsubishi MELSEC** (`X0`, `Y0`, `M0`, `T0`, `C0`, `D100`)
  - **Siemens SIMATIC** (`I0.0`, `Q0.0`, `M0.0`, `TON_1`, `IW64`)
  - **Omron SYSMAC** (`0.00`, `100.00`, `W0.00`, `TIM000`, `D100`)
  - **Schneider Modicon** (`%I0.0`, `%Q0.0`, `%M0`, `%TM0`, `%IW1.0`)
  - **Allen-Bradley Logix** (`Local:1:I.Data.0`, `Local:2:O.Data.0`, tag-based)
- **Kurikulum 8 Modul (Basic → Menengah)** — Dilengkapi ilustrasi visual SVG tiap modul, bahasa umum pendamping istilah teknis, tab **LD / ST / FBD**, kuis, tautan referensi resmi, dan pelacakan progres (`localStorage`).
- **Ladder Logic Simulator + Sandbox** — Simulasi *real-time* untuk rangkaian DOL *seal-in*, Timer *On-Delay* (`TON`), Pompa *Duty/Standby*, *Conveyor Interlock*, serta sandbox logika AND/OR (NO/NC).
- **Editor Ladder Diagram Manual** — Rakit sendiri hingga 8 rung PLC (NO/NC, branch paralel/OR *seal-in*, `COIL`, `SET`/`RST`, `TON`), uji *live* dengan sakelar input virtual, deteksi otomatis *Double Coil*, ekspor JSON, dan terjemahan otomatis ke **Structured Text (ST)**.
- **Simulasi Mini Process Plant** — Visualisasi interaktif `Hopper/Crusher → CV-101 → Sump Tank TK-201 → PP-201/PP-202 → FV-201` dengan simulasi gangguan (*Overload*, *Wire Break 0 mA*, *E-Stop*) dan tabel I/O *live*.
- **Lab 4–20 mA & PID Tuner** — Konversi `mA ↔ Raw PLC ↔ Engineering Unit` + diagnostik NAMUR NE43 + grafik respon PID interaktif (`Kp`, `Ki`, `Kd`).
- **Komunikasi Industri & Jaringan Plant** — Materi & referensi **TCP/IP**, **Modbus TCP/RTU**, **PROFINET**, **EtherNet/IP**, **OPC UA**, **HART**, dan **CC-Link**, lengkap dengan *Modbus TCP Frame Explorer* dan *Cek Subnet IP (Laptop ↔ PLC)*.
- **Tantangan Debugging ("Cari Bug-nya!")** — 5 studi kasus *troubleshooting* lapangan nyata.
- **Referensi Multi-PLC & Glosarium/Sumber Resmi** — Tabel perbandingan 5 merek PLC, glosarium istilah teknis ↔ bahasa umum (dapat dicari), serta tautan dokumentasi resmi (PLCopen, Siemens, Mitsubishi, Omron, Schneider, Rockwell, Modbus, PROFINET, ODVA, OPC Foundation, NAMUR NE43).

## Menjalankan Secara Lokal

Karena aplikasi ini dibuat dengan HTML, CSS, dan JavaScript ES Modules tanpa proses *build*, cukup jalankan server statis sederhana:

```bash
python3 -m http.server 8080
```

Lalu buka `http://localhost:8080` di browser.
