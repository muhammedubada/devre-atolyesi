import { describe, it, expect } from 'vitest';
import { solveDC, solveTransient } from './index';
import type { DCResult, Element, Netlist } from './types';

type Ok = Extract<DCResult, { ok: true }>;

const el = (id: string, kind: Element['kind'], nodes: string[], params: Record<string, number> = {}): Element => ({ id, kind, nodes, params });
const gnd = (n = '0') => el('GND', 'ground', [n]);
const net = (...elements: Element[]): Netlist => ({ elements });

function ok(r: DCResult): Ok {
  if (!r.ok) throw new Error(`Beklenmeyen hata: ${r.error.code} ${r.error.message}`);
  return r;
}

/** Göreli tolerans ±%1 */
function near(actual: number, expected: number, rel = 0.01) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(Math.abs(expected) * rel);
}

describe('doğrulama testleri (görev tanımı bölüm 5)', () => {
  it('24 V, 10 kΩ → 2,4 mA, 57,6 mW', () => {
    const r = ok(solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 24 }), el('R1', 'resistor', ['a', '0'], { R: 10e3 }), gnd())));
    near(r.elements.R1.i, 2.4e-3);
    near(r.elements.R1.p, 57.6e-3);
    near(r.elements.V1.i, 2.4e-3);
    near(r.elements.V1.p, 57.6e-3);
    expect(r.elements.R1.status).toBe('ok');
  });

  const ledCircuit = (pmax: number) =>
    net(
      el('V1', 'vsource', ['a', '0'], { V: 24 }),
      el('R1', 'resistor', ['a', 'b'], { R: 4.7e3, Pmax: pmax }),
      el('LED1', 'led', ['b', '0'], { Vf: 2 }),
      gnd(),
    );

  it('24 V, 4,7 kΩ + LED (2 V) → 4,68 mA, dirençte 103 mW; 0805 uyarı', () => {
    const r = ok(solveDC(ledCircuit(0.125)));
    near(r.elements.LED1.i, 4.68e-3);
    near(r.elements.R1.p, 0.103);
    expect(r.elements.R1.status).toBe('warning');
    expect(r.elements.R1.messages.length).toBeGreaterThan(0);
    expect(r.elements.LED1.status).toBe('ok');
    near(r.elements.LED1.extra!.brightness, 4.68e-3 / 0.02);
  });

  it('aynı devre 0603 (100 mW) ile yanar', () => {
    const r = ok(solveDC(ledCircuit(0.1)));
    expect(r.elements.R1.status).toBe('burnt');
    expect(r.elements.R1.messages[0]).toMatch(/yandı/);
  });

  it('bölücü 24 V, 68 kΩ / 10 kΩ → 3,08 V; 10 kΩ yükle 1,64 V', () => {
    const base = [
      el('V1', 'vsource', ['a', '0'], { V: 24 }),
      el('R1', 'resistor', ['a', 'out'], { R: 68e3 }),
      el('R2', 'resistor', ['out', '0'], { R: 10e3 }),
      el('VM', 'voltmeter', ['out', '0']),
      gnd(),
    ];
    const r1 = ok(solveDC(net(...base)));
    near(r1.nodeVoltages.out, 3.08);
    near(r1.elements.VM.v, 3.08);
    const r2 = ok(solveDC(net(...base, el('RL', 'resistor', ['out', '0'], { R: 10e3 }))));
    near(r2.nodeVoltages.out, 1.64);
  });

  it('RC 100 kΩ, 100 µF, 5 V → 10 s’de 3,16 V (geri Euler, dt 10 ms)', () => {
    const r = solveTransient(
      net(
        el('V1', 'vsource', ['a', '0'], { V: 5 }),
        el('R1', 'resistor', ['a', 'c'], { R: 100e3 }),
        el('C1', 'capacitor', ['c', '0'], { C: 100e-6 }),
        gnd(),
      ),
      { tEnd: 10, dt: 0.01 },
    );
    if (!r.ok) throw new Error(r.error.message);
    near(r.final.elements.C1.v, 3.16);
    expect(r.t[0]).toBe(0);
    expect(r.nodeVoltages.c[0]).toBeCloseTo(0, 6);
    expect(r.t[r.t.length - 1]).toBeCloseTo(10, 9);
  });

  it('maxSamples çıktıyı seyreltir', () => {
    const r = solveTransient(
      net(el('V1', 'vsource', ['a', '0'], { V: 5 }), el('R1', 'resistor', ['a', 'c'], { R: 1e3 }), el('C1', 'capacitor', ['c', '0'], { C: 1e-6 }), gnd()),
      { tEnd: 0.01, dt: 1e-5, maxSamples: 101 },
    );
    if (!r.ok) throw new Error(r.error.message);
    expect(r.t.length).toBeLessThanOrEqual(101);
    expect(r.elements.C1.v.length).toBe(r.t.length);
    expect(r.t[r.t.length - 1]).toBeCloseTo(0.01, 9);
  });

  it('paralel 1 kΩ ve 2,2 kΩ, 24 V → toplam 34,9 mA', () => {
    const r = ok(
      solveDC(
        net(
          el('V1', 'vsource', ['a', '0'], { V: 24 }),
          el('A1', 'ammeter', ['a', 'b']),
          el('R1', 'resistor', ['b', '0'], { R: 1e3 }),
          el('R2', 'resistor', ['b', '0'], { R: 2.2e3 }),
          gnd(),
        ),
      ),
    );
    near(r.elements.A1.i, 34.9e-3);
    near(r.elements.V1.i, 34.9e-3);
    expect(r.elements.A1.v).toBeCloseTo(0, 9);
  });

  it('MOSFET 2 A, RDS(on) 50 mΩ → 0,2 W; RθJA 250, ortam 45 °C → 95 °C', () => {
    const r = ok(
      solveDC(
        net(
          el('V1', 'vsource', ['vcc', '0'], { V: 24 }),
          el('VG', 'vsource', ['g', '0'], { V: 10 }),
          el('RL', 'resistor', ['vcc', 'd'], { R: 12 - 0.05 }),
          el('Q1', 'nmos', ['g', 'd', '0'], { Vth: 2, Rdson: 0.05, RthJA: 250, Tamb: 45 }),
          gnd(),
        ),
      ),
    );
    near(r.elements.Q1.i, 2);
    near(r.elements.Q1.p, 0.2);
    near(r.elements.Q1.extra!.tj, 95);
    expect(r.elements.Q1.extra!.on).toBe(1);
    near(r.elements.Q1.extra!.vgs, 10);
    expect(r.elements.Q1.status).toBe('ok');
    expect(r.elements.VG.i).toBeCloseTo(0, 9); // gate akım çekmez
  });
});

describe('ek testler', () => {
  it('GND yok → NO_GROUND', () => {
    const r = solveDC(net(el('V1', 'vsource', ['a', 'b'], { V: 5 }), el('R1', 'resistor', ['a', 'b'], { R: 1e3 })));
    expect(r.ok).toBe(false);
    if (!r.ok) { expect(r.error.code).toBe('NO_GROUND'); expect(r.error.message).toMatch(/GND/); }
  });

  it('boş devre → EMPTY', () => {
    const r = solveDC(net());
    expect(!r.ok && r.error.code).toBe('EMPTY');
    const r2 = solveDC(net(gnd()));
    expect(!r2.ok && r2.error.code).toBe('EMPTY');
  });

  it('kaynağın uçları aynı düğüm → SHORT_CIRCUIT', () => {
    const r = solveDC(net(el('V1', 'vsource', ['0', '0'], { V: 5 }), gnd()));
    expect(!r.ok && r.error.code).toBe('SHORT_CIRCUIT');
  });

  it('kaynak ampermetre/kapalı anahtar üzerinden kısa devre → SHORT_CIRCUIT', () => {
    const r = solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 5 }), el('A1', 'ammeter', ['a', 'b']), el('S1', 'switch', ['b', '0'], { closed: 1 }), gnd()));
    expect(r.ok).toBe(false);
    if (!r.ok) { expect(r.error.code).toBe('SHORT_CIRCUIT'); expect(r.error.elementIds).toContain('V1'); }
    // Anahtar açıkken kısa devre yok
    const r2 = ok(solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 5 }), el('A1', 'ammeter', ['a', 'b']), el('S1', 'switch', ['b', '0'], { closed: 0 }), gnd())));
    expect(Math.abs(r2.elements.A1.i)).toBeLessThan(1e-6);
  });

  it('paralel iki ideal kaynak → SHORT_CIRCUIT', () => {
    const r = solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 5 }), el('V2', 'vsource', ['a', '0'], { V: 3 }), gnd()));
    expect(!r.ok && r.error.code).toBe('SHORT_CIRCUIT');
  });

  it('askıdaki düğüm → FLOATING uyarısı, çözüm yine de var', () => {
    const r = ok(
      solveDC(
        net(
          el('V1', 'vsource', ['a', '0'], { V: 5 }),
          el('R1', 'resistor', ['a', '0'], { R: 1e3 }),
          el('R2', 'resistor', ['x', 'y'], { R: 1e3 }),
          gnd(),
        ),
      ),
    );
    expect(r.warnings.map((w) => w.code)).toContain('FLOATING');
    expect(r.warnings[0].elementIds).toContain('R2');
    near(r.elements.R1.i, 5e-3);
  });

  it('kondansatör DC’de açık devre, bobin kısa devre', () => {
    const r = ok(
      solveDC(
        net(
          el('V1', 'vsource', ['a', '0'], { V: 10 }),
          el('R1', 'resistor', ['a', 'b'], { R: 1e3 }),
          el('C1', 'capacitor', ['b', '0'], { C: 1e-6 }),
          el('R2', 'resistor', ['a', 'c'], { R: 1e3 }),
          el('L1', 'inductor', ['c', '0'], { L: 1e-3 }),
          gnd(),
        ),
      ),
    );
    near(r.nodeVoltages.b, 10);
    expect(r.elements.C1.i).toBe(0);
    near(r.elements.L1.i, 10e-3);
  });

  it('Zener kırpma (Slayt 40): 24 V, 10 kΩ, 3,3 V → ~2,07 mA', () => {
    const r = ok(
      solveDC(
        net(
          el('V1', 'vsource', ['a', '0'], { V: 24 }),
          el('R1', 'resistor', ['a', 'pin'], { R: 10e3 }),
          el('D1', 'zener', ['0', 'pin'], { Vz: 3.3 }),
          gnd(),
        ),
      ),
    );
    near(r.elements.R1.i, 2.07e-3);
    near(r.nodeVoltages.pin, 3.3);
    near(r.elements.D1.i, -2.07e-3); // anot→katot yönünde negatif (ters iletim)
    near(r.elements.D1.p, 3.3 * 2.07e-3);
    expect(r.elements.D1.extra!.conducting).toBe(1);
  });

  it('Zener gücü Pmax’ı aşınca yanar', () => {
    const r = ok(solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 24 }), el('R1', 'resistor', ['a', 'pin'], { R: 100 }), el('D1', 'zener', ['0', 'pin'], { Vz: 3.3, Pmax: 0.25 }), gnd())));
    expect(r.elements.D1.status).toBe('burnt');
  });

  it('ters bağlı LED akım geçirmez', () => {
    const r = ok(solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 24 }), el('R1', 'resistor', ['a', 'b'], { R: 4.7e3 }), el('LED1', 'led', ['0', 'b'], { Vf: 2 }), gnd())));
    expect(Math.abs(r.elements.LED1.i)).toBeLessThan(1e-6);
    expect(r.elements.LED1.extra!.brightness).toBeLessThan(1e-3);
    expect(r.elements.LED1.status).toBe('ok');
    expect(r.elements.LED1.messages.join(' ')).toMatch(/ters/);
  });

  it('LED akımı Imax’ı aşınca yanar', () => {
    const r = ok(solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 24 }), el('R1', 'resistor', ['a', 'b'], { R: 220 }), el('LED1', 'led', ['b', '0'], { Vf: 2 }), gnd())));
    expect(r.elements.LED1.status).toBe('burnt');
    expect(r.elements.LED1.extra!.brightness).toBe(1);
  });

  it('diyot Vrrm ve Imax aşımı', () => {
    const r = ok(solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 24 }), el('R1', 'resistor', ['a', 'b'], { R: 1e3 }), el('D1', 'diode', ['0', 'b'], { Vf: 0.7, Vrrm: 20 }), gnd())));
    expect(r.elements.D1.status).toBe('burnt');
    const r2 = ok(solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 24 }), el('R1', 'resistor', ['a', 'b'], { R: 10 }), el('D1', 'schottky', ['b', '0'], { Vf: 0.4, Imax: 1 }), gnd())));
    expect(r2.elements.D1.status).toBe('burnt');
    near(r2.elements.D1.i, 2.36);
  });

  it('MOSFET gate eşiğin altında: kapalı', () => {
    const r = ok(solveDC(net(el('V1', 'vsource', ['vcc', '0'], { V: 24 }), el('VG', 'vsource', ['g', '0'], { V: 1 }), el('RL', 'resistor', ['vcc', 'd'], { R: 12 }), el('Q1', 'nmos', ['g', 'd', '0'], { Vth: 2, Rdson: 0.05 }), gnd())));
    expect(r.elements.Q1.extra!.on).toBe(0);
    expect(Math.abs(r.elements.Q1.i)).toBeLessThan(1e-6);
    near(r.elements.Q1.v, 24);
  });

  it('MOSFET aşırı ısınma ve Vds_max', () => {
    const r = ok(solveDC(net(el('V1', 'vsource', ['vcc', '0'], { V: 24 }), el('VG', 'vsource', ['g', '0'], { V: 10 }), el('RL', 'resistor', ['vcc', 'd'], { R: 4 }), el('Q1', 'nmos', ['g', 'd', '0'], { Vth: 2, Rdson: 0.1, RthJA: 250, Tamb: 25 }), gnd())));
    expect(r.elements.Q1.status).toBe('burnt');
    const r2 = ok(solveDC(net(el('V1', 'vsource', ['vcc', '0'], { V: 24 }), el('VG', 'vsource', ['g', '0'], { V: 0 }), el('RL', 'resistor', ['vcc', 'd'], { R: 12 }), el('Q1', 'nmos', ['g', 'd', '0'], { Vth: 2, Rdson: 0.05, Vds_max: 20 }), gnd())));
    expect(r2.elements.Q1.status).toBe('burnt');
    expect(r2.elements.Q1.messages.join(' ')).toMatch(/delinir/);
  });

  it('kablo düşümü: 2 A × 0,35 Ω = 0,7 V', () => {
    const r = ok(solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 24 }), el('Rk', 'resistor', ['a', 'b'], { R: 0.35 }), el('Y1', 'load', ['b', '0'], { R: 11.65, Pnom: 48 }), gnd())));
    near(r.elements.Rk.v, 0.7);
    near(r.elements.Rk.p, 1.4);
    near(r.elements.Y1.extra!.brightness, (23.3 * 2) / 48);
  });

  it('buton basılı değilken akım yok, basılıyken var', () => {
    const mk = (pressed: number) => net(el('V1', 'vsource', ['a', '0'], { V: 5 }), el('B1', 'button', ['a', 'b'], { pressed }), el('R1', 'resistor', ['b', '0'], { R: 1e3 }), gnd());
    expect(Math.abs(ok(solveDC(mk(0))).elements.R1.i)).toBeLessThan(1e-6);
    near(ok(solveDC(mk(1))).elements.R1.i, 5e-3);
  });

  describe('serbest geçiş diyodu (zaman analizi)', () => {
    // 24 V → bobin (0,1 H) + 24 Ω → düğüm sw → low-side anahtar → GND. 50 ms'de anahtar açılır.
    const parts = (withDiode: boolean) =>
      net(
        el('V1', 'vsource', ['vcc', '0'], { V: 24 }),
        el('L1', 'inductor', ['vcc', 'm'], { L: 0.1 }),
        el('R1', 'resistor', ['m', 'sw'], { R: 24 }),
        el('S1', 'switch', ['sw', '0'], { closed: 1, toggleAt: 0.05 }),
        ...(withDiode ? [el('D1', 'diode', ['sw', 'vcc'], { Vf: 0.7 })] : []),
        gnd(),
      );
    const opts = { tEnd: 0.08, dt: 1e-5 };

    it('diyotsuz: anahtar açılınca uçlarında çok yüksek gerilim', () => {
      const r = solveTransient(parts(false), opts);
      if (!r.ok) throw new Error(r.error.message);
      const vmax = Math.max(...r.elements.S1.v);
      expect(vmax).toBeGreaterThan(1000);
      // açılmadan hemen önce bobin akımı ≈ 1 A
      const idx = r.t.findIndex((t) => t >= 0.0499);
      near(r.elements.L1.i[idx], 1, 0.02);
    });

    it('diyotlu: bobin akımı diyot üzerinden söner, gerilim sınırlı', () => {
      const r = solveTransient(parts(true), opts);
      if (!r.ok) throw new Error(r.error.message);
      const vmax = Math.max(...r.elements.S1.v);
      expect(vmax).toBeLessThan(26);
      const iAfter = r.t.findIndex((t) => t >= 0.0501);
      expect(r.elements.D1.i[iAfter]).toBeGreaterThan(0.9);
      near(r.elements.D1.i[iAfter], r.elements.L1.i[iAfter], 0.01);
      // τ = L/R ≈ 4,2 ms; 30 ms sonra akım sönmüş (sıfıra inince diyot kesime geçer)
      expect(r.final.elements.L1.i).toBeLessThan(0.01);
      // açılmadan önce diyot iletmez
      const iBefore = r.t.findIndex((t) => t >= 0.04);
      expect(Math.abs(r.elements.D1.i[iBefore])).toBeLessThan(1e-6);
    });
  });

  it('performans: 30 elemanlı devre ~1 ms', () => {
    const els: Element[] = [el('V1', 'vsource', ['n0', '0'], { V: 24 }), gnd()];
    for (let i = 0; i < 14; i++) {
      els.push(el(`R${i}`, 'resistor', [`n${i}`, `n${i + 1}`], { R: 100 + i }));
      els.push(el(`D${i}`, i % 2 ? 'led' : 'diode', [`n${i + 1}`, '0'], { Vf: i % 2 ? 2 : 0.7 }));
    }
    const n = net(...els);
    for (let i = 0; i < 20; i++) solveDC(n);
    const N = 200;
    const t0 = performance.now();
    for (let i = 0; i < N; i++) ok(solveDC(n));
    const per = (performance.now() - t0) / N;
    console.log(`solveDC 30 eleman: ${per.toFixed(3)} ms`);
    expect(per).toBeLessThan(5);
  });
});
