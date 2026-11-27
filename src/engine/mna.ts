/**
 * Yoğun MNA sistemi ve kısmi pivotlu Gauss eleme.
 * Değişkenler: [düğüm gerilimleri (GND hariç) | dal akımları (gerilim kaynağı, ampermetre)].
 * Düğüm indeksi -1 = GND (referans), damgalanmaz.
 */
export class MnaSystem {
  readonly size: number;
  readonly A: Float64Array;
  readonly b: Float64Array;

  constructor(size: number) {
    this.size = size;
    this.A = new Float64Array(size * size);
    this.b = new Float64Array(size);
  }

  reset(): void {
    this.A.fill(0);
    this.b.fill(0);
  }

  /**
   * İki uçlu doğrusal eleman: i_ab = G·(va − vb) + J  (a'dan b'ye eleman üzerinden akan akım).
   */
  stampTwoTerminal(a: number, b: number, G: number, J = 0): void {
    const n = this.size, A = this.A;
    if (a >= 0) { A[a * n + a] += G; this.b[a] -= J; }
    if (b >= 0) { A[b * n + b] += G; this.b[b] += J; }
    if (a >= 0 && b >= 0) { A[a * n + b] -= G; A[b * n + a] -= G; }
  }

  /**
   * Gerilim kontrollü akım kaynağı: elemanın içinden op'den on'a akan akım i = gm·(v_cp − v_cn) + I0.
   * (BJT'nin aktif bölgedeki Ic = β·Ib bağıntısı bu biçimde damgalanır.)
   */
  stampVCCS(op: number, on: number, cp: number, cn: number, gm: number, I0 = 0): void {
    const n = this.size, A = this.A;
    if (op >= 0) {
      if (cp >= 0) A[op * n + cp] += gm;
      if (cn >= 0) A[op * n + cn] -= gm;
      this.b[op] -= I0;
    }
    if (on >= 0) {
      if (cp >= 0) A[on * n + cp] -= gm;
      if (cn >= 0) A[on * n + cn] += gm;
      this.b[on] += I0;
    }
  }

  /** Düğümden GND'ye iletkenlik. */
  stampShunt(a: number, G: number): void {
    if (a >= 0) this.A[a * this.size + a] += G;
  }

  /**
   * Gerilim kaynağı dalı: v_p − v_n = V. Dal akımı x[k], p'den kaynağın içine (p→n) akan akımdır.
   */
  stampVoltageSource(p: number, nn: number, k: number, V: number): void {
    const n = this.size, A = this.A;
    if (p >= 0) { A[p * n + k] += 1; A[k * n + p] += 1; }
    if (nn >= 0) { A[nn * n + k] -= 1; A[k * n + nn] -= 1; }
    this.b[k] += V;
  }

  /** Sistemi çözer. Tekil ise null döner. A ve b bozulur. */
  solve(): Float64Array | null {
    return gaussSolve(this.A, this.b, this.size);
  }
}

const PIVOT_EPS = 1e-15;

/** Kısmi pivotlu Gauss eleme (yerinde). Tekil ya da sonlu olmayan çözümde null. */
export function gaussSolve(A: Float64Array, b: Float64Array, n: number): Float64Array | null {
  for (let col = 0; col < n; col++) {
    let piv = col;
    let best = Math.abs(A[col * n + col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(A[r * n + col]);
      if (v > best) { best = v; piv = r; }
    }
    if (!(best > PIVOT_EPS)) return null;
    if (piv !== col) {
      for (let c = col; c < n; c++) {
        const t = A[col * n + c]; A[col * n + c] = A[piv * n + c]; A[piv * n + c] = t;
      }
      const t = b[col]; b[col] = b[piv]; b[piv] = t;
    }
    const d = A[col * n + col];
    for (let r = col + 1; r < n; r++) {
      const f = A[r * n + col] / d;
      if (f === 0) continue;
      A[r * n + col] = 0;
      for (let c = col + 1; c < n; c++) A[r * n + c] -= f * A[col * n + c];
      b[r] -= f * b[col];
    }
  }
  const x = new Float64Array(n);
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r];
    for (let c = r + 1; c < n; c++) s -= A[r * n + c] * x[c];
    x[r] = s / A[r * n + r];
    if (!Number.isFinite(x[r])) return null;
  }
  return x;
}
