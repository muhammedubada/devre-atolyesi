import { describe, it, expect } from 'vitest';
import { checkPart, checkAnswers, pickHint, pickOptionHint, near } from './check';

describe('near / tolerans', () => {
  it('varsayılan ±%3 içinde kabul eder', () => {
    expect(near(2.47, 2.4)).toBe(true);
    expect(near(2.33, 2.4)).toBe(true);
    expect(near(2.5, 2.4)).toBe(false);
  });
  it('özel tolerans', () => {
    expect(near(105, 100, 0.05)).toBe(true);
    expect(near(106, 100, 0.05)).toBe(false);
  });
  it('negatif hedef', () => {
    expect(near(-2.41, -2.4)).toBe(true);
    expect(near(2.4, -2.4)).toBe(false);
  });
  it('hedef sıfırsa mutlak tolerans', () => {
    expect(near(0.01, 0)).toBe(true);
    expect(near(0.5, 0)).toBe(false);
  });
});

describe('checkPart', () => {
  const a = { value: 57.6, tolerance: 0.03 };
  it('Türkçe virgüllü girişi okur', () => {
    expect(checkPart(a, '57,6')).toBe('correct');
    expect(checkPart(a, ' 57,6 ')).toBe('correct');
    expect(checkPart({ value: 1000.5 }, '1.000,5')).toBe('correct');
  });
  it('nokta ile de çalışır', () => {
    expect(checkPart(a, '57.6')).toBe('correct');
  });
  it('boş ve geçersiz giriş', () => {
    expect(checkPart(a, '')).toBe('empty');
    expect(checkPart(a, '   ')).toBe('empty');
    expect(checkPart(a, 'elli')).toBe('invalid');
  });
  it('yanlış değer', () => {
    expect(checkPart(a, '5,76')).toBe('wrong');
  });
  it('accept değerlerini kabul eder (hesaplanan 300, standart 330)', () => {
    const r = { value: 300, accept: [330], tolerance: 0.03 };
    expect(checkPart(r, '300')).toBe('correct');
    expect(checkPart(r, '330')).toBe('correct');
    expect(checkPart(r, '315')).toBe('wrong');
  });
  it('tolerans verilmezse ±%3', () => {
    expect(checkPart({ value: 900 }, '910')).toBe('correct');
    expect(checkPart({ value: 900 }, '940')).toBe('wrong');
  });
});

describe('checkAnswers (çok parçalı)', () => {
  const answers = [{ value: 2.4 }, { value: 57.6 }];
  it('hepsi doğru', () => {
    const r = checkAnswers(answers, ['2,4', '57,6']);
    expect(r.allCorrect).toBe(true);
    expect(r.complete).toBe(true);
  });
  it('biri yanlış: yanlış değerler toplanır', () => {
    const r = checkAnswers(answers, ['2,4', '576']);
    expect(r.allCorrect).toBe(false);
    expect(r.verdicts).toEqual(['correct', 'wrong']);
    expect(r.wrongValues).toEqual([576]);
  });
  it('eksik giriş tamamlanmamış sayılır', () => {
    const r = checkAnswers(answers, ['2,4', '']);
    expect(r.complete).toBe(false);
    expect(r.allCorrect).toBe(false);
  });
});

describe('pickHint', () => {
  const hints = [
    { text: 'Genel 1' },
    { whenValue: 2400, text: 'Birim: kΩ ile böldün mü?' },
    { text: 'Genel 2' },
  ];
  it('whenValue eşleşirse önce o gelir', () => {
    expect(pickHint(hints, [2400], 0)).toEqual({ text: 'Birim: kΩ ile böldün mü?', kind: 'value' });
    expect(pickHint(hints, [2390], 1)?.kind).toBe('value'); // ±%3 içinde
  });
  it('eşleşme yoksa sıradaki genel ipucu', () => {
    expect(pickHint(hints, [5], 0)).toEqual({ text: 'Genel 1', kind: 'general' });
    expect(pickHint(hints, [5], 1)).toEqual({ text: 'Genel 2', kind: 'general' });
  });
  it('genel ipuçları bitince sonuncusu kalır', () => {
    expect(pickHint(hints, [5], 7)?.text).toBe('Genel 2');
  });
  it('genel ipucu yoksa null', () => {
    expect(pickHint([{ whenValue: 1, text: 'x' }], [50], 0)).toBeNull();
  });
});

describe('pickHint: whenOption ipuçları sayısal soruda genel sayılmaz', () => {
  it('yalnızca gerçekten genel olanı seçer', () => {
    const hints = [{ whenOption: 1, text: 'Seçenek B' }, { text: 'Genel' }];
    expect(pickHint(hints, [5], 0)).toEqual({ text: 'Genel', kind: 'general' });
  });
});

describe('pickOptionHint', () => {
  const hints = [
    { whenOption: 1, text: 'B’yi seçtin: gerilim aynı, akım farklı.' },
    { text: 'Genel 1' },
    { whenOption: 2, text: 'C: güçler eşit değil.' },
    { text: 'Genel 2' },
    { whenValue: 5, text: 'Değer ipucu' },
  ];
  it('whenOption eşleşirse önce o gelir', () => {
    expect(pickOptionHint(hints, 1, 0)).toEqual({ text: 'B’yi seçtin: gerilim aynı, akım farklı.', kind: 'option' });
    expect(pickOptionHint(hints, 2, 5)?.kind).toBe('option');
  });
  it('eşleşme yoksa sıradaki genel ipucu (whenValue olanlar genel değil)', () => {
    expect(pickOptionHint(hints, 0, 0)).toEqual({ text: 'Genel 1', kind: 'general' });
    expect(pickOptionHint(hints, 0, 1)?.text).toBe('Genel 2');
    expect(pickOptionHint(hints, 0, 9)?.text).toBe('Genel 2');
  });
  it('ipucu listesi boşsa null', () => {
    expect(pickOptionHint([], 0, 0)).toBeNull();
    expect(pickOptionHint([{ whenOption: 1, text: 'x' }], 0, 0)).toBeNull();
  });
});
