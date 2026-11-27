/** Ajan 11: eklenen elemanların motor testleri (BJT, PMOS, potansiyometre, akım kaynağı, kare dalga, sigorta, röle, elektrolitik, yükler) */
import { describe, it, expect } from 'vitest';
import { solveDC, solveTransient } from './index';
import type { DCResult, Element, Netlist, TransientResult } from './types';
import { pulseValue } from './models';

type Ok = Extract<DCResult, { ok: true }>;
type TOk = Extract<TransientResult, { ok: true }>;

const el = (id: string, kind: Element['kind'], nodes: string[], params: Record<string, number> = {}): Element => ({ id, kind, nodes, params });
const gnd = (n = '0') => el('GND', 'ground', [n]);
const net = (...elements: Element[]): Netlist => ({ elements });

function ok(r: DCResult): Ok {
  if (!r.ok) throw new Error(`Beklenmeyen hata: ${r.error.code} ${r.error.message}`);
  return r;
}
function tok(r: TransientResult): TOk {
  if (!r.ok) throw new Error(`Beklenmeyen hata: ${r.error.code} ${r.error.message}`);
  return r;
}
function near(actual: number, expected: number, rel = 0.01, abs = 0) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(Math.max(Math.abs(expected) * rel, abs));
}

describe('NPN BJT', () => {
  // 5 V kontrol, baz direnci Rb; 12 V, 100 Ω kollektör yükü; emiter GND
  const npnSwitch = (rb: number, vin = 5, extra: Record<string, number> = {}) => net(
    el('V1', 'vsource', ['vcc', '0'], { V: 12 }),
    el('V2', 'vsource', ['in', '0'], { V: vin }),
    el('RB', 'resistor', ['in', 'b'], { R: rb }),
    el('RC', 'resistor', ['vcc', 'c'], { R: 100 }),
    el('Q1', 'npn', ['b', 'c', '0'], { beta: 100, ...extra }),
    gnd(),
  );

  it('anahtar: 1 kΩ baz direnciyle doyuma girer (VCE ≈ 0,2 V, Ic ≈ 118 mA)', () => {
    const r = ok(solveDC(npnSwitch(1e3)));
    const q = r.elements.Q1;
    expect(q.extra!.region).toBe(2);
    near(q.v, 0.2, 0.01);
    near(q.i, (12 - 0.2) / 100);
    near(q.extra!.ib, (5 - 0.7) / 1e3);
    expect(q.i).toBeLessThan(100 * q.extra!.ib);
    near(r.nodeVoltages.b, 0.7, 0.01);
  });

  it('doğrusal bölge: 100 kΩ baz direnciyle Ic = β·Ib = 4,3 mA', () => {
    const r = ok(solveDC(npnSwitch(100e3)));
    const q = r.elements.Q1;
    expect(q.extra!.region).toBe(1);
    near(q.extra!.ib, 43e-6);
    near(q.i, 4.3e-3);
    near(r.nodeVoltages.c, 12 - 0.43);
  });

  it('kesim: baz 0 V iken akım yok', () => {
    const r = ok(solveDC(npnSwitch(1e3, 0)));
    expect(r.elements.Q1.extra!.region).toBe(0);
    expect(Math.abs(r.elements.Q1.i)).toBeLessThan(1e-6);
    near(r.nodeVoltages.c, 12);
  });

  it('Pmax aşılınca yanar; baz direnci yoksa ipucu verir', () => {
    // Doğrusal bölgede VCE büyük: P ≈ 5,7 V × 63 mA ≈ 0,36 W
    const r = ok(solveDC(net(
      el('V1', 'vsource', ['vcc', '0'], { V: 12 }),
      el('V2', 'vsource', ['in', '0'], { V: 5 }),
      el('RB', 'resistor', ['in', 'b'], { R: 6.8e3 }),
      el('RC', 'resistor', ['vcc', 'c'], { R: 100 }),
      el('Q1', 'npn', ['b', 'c', '0'], { beta: 100, Pmax: 0.25 }),
      gnd(),
    )));
    expect(r.elements.Q1.extra!.region).toBe(1);
    expect(r.elements.Q1.status).toBe('burnt');
    expect(r.elements.Q1.messages[0]).toMatch(/yandı/);
    const r2 = ok(solveDC(net(
      el('V2', 'vsource', ['in', '0'], { V: 5 }),
      el('Q1', 'npn', ['in', 'in', '0'], { Pmax: 0.5 }),
      gnd(),
    )));
    expect(r2.elements.Q1.status).toBe('burnt');
    expect(r2.elements.Q1.messages.join(' ')).toMatch(/baza seri/);
  });
});

describe('PNP BJT', () => {
  const pnpHigh = (baseTo: string) => net(
    el('V1', 'vsource', ['vcc', '0'], { V: 12 }),
    el('RB', 'resistor', ['b', baseTo], { R: 4.7e3 }),
    el('Q1', 'pnp', ['b', 'out', 'vcc'], { beta: 100 }),
    el('RL', 'resistor', ['out', '0'], { R: 100 }),
    gnd(),
  );
  it('yüksek taraf anahtarı: baz GND’ye çekilince doyum, yük ≈ 11,8 V', () => {
    const r = ok(solveDC(pnpHigh('0')));
    const q = r.elements.Q1;
    expect(q.extra!.region).toBe(2);
    near(r.nodeVoltages.out, 11.8);
    near(q.i, 0.118);
    near(q.v, 0.2);
    near(q.extra!.ib, (12 - 0.7) / 4.7e3);
    near(r.elements.RL.i, 0.118);
  });
  it('baz emitere çekilince kesimde', () => {
    const r = ok(solveDC(pnpHigh('vcc')));
    expect(r.elements.Q1.extra!.region).toBe(0);
    expect(Math.abs(r.nodeVoltages.out)).toBeLessThan(1e-3);
  });
  it('doğrusal bölge: Ic = β·Ib', () => {
    const r = ok(solveDC(net(
      el('V1', 'vsource', ['vcc', '0'], { V: 12 }),
      el('RB', 'resistor', ['b', '0'], { R: 1e6 }),
      el('Q1', 'pnp', ['b', 'out', 'vcc'], { beta: 100 }),
      el('RL', 'resistor', ['out', '0'], { R: 100 }),
      gnd(),
    )));
    expect(r.elements.Q1.extra!.region).toBe(1);
    near(r.elements.Q1.i, 100 * (12 - 0.7) / 1e6);
  });
});

describe('P-kanal MOSFET', () => {
  const pm = (vg: number) => net(
    el('V1', 'vsource', ['vcc', '0'], { V: 12 }),
    el('VG', 'vsource', ['g', '0'], { V: vg }),
    el('Q1', 'pmos', ['g', 'out', 'vcc'], { Vth: -2, Rdson: 0.1 }),
    el('RL', 'resistor', ['out', '0'], { R: 10 }),
    gnd(),
  );
  it('gate 0 V (VSG = 12 V) → iletimde, yükte ≈ 11,88 V', () => {
    const r = ok(solveDC(pm(0)));
    expect(r.elements.Q1.extra!.on).toBe(1);
    near(r.elements.Q1.i, 12 / 10.1);
    near(r.nodeVoltages.out, 12 * 10 / 10.1);
    near(r.elements.Q1.p, (12 / 10.1) ** 2 * 0.1);
    near(r.elements.Q1.extra!.vsg, 12);
  });
  it('gate 12 V (VSG = 0) → kesimde', () => {
    const r = ok(solveDC(pm(12)));
    expect(r.elements.Q1.extra!.on).toBe(0);
    expect(Math.abs(r.elements.Q1.i)).toBeLessThan(1e-6);
  });
  it('gate 11 V (VSG = 1 V < 2 V) → kesimde', () => {
    expect(ok(solveDC(pm(11))).elements.Q1.extra!.on).toBe(0);
  });
});

describe('Potansiyometre', () => {
  const pot = (pos: number, rl?: number) => net(
    el('V1', 'vsource', ['a', '0'], { V: 10 }),
    el('P1', 'potentiometer', ['a', 'w', '0'], { R: 10e3, pos }),
    ...(rl ? [el('RL', 'resistor', ['w', '0'], { R: rl })] : []),
    gnd(),
  );
  it('bölücü: konum 0,3 → sürgü 7 V (1. uçtan 3 kΩ, 3. uca 7 kΩ)', () => {
    const r = ok(solveDC(pot(0.3)));
    near(r.nodeVoltages.w, 7);
    near(r.elements.P1.i, 1e-3);
    near(r.elements.P1.v, 10);
    near(r.elements.P1.extra!.vw, 7);
    near(r.elements.P1.p, 10e-3);
    expect(Math.abs(r.elements.P1.extra!.iw)).toBeLessThan(1e-9);
  });
  it('uçlarda: konum 0 → 10 V, konum 1 → ~0 V', () => {
    near(ok(solveDC(pot(0))).nodeVoltages.w, 10, 0.001);
    expect(ok(solveDC(pot(1))).nodeVoltages.w).toBeLessThan(1e-3);
  });
  it('sürgüye yük bağlanınca sürgü akımı', () => {
    const r = ok(solveDC(pot(0.5, 5e3)));
    // 5k seri, (5k ∥ 5k) = 2,5k → 10 × 2,5/7,5 = 3,33 V
    near(r.nodeVoltages.w, 10 / 3);
    near(-r.elements.P1.extra!.iw, (10 / 3) / 5e3);
  });
});

describe('Akım kaynağı', () => {
  it('2 mA, 1 kΩ → 2 V; verdiği güç 4 mW', () => {
    const r = ok(solveDC(net(el('I1', 'isource', ['a', '0'], { I: 2e-3 }), el('R1', 'resistor', ['a', '0'], { R: 1e3 }), gnd())));
    near(r.nodeVoltages.a, 2);
    near(r.elements.I1.i, 2e-3);
    near(r.elements.I1.p, 4e-3);
    near(r.elements.R1.i, 2e-3);
  });
  it('LED’i sabit akımla sürer', () => {
    const r = ok(solveDC(net(el('I1', 'isource', ['a', '0'], { I: 10e-3 }), el('D1', 'led', ['a', '0'], { Vf: 2 }), gnd())));
    near(r.elements.D1.i, 10e-3);
    near(r.nodeVoltages.a, 2, 0.01);
  });
  it('uçları açıkken uyarı verir', () => {
    const r = ok(solveDC(net(el('I1', 'isource', ['a', '0'], { I: 1e-3 }), el('V1', 'vsource', ['b', '0'], { V: 1 }), el('R1', 'resistor', ['b', '0'], { R: 1 }), gnd())));
    expect(r.elements.I1.status).toBe('warning');
  });
});

describe('Kare dalga kaynağı', () => {
  it('pulseValue: yüksek ile başlar, doluluk ve gecikme', () => {
    const e = el('P', 'pulse', ['a', '0'], { Vlow: 0, Vhigh: 5, f: 10, duty: 0.25 });
    expect(pulseValue(e, null)).toBe(5);
    expect(pulseValue(e, 0.02)).toBe(5);
    expect(pulseValue(e, 0.03)).toBe(0);
    expect(pulseValue(e, 0.1)).toBe(5);
    expect(pulseValue(e, 0.124)).toBe(5);
    expect(pulseValue(e, 0.126)).toBe(0);
    const d = el('P', 'pulse', ['a', '0'], { Vlow: 1, Vhigh: 3, f: 10, duty: 0.5, delay: 0.05 });
    expect(pulseValue(d, 0)).toBe(1);
    expect(pulseValue(d, 0.06)).toBe(3);
  });

  it('DC çözümde başlangıç değeri (Vhigh)', () => {
    const r = ok(solveDC(net(el('P1', 'pulse', ['a', '0'], { Vlow: 0, Vhigh: 5, f: 1000, duty: 0.5 }), el('R1', 'resistor', ['a', '0'], { R: 1e3 }), gnd())));
    near(r.nodeVoltages.a, 5);
    near(r.elements.P1.i, 5e-3);
    near(r.elements.P1.p, 25e-3);
  });

  it('RC zaman analizi: 10 Hz, τ = 10 ms → yarı periyotta dolar, sonunda boşalır', () => {
    const r = tok(solveTransient(net(
      el('P1', 'pulse', ['a', '0'], { Vlow: 0, Vhigh: 5, f: 10, duty: 0.5 }),
      el('R1', 'resistor', ['a', 'c'], { R: 1e3 }),
      el('C1', 'capacitor', ['c', '0'], { C: 10e-6 }),
      gnd(),
    ), { tEnd: 0.2, dt: 1e-4 }));
    const at = (t: number) => r.nodeVoltages.c[r.t.findIndex((x) => x >= t - 1e-9)];
    // geri Euler: τ’da 5(1−e^−1) ≈ 3,16 V (±%2)
    near(at(0.01), 5 * (1 - Math.exp(-1)), 0.02);
    near(at(0.0499), 5 * (1 - Math.exp(-5)), 0.01);
    // düşük yarıda boşalma: 10 ms sonra ≈ 4,97·e^−1
    near(at(0.06), 5 * (1 - Math.exp(-5)) * Math.exp(-1), 0.03);
    expect(at(0.0999)).toBeLessThan(0.06);
    // ikinci periyot yine dolar
    near(at(0.1499), 5 * (1 - Math.exp(-5)), 0.01);
    // kaynak gerilimi kare dalga
    expect(r.nodeVoltages.a[r.t.findIndex((x) => x >= 0.03)]).toBe(5);
    expect(r.nodeVoltages.a[r.t.findIndex((x) => x >= 0.07)]).toBe(0);
  });

  it('elektrolitik kondansatör zaman analizinde kondansatör gibi davranır', () => {
    const r = tok(solveTransient(net(
      el('V1', 'vsource', ['a', '0'], { V: 5 }),
      el('R1', 'resistor', ['a', 'c'], { R: 1e3 }),
      el('C1', 'ecap', ['c', '0'], { C: 100e-6 }),
      gnd(),
    ), { tEnd: 0.1, dt: 1e-4 }));
    near(r.nodeVoltages.c[r.t.findIndex((x) => x >= 0.1 - 1e-9)], 5 * (1 - Math.exp(-1)), 0.02);
  });
});

describe('Sigorta', () => {
  const fuseNet = (rl: number) => net(
    el('V1', 'vsource', ['a', '0'], { V: 12 }),
    el('F1', 'fuse', ['a', 'b'], { Irated: 1 }),
    el('RL', 'resistor', ['b', '0'], { R: rl }),
    gnd(),
  );
  it('anma akımı altında iletir (0,6 A < 1 A)', () => {
    const r = ok(solveDC(fuseNet(20)));
    expect(r.elements.F1.status).toBe('ok');
    expect(r.elements.F1.extra!.blown).toBe(0);
    near(r.elements.RL.i, 12 / 20.01);
  });
  it('anma akımı aşılınca atar: devre açılır, mesaj “attı”', () => {
    const r = ok(solveDC(fuseNet(5)));
    expect(r.elements.F1.status).toBe('burnt');
    expect(r.elements.F1.extra!.blown).toBe(1);
    expect(r.elements.F1.messages[0]).toMatch(/Sigorta attı/);
    expect(r.elements.F1.messages[0]).toMatch(/2,4 A/);
    expect(Math.abs(r.elements.RL.i)).toBeLessThan(1e-6);
  });
  it('doğrudan kısa devreyi keser (kaynak hatası yerine sigorta atar)', () => {
    const r = ok(solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 12 }), el('F1', 'fuse', ['a', '0'], { Irated: 2 }), gnd())));
    expect(r.elements.F1.extra!.blown).toBe(1);
  });
  it('zaman analizinde: anahtar kapanınca atar ve açık kalır', () => {
    const r = tok(solveTransient(net(
      el('V1', 'vsource', ['a', '0'], { V: 12 }),
      el('F1', 'fuse', ['a', 'b'], { Irated: 1 }),
      el('RL', 'resistor', ['b', '0'], { R: 100 }),
      el('S1', 'switch', ['b', 's'], { closed: 0, toggleAt: 0.01 }),
      el('RS', 'resistor', ['s', '0'], { R: 2 }),
      gnd(),
    ), { tEnd: 0.02, dt: 1e-3 }));
    const i5 = r.t.findIndex((x) => x >= 0.005);
    near(r.elements.F1.i[i5], 0.12, 0.01);
    expect(Math.abs(r.elements.F1.i[r.t.length - 1])).toBeLessThan(1e-6);
    expect(r.final.elements.F1.status).toBe('burnt');
    expect(r.final.elements.F1.extra!.blown).toBe(1);
  });
});

describe('Röle', () => {
  const relayNet = (vcoil: number) => net(
    el('V1', 'vsource', ['c', '0'], { V: vcoil }),
    el('K1', 'relay', ['c', '0', 'vcc', 'out'], { Rcoil: 100, Ion: 0.03 }),
    el('V2', 'vsource', ['vcc', '0'], { V: 12 }),
    el('L1', 'load', ['out', '0'], { R: 24, Pnom: 6 }),
    gnd(),
  );
  it('bobin akımı eşiğin üstünde (50 mA) → kontak kapanır, lamba yanar', () => {
    const r = ok(solveDC(relayNet(5)));
    expect(r.elements.K1.extra!.closed).toBe(1);
    near(r.elements.K1.i, 0.05);
    near(r.elements.L1.i, 0.5);
    near(r.elements.K1.extra!.ic, 0.5);
    near(r.elements.K1.p, 0.25);
    expect(r.warnings.length).toBe(0);
  });
  it('bobin akımı eşiğin altında (20 mA) → kontak açık, lamba sönük', () => {
    const r = ok(solveDC(relayNet(2)));
    expect(r.elements.K1.extra!.closed).toBe(0);
    expect(Math.abs(r.elements.L1.i)).toBeLessThan(1e-6);
  });
  it('NPN ile sürülen röle (zaman analizi): anahtar kapanınca kontak kapanır', () => {
    const r = tok(solveTransient(net(
      el('V1', 'vsource', ['vcc', '0'], { V: 5 }),
      el('S1', 'switch', ['vcc', 'sw'], { closed: 0, toggleAt: 0.005 }),
      el('RB', 'resistor', ['sw', 'b'], { R: 1e3 }),
      el('RP', 'resistor', ['b', '0'], { R: 100e3 }),
      el('Q1', 'npn', ['b', 'k', '0']),
      el('D1', 'diode', ['k', 'vcc']),
      el('K1', 'relay', ['vcc', 'k', 'vcc', 'out'], { Rcoil: 70, Ion: 0.03 }),
      el('L1', 'load', ['out', '0'], { R: 50 }),
      gnd(),
    ), { tEnd: 0.01, dt: 1e-3 }));
    const i2 = r.t.findIndex((x) => x >= 0.002);
    expect(Math.abs(r.elements.L1.i[i2])).toBeLessThan(1e-6);
    near(r.elements.L1.i[r.t.length - 1], 0.1, 0.01);
    expect(r.final.elements.K1.extra!.closed).toBe(1);
  });
  it('kapalı kontak kaynağı kısa devre ederse SHORT_CIRCUIT', () => {
    const r = solveDC(net(
      el('V1', 'vsource', ['c', '0'], { V: 5 }),
      el('K1', 'relay', ['c', '0', 'vcc', '0']),
      el('V2', 'vsource', ['vcc', '0'], { V: 12 }),
      gnd(),
    ));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('SHORT_CIRCUIT');
  });
  it('kontağın arkasındaki yük açıkken askıda uyarısı verir, kapalıyken vermez', () => {
    const mk = (v: number) => net(
      el('V1', 'vsource', ['c', '0'], { V: v }),
      el('K1', 'relay', ['c', '0', 'vcc', 'out']),
      el('V2', 'vsource', ['vcc', '0'], { V: 12 }),
      el('VM', 'voltmeter', ['out', '0']),
      gnd(),
    );
    expect(ok(solveDC(mk(0))).warnings.some((w) => w.code === 'FLOATING')).toBe(true);
    expect(ok(solveDC(mk(5))).warnings.some((w) => w.code === 'FLOATING')).toBe(false);
  });
});

describe('Elektrolitik, buzzer, motor', () => {
  it('elektrolitik ters gerilimde uyarı, anma gerilimi aşılınca bozulur', () => {
    const rev = ok(solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 5 }), el('C1', 'ecap', ['0', 'a'], { C: 1e-4 }), el('R1', 'resistor', ['a', '0'], { R: 1e3 }), gnd())));
    expect(rev.elements.C1.status).toBe('warning');
    expect(rev.elements.C1.messages[0]).toMatch(/ters bağlı/);
    const over = ok(solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 30 }), el('C1', 'ecap', ['a', '0'], { C: 1e-4, Vmax: 25 }), el('R1', 'resistor', ['a', '0'], { R: 1e3 }), gnd())));
    expect(over.elements.C1.status).toBe('burnt');
    const fine = ok(solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 12 }), el('C1', 'ecap', ['a', '0'], { C: 1e-4, Vmax: 25 }), el('R1', 'resistor', ['a', '0'], { R: 1e3 }), gnd())));
    expect(fine.elements.C1.status).toBe('ok');
  });
  it('buzzer ve motor direnç gibi yük; seviye P/Pnom', () => {
    const r = ok(solveDC(net(
      el('V1', 'vsource', ['a', '0'], { V: 5 }),
      el('B1', 'buzzer', ['a', '0'], { R: 200, Pnom: 0.125 }),
      el('M1', 'motor', ['a', '0'], { R: 10, Pnom: 2.5 }),
      gnd(),
    )));
    near(r.elements.B1.i, 0.025);
    near(r.elements.B1.extra!.level, 1);
    near(r.elements.M1.i, 0.5);
    near(r.elements.M1.extra!.speed, 1);
    expect(r.elements.M1.extra!.dir).toBe(1);
  });
  it('ters bağlı buzzer ses çıkarmaz; motor ters döner', () => {
    const r = ok(solveDC(net(el('V1', 'vsource', ['a', '0'], { V: 5 }), el('B1', 'buzzer', ['0', 'a'], { R: 200 }), el('M1', 'motor', ['0', 'a'], { R: 10 }), gnd())));
    expect(r.elements.B1.extra!.level).toBe(0);
    expect(r.elements.B1.messages[0]).toMatch(/ters/);
    expect(r.elements.M1.extra!.dir).toBe(-1);
  });
});
