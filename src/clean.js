// A report comes from outside, and anyone can send one. Only what is known here gets through, rebuilt field by field.
const PLACE = /^(lily|poppy|web|owl|dawn)([1-9]|!)$/, WORD = /^[a-z]{2,12}$/, LAMP = /^(lily|poppy|web|owl|dawn)$/;
const num = (v, a, b) => { if (typeof v !== 'number' || !(v >= a && v <= b)) throw 0; return v; }, int = (v, a, b) => { if (!Number.isInteger(v)) throw 0; return num(v, a, b); };
const of = (v, re) => { if (typeof v !== 'string' || !re.test(v)) throw 0; return v; }, list = (v, n, f) => { if (!Array.isArray(v) || v.length > n) throw 0; return v.map(f); }, row = (v, n) => { if (!Array.isArray(v) || v.length !== n) throw 0; return v; };
export function clean(r) {
  try {
    if (r?.v !== 1) return null;
    return { id: of(r.id, /^[0-9a-f]{24}$/), n: int(r.n, 1, 1000), run: {
      from: of(r.from, /^(house|lily|poppy|web|owl|dawn)$/), night: int(r.night, 1, 9), easy: int(r.easy, 0, 1), nth: int(r.nth, 1, 999), gap: num(r.gap, -1, 600),
      end: of(r.end, /^(lost|won|left|again)$/), at: r.at === '' ? '' : of(r.at, PLACE), t: num(r.t, 0, 36000),
      seg: list(r.seg, 60, s => { row(s, 3); return [of(s[0], PLACE), num(s[1], 0, 36000), int(s[2], 0, 120)]; }),
      hit: list(r.hit, 120, h => { row(h, 4); return [of(h[0], PLACE), of(h[1], WORD), int(h[2], 0, 4), num(h[3], 0, 36000)]; }),
      pick: list(r.pick, 40, p => { if (!Array.isArray(p) || p.length < 2 || p.length > 4 || !p.slice(0, -1).includes(p.at(-1))) throw 0; return p.map(k => of(k, WORD)); }),
      door: list(r.door, 6, d => { row(d, 5); return [of(d[0], LAMP), of(d[1], LAMP), of(d[2], LAMP), int(d[3], 0, 1), of(d[4], WORD)]; }),
      cuts: int(r.cuts, 0, 99999), miss: int(r.miss, 0, 99999), dry: int(r.dry, 0, 99999),
      by: of(r.by, /^(touch|pad|mouse)$/), hand: int(r.hand, 0, 1), sharp: int(r.sharp, 0, 9), fps: int(r.fps, 0, 500), slow: int(r.slow, 0, 100) } };
  } catch { return null; }
}
