# PLC & DCS Process Plant Lab

Workbench web interaktif berbahasa Indonesia untuk belajar pemrograman **PLC dari Nol sampai Menengah & Dasar DCS** dengan studi kasus **Process Plant pertambangan** (*crushing*, *conveyor*, *sump tank*, pompa *slurry duty/standby*, *interlock* & *permissive* MCC/CCR, *auto sequence* + *purge*, scaling **4–20 mA**, pengujian **PID**, komunikasi industri, wiring fisik ↔ ladder, simbol asli **7 platform PLC/DCS** termasuk **Allen-Bradley, ABB & Yokogawa**, hingga standar **ISA-101, IEC 62682, IEC 61511** dan **LOTO**).

- **Live Web (GitHub Pages):** https://alanwry.github.io/plc-process-plant-lab/
- **Stack:** Vanilla HTML, CSS, dan ES Modules JavaScript (tanpa build step, langsung jalan di browser maupun GitHub Pages).

---

## Fitur Utama

### 1. Multi-PLC / DCS Addressing Switcher (`Alt + 1..7`)
Pilih merek PLC/DCS di bilah atas, maka seluruh diagram Ladder, Structured Text, FBD, Simulator, Lab Wiring, Tabel 4–20 mA, dan Watch Table otomatis menyesuaikan standar pengalamatan merek tersebut:
- **Mitsubishi MELSEC** (`X0`, `Y0`, `M0`, `T0`, `C0`, `D100` — oktal X/Y, raw `0–4000`)
- **Siemens SIMATIC** (`I0.0`, `Q0.0`, `M0.0`, `TON_1`, `IW64` — raw `0–27648`)
- **Omron SYSMAC** (`0.00`, `100.00`, `W0.00`, `TIM000`, `D100`)
- **Schneider Modicon** (`%I0.0`, `%Q0.0`, `%M0`, `%TM0`, `%IW1.0` — raw `0–10000`)
- **Allen-Bradley Logix** (`Local:1:I.Data.0`, `Local:2:O.Data.0`, Tag-Based — raw `4000–20000`)
- **ABB AC500 / AC 800M (800xA DCS)** (`%IX0.0`, `%QX0.0`, `%MX0.0`, `%MW0` — CODESYS / Control Builder M, raw `0–27648`)
- **Yokogawa FA-M3 / STARDOM / CENTUM VP (DCS)** (`X00001`, `Y00001`, `I00001`, `D0001` — WideField3 / CENTUM VP, raw `0–4000`)

### 2. Kurikulum Terstruktur — 20 Modul (Fondasi Nol → Basic → Menengah & DCS)
- **Tahap 1 · Fondasi Nol (4 Modul):** Anatomi panel & *Scan Cycle*, listrik 24 VDC / *Dry vs Wet Contact* / sensor *PNP vs NPN*, sistem bilangan Biner/Oktal/Hex & tipe data (`BOOL`, `INT`, `DINT`, `REAL`), serta 4 sinyal pabrik (`DI/DO/AI/AO`) & kode P&ID (`LT`, `PT`, `FV`, `ZSO`).
- **Tahap 2 · Pemrograman Dasar (7 Modul):** Kontak `NO`/`NC` & logika `AND/OR/NOT`, tombol *Momentary* + *Seal-In* + *Fail-Safe E-Stop*, *Latching* (`SET`/`RST`) & larangan *Double Coil*, Timer (`TON`/`TOF`/`TP`) & *Rising Edge* (`|P|`), Counter (`CTU`/`CTD`) + `MOV` + Komparator, standar motor pabrik (`Local/Remote`, `Run Feedback`, *Fail-to-Start*), serta modul khusus **Permissive vs Process Interlock vs Safety Trip**.
- **Tahap 3 · Kontrol Proses Menengah & DCS (9 Modul):** Bahasa IEC 61131-3 (`LD/ST/FBD`) & *Hysteresis*, *State Machine* konveyor & *Duty/Standby*, modul khusus **Auto Sequence Start–Stop Bertahap & Purge Timer**, scaling analog 4–20 mA + NAMUR NE43, kontrol *PID* + *Direct/Reverse* + *Bumpless Transfer*, komunikasi industri & SOP **LOTO**, **Ekosistem Plant Tambang (ABB, Allen-Bradley & Yokogawa)**, **Arsitektur DCS (ABB 800xA, Yokogawa CENTUM VP & Rockwell PlantPAx)**, serta **High-Performance HMI (ISA-101), Alarm Management (IEC 62682 / ISA-18.2) & SIS (IEC 61511)**.
- Setiap modul dilengkapi **kartu padanan Istilah Profesional ↔ Bahasa Awam**, **ilustrasi SVG**, perbandingan **LD / ST / FBD** dengan tombol *Salin Kode*, tombol **Praktikkan di Simulator**, **20 tautan referensi standar & manual resmi terverifikasi**, dan kuis.

### 3. Ladder Logic Simulator Lengkap — 14 Skenario + Panduan Praktik
- **Kontrol CPU & I/O:** Mode `RUN`, `STOP`, `+1 Scan`, kecepatan *Normal / Lambat*, mode sakelar *Klik Kunci* vs *Tekan-Lepas Pegas (Momentary)*, fitur **Force I/O (`FRC`)**, grafik gelombang waktu (**Logic Analyzer 4-Channel**), panduan langkah uji di tiap skenario, dan *Sandbox* logika cepat.
- **14 Skenario Siap Uji:**
  1. DOL Motor Starter (Seal-In)
  2. Timer Sirine Pre-Start (`TON`)
  3. **Komparasi Timer (`TON`, `TOF`, `TP`)** bersamaan pada 1 input + gelombang
  4. **Counter Naik–Turun (`CTU` & `CTD`)** lengkap dengan Load Preset & Reset
  5. **Sensor `PNP` vs `NPN`** dengan sakelar polaritas `COM` PLC (`0V` vs `+24V`)
  6. **Kontrol `VFD` / Inverter** (Start/Stop, Forward/Reverse, slider frekuensi `10–50 Hz`, ramp Hz & RPM real-time, simulasi Fault & Reset)
  7. **Permissive vs Interlock vs Trip**
  8. **Auto Sequence 3-Tahap + Purge Timer** (Sirine → CV-102 Hilir → CV-101 Hulu → Feeder → Normal Stop Purge)
  9. Duty/Standby Slurry Pump (Auto-Changeover)
  10. Conveyor Interlock (Hilir–Hulu)
  11. Forward–Reverse Motorized Valve (Cross-Interlock)
  12. **Komunikasi TCP / Modbus langsung di Ladder** (IP PLC ↔ IP Target, cek subnet otomatis, simulasi kabel LAN putus & alarm timeout)
  13. **Heartbeat & Watchdog Jaringan** (deteksi putus koneksi > 3 detik → Fail-Safe OFF)
  14. **Analog 4–20 mA + Komparator Hysteresis + Wire Break NAMUR NE43**

### 4. Lab Wiring: Ladder ↔ Kabel Fisik Panel
- Visualisasi berdampingan **wiring kabel fisik di panel** dan **simbol ladder di PLC**:
  - **Alat Input → PLC:** Tombol START (NO), STOP (NC), E-Stop (NC), Overload (95–96 NC), Limit/Float Switch, dan Proximity Sensor 3-kabel (PNP/NPN) dengan simulasi kabel putus & cek polaritas `COM`.
  - **PLC → Beban Output:** Kontaktor Motor (A1–A2 & kontak utama), Lampu Indikator, dan Solenoid Valve (`24 VDC` / `220 VAC`).
  - **Panel Start–Stop Lengkap** + Kamus Nomor Terminal (`11–12`, `13–14`, `95–96`, `A1–A2`) & 7 Aturan Emas Wiring.

### 5. Lab 4–20 mA Scaling, Loop Check & PID Testing Suite
- Kalkulator **4–20 mA ↔ Tegangan Shunt 250 Ω ↔ Raw PLC ↔ Nilai HMI**, skema SVG **2-Wire vs 4-Wire**, dan tabel **5-Titik Loop Check**.
- **PID Testing Suite:** **5 Model Proses Plant** (Sump Tank Level, Slurry Flow Valve, Reagent/pH Delay, Crusher Belt Feeder VFD, Suhu Heat Exchanger) × **6 Jenis Tes** (*Step Response*, *Load Disturbance*, *Double Step*, *Sensor Noise*, *Extra Dead-Time*, *Valve Saturation / Anti-Windup*), tombol **Auto-Tune Rekomendasi**, 8 metrik respons, dan **4 Misi Tantangan Tuning PID Dinilai Otomatis**.

### 6. Komunikasi Industri & Topologi Jaringan Plant
- **7 Protokol Lengkap:** **Modbus (RTU & TCP)**, **TCP/IP**, **Industrial Ethernet & EtherNet/IP**, **PROFINET**, **PROFIBUS (DP & PA)**, **OPC UA**, dan **HART**.
- **Laboratorium Topologi Interaktif (SVG):** *Star*, *Bus/Daisy-Chain*, *Ring Redundan (MRP/DLR)*, *Tree / Purdue Model*, dan *Point-to-Point 4–20 mA + HART* dengan tombol **Simulasi 1 Kabel Putus**.
- **Modbus TCP (MBAP) & RTU (CRC-16) Frame Explorer** + **Cek Subnet IP (Laptop ↔ PLC)**.

### 7. Editor Ladder Manual, Simulasi HMI Plant, Debugging, Ujian & Buku Saku
- **Editor Ladder Manual:** Rakit hingga 8 rung (`NO`, `NC`, `POS`, `OR`, `COIL`, `SET`, `RST`, `TON`, `TOF`, `CTU`), geser/duplikat rung, impor/ekspor JSON, deteksi *Double Coil*, konversi otomatis ke Structured Text, dan **3 Misi Otomatis**.
- **Simulasi HMI Process Plant (CCR):** Mode `AUTO`/`MANUAL` (*Bumpless Transfer*), *Duty/Standby swap*, *Live Trend Recorder*, *Totalizer*, 4 simulasi fault lapangan, `ACK Alarm`, dan log kejadian (*SOE*).
- **7 Kasus Troubleshooting Nyata**, **37+ Glosarium Lapangan** (berkategori & bisa dicari), **Tabel Multi-PLC**, serta **Ujian Kesiapan Kerja (12 Soal Evaluasi per Bidang)** dan **Buku Saku Lapangan (Pocket Cheat Sheet)**.

---

## Menjalankan Secara Lokal

```bash
python3 -m http.server 8080
```

Lalu buka `http://localhost:8080` di browser.

### 8. Gaya Simbol Ladder Asli per Platform, Pemilih IDE & Info Platform Seri PLC
- **Simbol Ladder Autentik per Platform/IDE:**
  - **Allen-Bradley (Studio 5000 / RSLogix):** kontak `] [` & `]/[`, One-Shot `[ONS]`, Latch `(L)` / Unlatch `(U)`, blok Timer/Counter dengan pin `EN` & `DN`.
  - **Mitsubishi (GX Works3 / GX Works2 / GX Developer):** kontak `|↑|`, `[SET]`/`[RST]`, dan Timer/Counter kurung lebar `( T0 K50 )` pada mode GX Works2/GX Developer.
  - **Siemens (TIA Portal / STEP 7):** blok IEC ber-header biru dengan pin `IN`/`Q`.
  - **Omron (Sysmac Studio / CX-Programmer):** koil bundar & kotak `[TIM]`/`[CNT]`/`[RSET]` pada mode CX-Programmer vs blok IEC pada Sysmac Studio.
  - **ABB (Automation Builder / Control Builder M)**, **Yokogawa (WideField3 / CENTUM VP / STARDOM)**, dan **Schneider (EcoStruxure)**.
- **Menu Baru — Info Platform & Katalog Seri PLC/DCS:** ilustrasi rak/modul hardware untuk 7 platform + daftar seri aktif terbaru hingga generasi 2025/2026 (*ControlLogix 5590/5580, CompactLogix 5380, ABB AC500 V3/XC/S & AC 800M, Yokogawa FA-M3/STARDOM/CENTUM VP/ProSafe-RS, Siemens S7-1200 G2/S7-1500, Mitsubishi FX5U/iQ-R, Omron NX102/NJ501, Schneider Modicon M580*) lengkap dengan spek singkat, IDE, dan tempat penggunaannya.
