import { describe, it, expect } from 'vitest';
import {
  standardValue, parseQty, toInputText, solveOhm, solvePower, packageChecks, smallestPackage, maxVoltageForPower,
  ledResistor, divider, dividerSolve, rc, rcVoltage, capForCutoff, resForCutoff, rcCutoff, rcTimeTo,
  mosfetThermal, conductionLoss, junctionTemp, maxCurrent, buckInput, fbVout, fbR1, fbR2, traceWidth, traceResistance,
  PCB_TABLE, E96,
} from './calc';

/** Göreli tolerans: varsayılan %1 (kaynaktaki sayılar 2–3 anlamlı basamağa yuvarlanmış) */
const near = (actual: number, expected: number, rel = 0.01) =>
  expect(Math.abs(actual - expected) / Math.abs(expected)).toBeLessThanOrEqual(rel);

describe('standart değer serileri', () => {
  it('E96 listesi 96 değer içerir', () => expect(E96).toHaveLength(96));
  it('Slayt 14: 4,4 kΩ → E12 4,7 kΩ', () => expect(standardValue(4400, 'E12')).toBe(4700));
  it('Slayt 15: 650 Ω → E12 680 Ω', () => expect(standardValue(650, 'E12')).toBe(680));
  it('Slayt 18: 300 Ω → E12 330 Ω', () => expect(standardValue(300, 'E12')).toBe(330));
  it('Slayt 20: 900 Ω → E24 910 Ω', () => expect(standardValue(900, 'E24')).toBe(910));
  it('Slayt 30: 159 nF → E12 150 nF', () => near(standardValue(159.15e-9, 'E12'), 150e-9, 1e-9));
  it('Slayt 32: 1,59 kΩ → E24 1,6 kΩ', () => expect(standardValue(1591.5, 'E24')).toBe(1600));
  it('Slayt 46: 1,38 kΩ → E12 1,5 kΩ', () => expect(standardValue(1380, 'E12')).toBe(1500));
  it('Slayt 67: 162 kΩ E96 serisinde vardır', () => expect(standardValue(162_070, 'E96')).toBe(162_000));
  it('Slayt 69: 31,25 kΩ → E96 31,6 kΩ', () => expect(standardValue(31_250, 'E96')).toBe(31_600));
  it('Slayt 19: en az 90 kΩ → bir üst E12 100 kΩ', () => expect(standardValue(90_000, 'E12', 'up')).toBe(100_000));
  it('bir alt yuvarlama', () => expect(standardValue(4400, 'E12', 'down')).toBe(3900));
  it('tam değer kendisini verir', () => expect(standardValue(10_000, 'E12', 'up')).toBe(10_000));
  it('geçersiz giriş NaN', () => expect(standardValue(0)).toBeNaN());
});

describe('giriş ayrıştırma', () => {
  it('virgüllü ondalık', () => expect(parseQty('2,4')).toEqual({ value: 2.4 }));
  it('önekli yazım 4,7k', () => expect(parseQty('4,7k')).toEqual({ value: 4.7, prefix: 1e3 }));
  it('RKM yazımı 4k7', () => expect(parseQty('4k7')).toEqual({ value: 4.7, prefix: 1e3 }));
  it('100n', () => expect(parseQty('100n')).toEqual({ value: 100, prefix: 1e-9 }));
  it('µ öneki', () => expect(parseQty('10µ')?.prefix).toBe(1e-6));
  it('boş ve bozuk giriş null', () => {
    expect(parseQty('')).toBeNull();
    expect(parseQty('abc')).toBeNull();
  });
  it('giriş metni virgüllü ve binlik ayırıcısız', () => {
    expect(toInputText(2.4)).toBe('2,4');
    expect(toInputText(1000)).toBe('1000');
  });
});

describe('Ohm kanunu (Slayt 6, 7, 9)', () => {
  it('24 V, 10 kΩ → 2,4 mA', () => {
    const r = solveOhm(24, null, 10_000);
    expect(r.ok && r.solved).toBe('I');
    if (r.ok) near(r.I, 2.4e-3);
  });
  it('10 kΩ × 2,4 mA = 24 V', () => {
    const r = solveOhm(null, 2.4e-3, 10_000);
    if (!r.ok) throw new Error();
    near(r.V, 24);
  });
  it('Slayt 16: R = 24 V / 0,308 mA ≈ 78 kΩ', () => {
    const r = solveOhm(24, 0.3077e-3, null);
    if (!r.ok) throw new Error();
    near(r.R, 78_000);
  });
  it('Slayt 19: 0,2 Ω yoldan 3 A → 0,6 V düşüm', () => {
    const r = solveOhm(null, 3, 0.2);
    if (!r.ok) throw new Error();
    near(r.V, 0.6);
  });
  it('boş alan yoksa ya da ikiden fazla boşsa hata', () => {
    expect(solveOhm(1, 1, 1)).toEqual({ ok: false, reason: 'bos-alan-yok' });
    expect(solveOhm(1, null, null)).toEqual({ ok: false, reason: 'eksik' });
    expect(solveOhm(1, null, 0).ok).toBe(false);
  });
});

describe('güç ve kılıf (Slayt 8, 9, 14, 18–20)', () => {
  it('Slayt 9: 24 V, 10 kΩ → 57,6 mW, 0805 uygun', () => {
    const p = solvePower(24, null, 10_000);
    if (!p.ok) throw new Error();
    near(p.P, 0.0576);
    expect(packageChecks(p.P).find((c) => c.id === '0805')?.status).toBe('uygun');
    expect(smallestPackage(p.P)?.id).toBe('0805');
  });
  it('Slayt 14: 103 mW → 0603 yetmez, 0805 sınırda, 1206 uygun', () => {
    const st = Object.fromEntries(packageChecks(0.103).map((c) => [c.id, c.status]));
    expect(st).toEqual({ '0603': 'yetmez', '0805': 'sinirda', '1206': 'uygun' });
  });
  it('Slayt 18: 12 V, 470 Ω → 25,5 mA ve 306 mW', () => {
    const p = solvePower(12, null, 470);
    if (!p.ok) throw new Error();
    near(p.I, 25.5e-3);
    near(p.P, 0.306);
  });
  it('Slayt 11: kabloda 2 A, 0,35 Ω → 1,4 W (P = I² × R)', () => {
    const p = solvePower(null, 2, 0.35);
    if (!p.ok) throw new Error();
    expect(p.from).toBe('IR');
    near(p.P, 1.4);
  });
  it('Slayt 19: 3 A, 0,2 Ω → 1,8 W', () => {
    const p = solvePower(null, 3, 0.2);
    if (p.ok) near(p.P, 1.8);
  });
  it('Slayt 20: 0603 (100 mW) 4,7 kΩ en fazla ≈ 21,7 V', () => near(maxVoltageForPower(0.1, 4700), 21.7));
});

describe('LED direnci (Slayt 14, 15, 18, 20)', () => {
  it('Slayt 14: 24 V, 2 V, 5 mA → 4,4 kΩ, 4,7 kΩ, 4,68 mA, 103 mW', () => {
    const r = ledResistor({ vs: 24, vf: 2, i: 5e-3 });
    if (!r.ok) throw new Error();
    near(r.vr, 22);
    near(r.r, 4400);
    expect(r.rStd).toBe(4700);
    near(r.iStd, 4.68e-3);
    near(r.pStd, 0.103);
  });
  it('Slayt 14 karar: 2 mA hedefi 11 kΩ ister; bir alt E12 10 kΩ ile ≈48 mW', () => {
    const r = ledResistor({ vs: 24, vf: 2, i: 2e-3, mode: 'down' });
    if (!r.ok) throw new Error();
    near(r.r, 11_000);
    expect(r.rStd).toBe(10_000);
    near(r.pStd, 0.0484);
  });
  it('Slayt 15: 3,3 V, 2,0 V, 2 mA → 650 Ω, 680 Ω, 1,9 mA, 2,5 mW', () => {
    const r = ledResistor({ vs: 3.3, vf: 2, i: 2e-3 });
    if (!r.ok) throw new Error();
    near(r.r, 650);
    expect(r.rStd).toBe(680);
    near(r.iStd, 1.91e-3);
    near(r.pStd, 2.49e-3);
  });
  it('Slayt 18: 5 V, 2 V, 10 mA → 330 Ω, 9,1 mA', () => {
    const r = ledResistor({ vs: 5, vf: 2, i: 10e-3 });
    if (!r.ok) throw new Error();
    expect(r.rStd).toBe(330);
    near(r.iStd, 9.1e-3);
  });
  it('Slayt 20: 12 V, 3 V, 10 mA → 900 Ω, E24 910 Ω, ≈89 mW', () => {
    const r = ledResistor({ vs: 12, vf: 3, i: 10e-3, series: 'E24' });
    if (!r.ok) throw new Error();
    expect(r.rStd).toBe(910);
    near(r.pStd, 0.089);
  });
  it('kaynak gerilimi LED geriliminden küçükse hata', () => {
    expect(ledResistor({ vs: 2, vf: 3, i: 1e-3 })).toEqual({ ok: false, reason: 'gerilim-yetmez' });
  });
});

describe('gerilim bölücü (Slayt 16, 17, 18, 55)', () => {
  it('Slayt 16: 24 V, 68 kΩ / 10 kΩ → 0,308 mA, 3,08 V', () => {
    const d = divider(24, 68e3, 10e3);
    near(d.i, 0.308e-3);
    near(d.vout, 3.08);
  });
  it('Slayt 17: 10 kΩ yükle 1,64 V', () => {
    const d = divider(24, 68e3, 10e3, 10e3);
    near(d.loaded!.r2eff, 5000);
    near(d.loaded!.vout, 1.64);
  });
  it('Slayt 17: giriş 30 V → 3,85 V', () => near(divider(30, 68e3, 10e3).vout, 3.85));
  it('Slayt 17 notu: 100 kΩ / 10 kΩ → 30 V’ta 2,73 V, 24 V’ta 2,18 V', () => {
    near(divider(30, 100e3, 10e3).vout, 2.73);
    near(divider(24, 100e3, 10e3).vout, 2.18);
  });
  it('Slayt 55: gate bölücü 3,3 V, 100 Ω / 10 kΩ → 3,27 V', () => near(divider(3.3, 100, 10e3).vout, 3.27, 0.002));
  it('Slayt 18: 12 V → 3 V, R2 = 10 kΩ → R1 = 30 kΩ', () => {
    const s = dividerSolve(12, 3, 'R2', 10e3);
    if (!s.ok) throw new Error();
    near(s.r, 30e3);
  });
  it('Slayt 19: 30 V → 3 V, R2 = 10 kΩ → R1 en az 90 kΩ', () => {
    const s = dividerSolve(30, 3, 'R2', 10e3);
    if (!s.ok) throw new Error();
    near(s.r, 90e3);
  });
  it('R1 bilinirse R2: 12 V → 3 V, R1 = 30 kΩ → 10 kΩ', () => {
    const s = dividerSolve(12, 3, 'R1', 30e3);
    if (s.ok) near(s.r, 10e3);
  });
  it('hedef girişten büyükse hata', () => expect(dividerSolve(5, 6, 'R2', 1e3).ok).toBe(false));
});

describe('RC (Slayt 25–33)', () => {
  it('Slayt 26: 10 kΩ × 1 µF = 10 ms; 3,3 V’un %63’ü ≈ 2,1 V', () => {
    const r = rc(10e3, 1e-6);
    near(r.tau, 10e-3);
    near(r.t5, 50e-3);
    near(rcVoltage(3.3, r.tau, r.tau), 2.09);
  });
  it('Slayt 25 tablosu: 1τ %63, 2τ %86, 3τ %95, 5τ %99', () => {
    const t = rc(1, 1).table;
    expect(Math.round(t[0].fraction * 100)).toBe(63);
    expect(Math.round(t[1].fraction * 100)).toBe(86);
    expect(Math.round(t[2].fraction * 100)).toBe(95);
    expect(Math.round(t[4].fraction * 100)).toBe(99);
  });
  it('Slayt 27: 10 kΩ × 100 nF = 1 ms, 5τ = 5 ms', () => near(rc(10e3, 100e-9).t5, 5e-3));
  it('Slayt 29: 10 kΩ, 100 nF → fc ≈ 159 Hz', () => near(rcCutoff(10e3, 100e-9), 159));
  it('Slayt 30: 10 kΩ, 100 Hz → 159 nF; 150 nF ile 106 Hz', () => {
    near(capForCutoff(10e3, 100), 159e-9);
    near(rcCutoff(10e3, 150e-9), 106);
  });
  it('Slayt 31: 47 kΩ × 10 µF = 470 ms; 100 kΩ × 100 µF → 5τ = 50 s; 1 kΩ, 1 µF → 159 Hz', () => {
    near(rc(47e3, 10e-6).tau, 0.47);
    near(rc(100e3, 100e-6).t5, 50);
    near(rc(1e3, 1e-6).fc, 159);
  });
  it('Slayt 32: 22 kΩ × 470 nF ≈ 10,3 ms; 100 nF, 1 kHz → 1,59 kΩ', () => {
    near(rc(22e3, 470e-9).tau, 10.3e-3);
    near(resForCutoff(100e-9, 1000), 1.59e3);
  });
  it('Slayt 33 / motor doğrulaması: 100 kΩ, 100 µF, 5 V → 10 s’de 3,16 V', () => near(rcVoltage(5, 10, rc(100e3, 100e-6).tau), 3.16));
  it('hedef gerilime ulaşma süresi', () => {
    near(rcTimeTo(3.16, 5, 10), 10);
    expect(rcTimeTo(6, 5, 10)).toBeNaN();
  });
});

describe('MOSFET kayıp ve sıcaklık (Slayt 51–58)', () => {
  const base = { rds: 0.05, rth: 250, tamb: 45, tjMax: 150, tjTarget: 105 };
  it('Slayt 52: 2 A, 50 mΩ, 250 °C/W, 45 °C → 0,2 W, +50 °C, Tj 95 °C', () => {
    const m = mosfetThermal({ i: 2, ...base });
    near(m.p, 0.2);
    near(m.dT, 50);
    near(m.tj, 95);
    expect(m.status).toBe('uygun');
  });
  it('Slayt 52: 3 A’de 0,45 W ve 112 °C artış', () => {
    const m = mosfetThermal({ i: 3, ...base });
    near(m.p, 0.45);
    near(m.dT, 112.5);
    expect(m.status).toBe('asildi');
  });
  it('Slayt 54: Tj ≤ 105 °C için en fazla 0,24 W ve ≈ 2,2 A', () => {
    const m = maxCurrent(105, 45, 250, 0.05);
    near(m.pMax, 0.24);
    near(m.iMax, 2.19);
  });
  it('Slayt 53: 1 A, 100 mΩ → 0,1 W, 25 °C artış', () => {
    const m = mosfetThermal({ i: 1, ...base, rds: 0.1 });
    near(m.p, 0.1);
    near(m.dT, 25);
  });
  it('Slayt 57: 1,5 A, 80 mΩ → 0,18 W', () => near(conductionLoss(1.5, 0.08), 0.18));
  it('Slayt 58: 2,5 A, 30 mΩ → ≈0,19 W; 0,5 W, 100 °C/W, 50 °C → 100 °C; 0,3 W, 100 mΩ → 1,73 A', () => {
    near(conductionLoss(2.5, 0.03), 0.1875);
    near(junctionTemp(0.5, 100, 50), 100);
    near(Math.sqrt(0.3 / 0.1), 1.73);
  });
  it('hedefin üstü ama sınırın altı "sıcak" durumudur', () => {
    expect(mosfetThermal({ i: 2.5, ...base }).status).toBe('sicak');
  });
});

describe('buck giriş akımı (Slayt 61–69)', () => {
  it('Slayt 63: 3,3 V, 0,3 A, %88, 24 V → 0,99 W, 1,13 W, 47 mA, 0,14 W; LDO 6,2 W', () => {
    const b = buckInput(3.3, 0.3, 24, 0.88);
    near(b.pout, 0.99);
    near(b.pin, 1.125);
    near(b.iin, 47e-3, 0.02);
    near(b.ploss, 0.135);
    near(b.ldoLoss, 6.21);
  });
  it('Slayt 62: doluluk 3,3 / 24 ≈ %14', () => near(buckInput(3.3, 0.3, 24, 0.88).duty, 0.1375));
  it('Slayt 61: LDO 24 → 3,3 V, 0,1 A → 2,07 W, verim %14', () => {
    const b = buckInput(3.3, 0.1, 24, 1);
    near(b.ldoLoss, 2.07);
    near(b.ldoEff, 0.1375);
  });
  it('Slayt 68: 12 V’tan 3,3 V’a doluluk %27,5', () => near(buckInput(3.3, 0.1, 12, 0.9).duty, 0.275));
  it('Slayt 69: 3,3 V, 0,5 A, %90, 12 V → 1,65 W, 1,83 W, ≈153 mA', () => {
    const b = buckInput(3.3, 0.5, 12, 0.9);
    near(b.pout, 1.65);
    near(b.pin, 1.83);
    near(b.iin, 153e-3);
  });
});

describe('geri besleme dirençleri (Slayt 66, 67, 69)', () => {
  it('Slayt 66: VFB 0,6 V, R1 100 kΩ, R2 22,1 kΩ → 3,31 V', () => near(fbVout(0.6, 100e3, 22.1e3), 3.31));
  it('Slayt 67: 5 V için R1 = 162 kΩ; sağlama 5,0 V', () => {
    const r1 = fbR1(0.6, 5, 22.1e3);
    near(r1, 162e3);
    near(fbVout(0.6, standardValue(r1, 'E96'), 22.1e3), 5.0);
  });
  it('Slayt 69: VFB 0,8 V, R2 10 kΩ, 3,3 V → 31,25 kΩ; 31,6 kΩ ile 3,33 V', () => {
    const r1 = fbR1(0.8, 3.3, 10e3);
    near(r1, 31.25e3, 1e-6);
    const std = standardValue(r1, 'E96');
    expect(std).toBe(31_600);
    near(fbVout(0.8, std, 10e3), 3.33);
  });
  it('ters yön: R1 bilinirse R2', () => near(fbR2(0.6, 3.31, 100e3), 22.1e3));
});

describe('PCB yol genişliği (Slayt 92 tablosu, IPC-2221 varsayımı)', () => {
  for (const row of PCB_TABLE.filter((r) => r.current !== null)) {
    it(`${row.label} → yaklaşık ${row.widthMm} mm (1 oz, dış katman, 10 °C)`, () => {
      const w = traceWidth(row.current!, 10, 1, 'dis').widthMm;
      expect(Math.abs(w - row.widthMm)).toBeLessThanOrEqual(0.05);
    });
  }
  it('iç katman aynı akım için daha geniş yol ister', () => {
    expect(traceWidth(2, 10, 1, 'ic').widthMm).toBeGreaterThan(traceWidth(2, 10, 1, 'dis').widthMm * 2);
  });
  it('2 oz bakırda genişlik yarıya iner', () => near(traceWidth(2, 10, 2).widthMm, traceWidth(2, 10, 1).widthMm / 2, 1e-9));
  it('Slayt 11 özdirenciyle yol direnci: 1 mm × 35 µm, 100 mm → 50 mΩ', () => near(traceResistance(1, 100, 1), 0.05));
});
