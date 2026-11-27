/**
 * Ajan 7 — Cevap anahtarı denetimi.
 * content/stages/** içindeki her sayısal cevabı (sorular + çözümlü örnek tahmin adımları)
 * bağımsız olarak formülle yeniden hesaplar; mümkün olanları ayrıca motorla (solveDC / solveTransient) çözer.
 * İçerikteki değer (ya da accept listesindeki herhangi biri) yeniden hesaplanan değere ±%3 içinde değilse test kalır.
 *
 * Formüller yalnızca kaynaktaki (content/kaynak/icerik-asama1.md) verilerle yazılmıştır.
 */
import { describe, it, expect } from 'vitest';
import { lessons } from '@/content';
import { solveDC, solveTransient, type Element, type Netlist } from '@/engine';
import { toNetlist } from '@/lab/netlist';
import { pickHint, near } from '@/lesson/check';

const TOL = 0.03;
const par = (...r: number[]) => 1 / r.reduce((s, x) => s + 1 / x, 0);
const twoPi = 2 * Math.PI;

/**
 * Bağımsız hesap tablosu. Anahtar:
 *  - soru: `${soruId}#${cevapIndeksi}`
 *  - tahmin adımı: `${dersId}|${tahminEtiketi}` (etiket ders içinde tekil değilse bölüm başlığının ilk kelimeleri eklenir)
 * Değer içerikteki birimdedir.
 */
const F: Record<string, number> = {
  /* ---- Ders 1 ---- */
  'a1-d1-s18-1#0': (12 / 470) * 1e3, // mA
  'a1-d1-s18-1#1': (12 * 12 / 470) * 1e3, // mW
  'a1-d1-s18-2#0': (5 - 2) / 0.01, // 300 Ω hesap; standart 330 accept'te
  'a1-d1-s18-2#1': (3 / 330) * 1e3, // standart değerle akım
  'a1-d1-s18-3#0': 10 * (12 - 3) / 3, // kΩ
  'a1-d1-s19-1#0': 24 / 10,
  'a1-d1-s19-1#1': 24 / par(10, 10, 10),
  'a1-d1-s19-2#0': 3 * 0.2,
  'a1-d1-s19-2#1': 3 * 3 * 0.2,
  'a1-d1-s19-3#0': 10 * (30 - 3) / 3, // 90 kΩ en az; standart 100
  'a1-d1-s19-3#1': 24 * 10 / (100 + 10),
  'a1-d1-s20-1#0': (12 - 3) / 0.01, // 900 Ω; standart 910
  'a1-d1-s20-1#1': 9 * (9 / 910) * 1e3, // mW, standart değerle
  'a1-d1-s20-2#0': Math.sqrt(0.1 * 4700),
  'a1-d1-s20-3#0': 120 + 15 + 3 * 2,
  'a1-d1|Akım': 24 / 10,
  'a1-d1|Güç': 24 * 2.4,
  'a1-d1|Güç (W olarak)': (24 * 24) / 10000,
  'a1-d1|I2 (2,2 kΩ kolu)': 24 / 2.2,
  'a1-d1|Toplam akım': 24 / 1 + 24 / 2.2,
  'a1-d1|Eşdeğer direnç': par(1000, 2200),
  'a1-d1|P1 (1 kΩ)': 24 * 24,
  'a1-d1|Kablo direnci': (0.0175 * 10) / 0.5,
  'a1-d1|Gerilim düşümü': 2 * 0.35,
  'a1-d1|Yükteki gerilim': 24 - 0.7,
  'a1-d1|Kablo kaybı': 4 * 0.35,
  'a1-d1|Direnç gerilimi|LED direnci': 24 - 2,
  'a1-d1|Gereken direnç': 22 / 5,
  'a1-d1|Gerçek akım|LED direnci': 22 / 4.7,
  'a1-d1|Direnç gücü|LED direnci': 22 * (22 / 4.7),
  'a1-d1|Direnç gerilimi|İşlemci pininden': 3.3 - 2,
  'a1-d1|Direnç': 1.3 / 0.002,
  'a1-d1|Gerçek akım|İşlemci pininden': 1.3 / 0.68,
  'a1-d1|Direnç gücü|İşlemci pininden': 1.3 * (1.3 / 0.68),
  'a1-d1|Bölücü akımı': 24 / 78,
  'a1-d1|Vout': (24 * 10) / 78,
  'a1-d1|Alt kol (R2 ∥ yük)': par(10, 10),
  'a1-d1|Yüklü Vout': (24 * 5) / 73,
  'a1-d1|30 V’ta Vout': (30 * 10) / 78,
  /* ---- Ders 2 ---- */
  'a1-d2-s31-1#0': 47e3 * 10e-6 * 1e3,
  'a1-d2-s31-2#0': 100e3 * 100e-6,
  'a1-d2-s31-2#1': 5 * 100e3 * 100e-6,
  'a1-d2-s31-3#0': 1 / (twoPi * 1e3 * 1e-6),
  'a1-d2-s32-1#0': 22e3 * 470e-9 * 1e3,
  'a1-d2-s32-2#0': 1 / (twoPi * 100e-9 * 1000) / 1e3,
  'a1-d2-s32-3#0': ((1000e-6 * 1) / 0.5) * 1e3,
  'a1-d2|τ|ESP32': 10e3 * 1e-6 * 1e3,
  'a1-d2|10 ms’deki EN gerilimi': 3.3 * (1 - Math.exp(-1)),
  'a1-d2|τ|Buton': 10e3 * 100e-9 * 1e3,
  'a1-d2|5τ': 5 * 1,
  'a1-d2|Süre': ((470e-6 * 2) / 0.1) * 1e3,
  'a1-d2|20 ms için en az C': ((0.1 * 0.02) / 2) * 1e6,
  'a1-d2|C': (1 / (twoPi * 10e3 * 100)) * 1e9,
  'a1-d2|Gerçek fc': 1 / (twoPi * 10e3 * 150e-9),
  /* ---- Ders 3 ---- */
  'a1-d3-s45-1#0': 2 * 0.45,
  'a1-d3-s46-1#0': (12 - 5.1) / 5, // 1,38 kΩ; standart 1,5 kΩ (value)
  'a1-d3-s46-1#1': (12 - 5.1) / 1.5,
  'a1-d3-s46-3#0': 3 * 0.5,
  'a1-d3|En az ileri akım': 2 * 0.3,
  'a1-d3|Kayıp': 0.4 * 0.3,
  'a1-d3|Karta ulaşan gerilim': 24 - 0.4,
  'a1-d3|Seri direnç': (24 - 3.3) / 2,
  'a1-d3|Direnç gücü': (24 - 3.3) * ((24 - 3.3) / 10),
  'a1-d3|30 V’ta direnç gücü': (30 - 3.3) * ((30 - 3.3) / 10),
  'a1-d3|Üst sınır (2 kat)': 2 * 0.4,
  /* ---- Ders 4 ---- */
  'a1-d4-s57-1#0': 1.5 * 1.5 * 0.08,
  'a1-d4-s58-1#0': 60 / 24,
  'a1-d4-s58-1#1': (60 / 24) ** 2 * 0.03,
  'a1-d4-s58-2#0': 50 + 0.5 * 100,
  'a1-d4-s58-3#0': Math.sqrt(0.3 / 0.1),
  'a1-d4|Kayıp|2 A’lik': 2 * 2 * 0.05,
  'a1-d4|Sıcaklık artışı|2 A’lik': 0.2 * 250,
  'a1-d4|Çip sıcaklığı': 45 + 50,
  'a1-d4|3 A’de kayıp': 9 * 0.05,
  'a1-d4|Kayıp|24 V, 1 A’lik': 1 * 0.1,
  'a1-d4|Sıcaklık artışı|24 V, 1 A’lik': 0.1 * 250,
  'a1-d4|İzin verilen artış': 105 - 45,
  'a1-d4|İzin verilen kayıp': 60 / 250,
  'a1-d4|En yüksek akım': Math.sqrt(0.24 / 0.05),
  'a1-d4|Gate gerilimi': (3.3 * 10) / 10.1,
  /* ---- Ders 5 ---- */
  'a1-d5-s68-1#0': (5 - 3.3) * 0.2,
  'a1-d5-s68-2#0': (3.3 / 12) * 100,
  'a1-d5-s69-1#0': 3.3 * 0.5,
  'a1-d5-s69-1#1': (3.3 * 0.5) / 0.9,
  'a1-d5-s69-1#2': ((3.3 * 0.5) / 0.9 / 12) * 1e3,
  'a1-d5-s69-2#0': 10 * (3.3 / 0.8 - 1),
  'a1-d5-s69-2#1': 0.8 * (1 + 31.6 / 10),
  'a1-d5-s69-3#0': (12 - 5) * 0.3,
  'a1-d5|LDO üzerindeki gerilim': 24 - 3.3,
  'a1-d5|LDO kaybı': 20.7 * 0.1,
  'a1-d5|Verim': ((3.3 * 0.1) / (24 * 0.1)) * 100,
  'a1-d5|Çıkış gücü': 3.3 * 0.3,
  'a1-d5|Giriş gücü': 0.99 / 0.88,
  'a1-d5|Giriş akımı': (0.99 / 0.88 / 24) * 1e3,
  'a1-d5|Buck kaybı': 0.99 / 0.88 - 0.99,
  'a1-d5|Vout': 0.6 * (1 + 100 / 22.1),
  'a1-d5|R1': 22.1 * (5 / 0.6 - 1),
  'a1-d5|Sağlama: Vout': 0.6 * (1 + 162 / 22.1),
  /* ---- Ders 6, Kart 1, Pratik ---- */
  'a1-d6-s79-4#0': 10e3 * 100e-9 * 1e3,
  'a1-d6|Gate gerilimi': (3.3 * 10) / 10.1,
  'a1-kart1-s63-1#0': ((3.3 * 0.3) / 0.88 / 24) * 1e3,
  'a1-kart1-s37-1#0': 0.4 * 0.3,
  'a1-kart1-s37-1#1': 24 - 0.4,
  'a1-pratik-s86-1#0': (24 / 220) * 1e3,
  'a1-pratik-s86-1#1': (24 * 24) / 220,
};

/**
 * Formülle doğrulanamayan (kural/karar içeren) cevaplar: kaynakla elle karşılaştırıldı, burada yalnızca listelenir.
 */
const MANUAL: Record<string, string> = {
  'a1-d3-s46-2#0': 'Kural: serbest geçiş diyodu en az bobin akımı (50 mA, pay ile 100 mA). Kaynak Slayt 46 ile aynı.',
  'a1-d3-s46-2#1': 'Kural: 24 V hatta 40 V sınıfı. Kaynak Slayt 46 ile aynı.',
  'a1-d3|Diyotun gördüğü ters gerilim': 'Kaynakta 29 V (24 V hat + dalgalanma) verilmiş; formülle türetilmiyor.',
  'a1-d3|Standart sigorta': 'Standart değer seçimi (1 A).',
};

type Entry = { key: string; altKey?: string; where: string; value: number; accept: number[]; tol: number; unit: string };

function collectEntries(): Entry[] {
  const out: Entry[] = [];
  for (const L of lessons) {
    for (const s of L.sections) {
      if (s.type === 'questions') {
        for (const q of s.questions) {
          if (q.type !== 'numeric') continue;
          q.answers.forEach((a, i) =>
            out.push({ key: `${q.id}#${i}`, where: `${L.id} soru ${q.id} [${a.label ?? i}]`, value: a.value, accept: a.accept ?? [], tol: a.tolerance ?? TOL, unit: a.unit }),
          );
        }
      }
      if (s.type === 'worked-example') {
        for (const st of s.steps) {
          if (!st.predict) continue;
          const lbl = st.predict.label ?? '';
          const first = s.title.split(/[:?]/)[0];
          // Bölüm başlığına göre ayırt edici anahtar (aynı etiket birden çok örnekte varsa)
          const disamb = Object.keys(F).find((k) => k.startsWith(`${L.id}|${lbl}|`) && first.startsWith(k.split('|')[2]));
          out.push({
            key: disamb ?? `${L.id}|${lbl}`,
            where: `${L.id} çözümlü örnek “${s.title}” tahmin [${lbl}]`,
            value: st.predict.value,
            accept: st.predict.accept ?? [],
            tol: st.predict.tolerance ?? TOL,
            unit: st.predict.unit,
          });
        }
      }
    }
  }
  return out;
}

const entries = collectEntries();

describe('Cevap anahtarı: formülle yeniden hesap (±%3)', () => {
  it('sayısal cevap bulundu', () => expect(entries.length).toBeGreaterThan(100));

  it('her sayısal cevap bağımsız formülle ya da elle denetlendi (kapsam)', () => {
    const uncovered = entries.filter((e) => F[e.key] === undefined && MANUAL[e.key] === undefined).map((e) => `${e.where} → ${e.value} ${e.unit} (anahtar ${e.key})`);
    expect(uncovered).toEqual([]);
  });

  it('içerikteki değer ya da accept değerlerinden biri yeniden hesaplanan değere ±%3 yakın', () => {
    const bad: string[] = [];
    for (const e of entries) {
      const f = F[e.key];
      if (f === undefined) continue;
      const cands = [e.value, ...e.accept];
      if (!cands.some((c) => near(c, f, TOL))) bad.push(`${e.where}: içerik ${cands.join(' / ')} ${e.unit}, hesap ${+f.toPrecision(4)} ${e.unit}`);
    }
    expect(bad).toEqual([]);
  });

  it('formülle hesaplanan doğru değer kullanıcının toleransında kabul ediliyor (öğrenci doğru hesapladığında kalmamalı)', () => {
    const bad: string[] = [];
    for (const e of entries) {
      const f = F[e.key];
      if (f === undefined) continue;
      const cands = [e.value, ...e.accept];
      if (!cands.some((c) => near(f, c, e.tol))) bad.push(`${e.where}: doğru hesap ${+f.toPrecision(4)} ${e.unit}, kabul edilen ${cands.join(' / ')} (tolerans ±%${e.tol * 100})`);
    }
    expect(bad).toEqual([]);
  });
});

describe('Cevap anahtarı: ipuçları tutarlı', () => {
  it('whenValue ipucu hiçbir doğru cevaba (±%3) denk gelmiyor', () => {
    const bad: string[] = [];
    for (const L of lessons) for (const s of L.sections) if (s.type === 'questions') for (const q of s.questions) {
      if (q.type !== 'numeric') continue;
      for (const h of q.hints) {
        if (h.whenValue === undefined) continue;
        q.answers.forEach((a, i) => {
          for (const c of [a.value, ...(a.accept ?? [])]) if (near(h.whenValue!, c, a.tolerance ?? TOL)) bad.push(`${q.id}: ipucu whenValue ${h.whenValue} cevap ${i} (${c} ${a.unit}) ile çakışıyor`);
        });
      }
    }
    expect(bad).toEqual([]);
  });

  it('her sayısal soruda en az bir genel (değerden bağımsız) ipucu var: rastgele yanlışta da ipucu çıkar', () => {
    const bad: string[] = [];
    for (const L of lessons) for (const s of L.sections) if (s.type === 'questions') for (const q of s.questions) {
      const h = pickHint(q.hints, [123456.789], 0);
      if (!h) bad.push(q.id);
    }
    expect(bad).toEqual([]);
  });
});

/* ---------- Motorla yeniden hesap ---------- */

let seq = 0;
const R = (a: string, b: string, r: number, extra: Record<string, number> = {}): Element => ({ id: `R${++seq}`, kind: 'resistor', nodes: [a, b], params: { R: r, ...extra } });
const V = (p: string, v: number, id = `V${++seq}`): Element => ({ id, kind: 'vsource', nodes: [p, '0'], params: { V: v } });
const GND: Element = { id: 'G', kind: 'ground', nodes: ['0'], params: {} };
const net = (...els: Element[]): Netlist => ({ elements: [GND, ...els] });
function dc(n: Netlist) {
  const r = solveDC(n);
  if (!r.ok) throw new Error(r.error.message);
  return r;
}
const close = (x: number, target: number, tol = TOL) => expect(Math.abs(x - target) / Math.abs(target), `motor ${x}, beklenen ${target}`).toBeLessThanOrEqual(tol);

describe('Cevap anahtarı: motorla yeniden hesap', () => {
  it('a1-d1-s18-1: 12 V, 470 Ω → 25,5 mA, 306 mW', () => {
    const r = R('a', '0', 470);
    const s = dc(net(V('a', 12), r));
    close(s.elements[r.id].i * 1e3, 25.5);
    close(s.elements[r.id].p * 1e3, 306);
  });
  it('a1-d1-s18-2: 5 V, 330 Ω + LED 2 V → 9,1 mA', () => {
    const r = R('a', 'b', 330);
    const s = dc(net(V('a', 5), r, { id: 'D', kind: 'led', nodes: ['b', '0'], params: { Vf: 2 } }));
    close(s.elements[r.id].i * 1e3, 9.1);
  });
  it('a1-d1-s19-1: 3 × 10 kΩ paralel 24 V → 7,2 mA', () => {
    const v = V('a', 24, 'VS');
    const s = dc(net(v, R('a', '0', 1e4), R('a', '0', 1e4), R('a', '0', 1e4)));
    close(Math.abs(s.elements.VS.i) * 1e3, 7.2);
  });
  it('a1-d1-s19-3: 24 V, 100 kΩ / 10 kΩ → 2,18 V; 30 V → ≤ 3 V', () => {
    const s = dc(net(V('a', 24), R('a', 'o', 1e5), R('o', '0', 1e4)));
    close(s.nodeVoltages.o, 2.18);
    const s30 = dc(net(V('a', 30), R('a', 'o', 1e5), R('o', '0', 1e4)));
    expect(s30.nodeVoltages.o).toBeLessThanOrEqual(3);
  });
  it('a1-d1-s20-1: 12 V, 910 Ω + mavi LED 3 V → dirençte 89 mW', () => {
    const r = R('a', 'b', 910);
    const s = dc(net(V('a', 12), r, { id: 'D', kind: 'led', nodes: ['b', '0'], params: { Vf: 3 } }));
    close(s.elements[r.id].p * 1e3, 89);
  });
  it('a1-d1-s20-2: 21,7 V’ta 4,7 kΩ 0603 → 100 mW (sınırda)', () => {
    const r = R('a', '0', 4700, { Pmax: 0.1 });
    const s = dc(net(V('a', 21.7), r));
    close(s.elements[r.id].p, 0.1);
  });
  it('a1-d1 LED örneği: 24 V, 4,7 kΩ + LED → 4,68 mA, 103 mW', () => {
    const r = R('a', 'b', 4700);
    const s = dc(net(V('a', 24), r, { id: 'D', kind: 'led', nodes: ['b', '0'], params: { Vf: 2 } }));
    close(s.elements[r.id].i * 1e3, 4.68);
    close(s.elements[r.id].p * 1e3, 103);
  });
  it('a1-d1 bölücü yüklemesi: 68k/10k ∥ 10k → 1,64 V', () => {
    const s = dc(net(V('a', 24), R('a', 'o', 68e3), R('o', '0', 1e4), R('o', '0', 1e4)));
    close(s.nodeVoltages.o, 1.64);
  });
  it('a1-d2 EN pini: 10 kΩ, 1 µF, 3,3 V → 10 ms’de 2,1 V', () => {
    const n = net(V('a', 3.3), R('a', 'en', 1e4), { id: 'C', kind: 'capacitor', nodes: ['en', '0'], params: { C: 1e-6 } });
    const t = solveTransient(n, { tEnd: 0.01, dt: 1e-5 });
    if (!t.ok) throw new Error(t.error.message);
    const v = t.nodeVoltages.en;
    close(v[v.length - 1], 2.1);
  });
  it('a1-d2-s31-2: 100 kΩ, 100 µF → 5τ = 50 s’de ≥ %99 dolu', () => {
    const n = net(V('a', 5), R('a', 'c', 1e5), { id: 'C', kind: 'capacitor', nodes: ['c', '0'], params: { C: 100e-6 } });
    const t = solveTransient(n, { tEnd: 50, dt: 0.01 });
    if (!t.ok) throw new Error(t.error.message);
    const v = t.nodeVoltages.c;
    expect(v[v.length - 1] / 5).toBeGreaterThan(0.99);
  });
  it('a1-d3-s46-1: 12 V, 1,5 kΩ, Zener 5,1 V → 4,6 mA', () => {
    const r = R('a', 'k', 1500);
    const s = dc(net(V('a', 12), r, { id: 'Z', kind: 'zener', nodes: ['0', 'k'], params: { Vz: 5.1 } }));
    close(s.elements[r.id].i * 1e3, 4.6);
  });
  it('a1-d3 Zener örneği: 24 V, 10 kΩ, 3,3 V → 2,07 mA ve 43 mW; 30 V’ta 71 mW', () => {
    const r = R('a', 'k', 1e4);
    const s = dc(net(V('a', 24), r, { id: 'Z', kind: 'zener', nodes: ['0', 'k'], params: { Vz: 3.3 } }));
    close(s.elements[r.id].i * 1e3, 2.07);
    close(s.elements[r.id].p * 1e3, 43);
    const r2 = R('a', 'k', 1e4);
    const s2 = dc(net(V('a', 30), r2, { id: 'Z', kind: 'zener', nodes: ['0', 'k'], params: { Vz: 3.3 } }));
    close(s2.elements[r2.id].p * 1e3, 71);
  });
  it('a1-d3 ters polarite: SS34 0,3 A → 0,12 W, karta 23,6 V', () => {
    const s = dc(net(V('a', 24), { id: 'D', kind: 'schottky', nodes: ['a', 'b'], params: { Vf: 0.4 } }, R('b', '0', 23.6 / 0.3)));
    close(s.elements.D.p, 0.12);
    close(s.nodeVoltages.b, 23.6, 0.005);
  });
  const mos = (iLoad: number, rds: number, rth: number, tamb: number) => {
    const rl = 24 / iLoad - rds;
    return dc(net(V('vdd', 24), V('g', 3.3), R('vdd', 'd', rl), { id: 'M', kind: 'nmos', nodes: ['g', 'd', '0'], params: { Vth: 2, Rdson: rds, RthJA: rth, Tamb: tamb, TjMax: 175 } }));
  };
  it('a1-d4: 2 A, 50 mΩ, 250 °C/W, 45 °C → 0,2 W, 95 °C', () => {
    const s = mos(2, 0.05, 250, 45);
    close(s.elements.M.p, 0.2);
    close(s.elements.M.extra!.tj, 95);
  });
  it('a1-d4-s57-1: 1,5 A, 80 mΩ → 0,18 W', () => close(mos(1.5, 0.08, 250, 25).elements.M.p, 0.18));
  it('a1-d4-s58-1: 2,5 A, 30 mΩ → 0,19 W', () => close(mos(2.5, 0.03, 250, 25).elements.M.p, 0.1875));
  it('a1-d4-s58-2: 0,5 W, 100 °C/W, 50 °C → 100 °C', () => close(mos(Math.sqrt(0.5 / 0.1), 0.1, 100, 50).elements.M.extra!.tj, 100));
  it('a1-d4-s58-3: 1,73 A, 100 mΩ → 0,3 W', () => close(mos(1.73, 0.1, 250, 25).elements.M.p, 0.3));
  it('a1-d4 gate bölücüsü: 3,3 V, 100 Ω / 10 kΩ → 3,27 V', () => {
    const s = dc(net(V('a', 3.3), R('a', 'g', 100), R('g', '0', 1e4)));
    close(s.nodeVoltages.g, 3.27);
  });
  it('a1-d5: geri besleme 100 kΩ / 22,1 kΩ, çıkış 3,31 V → FB 0,6 V; ters takılırsa 2,7 V', () => {
    close(dc(net(V('a', 3.31), R('a', 'fb', 1e5), R('fb', '0', 22.1e3))).nodeVoltages.fb, 0.6);
    close(dc(net(V('a', 3.31), R('a', 'fb', 22.1e3), R('fb', '0', 1e5))).nodeVoltages.fb, 2.7);
  });
  it('a1-d5-s69-2: 31,6 kΩ / 10 kΩ, FB 0,8 V → çıkış 3,33 V (FB = 3,33 × 10/41,6)', () => {
    close(dc(net(V('a', 3.33), R('a', 'fb', 31.6e3), R('fb', '0', 1e4))).nodeVoltages.fb, 0.8);
  });
  it('a1-pratik-s86-1: 24 V, 220 Ω → 109 mA, 2,6 W', () => {
    const r = R('a', '0', 220);
    const s = dc(net(V('a', 24), r));
    close(s.elements[r.id].i * 1e3, 109);
    close(s.elements[r.id].p, 2.6);
  });
});

/* ---------- İçerikteki animasyon/deneme devreleri ---------- */

describe('İçerik devreleri: animasyon, deneme ve çözümlü örnek devreleri hatasız çözülür', () => {
  for (const L of lessons) {
    L.sections.forEach((s, idx) => {
      if (s.type !== 'animation' && s.type !== 'playground' && !(s.type === 'worked-example' && s.circuit)) return;
      const circuit = s.circuit!;
      it(`${L.id} #${idx} ${s.type}: ${s.title}`, () => {
        const m = toNetlist(circuit);
        const r = solveDC(m.netlist);
        expect(r.ok, r.ok ? '' : r.error.message).toBe(true);
        if (s.type === 'animation' && s.transient) {
          const t = solveTransient(m.netlist, { tEnd: s.transient.tEnd, dt: s.transient.dt, maxSamples: 400 });
          expect(t.ok, t.ok ? '' : t.error.message).toBe(true);
        }
        if (s.type === 'playground') {
          // Sürgülerin uç değerlerinde de çözülmeli
          for (const sl of s.sliders) for (const val of [sl.min, sl.max]) {
            const scale = ({ k: 1e3, M: 1e6, m: 1e-3, 'µ': 1e-6, u: 1e-6, n: 1e-9, p: 1e-12 } as Record<string, number>)[sl.unit.length > 1 && sl.unit !== '°C' ? sl.unit[0] : ''] ?? 1;
            const c2 = JSON.parse(JSON.stringify(circuit));
            const comp = c2.components.find((c: { id: string }) => c.id === sl.component);
            expect(comp, `sürgü parçası yok: ${sl.component}`).toBeTruthy();
            comp.params[sl.param] = val * scale;
            const r2 = solveDC(toNetlist(c2).netlist);
            expect(r2.ok, `${sl.label}=${val}${sl.unit}: ${r2.ok ? '' : r2.error.message}`).toBe(true);
          }
          // Okuma kaynakları devrede var
          for (const ro of s.readouts) expect(circuit.components.some((c) => c.id === ro.source.component), `okuma parçası yok: ${ro.source.component}`).toBe(true);
        }
        if (s.type === 'animation' && s.interactive) for (const id of s.interactive) expect(circuit.components.some((c) => c.id === id), `etkileşimli parça yok: ${id}`).toBe(true);
      });
    });
  }
});
