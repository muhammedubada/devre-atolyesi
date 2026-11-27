import { describe, expect, it } from 'vitest';
import type { JournalEntry, MeasurementRecord } from '@/store/progress';
import {
  buildTimeline,
  dayHeading,
  dayKey,
  decodeLink,
  encodeLink,
  filterTimeline,
  groupByDay,
  linkPath,
  normalizeTag,
  parseTags,
  relativeDay,
  tagCounts,
  toEntryDate,
  type TimelineItem,
} from './timeline';

/** Yerel saatle ISO (testler saat diliminden bağımsız olsun) */
const at = (y: number, mo: number, d: number, h = 10, mi = 0, s = 0) => new Date(y, mo - 1, d, h, mi, s).toISOString();

const note = (id: string, date: string, extra: Partial<JournalEntry> = {}): JournalEntry => ({ id, date, text: `not ${id}`, stuck: false, tags: [], ...extra });
const meas = (id: string, experimentId: string, date: string, extra: Partial<MeasurementRecord> = {}): MeasurementRecord => ({ id, experimentId, date, values: {}, ...extra });

describe('buildTimeline: ölçüm eşleme', () => {
  it('aynı deneye bağlı, ölçüm etiketli ve yakın zamanlı notla eşler', () => {
    const j = [note('n1', at(2026, 11, 27, 10, 0, 1), { link: { type: 'experiment', id: 'e1' }, tags: ['ölçüm'] })];
    const m = [meas('m1', 'e1', at(2026, 11, 27, 10, 0, 0))];
    const tl = buildTimeline(j, m);
    expect(tl).toHaveLength(1);
    expect(tl[0].kind).toBe('note');
    expect(tl[0].kind === 'note' && tl[0].measurement?.id).toBe('m1');
  });

  it('başka deney, etiketsiz not ya da uzak zaman eşlenmez; kayıt tek başına görünür', () => {
    const j = [
      note('a', at(2026, 11, 27, 10), { link: { type: 'experiment', id: 'e2' }, tags: ['ölçüm'] }),
      note('b', at(2026, 11, 27, 10), { link: { type: 'experiment', id: 'e1' }, tags: [] }),
      note('c', at(2026, 11, 27, 11), { link: { type: 'experiment', id: 'e1' }, tags: ['ölçüm'] }),
    ];
    const m = [meas('m1', 'e1', at(2026, 11, 27, 10))];
    const tl = buildTimeline(j, m);
    expect(tl.filter((x) => x.kind === 'measurement').map((x) => x.id)).toEqual(['m-m1']);
    expect(tl.every((x) => x.kind !== 'note' || !x.measurement)).toBe(true);
  });

  it('her kayıt en fazla bir notla, en yakın olanla eşlenir', () => {
    const j = [
      note('n2', at(2026, 11, 27, 10, 1), { link: { type: 'experiment', id: 'e1' }, tags: ['ölçüm'] }),
      note('n1', at(2026, 11, 27, 10, 0), { link: { type: 'experiment', id: 'e1' }, tags: ['ölçüm'] }),
    ];
    const m = [meas('m1', 'e1', at(2026, 11, 27, 10, 0, 1)), meas('m2', 'e1', at(2026, 11, 27, 10, 1, 1))];
    const tl = buildTimeline(j, m);
    const pairs = Object.fromEntries(tl.map((x) => [x.id, x.kind === 'note' ? x.measurement?.id : 'tek']));
    expect(pairs).toEqual({ n2: 'm2', n1: 'm1' });
  });

  it('yeniden eskiye sıralar', () => {
    const tl = buildTimeline([note('eski', at(2026, 11, 1)), note('yeni', at(2026, 11, 27))], [meas('m', 'e', at(2026, 11, 15))]);
    expect(tl.map((x) => x.id)).toEqual(['yeni', 'm-m', 'eski']);
  });
});

describe('filterTimeline', () => {
  const items: TimelineItem[] = buildTimeline(
    [
      note('s', at(2026, 11, 27, 9), { stuck: true, tags: ['rc'], text: 'Tau hesabında takıldım' }),
      note('p', at(2026, 11, 26, 9), { tags: ['pull-up'], text: 'EN pinine direnç' }),
    ],
    [meas('m', 'e1', at(2026, 11, 25), { note: 'Multimetre 10 MΩ' })],
  );

  it('yalnızca takıldığım yerler', () => {
    expect(filterTimeline(items, { stuckOnly: true }).map((x) => x.id)).toEqual(['s']);
  });
  it('etikete göre; tek başına ölçüm kaydı "ölçüm" etiketli sayılır', () => {
    expect(filterTimeline(items, { tag: 'RC' }).map((x) => x.id)).toEqual(['s']);
    expect(filterTimeline(items, { tag: 'ölçüm' }).map((x) => x.id)).toEqual(['m-m']);
  });
  it('türe göre', () => {
    expect(filterTimeline(items, { show: 'notes' }).map((x) => x.id)).toEqual(['s', 'p']);
    expect(filterTimeline(items, { show: 'measurements' }).map((x) => x.id)).toEqual(['m-m']);
  });
  it('aksansız arama metinde, etikette, ölçüm notunda ve ek açıklamada', () => {
    expect(filterTimeline(items, { query: 'takildim' }).map((x) => x.id)).toEqual(['s']);
    expect(filterTimeline(items, { query: 'pull' }).map((x) => x.id)).toEqual(['p']);
    expect(filterTimeline(items, { query: 'multimetre' }).map((x) => x.id)).toEqual(['m-m']);
    expect(filterTimeline(items, { query: 'bölücü deneyi' }, (it) => (it.id === 'p' ? 'Bölücü deneyi' : '')).map((x) => x.id)).toEqual(['p']);
  });
  it('filtreler birleşir', () => {
    expect(filterTimeline(items, { stuckOnly: true, tag: 'pull-up' })).toEqual([]);
  });
});

describe('gün gruplama ve tarih', () => {
  it('yerel güne göre gruplar, yeni gün önce', () => {
    const list = [{ date: at(2026, 11, 27, 23, 59) }, { date: at(2026, 11, 27, 0, 1) }, { date: at(2026, 11, 26, 12) }, { date: at(2025, 12, 31, 12) }];
    const g = groupByDay(list);
    expect(g.map((x) => x.key)).toEqual(['2026-11-27', '2026-11-26', '2025-12-31']);
    expect(g[0].items).toHaveLength(2);
  });
  it('dayKey yerel tarihi verir; bozuk tarih çökmez', () => {
    expect(dayKey(new Date(2026, 0, 5, 1))).toBe('2026-01-05');
    expect(dayKey('bozuk')).toBe('0000-00-00');
  });
  it('Bugün / Dün / tarih', () => {
    const now = new Date(2026, 10, 27, 15);
    expect(relativeDay('2026-11-27', now)).toBe('Bugün');
    expect(relativeDay('2026-11-26', now)).toBe('Dün');
    expect(relativeDay('2026-11-25', now)).toBeNull();
    // ay başı: dün önceki ayın son günü
    expect(relativeDay('2026-10-31', new Date(2026, 10, 1, 8))).toBe('Dün');
  });
  it('Türkçe başlık', () => {
    const now = new Date(2026, 10, 27, 15);
    const h = dayHeading('2026-11-20', now);
    expect(h.title).toBe('20 Kasım 2026');
    expect(h.sub).toBe('Cuma');
    const t = dayHeading('2026-11-27', now);
    expect(t.title).toBe('Bugün');
    expect(t.sub).toContain('27 Kasım 2026');
  });
  it('toEntryDate: aynı gün korunur, bugün şimdiki an, başka gün yerel öğle', () => {
    const now = new Date(2026, 10, 27, 15, 30);
    const orig = at(2026, 11, 20, 8, 15);
    expect(toEntryDate('2026-11-20', now, orig)).toBe(orig);
    expect(toEntryDate('2026-11-27', now)).toBe(now.toISOString());
    expect(toEntryDate('2026-11-21', now, orig)).toBe(new Date(2026, 10, 21, 12).toISOString());
    expect(toEntryDate('', now)).toBe(now.toISOString());
  });
});

describe('etiketler ve bağlantılar', () => {
  it('etiket ayrıştırma: #, boşluk, Türkçe küçük harf, tekrar yok', () => {
    expect(parseTags('Pull-up, #RC ; İletim\nrc,  ')).toEqual(['pull-up', 'rc', 'iletim']);
    expect(normalizeTag('  #Ders   1 ')).toBe('ders 1');
    expect(normalizeTag('IŞIK')).toBe('ışık');
  });
  it('etiket sayıları çoktan aza', () => {
    const j = [note('1', at(2026, 1, 1), { tags: ['rc', 'ölçüm'] }), note('2', at(2026, 1, 2), { tags: ['ölçüm'] })];
    expect(tagCounts(j)).toEqual([
      { tag: 'ölçüm', count: 2 },
      { tag: 'rc', count: 1 },
    ]);
  });
  it('bağlantı yolları ve seçim değeri', () => {
    expect(linkPath({ type: 'lesson', id: 'a1-d1' })).toBe('/ders/a1-d1');
    expect(linkPath({ type: 'task', id: 't' })).toBe('/gorev/t');
    expect(linkPath({ type: 'experiment', id: 'e' })).toBe('/uygulama/e');
    expect(encodeLink({ type: 'task', id: 'a1-d1-kur' })).toBe('task:a1-d1-kur');
    expect(decodeLink('task:a1-d1-kur')).toEqual({ type: 'task', id: 'a1-d1-kur' });
    expect(decodeLink('')).toBeUndefined();
    expect(decodeLink('baska:x')).toBeUndefined();
    expect(encodeLink(undefined)).toBe('');
  });
});
