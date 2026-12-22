# PLC Process Plant Lab

Workbench web interaktif berbahasa Indonesia untuk belajar pemrograman **PLC dari Nol (hal terkecil di panel) sampai Menengah (siap kerja di lapangan)** dengan studi kasus **Process Plant pertambangan** (*crushing*, *conveyor*, *sump tank*, pompa *slurry duty/standby*, *interlock* MCC/CCR, scaling **4–20 mA**, tuning **PID**, komunikasi industri, dan prosedur keselamatan **LOTO**).

Live Web (GitHub Pages): **https://alanwry.github.io/plc-process-plant-lab/**

## Fitur Utama

- **Multi-PLC Addressing Switcher (`Alt + 1..5`)** — Pilih merek PLC di kanan atas, maka seluruh diagram Ladder, Structured Text, FBD, serta Watch Table I/O otomatis berubah mengikuti standar:
  - **Mitsubishi MELSEC** (`X0`, `Y0`, `M0`, `T0`, `C0`, `D100` — oktal X/Y)
  - **Siemens SIMATIC** (`I0.0`, `Q0.0`, `M0.0`, `TON_1`, `IW64` — `0..27648`)
  - **Omron SYSMAC** (`0.00`, `100.00`, `W0.00`, `TIM000`, `D100`)
  - **Schneider Modicon** (`%I0.0`, `%Q0.0`, `%M0`, `%TM0`, `%IW1.0` — `0..10000`)
  - **Allen-Bradley Logix** (`Local:1:I.Data.0`, `Local:2:O.Data.0`, Tag-Based — `4000..20000`)
- **Kurikulum 15 Modul Bertahap (Fondasi Nol → Basic → Menengah)**:
  - *Tahap 1 (Fondasi Nol)*: Anatomi fisik panel & *Scan Cycle*, listrik 24 VDC / *Dry vs Wet Contact* / sensor *PNP vs NPN*, sistem bilangan Biner/Oktal/Hex & tipe data (`BOOL`, `INT`, `DINT`, `REAL`), serta 4 sinyal pabrik (`DI/DO/AI/AO`) & kode P&ID (`LT`, `PT`, `FV`, `ZSO`).
  - *Tahap 2 (Pemrograman Dasar)*: Cara membaca kontak `NO`/`NC` & logika `AND/OR/NOT`, tombol *Momentary* & *Seal-In* + *Fail-Safe E-Stop*, *Latching* (`SET`/`RST`) & *Double Coil*, Timer (`TON`/`TOF`) & *Rising Edge / One-Shot* (`|P|`), Counter (`CTU`) + `MOV` + Komparator, serta arsitektur standar motor pabrik (`Local/Remote`, `Manual/Auto`, `Permissive`, `Interlock`, `Run Feedback / Fail-to-Start`).
  - *Tahap 3 (Kontrol Proses Menengah)*: Bahasa IEC 61131-3 (`LD/ST/FBD`), *Totalizer* & *Hysteresis*, *State Machine* urutan konveyor seri & *Duty/Standby*, scaling analog 4–20 mA + filter + NAMUR NE43, kontrol *PID* + *Direct/Reverse Acting* + *Bumpless Transfer*, serta jaringan komunikasi industri & etika *Commissioning / LOTO*.
  - Setiap modul dilengkapi **kartu padanan Istilah Kerja Profesional ↔ Bahasa Awam**, **Ilustrasi Visual SVG**, perbandingan **LD / ST / FBD** dengan tombol *Salin Kode*, tombol **Praktikkan di Simulator**, tautan manual resmi, dan kuis interaktif.
- **Ladder Logic Simulator + Logic Analyzer**:
  - Mode CPU (`RUN`, `STOP`, `+1 Scan`), kecepatan scan (`Normal 100ms` / `Lambat 600ms`), pilihan sakelar **Klik Kunci** vs **Tekan-Lepas Pegas (Momentary PB)**, fitur **Force I/O (`FRC`)**, grafik gelombang waktu (*Logic Analyzer*), 6 rangkaian standar pabrik, serta *Sandbox* cepat.
- **Editor Ladder Diagram Manual + Misi Otomatis**:
  - Rakit hingga 8 rung (`NO`, `NC`, `POS |P|`, branch paralel `OR`, `COIL`, `SET`, `RST`, `TON`, `TOF`, `CTU`), geser urutan rung (`↑`/`↓`), duplikat, impor/ekspor JSON, deteksi *Double Coil*, konversi otomatis ke **Structured Text**, dan **3 Misi Latihan** dengan penilai otomatis!
- **Simulasi HMI Process Plant (CCR)**:
  - Operasi `AUTO` / `MANUAL` (*Bumpless Transfer*) dengan *Operator Faceplate*, pertukaran pompa `Duty / Standby`, *Live Strip-Chart Trend Recorder* (`PV`, `SP`, `CV`), *Flow Totalizer*, 4 simulasi gangguan lapangan (*Overload*, *Chute Plugged*, *Wire Break 0 mA*, *E-Stop*), tombol `ACK Alarm`, dan *Log Kejadian SCADA (SOE)*.
- **Lab 4–20 mA, Loop Check & PID Tuner**:
  - Kalkulator arus mA ↔ tegangan shunt `250 Ω` ↔ Raw PLC ↔ nilai HMI, skema SVG **2-Wire Loop-Powered vs 4-Wire**, tabel kalibrasi **5-Titik Loop Check**, serta simulator PID dengan kurva ganda (`PV` & `CV`) dan preset karakter tuning.
- **Lab Komunikasi Industri, 7 Kasus Debugging & 37 Glosarium Lapangan**:
  - Peta protokol (**TCP/IP, Modbus TCP/RTU, PROFINET, EtherNet/IP, OPC UA, HART, CC-Link**), *Modbus TCP Frame Explorer*, *Cek Subnet IP*, 7 tantangan *troubleshooting* nyata, dan kamus istilah lapangan dengan filter kategori.

## Menjalankan Secara Lokal

```bash
python3 -m http.server 8080
```

Buka `http://localhost:8080` di browser.
- **Lab Wiring Ladder ↔ Kabel**: hubungan simbol ladder dengan wiring fisik (NO/NC, E-Stop, Overload, PNP/NPN, kontaktor, panel Start-Stop).
