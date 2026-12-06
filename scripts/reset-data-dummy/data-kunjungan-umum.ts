import type { ResepObatInput } from "./stok-allocator";

export interface KasusUmumTemplate {
  keluhan: string;
  diagnosis: string;
  tindakan: string;
  catatan: string;
  suhuC: number;
  sistolikDewasa: number;
  diastolikDewasa: number;
  nadiDewasa: number;
  napasDewasa: number;
  resepDewasa: ResepObatInput[];
  resepAnak: ResepObatInput[];
}

export const KASUS_UMUM: KasusUmumTemplate[] = [
  {
    keluhan: "Batuk berdahak dan pilek sejak 3 hari, badan terasa hangat.",
    diagnosis: "ISPA ringan",
    tindakan: "Pemeriksaan tanda vital, edukasi istirahat dan banyak minum air hangat.",
    catatan: "Kontrol bila demam menetap lebih dari 3 hari.",
    suhuC: 37.8,
    sistolikDewasa: 118,
    diastolikDewasa: 76,
    nadiDewasa: 84,
    napasDewasa: 20,
    resepDewasa: [
      { kodeObat: "PCT_TAB", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "3x1 tablet sesudah makan bila demam" },
      { kodeObat: "OBH", jumlahNilai: "1", satuanInput: "Botol", aturanPakai: "3x1 sendok takar sesudah makan" },
    ],
    resepAnak: [
      { kodeObat: "PCT_SYR", jumlahNilai: "1", satuanInput: "Botol", aturanPakai: "3x5 ml bila demam" },
      { kodeObat: "VITC", jumlahNilai: "6", satuanInput: "Tablet", aturanPakai: "1x1 tablet sesudah makan" },
    ],
  },
  {
    keluhan: "Nyeri ulu hati disertai mual sejak kemarin sore.",
    diagnosis: "Dispepsia / Gastritis ringan",
    tindakan: "Pemeriksaan fisik abdomen, edukasi pola makan teratur dan hindari makanan pedas.",
    catatan: "Anjurkan makan porsi kecil tetapi sering.",
    suhuC: 36.7,
    sistolikDewasa: 120,
    diastolikDewasa: 78,
    nadiDewasa: 80,
    napasDewasa: 18,
    resepDewasa: [
      { kodeObat: "ANTASIDA", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "3x1 tablet kunyah 30 menit sebelum makan" },
      { kodeObat: "DOMPERIDON", jumlahNilai: "6", satuanInput: "Tablet", aturanPakai: "3x1 tablet sebelum makan bila mual" },
    ],
    resepAnak: [
      { kodeObat: "ANTASIDA", jumlahNilai: "6", satuanInput: "Tablet", aturanPakai: "2x1/2 tablet kunyah sebelum makan" },
    ],
  },
  {
    keluhan: "BAB cair 4 kali sehari sejak semalam, tidak ada darah.",
    diagnosis: "Diare akut tanpa dehidrasi",
    tindakan: "Penilaian status hidrasi, pemberian oralit, edukasi cairan dan kebersihan makanan.",
    catatan: "Tanda dehidrasi negatif, anjurkan segera kembali bila muntah terus-menerus.",
    suhuC: 37.2,
    sistolikDewasa: 112,
    diastolikDewasa: 74,
    nadiDewasa: 86,
    napasDewasa: 19,
    resepDewasa: [
      { kodeObat: "ORALIT", jumlahNilai: "4", satuanInput: "Sachet", aturanPakai: "1 sachet dilarutkan dalam 200 ml air tiap BAB cair" },
      { kodeObat: "ZINC", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "1x1 tablet selama 10 hari" },
    ],
    resepAnak: [
      { kodeObat: "ORALIT", jumlahNilai: "3", satuanInput: "Sachet", aturanPakai: "1/2-1 gelas tiap BAB cair" },
      { kodeObat: "ZINC", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "1x1 tablet larutkan air selama 10 hari" },
    ],
  },
  {
    keluhan: "Sakit kepala berdenyut dan pegal di tengkuk sejak 2 hari.",
    diagnosis: "Nyeri kepala tegang (Tension headache)",
    tindakan: "Pengukuran tekanan darah, edukasi relaksasi dan tidur cukup.",
    catatan: "Tekanan darah dalam batas normal.",
    suhuC: 36.6,
    sistolikDewasa: 124,
    diastolikDewasa: 80,
    nadiDewasa: 78,
    napasDewasa: 18,
    resepDewasa: [
      { kodeObat: "IBUPROFEN", jumlahNilai: "6", satuanInput: "Tablet", aturanPakai: "3x1 tablet sesudah makan bila nyeri" },
      { kodeObat: "VITBK", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "1x1 tablet sesudah makan" },
    ],
    resepAnak: [
      { kodeObat: "PCT_TAB", jumlahNilai: "6", satuanInput: "Tablet", aturanPakai: "3x1/2 tablet bila nyeri" },
    ],
  },
  {
    keluhan: "Gatal-gatal dan bersin di pagi hari sejak 2 hari.",
    diagnosis: "Rinitis alergi ringan",
    tindakan: "Pemeriksaan saluran napas atas, edukasi hindari debu dan udara dingin.",
    catatan: "Diberi antihistamin dosis ringan.",
    suhuC: 36.5,
    sistolikDewasa: 116,
    diastolikDewasa: 74,
    nadiDewasa: 76,
    napasDewasa: 18,
    resepDewasa: [
      { kodeObat: "CTM", jumlahNilai: "6", satuanInput: "Tablet", aturanPakai: "2x1 tablet malam dan pagi bila gatal" },
      { kodeObat: "VITC", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "1x1 tablet sesudah makan" },
    ],
    resepAnak: [
      { kodeObat: "CTM", jumlahNilai: "4", satuanInput: "Tablet", aturanPakai: "2x1/2 tablet bila gatal" },
    ],
  },
  {
    keluhan: "Demam naik turun sejak 2 hari disertai nyeri telan.",
    diagnosis: "Faringitis akut",
    tindakan: "Pemeriksaan tenggorokan, edukasi kumur air garam hangat dan istirahat.",
    catatan: "Tenggorokan hiperemis ringan, tidak ada sesak.",
    suhuC: 38.2,
    sistolikDewasa: 122,
    diastolikDewasa: 78,
    nadiDewasa: 88,
    napasDewasa: 20,
    resepDewasa: [
      { kodeObat: "PCT_TAB", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "3x1 tablet sesudah makan" },
      { kodeObat: "VITC", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "1x1 tablet sesudah makan" },
    ],
    resepAnak: [
      { kodeObat: "AMOX_SYR", jumlahNilai: "1", satuanInput: "Botol", aturanPakai: "3x5 ml habiskan" },
      { kodeObat: "PCT_SYR", jumlahNilai: "1", satuanInput: "Botol", aturanPakai: "3x5 ml bila demam" },
    ],
  },
  {
    keluhan: "Kontrol tekanan darah rutin dan pegal di bahu.",
    diagnosis: "Hipertensi ringan terkontrol",
    tindakan: "Pemeriksaan tekanan darah, edukasi diet rendah garam dan olahraga ringan.",
    catatan: "Tekanan darah sedikit meningkat, anjurkan kontrol rutin 2 minggu lagi.",
    suhuC: 36.6,
    sistolikDewasa: 138,
    diastolikDewasa: 88,
    nadiDewasa: 78,
    napasDewasa: 18,
    resepDewasa: [
      { kodeObat: "VITBK", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "1x1 tablet sesudah makan" },
      { namaCustom: "Amlodipin 5 mg (resep rujukan puskesmas)", jumlahNilai: "10", satuanInput: "Tablet", aturanPakai: "1x1 tablet pagi hari" },
    ],
    resepAnak: [
      { kodeObat: "VITC", jumlahNilai: "6", satuanInput: "Tablet", aturanPakai: "1x1 tablet sesudah makan" },
    ],
  },
  {
    keluhan: "Ruam merah gatal ringan di lengan setelah berkebun.",
    diagnosis: "Dermatitis kontak ringan",
    tindakan: "Pembersihan area kulit, edukasi hindari garukan dan jaga kulit tetap kering.",
    catatan: "Oles tipis 2 kali sehari.",
    suhuC: 36.7,
    sistolikDewasa: 118,
    diastolikDewasa: 76,
    nadiDewasa: 76,
    napasDewasa: 18,
    resepDewasa: [
      { kodeObat: "SALEP_MATA", jumlahNilai: "1", satuanInput: "Tube", aturanPakai: "Oles tipis 2x sehari pada area ruam" },
      { kodeObat: "CTM", jumlahNilai: "6", satuanInput: "Tablet", aturanPakai: "1x1 tablet malam hari bila gatal" },
    ],
    resepAnak: [
      { kodeObat: "CTM", jumlahNilai: "4", satuanInput: "Tablet", aturanPakai: "1x1/2 tablet malam hari bila gatal" },
    ],
  },
];
