  /* ===================== 村里的人、牲口、天气（2026-12）=====================
   * 人和车都沿着 village.js 的路走：路网连成一张图，出门、去哪家、从哪条路过都是现算的；
   * 两边离墙、树、塘多远事先量好，走不出去，也就不会穿墙、下水。
   * 几点出门、下雨出不出门、哪个季节干什么，都在下面 WANT 和 GROUPS 里改。
   */
  function buildLife({ E, X, LOW, VG, ticks, onSeason, rnd, hx, VIL, PL = 0, ROOT = Ae, GEO0 }) { // PL、VIL、ROOT：同 village.js
    const PP = window.__people2, { Builder, cloth, Body, hex, BN, pose, buildPerson, TALK, seasonKey } = PP, TAU = Math.PI * 2;
    const { HILL, SEGS, inHouse, inCore, inPoly, roadDist, PONDS, PLV, BANKS } = VG;
    const now = () => performance.now() / 1000, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), R = rnd(20101108), rr = (a, b) => a + R() * (b - a), pick = (a) => a[(R() * a.length) | 0], hyp = Math.hypot;
    const G = new nt(); G.name = "life"; ROOT.add(G);
    const HOME = PL ? VIL.HM : [2, 28];

    /* ---------- 离最近的墙、树、塘边有多远 ---------- */
    const CS = 3, CG = new Map(), key = (a, b) => a * 8192 + b;
    const block = (s) => { for (let a = Math.floor(Math.min(s[0], s[2]) / CS); a <= Math.floor(Math.max(s[0], s[2]) / CS); a++) for (let b = Math.floor(Math.min(s[1], s[3]) / CS); b <= Math.floor(Math.max(s[1], s[3]) / CS); b++) { const k = key(a, b); (CG.get(k) || CG.set(k, []).get(k)).push(s); } }; SEGS.forEach(block);
    const HC0 = VIL.H.map((h) => VG.cornersOf(h[0], h[1], h[2], h[3], h[4], 0.02)), within = (x, z) => { const l = VG.HG.get(Math.floor(x / 12) * 4096 + Math.floor(z / 12)); return !!l && l.some((i) => inPoly(x, z, HC0[i])); };
    const disc = (x, z, r) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, b = ((i + 1) / 6) * TAU; block([x + Math.cos(a) * r, z + Math.sin(a) * r, x + Math.cos(b) * r, z + Math.sin(b) * r]); } }; // 坐着的人、吃草的牛也算障碍
    const room = (x, z, cap = 2.9) => {
      if (within(x, z) || inCore(x, z)) return -1;
      let d = cap; const n = Math.ceil(cap / CS), i0 = Math.floor(x / CS), j0 = Math.floor(z / CS);
      for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) { const l = CG.get(key(i, j)); if (l) for (const s of l) { const dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), e = hyp(x - s[0] - dx * t, z - s[1] - dz * t); if (e < d) d = e; } }
      return d;
    };
    const free = (a, b, r) => { const L = hyp(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.4); for (let i = 0; i <= n; i++) { const t = i / Math.max(1, n); if (room(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r + 0.05) < r) return false; } return true; };
    const inPond = (x, z) => PONDS.some((p) => inPoly(x, z, p));
    const CROP = VIL.F.filter((f) => f[0] === "g" || f[0] === "b" || f[0] === "v").map((f) => f.slice(1)), inCrop = (x, z) => CROP.some((p) => Math.abs(p[0][0] - x) + Math.abs(p[0][1] - z) < 90 && inPoly(x, z, p));

    /* ---------- 路网 ---------- */
    const NX = [], NZ = [], NW = [], NC = [], NL = [], ADJ = [], ENDS = [], NS = [];
    const link = (a, b) => { const l = hyp(NX[a] - NX[b], NZ[a] - NZ[b]); ADJ[a].push([b, l]); ADJ[b].push([a, l]); };
    VG.ALLR.forEach((r, k) => {
      let rl = 0; for (let i = 2; i < r.length; i++) rl += hyp(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); // 不到 20 米的是各家的引道，车不进
      const ps = []; for (let i = 1; i < r.length; i++) { const a = r[i], b = r[i + 1]; if (!b) { ps.push(a); break; } const n = Math.max(1, Math.round(hyp(b[0] - a[0], b[1] - a[1]) / 4)); for (let j = 0; j < n; j++) ps.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); }
      let prev = -1; const mine = [];
      ps.forEach(([x, z]) => { if (!VIL.inside(x, z, 4) || (inCore(x, z) && k)) { prev = -1; return; } const id = NX.push(x) - 1; NZ.push(z); NW.push(r[0]); NC.push(!!PL || k === 0 || VIL.CR.includes(k - 1)); NL.push(k); NS.push(rl < 20); ADJ.push([]); mine.push(id); if (prev >= 0) link(prev, id); prev = id; });
      if (mine.length) ENDS.push(mine[0], mine[mine.length - 1]);
    });
    for (const e of ENDS) { let b = -1, bd = 1e9; for (let i = 0; i < NX.length; i++) if (NL[i] !== NL[e]) { const d = hyp(NX[i] - NX[e], NZ[i] - NZ[e]) - NW[i] / 2; if (d < bd) { bd = d; b = i; } } if (b >= 0 && bd < 3.2) link(e, b); }
    const nearNode = (x, z, ok) => { let b = -1, bd = 1e9; for (let i = 0; i < NX.length; i++) if (!ok || ok(i)) { const d = hyp(NX[i] - x, NZ[i] - z); if (d < bd) { bd = d; b = i; } } return b; };
    const DQ = new Float64Array(NX.length), PV = new Int32Array(NX.length), HP = [];
    const spread = (s, ok) => { // 从一个点出发到各处的最短路
      DQ.fill(1e9); PV.fill(-1); DQ[s] = 0; HP.length = 0; HP.push([0, s]);
      while (HP.length) {
        const top = HP[0], last = HP.pop(); if (HP.length) { let i = 0; HP[0] = last; for (;;) { let c = i * 2 + 1; if (c >= HP.length) break; if (c + 1 < HP.length && HP[c + 1][0] < HP[c][0]) c++; if (HP[c][0] >= HP[i][0]) break; const t = HP[c]; HP[c] = HP[i]; HP[i] = t; i = c; } }
        const [d, u] = top; if (d > DQ[u]) continue;
        for (const [v, l] of ADJ[u]) { if (ok && !ok(v)) continue; const e = d + l; if (e < DQ[v]) { DQ[v] = e; PV[v] = u; HP.push([e, v]); let i = HP.length - 1; while (i) { const p = (i - 1) >> 1; if (HP[p][0] <= HP[i][0]) break; const t = HP[p]; HP[p] = HP[i]; HP[i] = t; i = p; } } }
      }
    };
    const back = (g) => { const o = []; for (let i = g; i >= 0; i = PV[i]) o.push(i); return o.reverse(); };
    // 折线 → 圆滑、每米一个点，带上左右能走多宽
    const mkRoute = (pts, r) => {
      let p = pts.filter((a, i) => !i || hyp(a[0] - pts[i - 1][0], a[1] - pts[i - 1][1]) > 0.05);
      for (let k = 0; k < 2; k++) { const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25, a[2]], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75, b[2]]); } o.push(p[p.length - 1]); p = o; }
      const xs = [p[0][0]], zs = [p[0][1]], ws = [p[0][2]]; let need = 1;
      for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = hyp(b[0] - a[0], b[1] - a[1]); let t = need; for (; t <= l; t += 1) { xs.push(a[0] + ((b[0] - a[0]) * t) / l); zs.push(a[1] + ((b[1] - a[1]) * t) / l); ws.push(b[2]); } need = t - l; }
      const n = xs.length, lim = new Float32Array(n); if (n < 6) return null;
      for (let i = 0; i < n; i++) { const c = room(xs[i], zs[i], 2.6); lim[i] = Math.max(0, Math.min(ws[i] / 2 + 0.35 - r, c - r - 0.08)); if (c < (i > 3 && i < n - 4 ? r * 0.85 : 0.22) && i > 1 && i < n - 2) return null; }
      for (let k = 0; k < 2; k++) for (let i = 1; i < n - 1; i++) lim[i] = Math.min(lim[i], (lim[i - 1] + lim[i + 1]) / 2 + 0.3);
      return { x: xs, z: zs, w: ws, lim, n, len: n - 1, tr: new Float32Array(n).fill(NaN) };
    };
    const AT = { x: 0, z: 0, dx: 1, dz: 0, lim: 0, w: 3 };
    const at = (rt, s, lat = 0) => { // 走了 s 米，偏右 lat 米
      const u = clamp(s, 0, rt.len - 0.001), i = Math.floor(u), f = u - i, a = Math.max(0, i - 1), b = Math.min(rt.n - 1, i + 2); let dx = rt.x[b] - rt.x[a], dz = rt.z[b] - rt.z[a]; const l = hyp(dx, dz) || 1; dx /= l; dz /= l;
      AT.lim = rt.lim[i] + (rt.lim[Math.min(rt.n - 1, i + 1)] - rt.lim[i]) * f; const q = clamp(lat, -AT.lim, AT.lim); AT.dx = dx; AT.dz = dz; AT.w = rt.w[i];
      AT.x = rt.x[i] + (rt.x[Math.min(rt.n - 1, i + 1)] - rt.x[i]) * f - dz * q; AT.z = rt.z[i] + (rt.z[Math.min(rt.n - 1, i + 1)] - rt.z[i]) * f + dx * q; return AT;
    };
    // 哪几家的门能直接走到路上
    const DOORS = [], DJ9 = VIL.KT ? [VIL.DH, VIL.KT, VIL.XP] : []; // 大舅家那几间：院里的人在 lyj.js 里另排，不要随便冒出老人来
    VIL.H.forEach((h) => {
      if (!h.door) return; const [x, z] = h.door, s = Math.sin(h[4]), c = Math.cos(h[4]), a = [x + s * 0.75, z + c * 0.75]; if (room(a[0], a[1], 0.7) < 0.55) return;
      let b = -1, bd = 34; const cand = []; for (let i = 0; i < NX.length; i++) { const d = hyp(NX[i] - a[0], NZ[i] - a[1]); if (d < 34) cand.push([d, i]); } cand.sort((p, q2) => p[0] - q2[0]);
      const m = [x + s * 2.6, z + c * 2.6];
      for (const [, i] of cand.slice(0, 26)) { const e = [NX[i], NZ[i]]; for (const via of [m, [x + s * 1.3, z + c * 1.3], [x + s * 5.5, z + c * 5.5]]) { if (free(a, via, 0.42) && free(via, e, 0.42)) { let bad = false; for (let k = 0; k <= 12 && !bad; k++) bad = inCrop(via[0] + ((e[0] - via[0]) * k) / 12, via[1] + ((e[1] - via[1]) * k) / 12); if (!bad) { b = i; if (!DJ9.some((k) => hyp(k[0] - h[0], k[1] - h[1]) < 1)) DOORS.push({ h, x, z, s, c, a, via, node: b, d: hyp(x - HOME[0], z - HOME[1]) }); break; } } } if (b >= 0) break; }
    });
    DOORS.sort((a, b) => a.d - b.d); DOORS.forEach((d) => (d.nw = VG.inNew(d.x, d.z)));

    /* ---------- 小零件 ---------- */
    const VM = P(0xffffff, { vertexColors: true, roughness: 0.75, side: 2 });
    const Mk = () => {
      const gs = [], api = {
        add(g, c) { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k); const n = g.attributes.position.count, C = new Float32Array(n * 3), h = hx(c); for (let i = 0; i < n; i++) C.set(h, i * 3); g.setAttribute("color", new Ct(C, 3)); gs.push(g); return api; },
        box: (x0, x1, y0, y1, z0, z1, c) => api.add(new xe(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), c),
        tube(a, b, r, c, n = 5, r2 = r) { const A = new w(...a), d = new w(...b).sub(A), l = d.length(), g = new ce(r2, r, l, n).translate(0, l / 2, 0); g.applyQuaternion(new mn().setFromUnitVectors(new w(0, 1, 0), d.normalize())); g.translate(...a); return api.add(g, c); },
        ring(x, y, z, r, t, c, n = 18, m = 5) { const pos = [], idx = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = (i / n) * TAU, b = (j / m) * TAU, q2 = r + Math.cos(b) * t; pos.push(x + Math.cos(a) * q2, y + Math.sin(a) * q2, z + Math.sin(b) * t); const i2 = (i + 1) % n, j2 = (j + 1) % m; idx.push(i * m + j, i2 * m + j, i * m + j2, i * m + j2, i2 * m + j, i2 * m + j2); } const g = new gt(); g.setAttribute("position", new Qe(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return api.add(g, c); },
        ball: (x, y, z, a, b, d, c, n = 8) => api.add(new qe(1, n, Math.max(4, (n * 0.7) | 0)).scale(a, b, d).translate(x, y, z), c),
        geo: () => $l(gs), raw(g) { gs.push(g); return api; },
      }; return api;
    };
    const mesh = (g, m = VM) => { const o = new B(g, m); o.castShadow = !LOW; o.frustumCulled = false; return o; };
    const wheelG = (r, t, hub, spokes, zs) => { const k = Mk(); for (const z of zs) { k.ring(0, 0, z, r, t, 0x1c1c1c, LOW ? 14 : 20, 4); k.ring(0, 0, z, r - t * 1.3, t * 0.45, 0xb8babc, LOW ? 12 : 18, 3); for (let i = 0; i < spokes; i++) { const a = (i / spokes) * TAU; k.tube([0, 0, z], [Math.cos(a) * (r - t), Math.sin(a) * (r - t), z], 0.004, 0xb0b2b4, 3); } k.ball(0, 0, z, 0.035, 0.035, 0.05, hub, 6); } return k.geo(); };

    /* ---------- 二八大杠 ---------- */
    const bikeG = (() => { const k = Mk(), f = 0x23262b, cr = 0xb9bcc0; const rw = [-0.52, 0.34, 0], fw = [0.56, 0.34, 0], bb = [-0.06, 0.29, 0], st = [-0.23, 0.84, 0], h1 = [0.37, 0.9, 0], h0 = [0.42, 0.68, 0];
      k.tube(st, h1, 0.017, f).tube(bb, h0, 0.018, f).tube(bb, st, 0.017, f).tube(h0, h1, 0.02, f); for (const z of [-0.045, 0.045]) k.tube([rw[0], rw[1], z], [bb[0], bb[1], z], 0.01, f).tube([rw[0], rw[1], z], [st[0], st[1] - 0.05, z * 0.6], 0.009, f).tube([fw[0], fw[1], z], [h0[0], h0[1], z * 0.6], 0.012, f);
      k.tube(h1, [0.33, 1.02, 0], 0.014, cr).tube([0.33, 1.02, -0.27], [0.33, 1.02, 0.27], 0.011, cr).tube([0.33, 1.02, -0.27], [0.18, 1.0, -0.29], 0.013, 0x1a1a1a).tube([0.33, 1.02, 0.27], [0.18, 1.0, 0.29], 0.013, 0x1a1a1a).tube([-0.23, 0.84, 0], [-0.24, 0.9, 0], 0.012, cr);
      k.ball(-0.26, 0.92, 0, 0.14, 0.035, 0.085, 0x2a211b, 8); k.box(-0.78, -0.34, 0.745, 0.765, -0.075, 0.075, 0x3a3d41); for (const z of [-0.07, 0.07]) k.tube([-0.72, 0.75, z], [-0.53, 0.36, z], 0.006, 0x3a3d41, 4); k.box(-0.4, 0.0, 0.25, 0.37, 0.05, 0.062, 0x23262b);
      for (let i = 0; i < 7; i++) { const a = 0.5 + i * 0.36, b = a + 0.38; k.tube([rw[0] + Math.cos(a) * 0.385, rw[1] + Math.sin(a) * 0.385, 0], [rw[0] + Math.cos(b) * 0.385, rw[1] + Math.sin(b) * 0.385, 0], 0.022, f, 4); if (i < 5) k.tube([fw[0] + Math.cos(a) * 0.385, fw[1] + Math.sin(a) * 0.385, 0], [fw[0] + Math.cos(b) * 0.385, fw[1] + Math.sin(b) * 0.385, 0], 0.022, f, 4); }
      return k.geo(); })();
    const bikeW = wheelG(0.34, 0.021, 0x9a9da0, LOW ? 6 : 12, [0]), crankG = Mk().tube([0, 0, 0.07], [0.165, 0, 0.09], 0.01, 0xa8abae).tube([0, 0, -0.07], [-0.165, 0, -0.09], 0.01, 0xa8abae).box(0.12, 0.21, -0.014, 0.014, 0.09, 0.17, 0x1a1a1a).box(-0.21, -0.12, -0.014, 0.014, -0.17, -0.09, 0x1a1a1a).ring(0, 0, 0.06, 0.09, 0.008, 0x8a8d90, 12, 3).geo();
    /* ---------- 摩托车 ---------- */
    const motoG = (c) => { const k = Mk(); k.ball(0.12, 0.8, 0, 0.26, 0.13, 0.14, c, 10).ball(-0.36, 0.78, 0, 0.36, 0.065, 0.13, 0x1d1b1a, 10).box(-0.12, 0.22, 0.32, 0.62, -0.13, 0.13, 0x55585c).ball(0.05, 0.42, 0, 0.17, 0.16, 0.16, 0x74787c, 8).tube([0.4, 0.92, 0.07], [0.66, 0.3, 0.07], 0.024, 0xa9adb0).tube([0.4, 0.92, -0.07], [0.66, 0.3, -0.07], 0.024, 0xa9adb0).tube([-0.3, 0.62, 0.11], [-0.6, 0.31, 0.11], 0.022, 0x2a2c2e).tube([-0.3, 0.62, -0.11], [-0.6, 0.31, -0.11], 0.022, 0x2a2c2e).tube([0.1, 0.3, 0.16], [-0.85, 0.34, 0.17], 0.035, 0xa3a7aa, 6);
      k.ball(0.5, 0.88, 0, 0.1, 0.1, 0.1, 0xd9dde0, 8).tube([0.34, 1.03, -0.36], [0.34, 1.03, 0.36], 0.014, 0x9a9da0).tube([0.34, 1.03, 0.24], [0.27, 1.02, 0.38], 0.017, 0x141414).tube([0.34, 1.03, -0.24], [0.27, 1.02, -0.38], 0.017, 0x141414).box(-0.92, -0.42, 0.7, 0.735, -0.1, 0.1, 0x3a3d40).ball(-0.62, 0.6, 0, 0.3, 0.05, 0.08, c, 8).ball(0.68, 0.62, 0, 0.2, 0.025, 0.06, c, 8).ball(-0.86, 0.72, 0, 0.03, 0.04, 0.07, 0xb02a22, 6); for (const z of [-0.2, 0.2]) k.tube([0.04, 0.3, 0], [0.04, 0.3, z * 1.2], 0.014, 0x2a2c2e); return k.geo(); };
    const motoW = wheelG(0.27, 0.05, 0x8a8d90, 6, [0]);
    /* ---------- 架子车、独轮车 ---------- */
    const cartW = wheelG(0.34, 0.032, 0x6a5a48, LOW ? 6 : 10, [-0.6, 0.6]);
    const cartG = (load) => { const k = Mk(), wd = 0x8a6a46, d2 = 0x6f5336; k.tube([0, 0.34, -0.6], [0, 0.34, 0.6], 0.02, 0x3a3a3a); for (const z of [-0.42, 0.42]) k.tube([-1.05, 0.55, z], [0.75, 0.55, z], 0.035, d2, 5).tube([0.75, 0.55, z], [1.75, 0.8, z * 0.78], 0.03, wd, 5); for (let i = 0; i < 9; i++) k.box(-1.0 + i * 0.2, -0.83 + i * 0.2, 0.58, 0.61, -0.5, 0.5, i % 2 ? wd : 0x94744e); for (const z of [-0.5, 0.5]) { k.box(-1.0, 0.75, 0.78, 0.82, z - 0.02, z + 0.02, d2); for (let i = 0; i < 6; i++) k.tube([-0.98 + i * 0.34, 0.6, z], [-0.98 + i * 0.34, 0.82, z], 0.014, d2, 4); }
      const r = rnd(load.length * 31 + 5); if (load === "straw") { for (let i = 0; i < 9; i++) k.ball(-0.85 + (i % 5) * 0.36, 0.85 + ((i / 5) | 0) * 0.34, (r() - 0.5) * 0.25, 0.3, 0.24, 0.62, [0xcfab62, 0xc09c54, 0xd8b670][i % 3], 7); } else if (load === "sack") { for (let i = 0; i < 9; i++) k.ball(-0.72 + (i % 3) * 0.58, 0.74 + ((i / 6) | 0) * 0.25, (((i / 3) | 0) % 2 ? 0.24 : -0.24) * (i > 5 ? 0 : 1), 0.31, 0.15, 0.25, [0xd9d5c6, 0xc9c0a4, 0xe2ded0][i % 3], 7); } else if (load === "veg") { for (let i = 0; i < 26; i++) k.ball(-0.85 + r() * 1.5, 0.7 + (i > 16 ? 0.2 : 0) + r() * 0.06, (r() - 0.5) * 0.8, 0.14, 0.12, 0.12, [0x9dbb6a, 0xb7cf8e, 0x7f9f4e, 0xe6ead2][i % 4], 6); } else if (load === "brick") { for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) k.box(-0.9 + i * 0.27, -0.66 + i * 0.27, 0.62, 0.62 + 0.36 - ((i * j) % 2) * 0.06, -0.42 + j * 0.29, -0.16 + j * 0.29, [0xa65a44, 0x9a523e, 0xb1644c][(i + j) % 3]); }
      return k.geo(); };
    const barrowG = (() => { const k = Mk(), wd = 0x7d5f3f; for (const z of [-0.3, 0.3]) k.tube([1.05, 0.4, z * 0.4], [-0.45, 0.74, z], 0.024, wd, 5).tube([0.05, 0.62, z], [0.05, 0.12, z], 0.02, wd, 4); k.tube([0.75, 0.27, -0.14], [0.75, 0.27, 0.14], 0.015, 0x333333).box(0.0, 0.8, 0.6, 0.63, -0.3, 0.3, 0x8d6e49); for (const z of [-0.26, 0.26]) k.ball(0.38, 0.76, z, 0.4, 0.17, 0.17, z > 0 ? 0xd2c9ae : 0xc4b896, 8); return k.geo(); })(), barrowW = wheelG(0.27, 0.03, 0x5a4a3a, 6, [0]);
    // 把现成的手扶拖拉机合成一块
    const bake = (g) => { const k = Mk(); g.updateWorldMatrix(true, true); const inv = new ft().copy(g.matrixWorld).invert(), m9 = new ft(); g.traverse((m) => { if (!m.isMesh || m.isInstancedMesh || !m.material || Array.isArray(m.material) || m.material.visible === false || m.material.opacity < 0.3 || !m.visible) return; const q2 = m.geometry.clone(); q2.morphAttributes = {}; q2.applyMatrix4(m9.multiplyMatrices(inv, m.matrixWorld)); if (!q2.attributes.normal) q2.computeVertexNormals(); k.add(q2, m.material.color ? m.material.color.getHex() : 0x888888); }); return k.geo(); };

    /* ---------- 牛、狗：一张皮，腿、头、尾巴各一根骨头 ---------- */
    const J4 = { ox: { [BN.th0]: [0.56, 0.86, 0.17], [BN.th1]: [0.56, 0.86, -0.17], [BN.sh0]: [-0.66, 0.88, 0.17], [BN.sh1]: [-0.66, 0.88, -0.17], [BN.head]: [0.86, 1.12, 0], [BN.eye]: [-0.94, 1.2, 0] }, dog: { [BN.th0]: [0.2, 0.4, 0.07], [BN.th1]: [0.2, 0.4, -0.07], [BN.sh0]: [-0.25, 0.4, 0.07], [BN.sh1]: [-0.25, 0.4, -0.07], [BN.head]: [0.3, 0.58, 0], [BN.eye]: [-0.33, 0.5, 0] } };
    const one = (i) => [[i, 1]], HIP = one(BN.hip);
    const oxG = (buf, calf) => PP.quality(LOW ? 0.7 : 1, () => {
      const g = Builder(), c = hex(buf ? 0x7d766d : calf ? 0xd3a067 : 0xc99457), dk = c.map((v) => v * 0.6), lt = c.map((v) => Math.min(1, v * 1.25)), hoof = hex(0x2a231d), horn = hex(buf ? 0x5a534b : 0xd6ccae);
      g.ball([-0.06, 0.98, 0], [0.88, 0.4, 0.36], (d) => (d[1] < -0.5 ? lt : c), HIP, { w: 18, h: 12, f: (p, d) => { if (d[1] > 0.4) p[1] -= 0.05 * d[1]; if (d[0] > 0.3 && d[1] > 0) p[1] += 0.06; if (d[1] < 0) p[1] -= 0.05 * (1 - d[0] * d[0]); return p; } });
      g.ball([-0.62, 1.05, 0], [0.32, 0.3, 0.31], c, HIP, { w: 12, h: 8 }); g.ball([0.52, 1.04, 0], [0.34, 0.33, 0.29], c, HIP, { w: 12, h: 8 });
      for (const [x, z, b] of [[0.56, 0.17, BN.th0], [0.56, -0.17, BN.th1], [-0.66, 0.17, BN.sh0], [-0.66, -0.17, BN.sh1]]) g.loft([[0, 0.066, hoof], [0.07, 0.062, hoof], [0.075, 0.05, dk], [0.3, 0.046, dk], [0.42, 0.064, c], [0.62, 0.085, c], [0.92, 0.13, c]].map(([y, r, k]) => ({ y, x: x + (x < 0 && y > 0.3 && y < 0.5 ? -0.04 : 0), z, rf: r * 1.15, rz: r, c: k, b: one(b) })), 9);
      const H = one(BN.head); g.ball([1.0, 1.16, 0], [0.27, 0.2, 0.15], c, [[BN.head, 0.7], [BN.hip, 0.3]], { w: 12, h: 8, rot: new ti(0, 0, 0.35) }); g.ball([1.27, 1.22, 0], [0.2, 0.145, 0.13], c, H, { w: 12, h: 8, rot: new ti(0, 0, -0.45) }); g.ball([1.45, 1.1, 0], [0.13, 0.1, 0.1], c, H, { w: 10, h: 7, rot: new ti(0, 0, -0.5) }); g.ball([1.53, 1.05, 0], [0.065, 0.075, 0.085], hex(buf ? 0x2c2826 : 0xd8b9a0), H, { w: 9, h: 6 });
      for (const s of [-1, 1]) { g.ball([1.36, 1.25, s * 0.105], [0.018, 0.02, 0.012], hex(0x120d0a), H, { w: 7, h: 5 }); g.ball([1.14, 1.26, s * 0.21], [0.045, 0.045, 0.12], dk, H, { w: 8, h: 5, rot: new ti(s * 0.35, s * 0.4, 0) }); if (!calf) { const n = buf ? 15 : 7; for (let i = 0; i < n; i++) { const a = i / (n - 1), r = (buf ? 0.045 : 0.034) * (1 - a * 0.78); buf ? g.ball([1.16 - a * 0.42 + a * a * 0.1, 1.35 + Math.sin(a * 2.2) * 0.1, s * (0.09 + Math.sin(a * 2.5) * 0.36)], [r * 1.5, r * 1.15, r * 1.9], horn, H, { w: 7, h: 5 }) : g.ball([1.2 + a * 0.07, 1.35 + a * 0.15, s * (0.08 + a * 0.13)], [r, r * 1.5, r], horn, H, { w: 7, h: 5 }); } } }
      for (let i = 0; i < 7; i++) g.ball([-0.95 - Math.sin(i * 0.2) * 0.05, 1.18 - i * 0.095, 0], [0.024, 0.06, 0.024], i > 5 ? hoof : c, one(BN.eye), { w: 6, h: 4 }); g.ball([-0.99, 0.55, 0], [0.04, 0.1, 0.04], hoof, one(BN.eye), { w: 6, h: 5 });
      return g.geo(); });
    const dogG = (cH, bH) => PP.quality(LOW ? 0.7 : 1, () => {
      const g = Builder(), c = hex(cH), w0 = hex(bH), dk = c.map((v) => v * 0.5), H = one(BN.head);
      g.ball([-0.02, 0.43, 0], [0.33, 0.125, 0.105], (d) => (d[1] < -0.5 ? w0 : c), HIP, { w: 14, h: 9, f: (p, d) => { if (d[0] < 0) p[1] += (d[1] < 0 ? 0.035 : 0) * -d[0]; return p; } });
      g.loft([[0.42, 0.24, 0.085, 0.08], [0.52, 0.3, 0.075, 0.068], [0.6, 0.345, 0.062, 0.06]].map(([y, x, r, z], i) => ({ y, x, rf: r, rz: z, c, b: i ? H : HIP })), 9);
      g.ball([0.36, 0.67, 0], [0.105, 0.095, 0.09], c, H, { w: 11, h: 8 }); g.ball([0.46, 0.64, 0], [0.09, 0.043, 0.046], (d) => (d[1] < 0.2 ? w0 : c), H, { w: 9, h: 6 }); g.ball([0.545, 0.655, 0], [0.016, 0.015, 0.019], hex(0x16110f), H, { w: 6, h: 5 });
      for (const s of [-1, 1]) { g.ball([0.432, 0.695, s * 0.044], [0.012, 0.0145, 0.0115], hex(0x1a100a), H, { w: 6, h: 5 }); g.ball([0.335, 0.765, s * 0.06], [0.026, 0.056, 0.014], dk, H, { w: 7, h: 6, rot: new ti(s * 0.32, 0, 0.12) }); }
      for (const [x, z, b] of [[0.2, 0.07, BN.th0], [0.2, -0.07, BN.th1], [-0.25, 0.07, BN.sh0], [-0.25, -0.07, BN.sh1]]) g.loft([[0, 0.034], [0.05, 0.028], [0.2, 0.033], [0.42, 0.06]].map(([y, r]) => ({ y, x, z, rf: r, rz: r * 0.85, c: y < 0.06 ? w0 : c, b: one(b) })), 7);
      for (let i = 0; i < 6; i++) g.ball([-0.34 - Math.sin(i * 0.42) * 0.09, 0.5 + i * 0.035, 0], [0.034 - i * 0.002, 0.036, 0.032 - i * 0.002], i > 4 ? w0 : c, one(BN.eye), { w: 6, h: 4 });
      return g.geo(); });
    const Mj = new ft(), Mr = new ft(), Eu = new ti();
    const joint = (body, i, j, rx, ry, rz) => { Mj.makeTranslation(j[0], j[1], j[2]); Mr.makeRotationFromEuler(Eu.set(rx, ry, rz)); Mj.multiply(Mr); Mr.makeTranslation(-j[0], -j[1], -j[2]); Mj.multiply(Mr); body.skeleton.boneMatrices.set(Mj.elements, i * 16); };
    function beast(kind, geo, s) { const o = new nt(), body = new Body(geo, s); body.castShadow = !LOW; body.frustumCulled = false; o.add(body); return { o, body, kind, s, ph: R() * 6, amp: 0, hd: 0, seed: R() * 9, x: 0, z: 0 }; }
    const OXSTEP = 0.95;
    function moveBeast(b, dt, t, moved, mode) { // mode 吃草 graze / 躺着 lie / 泡水 bath
      const j = J4[b.kind], ox = b.kind === "ox", st = (ox ? OXSTEP : 0.42) * b.s; b.ph += (moved * Math.PI) / st; b.amp += ((moved > 0.0005 ? 1 : 0) - b.amp) * Math.min(1, dt * 6);
      const A = (ox ? 0.34 : 0.55) * b.amp, sw = Math.sin(b.ph) * A, lie = mode === "lie"; const set = (i, a) => joint(b.body, i, j[i], 0, 0, a);
      if (ox) { set(BN.th0, sw); set(BN.sh1, Math.sin(b.ph - 0.5) * A); set(BN.th1, -sw); set(BN.sh0, -Math.sin(b.ph - 0.5) * A); } else { set(BN.th0, lie ? 1.35 : sw); set(BN.th1, lie ? 1.25 : -sw); set(BN.sh0, lie ? 1.2 : -sw); set(BN.sh1, lie ? 1.3 : sw); }
      const want = mode === "graze" ? -1.0 + Math.sin(t * 1.9 + b.seed) * 0.05 : lie ? -0.42 : mode === "sniff" ? -0.8 : ox ? -0.12 + Math.sin(b.ph) * 0.05 * b.amp : Math.sin(b.ph * 2) * 0.04 * b.amp; b.hd += (want - b.hd) * Math.min(1, dt * 1.6);
      joint(b.body, BN.head, j[BN.head], 0, Math.sin(t * 0.5 + b.seed) * (mode === "graze" ? 0.18 : 0.12), b.hd);
      joint(b.body, BN.eye, j[BN.eye], Math.sin(t * (ox ? 1.6 : lie ? 0.4 : 7) + b.seed) * (ox ? 0.28 : 0.4), 0, ox ? 0 : lie ? 0.9 : 0.1);
      b.body.position.y = lie ? -0.25 * b.s : ox ? 0 : Math.abs(Math.sin(b.ph)) * 0.025 * b.amp; b.body.skeleton.boneTexture.needsUpdate = true;
    }

    /* ---------- 村里人的样子 ---------- */
    const stick = (g, k) => { const hp = k.b1(BN.hip); g.loft([[0.01, 0.31], [0.45, 0.3], [0.86, 0.28]].map(([y, x]) => ({ y, x, z: 0.27, rf: 0.013, rz: 0.013, c: k.hex(0x6a4a2c), b: hp })), 6); g.ball([0.26, 0.875, 0.27], [0.05, 0.016, 0.016], k.hex(0x6a4a2c), hp, { w: 7, h: 5 }); };
    const hoe = (g, k) => { const b = k.b1(k.CH); for (let i = 0; i < 9; i++) { const t = i / 8; g.ball([0.5 - t * 1.35, 1.24 + t * 0.52, 0.155], [0.095, 0.016, 0.016], k.hex(0x8d6c45), b, { w: 6, h: 4, rot: new ti(0, 0, -0.37) }); } g.ball([-0.9, 1.7, 0.155], [0.02, 0.13, 0.1], k.hex(0x5a5f64), b, { w: 8, h: 6, rot: new ti(0, 0, -0.3) }); };
    const pole = (fill) => (g, k) => { const b = k.b1(k.CH), z = 0.15; for (let i = -6; i <= 6; i++) g.ball([i * 0.14, 1.475 - i * i * 0.0022, z], [0.09, 0.013, 0.028], k.hex(0xb08a52), b, { w: 6, h: 4 }); for (const s of [-1, 1]) { const x = s * 0.82; for (const [dx, dz] of [[0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]]) g.loft([[0.52, 1], [1.38, 0.04]].map(([y, q2]) => ({ y, x: x + dx * q2, z: z + dz * q2, rf: 0.006, rz: 0.006, c: k.hex(0x8a7a5a), b })), 4); g.loft([[0.2, 0.13], [0.24, 0.17], [0.4, 0.215], [0.54, 0.225]].map(([y, r]) => ({ y, x, z, rf: r, rz: r, c: k.hex(0x9c7a48), k: 5, b })), 11, { cap1: false }); g.ball([x, 0.52, z], [0.205, 0.09, 0.205], k.hex(fill), b, { w: 10, h: 6 }); } };
    const bag = (c) => (g, k) => { const b = k.b1(k.CH), h = k.hex(c); g.ball([-0.18, 1.17, 0], [0.085, 0.17, 0.135], h, b, { w: 12, h: 8 }); g.ball([-0.235, 1.12, 0], [0.05, 0.085, 0.1], h.map((v) => v * 0.72), b, { w: 10, h: 6 }); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = -0.5 + i * 0.5; g.ball([Math.sin(a) * 0.125, 1.25 + Math.cos(a) * 0.155, s * 0.1], [0.018, 0.035, 0.015], h.map((v) => v * 0.8), b, { w: 5, h: 4 }); } };
    const hat = (g, k) => { if (!k.hot) return; const b = k.b1(k.HD), c = k.hex(0xd9bd7c); g.loft([[1.655, 0.25], [1.672, 0.245], [1.69, 0.12], [1.755, 0.105], [1.785, 0.05]].map(([y, r]) => ({ y, x: 0, rf: r, rz: r, c, k: 5, b })), 14); };
    const basket = (g, k) => { const b = k.b1(BN.hip), z = -0.33; g.loft([[0.62, 0.11], [0.66, 0.14], [0.78, 0.165]].map(([y, r]) => ({ y, x: 0.08, z, rf: r * 1.15, rz: r * 0.8, c: k.hex(0xa98550), k: 5, b })), 10, { cap1: false }); g.ball([0.08, 0.77, z], [0.16, 0.06, 0.11], k.hex(0x6f9448), b, { w: 9, h: 5 }); for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; g.ball([0.08 + Math.cos(a) * 0.17, 0.78 + Math.sin(a) * 0.24, z], [0.022, 0.05, 0.017], k.hex(0x8d6c3e), b, { w: 5, h: 4, rot: new ti(0, 0, a) }); } };
    const and = (...f) => (g, k) => f.forEach((h) => h(g, k));
    const VL = {
      farmer: { sex: "m", hair: "flat", top: 0x68717b, pat: 5, pants: 0x505357, coat: 0x6b7664, collar: "fold", skin: 0xd0a37f, stubble: 1, extra: and(hoe, hat) },
      farmer2: { sex: "m", hair: "crop", gray: 0.4, top: 0x837c6d, pat: 5, pants: 0x555552, coat: 0x58626c, collar: "mao", skin: 0xcca17f, stubble: 1, extra: and(hoe, hat) },
      porter: { sex: "m", hair: "flat", top: 0x768392, pat: 2, pants: 0x4c4f53, coat: 0x656d5d, collar: "fold", skin: 0xd0a37f, stubble: 1, extra: and(pole(0x7fa04c), hat) },
      puller: { sex: "m", hair: "flat", top: 0x5d687c, pat: 5, pants: 0x555350, coat: 0x5b685d, collar: "fold", skin: 0xcc9e79, stubble: 1, extra: hat },
      pusher: { sex: "m", hair: "crop", gray: 0.7, top: 0x72766f, pat: 5, pants: 0x4b4b4b, coat: 0x5d636c, collar: "mao", skin: 0xcba181, old: 1, extra: hat },
      rider: { sex: "m", hair: "flat", top: 0x909ca6, pat: 2, pants: 0x494c52, coat: 0x525b6c, collar: "fold", skin: 0xd9ae8c },
      rider2: { sex: "f", hair: "bob", top: 0xbd7283, pat: 1, pants: 0x4c566b, coat: 0xb05b67, skin: 0xe8c3a4 },
      moto1: { sex: "m", hair: "flat", top: 0x765b56, pat: 0, pants: 0x434548, coat: 0x4e4a49, collar: "fold", skin: 0xd8ae8c, stubble: 1 },
      wife: { sex: "f", hair: "bun", top: 0x76909f, pat: 1, pants: 0x4b505f, coat: 0x9d5b63, apron: 0x90765b, skin: 0xe5be9e, extra: and(basket, hat) },
      wife2: { sex: "f", hair: "bob", top: 0xca9068, pat: 2, pants: 0x55505a, coat: 0x68769d, skin: 0xe8c3a4 },
      grandpa: { sex: "m", hair: "bald", gray: 1, top: 0x5e656d, pat: 5, pants: 0x49494b, coat: 0x525862, collar: "mao", skin: 0xd3ab8c, old: 1, cap: 1, extra: stick },
      grandpa2: { sex: "m", hair: "crop", gray: 1, top: 0x868480, pat: 5, pants: 0x4c4c4b, coat: 0x5b5b58, collar: "mao", skin: 0xcfa484, old: 1, extra: hat },
      grandma: { sex: "f", hair: "bun", gray: 1, top: 0x717b90, pat: 1, pants: 0x505055, coat: 0x685b6c, skin: 0xd8af91, old: 1 },
      grandma2: { sex: "f", hair: "bun", gray: 0.85, top: 0x908376, pat: 1, pants: 0x4c4c4f, coat: 0x5b6863, skin: 0xd5ac8c, old: 1, extra: stick },
      kidA: { sex: "m", hair: "bowl", top: 0x5f90bd, pat: 3, pants: 0x555c68, coat: 0xbd6051, kid: 1, skin: 0xe7c3a3, scarf: 0x3a6ab0, extra: bag(0x2f5fa8) },
      kidB: { sex: "f", hair: "tails", top: 0xe5909d, pat: 1, pants: 0x63637e, coat: 0xd16883, kid: 1, skin: 0xecc8aa, scarf: 0xf0d060, extra: bag(0xc8405a) },
      kidC: { sex: "m", hair: "crop", top: 0xd7b053, pat: 3, pants: 0x5f5a55, coat: 0x5b8368, kid: 1, skin: 0xe3be9e, scarf: 0xb8402e },
      kidD: { sex: "f", hair: "braids", top: 0x76b090, pat: 1, pants: 0x55637e, coat: 0xbd684e, kid: 1, skin: 0xecc8aa, scarf: 0xe6e0d0 },
      kidE: { sex: "m", hair: "bowl", top: 0x9d685b, pat: 2, pants: 0x55555e, coat: 0x6876ab, kid: 1, skin: 0xe3be9e, scarf: 0xd08030 },
    };
    const bare = (id, e) => Object.assign({}, VL[id], { extra: e || null });
    Object.assign(VL, { rkA: bare("wife", hat), rkB: bare("puller", hat), rkC: bare("grandpa2", hat), rkD: bare("wife2"), rkE: bare("rider", hat), sitpa: bare("grandpa2", hat), sitma: bare("grandma2"), farmer3: bare("farmer2", hat), porter2: bare("porter", hat), wife3: bare("wife"), kidA2: bare("kidA"), kidB2: bare("kidB") });
    const GEO = GEO0 || {}, Q0 = LOW ? 0.52 : 0.74;
    const geoOf = (id, k, lo) => { const c = GEO[id] || (GEO[id] = {}), k9 = lo ? k + "~" : k; return c[k9] || (c[k9] = PP.quality(lo ? 0.34 : Q0, () => buildPerson(VL[id], k))); };
    const FOLK = [];
    function person(id, s) {
      const o = new nt(), up = new tn(); up.position.y = 0.82 * s; up.updateMatrix();
      const hands = [-1, 1].map((z) => { const h = new tn(); h.position.set(0, 0, z * 0.27 * s); h.userData.rest = h.position.clone(); return h; });
      o.userData = { s, legs: [new tn(), new tn()], upper: up, hands };
      const body = new Body(geoOf(id, seasonKey(X.season)), s); body.castShadow = !LOW; body.frustumCulled = false; o.add(body); o.visible = false;
      const L = VL[id], p = { id: "v" + FOLK.length, o, look: L, lk: id, body, t: 0, pa: [0, 0], walk: 0, cr: 0, ph: 0, seed: R() * 9, lookT: R() * 3, ty: 0, tp: 0, hy: 0, hp: 0, bl: R() * 4, hs: L.kid ? (s < 0.68 ? 1.44 : 1.36) : 1.09, key: seasonKey(X.season), step: R() * 6, amp: 0, acc: 0, s, n: FOLK.length, lean: 0 };
      FOLK.push(p); return p;
    }
    const setHand = (p, i, x, y, z) => p.o.userData.hands[i].position.set(x * p.s, (y - 0.82) * p.s, z * p.s);
    const camP = new w(), fru = new Da(), fm = new ft(), sph = new ms(new w(), 1.3);
    let FR = 0, FRB = -1;
    // 动一个人：moved 这一帧走了几米；act 特别的姿势
    function step(p, dt, t, moved, act, wx, wz) {
      const ud = p.o.userData, s = p.s, kid = p.look.kid, sp = moved / Math.max(dt, 1e-3), run = sp > 1.9 * s;
      p.step += (moved * Math.PI) / ((run ? 0.92 : 0.6) * s); p.amp += ((sp > 0.08 ? (run ? 0.62 : p.look.old ? 0.3 : 0.42) : 0) - p.amp) * Math.min(1, dt * 8);
      p.acc += dt; sph.center.set(wx, 0.9 + HILL(wx, wz), wz); const d = sph.center.distanceTo(camP), k = p.n + FR;
      if (!LOW) { const fa = d > (p.far ? 30 : 34); if (fa !== !!p.far && (GEO[p.lk] && GEO[p.lk][p.key + (fa ? "~" : "")] || FR !== FRB)) { FRB = FR; p.far = fa; p.body.geometry = geoOf(p.lk, p.key, fa); p.body.castShadow = !fa; } }
      if (!fru.intersectsSphere(sph) && k % 8) return; if (d > 160 && k % 6) return; if (d > (LOW ? 26 : 60) && k % (LOW ? 3 : 2)) return;
      if (p.key !== seasonKey(X.season)) { if (FR === p.lastBuild) return; p.key = seasonKey(X.season); p.body.geometry = geoOf(p.lk, p.key, p.far); }
      const a = Math.sin(p.step) * p.amp, L = ud.legs, up = ud.upper; L[0].rotation.z = a; L[1].rotation.z = -a; up.rotation.z = -p.lean - (run ? 0.12 : 0);
      for (let i = 0; i < 2; i++) { const h = ud.hands[i], r = h.userData.rest, q2 = (i ? 1 : -1) * a; h.position.set(r.x + q2 * 0.52 * s + (run ? 0.12 * s : 0), r.y + (Math.abs(q2) * 0.1 + (run ? 0.2 : 0)) * s, r.z); }
      if (act) act(p, t, dt);
      pose(p, Math.min(0.12, p.acc), t); p.acc = 0;
    }
    const sitAt = (p, h) => { p.o.position.y = h - 0.84 * p.s; for (const l of p.o.userData.legs) l.rotation.z = 1.42; };

    /* ---------- 地上的影子、手电和车灯照的光、伞 ---------- */
    const softTx = Dt((c, s) => { c.clearRect(0, 0, s, s); const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, "rgba(0,0,0,.75)"); g.addColorStop(0.45, "rgba(0,0,0,.4)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, s, s); }, 64);
    const flatQ = new jt(1, 1).rotateX(-Math.PI / 2), NSH = 260, shd = new mi(flatQ, new ji({ map: softTx, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -10 }), NSH); shd.frustumCulled = false; shd.renderOrder = 3; G.add(shd);
    const beamTx = Dt((c, s) => { c.fillStyle = "#000"; c.fillRect(0, 0, s, s); const g = c.createRadialGradient(s * 0.42, s / 2, 0, s * 0.5, s / 2, s / 2); g.addColorStop(0, "#b9a98a"); g.addColorStop(0.3, "#6b6252"); g.addColorStop(0.65, "#26231d"); g.addColorStop(1, "#000"); c.fillStyle = g; c.fillRect(0, 0, s, s); }, 64);
    const beams = new mi(flatQ, new ji({ map: beamTx, transparent: true, blending: 2, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -12 }), 12); beams.frustumCulled = false; beams.renderOrder = 4; G.add(beams);
    const umbG = Mk().add(new cn(0.52, 0.2, 10, 1, true).translate(0, 0.1, 0), 0xffffff).tube([0, -0.72, 0], [0, 0.22, 0], 0.01, 0x333333, 4).geo(), umb = new mi(umbG, VM, 26); umb.frustumCulled = false; umb.castShadow = false; G.add(umb); { const c = new Be(); for (let i = 0; i < 26; i++) umb.setColorAt(i, c.setHex(pick([0x2a2c34, 0x2a2c34, 0x7a2430, 0x2f4f8a, 0x3f6f54, 0xa8782a, 0x9a4a6a]))); }
    const I0 = new tn(); let nS = 0, nB = 0, nU = 0;
    const shadow = (x, z, ry, a, b) => { if (nS >= NSH) return; I0.position.set(x, 0.075, z); I0.rotation.set(0, ry, 0); I0.scale.set(a, 1, b); I0.updateMatrix(); shd.setMatrixAt(nS++, I0.matrix); };
    const beam = (x, z, ry, L2, W2) => { if (nB >= 12) return; I0.position.set(x + Math.cos(ry) * L2 * 0.55, 0.12, z - Math.sin(ry) * L2 * 0.55); I0.rotation.set(0, ry, 0); I0.scale.set(L2, 1, W2); I0.updateMatrix(); beams.setMatrixAt(nB++, I0.matrix); };
    const umbrella = (x, y, z, ry) => { if (nU >= 26) return; I0.position.set(x, y, z); I0.rotation.set(0.06, ry, -0.12); I0.scale.setScalar(1); I0.updateMatrix(); umb.setMatrixAt(nU++, I0.matrix); };

    /* ---------- 一拨一拨的人 ----------
     * w 比例：早 6 点到晚 9 点各时段有多少在外面走 */
    const span = (h, a, b, e = 0.35) => clamp((h - a) / e + 0.5, 0, 1) * clamp((b - h) / e + 0.5, 0, 1);
    const wet = () => X.rain > 0, heavy = () => X.rain > 0.7, cold = () => X.season === "snow" || X.season === "winter";
    const noon = (h) => (X.season === "summer" ? 1 - span(h, 12, 14.6) : 1);
    const WANT = {
      farmer: (h) => (wet() || X.season === "snow" ? 0 : Math.max(span(h, 5.7, 11.6), span(h, 13.8, 19.2)) * noon(h)),
      porter: (h) => (wet() ? 0 : Math.max(span(h, 6.2, 11.2), span(h, 14.5, 18.4))),
      cart: (h) => (heavy() ? 0 : Math.max(span(h, 6.6, 11.7), span(h, 13.6, 18.7)) * noon(h)),
      bike: (h) => (heavy() ? 0 : wet() || X.season === "snow" ? 0.4 : 1) * span(h, 6, 20.4),
      moto: (h) => span(h, 6.6, 21.4), tractor: (h) => (wet() ? 0 : Math.max(span(h, 7, 11.6), span(h, 13.6, 18.4))),
      ox: (h) => (wet() || X.season === "snow" ? 0 : Math.max(span(h, 5.9, 9.8), span(h, 15.4, 18.9))),
      old: (h) => (heavy() ? 0.25 : 1) * Math.max(span(h, 7, 11.6), span(h, 14.2, 19)) * noon(h), wife: (h) => (heavy() ? 0.35 : 1) * Math.max(span(h, 7.2, 11.3), span(h, 14, 18.6)),
      school: (h) => Math.max(span(h, 6.7, 8.1, 0.2), span(h, 11.6, 12.4, 0.2), span(h, 16.2, 17.7, 0.2)), kids: (h) => (wet() ? 0 : Math.max(span(h, 8.2, 11.8), span(h, 13.8, 19)) * noon(h)),
      dog: (h) => (heavy() ? 0.3 : 1) * span(h, 5.4, 20.6), night: (h) => span(h, 18.7, 21.9),
    };
    const GROUPS = [];
    const grp = (kind, o) => { const g = Object.assign({ kind, v: 1, r: 0.32, side: 0.62, mem: [], rank: GROUPS.filter((q2) => q2.kind === kind).length, route: null, s: 0, lat: 0, latT: 0, vel: 0, stop: 0, nextStop: rr(8, 40), on: false, x: 0, z: 0, vx: 0, vz: 0, vis: false, minW: 0, doors: true, wait: 0 }, o); g.mem.forEach((m) => { m.x = m.z = 0; m.ry = 0; const ob = m.p ? m.p.o : m.o; ob.visible = false; G.add(ob); }); GROUPS.push(g); return g; };
    const man = (id, s, ds = 0, dl = 0, act) => ({ p: person(id, s), ds, dl, act }), many = (a, b) => (LOW ? b : a);
    const holdHoe = (p) => setHand(p, 1, 0.36, 1.3, 0.17), holdPole = (p, t) => { setHand(p, 1, 0.36, 1.42, 0.16); p.body.position.y += 0; }, holdStick = (p) => setHand(p, 1, 0.27, 0.88, 0.27);
    for (let i = 0; i < many(3, 1); i++) grp("farmer", { v: rr(0.95, 1.15), mem: [man(i % 2 ? "farmer2" : "farmer", 1, 0, 0, holdHoe)] });
    grp("porter", { v: 0.95, r: 0.45, mem: [man("porter", 1, 0, 0, holdPole)] });
    // 老人
    grp("old", { v: 0.52, mem: [man("grandpa", 0.97, 0, 0, holdStick)], slow: 1 });
    grp("old", { v: 0.6, r: 0.6, mem: [man(PL === 1 ? "wife2" : "grandma", PL === 1 ? 0.96 : 0.92, 0, -0.28), man("kidD", 0.6, 0, 0.3)], hold: 1 }); // 奶奶牵着孙女
    if (!LOW) grp("old", { v: 0.5, mem: [man(PL === 1 ? "grandpa" : "grandma2", 0.95, 0, 0, holdStick)], slow: 1 });
    grp("wife", { v: 0.95, r: 0.55, mem: [man("wife", 0.96, 0, -0.3, (p) => setHand(p, 0, 0.09, 1.0, -0.33)), ...(LOW ? [] : [man("wife2", 0.96, -0.15, 0.36)])], talk: 1 });
    // 上学放学、满村跑的孩子
    grp("school", { v: 1.15, r: 0.6, mem: [man("kidA", 0.76, 0, -0.32), man("kidB", 0.73, -0.3, 0.32), ...(LOW ? [] : [man("kidE", 0.7, -1.3, -0.1)])], talk: 1 });
    grp("kids", { v: 2.15, r: 0.5, mem: [man("kidC", 0.74, 0, 0), man("kidE", 0.7, -1.5, 0.35), ...(LOW ? [] : [man("kidD", 0.68, -2.7, -0.3)])], run: 1 });
    // 滚铁环
    { const hoop = mesh(Mk().ring(0, 0, 0, 0.27, 0.011, 0x5c6166, 22, 4).geo()); grp("kids", { v: 1.95, r: 0.4, mem: [man("kidC", 0.76, 0, 0, (p) => setHand(p, 1, 0.5, 0.86, 0.2)), { o: hoop, ds: 0.75, dl: 0.16, wh: [[hoop, 0.27]], y: 0.28, sh: [0.3, 0.1] }], run: 1 }); }
    // 骑车的
    const bike = (id, s, kid, extra) => { const o = new nt(), b = mesh(bikeG), w1 = mesh(bikeW), w2 = mesh(bikeW), cr = mesh(crankG), p = person(id, s); w1.position.set(-0.52, 0.34, 0); w2.position.set(0.56, 0.34, 0); cr.position.set(-0.06, 0.29, 0); o.add(b, w1, w2, cr, p.o); p.o.visible = true; p.o.position.set(-0.2, 0.93 - 0.84 * s, 0); let k = null; if (kid) { k = person(kid, 0.6); k.o.visible = true; k.o.position.x = -0.62; o.add(k.o); }
      if (extra) o.add(mesh(extra)); return { o, ds: 0, dl: 0, wh: [[w1, 0.34], [w2, 0.34]], cr, rd: p, kid: k, sh: [1.5, 0.45], ride(m, dt, t, moved) { m.ca = (m.ca || 0) - moved / 0.75; cr.rotation.z = m.ca; const s1 = p.s, oy = p.o.position.y; p.o.userData.feet = [Math.PI, 0].map((f) => [(0.14 + Math.cos(m.ca + f) * 0.165) / s1, (0.29 + Math.sin(m.ca + f) * 0.165 + 0.06 - oy) / s1]); p.lean = 0.3; step(p, dt, t, 0, (q2) => { for (let i = 0; i < 2; i++) grip(q2, i, 0.4, 1.02 - oy, 0.29); m.act && m.act(q2, t); }, m.x, m.z); if (k) step(k, dt, t, 0, (q2) => { sitAt(q2, 0.78); setHand(q2, 0, 0.27, 1.12, -0.16); setHand(q2, 1, 0.27, 1.12, 0.16); }, m.x, m.z); } }; };
    const gv = new w(), gm = new ft(); const grip = (p, i, x, y, z) => { const up = p.o.userData.upper; up.updateMatrix(); gm.copy(up.matrix).invert(); gv.set(x, y, (i ? 1 : -1) * z).applyMatrix4(gm); p.o.userData.hands[i].position.copy(gv); };
    grp("bike", { v: 3.5, r: 0.42, side: 0.9, doors: false, mem: [bike("rider", 1, LOW ? null : "kidD")] });
    grp("bike", { v: 3.0, r: 0.42, side: 0.9, doors: false, mem: [bike("rider2", 0.96, null, Mk().ball(-0.56, 0.86, 0, 0.24, 0.11, 0.17, 0xcfc7ae, 8).geo())] });
    if (!LOW) grp("bike", { v: 2.7, r: 0.42, side: 0.9, doors: false, mem: [bike("grandpa2", 0.97, null)] });
    // 摩托车
    const moto = (id, c) => { const o = new nt(), b = mesh(motoG(c)), w1 = mesh(motoW), w2 = mesh(motoW), p = person(id, 1); w1.position.set(-0.6, 0.31, 0); w2.position.set(0.68, 0.31, 0); o.add(b, w1, w2, p.o); p.o.visible = true; p.o.position.set(-0.26, 0.02, 0); return { o, ds: 0, dl: 0, wh: [[w1, 0.31], [w2, 0.31]], sh: [1.7, 0.55], lamp: [7.5, 3.6], ride(m, dt, t) { p.o.userData.feet = [[0.3, 0.36], [0.3, 0.36]]; p.lean = 0.16; step(p, dt, t, 0, (q2) => { for (let i = 0; i < 2; i++) grip(q2, i, 0.53, 1.02, 0.36); }, m.x, m.z); } }; };
    grp("moto", { v: 7.5, r: 0.5, side: 1.15, doors: false, hard: 1, mem: [moto("moto1", 0xa8241e)] }); if (!LOW) grp("moto", { v: 6.6, r: 0.5, side: 1.15, doors: false, hard: 1, mem: [moto("rider", 0x24406a)] });
    // 拉架子车的、推独轮车的
    const pull = (load, id, push) => { const c = new nt(), b = mesh(cartG(load)), wl = mesh(cartW); wl.position.y = 0.34; c.add(b, wl); const m = [man(id, 1, 0, 0, (p) => { p.lean = 0.2; grip(p, 0, 0.14, 0.86, 0.33); grip(p, 1, 0.14, 0.86, 0.33); }), { o: c, ds: -1.6, dl: 0, wh: [[wl, 0.34]], sh: [2.2, 1.2] }]; if (push) m.push(man(push, 0.96, -3.35, 0, (p) => { p.lean = 0.34; grip(p, 0, 0.52, 0.95, 0.24); grip(p, 1, 0.52, 0.95, 0.24); })); return m; };
    grp("cart", { v: 0.82, r: 0.72, side: 0.5, doors: false, minW: 2.5, mem: pull("straw", "puller", LOW ? null : "wife2") });
    { const c = new nt(), wl = mesh(barrowW); wl.position.set(0.75, 0.29, 0); c.add(mesh(barrowG), wl); grp("cart", { v: 0.85, r: 0.5, side: 0.55, doors: false, minW: 2.3, mem: [man("pusher", 0.98, 0, 0, (p) => { p.lean = 0.16; grip(p, 0, 0.32, 0.76, 0.31); grip(p, 1, 0.32, 0.76, 0.31); }), { o: c, ds: 0.78, dl: 0, wh: [[wl, 0.27]], sh: [1.5, 0.9] }] }); }
    if (!LOW) grp("cart", { v: 0.78, r: 0.72, side: 0.5, doors: false, minW: 2.5, mem: pull("sack", "porter2", null) });
    // 手扶拖拉机
    if (q.tractor) { const o = new nt(), b = mesh(bake(q.tractor)), p = person("puller", 1); o.add(b, p.o); p.o.visible = true; p.o.position.set(-1.62, 0.13, 0); grp("tractor", { v: 2.6, r: 0.95, side: 1.05, doors: false, hard: 1, mem: [{ o, ds: 0, dl: 0, sh: [4.4, 1.5], lamp: [7, 4], ride(m, dt, t) { b.position.y = Math.sin(t * 26) * 0.006; step(p, dt, t, 0, (q2) => { q2.lean = 0.05; q2.o.userData.feet = [[0.44, 0.5], [0.44, 0.5]]; setHand(q2, 0, 0.3, 1.02, -0.36); setHand(q2, 1, 0.3, 1.02, 0.36); }, m.x, m.z); } }] }); }
    // 牵牛的
    const oxB = oxG(true), oxY = oxG(false), oxC = oxG(false, true);
    const lead = (id, g, s, calf) => { const b = beast("ox", g, s), m = [man(id, 0.98, 0, 0.1, (p) => setHand(p, 1, -0.16, 0.86, 0.24)), { o: b.o, b, ds: -2.5, dl: -0.05, sh: [2.2, 0.9] }]; if (calf) { const c = beast("ox", oxC, 0.62); m.push({ o: c.o, b: c, ds: -4.7, dl: 0.35, sh: [1.4, 0.6] }); } return m; };
    const rope = () => { const r = mesh(new ce(0.009, 0.009, 1, 4).translate(0, 0.5, 0), P(0xb09a6a)); G.add(r); r.visible = false; return r; };
    grp("ox", { v: 0.68, r: 0.5, side: 0.5, doors: false, minW: 2.3, mem: lead("grandpa2", oxB, 1), rope: rope() }); if (!LOW) grp("ox", { v: 0.66, r: 0.5, side: 0.5, doors: false, minW: 2.3, mem: lead("farmer2", oxY, 0.94, true), rope: rope() });
    // 狗
    [[0xc49a5c, 0xf0e2c4], [0x4a4440, 0xd8c8ae], [0xe8e2d4, 0xf6f2ea], [0x8a6038, 0xe0ceb0]].slice(0, many(4, 2)).forEach(([a, b], i) => { const d = beast("dog", dogG(a, b), 0.86 + i * 0.05); grp("dog", { v: 1.25, r: 0.28, side: 0.8 - i * 0.3, mem: [{ o: d.o, b: d, ds: 0, dl: 0, sh: [0.75, 0.32] }], sniff: 1 }); });
    // 晚上打着手电走路的
    grp("night", { v: 0.95, r: 0.32, mem: [Object.assign(man("rider", 1, 0, 0, (p) => setHand(p, 1, 0.24, 1.0, 0.2)), { lamp: [5, 2.6] })] }); if (!LOW) grp("night", { v: 0.9, r: 0.5, mem: [Object.assign(man("wife2", 0.95, 0, -0.3, (p) => setHand(p, 1, 0.24, 1.0, 0.2)), { lamp: [4.6, 2.4] }), man("kidA", 0.72, -0.1, 0.35)], talk: 1 });

    /* ---------- 安排路线 ---------- */
    const focus = [HOME[0], HOME[1]]; let wide = 1;
    const okW = (g) => (i) => (!g.hard || NC[i]) && NW[i] >= g.minW && (g.doors || !NS[i]);
    function plan(g) {
      const ok = okW(g), Rm = 70 + 60 * wide; let pts = null;
      for (let k = 0; k < 7 && !pts; k++) {
        if (g.doors) {
          const near = DOORS.filter((d) => !(window.__era > 0.5 && d.nw) && hyp(d.x - focus[0], d.z - focus[1]) < Rm + k * 25); if (near.length < 4) continue;
          const a = pick(near); spread(a.node, ok); const c = near.filter((d) => d !== a && DQ[d.node] > 35 && DQ[d.node] < 260); if (!c.length) continue; const b = pick(c), p = back(b.node).map((i) => [NX[i], NZ[i], NW[i]]);
          const st = (d) => [[d.x - d.s * 0.35, d.z - d.c * 0.35, 1.2], [d.a[0], d.a[1], 1.2], [d.via[0], d.via[1], 1.6]]; pts = [...st(a), ...p, ...st(b).reverse()];
        } else { // 从村外（或村那头）来，经过眼前，再往别处去
          const n0 = nearNode(focus[0] + rr(-30, 30) * (k + 1) * 0.6, focus[1] + rr(-30, 30) * (k + 1) * 0.6, ok); if (n0 < 0) break; spread(n0, ok); const far = []; for (let i = 0; i < NX.length; i++) if (DQ[i] > 110 && DQ[i] < 330 && (ADJ[i].length < 2 || i % 9 === 0)) far.push(i); if (far.length < 2) { for (let i = 0; i < NX.length; i++) if (DQ[i] > 55 && DQ[i] < 1e8) far.push(i); } if (far.length < 2) continue;
          const A = back(pick(far)), sA = new Set(A); let B9 = null; for (let j = 0; j < 14 && !B9; j++) { const c = back(pick(far)); if (c.filter((i) => sA.has(i)).length <= 2) B9 = c; } if (!B9) B9 = [n0]; pts = [...A.reverse(), ...B9.slice(1)].map((i) => [NX[i], NZ[i], NW[i]]);
        }
        const rt = pts && mkRoute(pts, g.r); if (!rt || rt.len < 25) pts = null; else { g.route = rt; g.s = -0.5; g.lat = g.latT = Math.min(g.side, rt.lim[3]); g.stop = 0; g.nextStop = rr(10, 45); g.on = true; g.tail = Math.max(0, ...g.mem.map((m) => -m.ds)); g.nose = (NOSE[g.kind] || 0.25) + Math.max(0, ...g.mem.map((m) => m.ds)); g.jam = 0; return true; }
      }
      g.on = false; return false;
    }
    const drop = (g) => { g.on = false; g.vis = false; g.mem.forEach((m) => ((m.p ? m.p.o : m.o).visible = false)); if (g.rope) g.rope.visible = false; };
    let sig = "", seeded = false;
    const active = (g) => { const n = GROUPS.filter((q2) => q2.kind === g.kind).length; return (WANT[g.kind](X.hour) || 0) * n > g.rank + 0.25; };
    function seed(all) { // 时间、天气、季节变了：该回家的回家，该出门的已经走在半路上
      for (const g of GROUPS) { const a = active(g); if (!a) { if (g.on) drop(g); g.wait = rr(0, 4); continue; } if (!g.on || all) { if (plan(g)) { const L = g.route.len; for (let k = 0; k < 6; k++) { g.s = L * (g.doors ? rr(0.12, 0.8) : rr(0.25, 0.7)); at(g.route, g.s); if (!GROUPS.some((o) => o !== g && o.on && o.vis && hyp(o.x - AT.x, o.z - AT.z) < 6)) break; } g.x = AT.x; g.z = AT.z; g.vis = true; } } }
    }

    /* ---------- 每帧：走、让路、超车 ---------- */
    const LEN = { cart: 1.15, bike: 0.95, moto: 1.05, tractor: 2.2, kids: 0.3 }, NOSE = { cart: 0.5, bike: 0.95, moto: 1.05, tractor: 1.9, ox: 0.25, dog: 0.45, kids: 0.3 };
    const V9 = new w(), V8 = new w(); const DN9 = new w(0, 1, 0);
    const trail = (rt, s, ds, lat) => { if (ds > -0.6) return lat; const u = clamp(s, 0, rt.len - 0.001), i = Math.floor(u), a = rt.tr[i], b = rt.tr[i + 1]; return a !== a || b !== b ? lat : a + (b - a) * (u - i); };
    let dryLive = false;
    function moveGroup(g, dt, t, hid) {
      const rt = g.route, look = 1.4 + g.vel * 1.6; at(rt, g.s, g.lat); const px = AT.x, pz = AT.z, fx = AT.dx, fz = AT.dz, lim = AT.lim, rx = -fz, rz = fx; let lo = -lim, hi9 = lim; if (dryLive && Math.abs(pz + 7.7) < 4) for (const d of DRY) { const u = Math.abs(d.x - px); if (u > d.hl + 5.5) continue; const l = g.lat + (d.x - px) * rx * 0 + (d.z - pz) * rz; if (Math.abs(rz) < 0.7) continue; if (l > 0) hi9 = Math.min(hi9, l - d.hw - g.r * 0.9 - 0.12); else lo = Math.max(lo, l + d.hw + g.r * 0.9 + 0.12); } if (lo > hi9) lo = hi9 = (lo + hi9) / 2;
      let v = g.v * (wet() ? 1.12 : 1) * (1 - clamp((HILL(px + fx * 3, pz + fz * 3) - HILL(px, pz)) * 2.4, -0.25, 0.4)), want = Math.min(g.side, Math.max(0, AT.w / 2 - g.r * 0.6));
      // 前面有人有车：同向慢的从左边超，对面来的各走各的右边；让不开就等一等
      let stuck = false, near = false; const me = GROUPS.indexOf(g);
      for (let oi2 = 0; oi2 < GROUPS.length; oi2++) { const o = GROUPS[oi2]; if (o === g || !o.vis || !o.on || Math.abs(o.x - px) + Math.abs(o.z - pz) > 30) continue; if (o.vel > 0.05 && hyp(o.x - px, o.z - pz) < 5.5) near = true; const same = (o.fx || 0) * fx + (o.fz || 0) * fz;
        for (const e of o.mem) { if (e.off) continue; const ex = e.x - px, ez = e.z - pz, f = ex * fx + ez * fz, l = ex * rx + ez * rz, gap = g.r + o.r + 0.16, hl = (e.b && o.kind === "ox" ? 1.25 : e.wh || e.ride ? LEN[o.kind] || 0.4 : 0.25) * Math.max(0.35, Math.abs(same)) + g.nose, rf = f - hl; if (f < (Math.abs(same) > 0.4 ? -hl - 0.25 : 0) || rf > look + 1.5 || Math.abs(l) > gap + 0.4) continue;
          const tight = f > 0 && Math.abs(l) < gap - 0.12;
          if (same > 0.4) { if (o.vel < g.v - 0.12) { const lt = g.lat + l - gap - 0.12, rt3 = g.lat + l + gap + 0.12; if (lt > lo) want = Math.min(want, lt); else if (rt3 < hi9) want = Math.max(want, rt3); else v = Math.min(v, rf > 1.2 ? Math.max(o.vel, g.v * 0.5) : o.vel * 0.95); if (tight && rf < 0.8) { v = Math.min(v, rf < 0.35 ? o.vel * 0.6 : o.vel + 0.25); stuck = o.vel < 0.05; } } else if (tight && rf < 0.6) v = Math.min(v, o.vel * 0.6); /* 差不多快、又挨在一起：后面的慢一点 */ }
          else { const L9 = g.lat + l - gap - 0.12, R9 = g.lat + l + gap + 0.12; if (hi9 < lim - 0.05) want = hi9; /* 粮食在我右手边：贴着粮食走，让对面的往外靠 */ else if (lo > -lim + 0.05) want = Math.max(want, Math.min(R9, hi9)); else if (l < 0 ? R9 <= hi9 || L9 < lo : L9 < lo) want = Math.max(want, Math.min(R9, hi9)); else want = Math.min(want, Math.max(L9, lo)); if (tight && rf < 1.4 + g.vel * 0.5) { const mine = me < oi2; if (rf < -0.2) v *= 0.75; /* 已经错上身了：别停，走过去 */ else if (rf < 0.45 || (!mine && rf < 1.4)) { v = 0; stuck = true; } else v *= 0.45; } } } }
      if (stuck && g.stop <= 0) { g.jam = (g.jam || 0) + dt; if (g.jam > 3.2 + (me % 4) * 0.7) { v = Math.max(v, g.v * 0.5); if (g.jam > 9) g.jam = 0; } } else g.jam = Math.max(0, (g.jam || 0) - dt * 2);
      // 站着、坐着的人和你自己：绕开
      if (X.walk && !hid) { const ex = Le.position.x - px, ez = Le.position.z - pz, f = ex * fx + ez * fz, l = ex * rx + ez * rz; if (f > -0.3 && f < look + 2 && Math.abs(l) < g.r + 0.75) { const a = g.lat + l + g.r + 0.85, b = g.lat + l - g.r - 0.85; want = l < 0 || b < lo ? Math.min(a, hi9) : b; if (f < 1.3 && Math.abs(l) < g.r + 0.45) v = 0; } }
      // 走走停停
      if (near && g.stop > 0) g.stop = 0; // 有人有车过来就别在路当中站着
      if (g.stop > 0) { g.stop -= dt; v = 0; } else if ((g.slow || g.sniff || g.run) && g.s > 4 && g.s < rt.len - 6) { g.nextStop -= dt; if (g.nextStop < 0 && !near) { g.stop = g.sniff ? rr(1.5, 5) : g.run ? rr(1.5, 3.5) : rr(2.5, 6); g.nextStop = g.run ? rr(6, 16) : rr(9, 34); } }
      g.vel += (v - g.vel) * Math.min(1, dt * (g.v > 2.5 ? 1.6 : 3.2)); if (g.vel < 0.02) g.vel = 0; g.latT = clamp(want, lo, hi9); const dl = clamp(g.latT - g.lat, -0.75 * dt * Math.max(0.35, g.vel), 0.75 * dt * Math.max(0.35, g.vel)); g.lat += dl; { const i0 = Math.max(0, Math.floor(g.s)); g.s += g.vel * dt; for (let i = i0; i <= Math.min(rt.n - 1, Math.floor(g.s) + 1); i++) rt.tr[i] = g.lat; } // 记下走过的线，后面的人照着走
      
      g.fx = fx; g.fz = fz; g.vx = fx * g.vel; g.vz = fz * g.vel; g.vis = false; let first = true;
      g.mem.forEach((m, k) => {
        const s = g.s + m.ds, ob = m.p ? m.p.o : m.o, inn = s > 0 && s < rt.len; ob.visible = inn && !hid; m.off = !inn; if (!inn) return;
        const a = at(rt, s, trail(rt, s, m.ds, g.lat) + m.dl + (g.run && m.p ? Math.sin(t * 0.9 + k * 2.1) * 0.22 : 0)), nx = a.x, nz = a.z; let ang; if (m.o && !m.b && m.ds) { const h = g.mem[0]; ang = m.ds < 0 ? Math.atan2(-(h.z - nz), h.x - nx) : Math.atan2(-(nz - h.z), nx - h.x); } else ang = Math.atan2(-a.dz, a.dx) - (g.vel > 0.1 ? Math.atan2(dl, Math.max(0.02, g.vel * dt)) * 0.8 : 0);
        let d = ang - m.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); if (!m.live) { m.ry = ang; m.live = 1; d = 0; m.x = nx; m.z = nz; } m.ry += d * Math.min(1, dt * (m.o && !m.b ? 9 : 6)); const mv = Math.min(0.6, hyp(nx - m.x, nz - m.z)); m.x = nx; m.z = nz; ob.position.set(nx, (m.y || 0) + (m.wh ? 0.062 : 0.04), nz); ob.rotation.y = m.ry; if (first) { g.x = nx; g.z = nz; g.vis = !hid; first = false; } if (hid) return;
        if (m.wh) for (const [wm, r] of m.wh) wm.rotation.z -= mv / r;
        if (m.ride) m.ride(m, dt, t, mv); else if (m.b) moveBeast(m.b, dt, t, mv, g.sniff && g.stop > 0 ? "sniff" : null); else if (m.p) step(m.p, dt, t, mv, (p, t2, d2) => { p.lean = 0; m.act && m.act(p, t2, d2); if (g.hold) { const z = k ? -0.4 : 0.36, y = k ? 1.3 : 0.88; setHand(p, k ? 0 : 1, 0.08, y, z); } if (umbOn && !m.act && !(g.hold && k)) setHand(p, 0, 0.2, 1.18, -0.1); }, nx, nz);
        if (m.p && umbOn && !m.act && !(g.hold && k)) { const c = Math.cos(m.ry), s2 = Math.sin(m.ry), ps = m.p.s; umbrella(nx + c * 0.17 * ps - s2 * 0.1 * ps, 1.86 * ps + 0.04, nz - s2 * 0.17 * ps - c * 0.1 * ps, m.ry); }
        const sh = m.sh || [0.66 * m.p.s, 0.52 * m.p.s]; shadow(nx, nz, m.ry, sh[0], sh[1]); if (m.lamp && X.night > 0.45) beam(nx, nz, m.ry, m.lamp[0], m.lamp[1]);
        if (g.talk && m.p && t > (m.tk || 0)) { TALK[m.p.id] = t + rr(1, 2.4); m.tk = t + rr(3, 9); }
      });
      if (g.rope) { const a = g.mem[0], b = g.mem[1]; g.rope.visible = !a.off && !b.off && !hid; if (g.rope.visible) { const c = Math.cos(b.ry), s2 = Math.sin(b.ry), sc = b.b.s, ca = Math.cos(a.ry), sa = Math.sin(a.ry); V8.set(b.x + c * 1.5 * sc, 1.02 * sc, b.z - s2 * 1.5 * sc); V9.set(a.x - ca * 0.16 + sa * 0.24, 0.85, a.z + sa * 0.16 + ca * 0.24).sub(V8); g.rope.position.copy(V8); g.rope.scale.y = V9.length(); g.rope.quaternion.setFromUnitVectors(DN9, V9.normalize()); } }
      if (g.s - g.tail > rt.len + 0.5) { drop(g); g.wait = rr(1, 9); g.mem.forEach((m) => (m.live = 0)); }
    }

    /* ---------- 门口坐着的、路边聊天的、场子里玩的 ---------- */
    const SPOTS = [], used = DJ9.map((k) => [k[0], k[1]]);
    const spot = (o) => { SPOTS.push(o); o.mem.forEach((m) => { G.add(m.p ? m.p.o : m.b ? m.b.o : m.o); }); return o; };
    const stoolG = Mk().box(-0.16, 0.16, 0.3, 0.34, -0.12, 0.12, 0x8a6a44).box(-0.13, -0.09, 0, 0.3, -0.1, -0.06, 0x6f5436).box(0.09, 0.13, 0, 0.3, -0.1, -0.06, 0x6f5436).box(-0.13, -0.09, 0, 0.3, 0.06, 0.1, 0x6f5436).box(0.09, 0.13, 0, 0.3, 0.06, 0.1, 0x6f5436).geo();
    { // 门口晒太阳、剥玉米的老人
      const ids = [["grandpa2", "grandma"], ["grandma2"], ["grandma"], ["grandpa2"], ["wife2", "grandma"], ["grandpa2"]].slice(0, many(6, 3)); let n = 0;
      for (const d of DOORS) { if (n >= ids.length) break; if (d.d < 24 || DJ9.some((k) => hyp(k[0] - d.x, k[1] - d.z) < 46) || used.some((u) => hyp(u[0] - d.x, u[1] - d.z) < 24)) continue; const sd = [1, -1].find((s) => { const x = d.x + d.c * s * 1.9 + d.s * 0.85, z = d.z - d.s * s * 1.9 + d.c * 0.85; return room(x, z, 0.8) > 0.6 && room(x + d.s * 0.6, z + d.c * 0.6, 0.8) > 0.6 && roadDist(x, z) > 1; }); if (!sd) continue; used.push([d.x, d.z]);
        const f0 = Math.atan2(-d.c, d.s), mem = []; ids[n].forEach((id, k) => { const u = 1.9 + k * 0.85, x = d.x + d.c * sd * u + d.s * 0.85, z = d.z - d.s * sd * u + d.c * 0.85; if (k && room(x, z, 0.6) < 0.5) return; const p = person({ grandpa2: "sitpa", grandma2: "sitma" }[id] || id, 0.96), st = mesh(stoolG); mem.push({ p, x, z, ry: f0 + (k ? 0.35 : -0.25) * sd, sit: 0.36 }, { o: st, x, z, ry: f0 }); });
        spot({ kind: "sit", mem, on: (h) => !wet() && X.season !== "snow" && (X.season === "summer" ? Math.max(span(h, 6.4, 10.2), span(h, 16.8, 21.2)) : cold() ? span(h, 9.4, 15.8) : Math.max(span(h, 7.8, 11.8), span(h, 13.6, 18.4))) > 0.4 + (n % 3) * 0.12, talk: mem.length > 2 }); n++; } }
    // 场子里追着玩的孩子：找一块没有遮挡的空地
    const open = (r, d0, d1, ok) => { let best = null, bs = -1; for (let i = 0; i < 900; i++) { const a = R() * TAU, d = rr(d0, d1), x = HOME[0] + Math.cos(a) * d, z = HOME[1] + Math.sin(a) * d; if (used.some((u) => hyp(u[0] - x, u[1] - z) < 14)) continue; if ((VIL.XQ && (XQD(x, z) < r + 6.4 || [0, 1, 2, 3, 4, 5, 6, 7].some((k) => XQH(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r) > 0))) || room(x, z, r + 0.6) < r + 0.4 || inPond(x, z) || roadDist(x, z) < r + 0.7 || (ok && !ok(x, z))) continue; let bad = false; for (let k = 0; k < 10 && !bad; k++) { const u = x + Math.cos(k * 0.63) * r, v = z + Math.sin(k * 0.63) * r; bad = room(u, v, 0.6) < 0.5 || inCrop(u, v) || inPond(u, v); } if (bad || inCrop(x, z)) continue; const sc = 200 - d + R() * 20; if (sc > bs) { bs = sc; best = [x, z]; } } if (best) used.push(best); return best; };
    for (let i = 0; i < many(2, 1); i++) { const c = open(3.2, 30, 110); if (!c) continue; const ids = i ? ["kidB2", "kidD", "kidE"] : ["kidC", "kidA2", "kidD", "kidE"].slice(0, many(4, 3)); spot({ kind: "play", c, r: 2.7, mem: ids.map((id, k) => ({ p: person(id, 0.66 + 0.04 * k), a: (k / ids.length) * TAU, x: c[0], z: c[1], ry: 0, sp: 1 })), on: (h) => !wet() && (X.season === "snow" ? span(h, 9, 17) : WANT.kids(h)) > 0.4 }); }
    // 路口站着聊天的
    { let n = 0; for (let k = 0; k < 400 && n < many(3, 1); k++) { const i = (R() * NX.length) | 0; if (hyp(NX[i] - HOME[0], NZ[i] - HOME[1]) > 130) continue; const a = R() * TAU, x = NX[i] + Math.cos(a) * (NW[i] / 2 + 1.2), z = NZ[i] + Math.sin(a) * (NW[i] / 2 + 1.2); if (roadDist(x, z) < 0.75 || DJ9.some((k) => hyp(k[0] - x, k[1] - z) < 46) || room(x, z, 1.5) < 1.3 || inCrop(x, z) || used.some((u) => hyp(u[0] - x, u[1] - z) < 26)) continue; used.push([x, z]); const ids = [["grandpa", "farmer3"], ["wife2", "wife3", "grandma"], ["puller", "rider"]][n], mem = ids.map((id, j) => { const b = a + (j / ids.length) * TAU, X1 = x + Math.cos(b) * 0.55, Z1 = z + Math.sin(b) * 0.55; return { p: person(id, 0.97), x: X1, z: Z1, ry: Math.atan2(-(z - Z1), x - X1) }; }); const n1 = n; spot({ kind: "chat", mem, talk: 1, on: (h) => !wet() && Math.max(span(h, 7.4, 11.2), span(h, 15, 19.4)) * noon(h) > 0.35 + n1 * 0.15 }); n++; } }

    /* ---------- 塘边：洗衣服的石板、水草；草地上吃草的牛 ---------- */
    const KP = VIL.K.flatMap((k) => k.slice(1)); let washP = null;
    { // 找一处离路近的塘边（不是长满浮萍的那个），铺几级石板
      let best = null, bs = 1e9; for (const b of BANKS) { if (VIL.W[b[5]][0] === "a" || VIL.W[b[5]][0] === "c") continue; const d = Math.min(roadDist(b[0], b[1]), ...KP.map((p) => hyp(p[0] - b[0], p[1] - b[1]))), s = d * 3 + hyp(b[0] - HOME[0], b[1] - HOME[1]) * 0.25; if (d > 0.9 && s < bs) { bs = s; best = b; } }
      if (best) { const [x, z, nx, nz, m, wi] = best, L = PLV[wi], T = HILL(x, z), k = Mk(), ry = Math.atan2(-nz, nx); [[0.8, T + 0.15], [0.3, T + 0.02], [-0.2, T - 0.2], [-0.7, T - 0.42]].forEach(([d, y], i) => k.box(-d - 0.27, -d + 0.27, y - 0.3, y, -0.62 + (i % 2) * 0.05, 0.62, i % 2 ? 0x8d8a82 : 0x9a968c)); k.box(0.95, 1.95, L - 0.5, L + 0.13, -0.8, 0.8, 0x8f8b82); const o = mesh(k.geo()); o.position.set(x, -T, z); o.rotation.y = ry; G.add(o); o.receiveShadow = true; washP = [x + nx * 1.35, z + nz * 1.35, ry, L + 0.13 - HILL(x + nx * 1.35, z + nz * 1.35)];
        const cl = Mk().ball(0.52, 0.06, 0.05, 0.17, 0.05, 0.13, 0xb0465a, 7).ball(0.4, 0.09, -0.42, 0.16, 0.09, 0.16, 0x8c9aa8, 7).geo(), co = mesh(cl);
        spot({ kind: "wash", mem: [{ p: person("wife3", 0.96), x: washP[0], z: washP[1], ry, sit: 0.2, y: washP[3], wash: 1 }, { o: co, x: washP[0], z: washP[1], ry, y: washP[3] }], on: (h) => !wet() && X.season !== "snow" && Math.max(span(h, 6.8, 10.4), span(h, 15.6, 17.8)) > 0.5 }); } }
    { // 吃草的牛
      const meadow = (x, z) => !VIL.X.some((f) => inPoly(x, z, f.slice(2))) && !VIL.F.some((f) => inPoly(x, z, f.slice(1))) && !inPoly(x, z, VIL.BK) && PONDS.some((p) => p.some((a) => hyp(a[0] - x, a[1] - z) < 26)); [[oxB, 1], [oxY, 0.95], [oxC, 0.62], [oxB, 0.96]].slice(0, many(4, 2)).forEach(([g, s], i) => { const c = open(2.4, 60, 260, meadow); if (!c) return; const b = beast("ox", g, s), peg = mesh(Mk().tube([0, 0, 0], [0, 0.35, 0], 0.025, 0x6a4a2c).geo()); spot({ kind: "graze", mem: [{ b, x: c[0], z: c[1], ry: R() * 6, c, tx: c[0], tz: c[1], w: rr(3, 12) }, { o: peg, x: c[0] + 1.9, z: c[1] + 0.6, ry: 0 }], on: (h) => !heavy() && X.season !== "snow" && span(h, 6.5, 18.6) > 0.5 && !(X.season === "summer" && i === 0 && span(h, 11.5, 16) > 0.5) }); });
      // 夏天中午，水牛泡在塘里
      let bp = null, bd = 1e9; BANKS.forEach((k) => { const d = hyp(k[0] - HOME[0], k[1] - HOME[1]); if (VIL.W[k[5]][0] !== "a" && VIL.W[k[5]][0] !== "c" && d < bd && (!washP || hyp(k[0] - washP[0], k[1] - washP[1]) > 9)) { const x = k[0] + k[2] * 5, z = k[1] + k[3] * 5; if (inPoly(x, z, PONDS[k[5]]) && room(x, z, 2.6) > 2.4) { bd = d; bp = [x, z, k[5]]; } } }); if (bp) { const b = beast("ox", oxB, 1); spot({ kind: "bath", mem: [{ b, x: bp[0], z: bp[1], ry: rr(0, 6), y: PLV[bp[2]] - HILL(bp[0], bp[1]) - 0.88, bath: 1 }], on: (h) => X.season === "summer" && span(h, 11.4, 16.6) > 0.5 }); }
      // 狗趴在门口（夜里、大中午）
      const dg = dogG(0x7a5232, 0xe6d6ba); DOORS.filter((d) => d.d > 26 && !used.some((u) => hyp(u[0] - d.x, u[1] - d.z) < 6)).filter((_, i) => i % 4 === 1).slice(0, many(5, 2)).forEach((d, i) => { const x = d.x - d.c * 1.5 + d.s * 1.1, z = d.z + d.s * 1.5 + d.c * 1.1; if (room(x, z, 0.8) < 0.6) return; const b = beast("dog", dg, 0.95); spot({ kind: "lie", mem: [{ b, x, z, ry: R() * 6, lie: 1 }], on: (h) => !wet() && (h > 19.5 || h < 6 || span(h, 11.6, 15) > 0.5 || i % 3 === 0) }); }); }
    for (const o of SPOTS) { if (o.kind === "play") disc(o.c[0], o.c[1], o.r + 0.35); else if (o.kind === "rake") continue; else for (const m of o.mem) if (m.p || m.b) disc(m.x, m.z, o.kind === "graze" ? 2.6 : m.b ? 0.55 : 0.32); }
    /* ---------- 秋天：马路上晒粮食，占半边路，车从另半边过 ---------- */
    const DRY = []; if (!PL) { const rz = -7.7, other = VG.ALLR.slice(1), okx = (x) => !other.some((r) => r.slice(1).some((p) => hyp(p[0] - x, p[1] - rz) < 6.5)) && Math.abs(x - 4.5) > 5;
      for (const [x, L, sd, kind] of [[23, 13, -1, 1], [-24, 11, -1, 1], [40, 9, -1, 1], [84, 15, 1, 1], [102, 13, 1, 1], [120, 14, 1, 0], [-44, 12, -1, 1], [147, 14, -1, 1], [166, 12, -1, 1]] /* 左右换边至少隔开 12 米，不然路中间夹死 */.slice(0, many(9, 7))) { let ok = true; for (let u = -L / 2 - 1; u <= L / 2 + 1; u += 1) if (!okx(x + u) || room(x + u, rz + sd * 1.6, 1.4) < 1.0) ok = false; if (ok) DRY.push({ x, z: rz + sd * 1.74, hl: L / 2, hw: 0.84, sd, kind, on: false }); } }
    const dryOn = () => X.season === "autumn" && !wet() && X.weather !== "大风" && X.hour > 7.6 && X.hour < 17.8;
    const rakeG = Mk().tube([0.12, 1.16, 0.02], [1.32, 0.07, 0.02], 0.014, 0xa07a4c, 5).box(1.28, 1.33, 0.02, 0.17, -0.3, 0.34, 0x8a6840).geo(), broomG = Mk().tube([0.1, 1.2, 0.02], [0.92, 0.36, 0.02], 0.012, 0xb08a54, 5).add(new cn(0.16, 0.52, 8).translate(0, -0.26, 0).rotateZ(0.75).translate(0.9, 0.38, 0.02), 0xb89a58).geo();
    { const who = ["rkA", "rkB", "rkC", "rkD", "rkE"]; let n = 0; DRY.forEach((d, i) => { if (n >= many(5, 3) || (i % 2 && i !== 1)) return; const p = person(who[n % who.length], 0.97), sw = n % 3 === 2; p.o.add(mesh(sw ? broomG : rakeG)); spot({ kind: "rake", d, sw, mem: [{ p, x: d.x - d.hl * 0.6, z: d.z, ry: 0, dir: 1, v: (R() - 0.5) * 1.1, w: 0 }], on: (h) => dryOn() && (span(h, 8, 11.6) > 0.4 || span(h, 13.6, 17.4) > 0.4) }); n++; }); }
    let umbOn = false;
    function tickSpot(o, dt, t, hid) {
      const on = o.vis = o.want && !hid; for (const m of o.mem) { const ob = m.p ? m.p.o : m.b ? m.b.o : m.o; ob.visible = on; }
      if (!on) return;
      for (const m of o.mem) {
        const ob = m.p ? m.p.o : m.b ? m.b.o : m.o; let mv = 0;
        if (o.kind === "play") { // 绕着圈追
          m.sp += ((Math.sin(t * 0.7 + m.a) > -0.72 ? 1 : 0) - m.sp) * Math.min(1, dt * 3); const all = o.sp === undefined ? 1 : o.sp; o.sp = Math.sin(t * 0.31 + o.c[0]) > -0.75 ? Math.min(1, all + dt) : Math.max(0, all - dt * 2); o.ang = (o.ang || 0) + (dt * o.sp * 1.9) / o.r / o.mem.length; const a = o.ang * 1 + m.a, rad = o.r * (0.82 + 0.18 * Math.sin(a * 3 + o.c[1])), nx = o.c[0] + Math.cos(a) * rad, nz = o.c[1] + Math.sin(a) * rad; mv = Math.min(0.3, hyp(nx - m.x, nz - m.z)); if (mv > 0.002) { const an = Math.atan2(-(nz - m.z), nx - m.x); let d = an - m.ry; d = Math.atan2(Math.sin(d), Math.cos(d)); m.ry += d * Math.min(1, dt * 8); } m.x = nx; m.z = nz; if (t > (m.tk || 0)) { TALK[m.p.id] = t + rr(0.6, 1.4); m.tk = t + rr(2, 6); }
        } else if (o.kind === "rake") { // 顺着粮食来回翻，到头歇一口气，换一行往回走
          const d = o.d; if (m.w > 0) m.w -= dt; else { const e = d.hl - 0.9, sp = o.sw ? 0.28 : 0.42; m.x += m.dir * sp * dt; mv = sp * dt; if ((m.x - d.x) * m.dir > e - 0.6) { m.dir *= -1; m.v = clamp(m.v + rr(0.3, 0.7) * (R() < 0.5 ? -1 : 1), -0.55, 0.55); m.w = rr(1.5, 4); } } m.z += clamp(d.z + m.v - m.z, -0.3 * dt, 0.3 * dt); const an = m.dir > 0 ? 0 : Math.PI; let e2 = an - m.ry; e2 = Math.atan2(Math.sin(e2), Math.cos(e2)); m.ry += clamp(e2, -2.2 * dt, 2.2 * dt);
        } else if (o.kind === "graze" && m.b) { m.w -= dt; if (m.w < 0) { const a = R() * TAU, r = rr(0.4, 1.8); m.tx = m.c[0] + Math.cos(a) * r; m.tz = m.c[1] + Math.sin(a) * r; m.w = rr(9, 26); } const dx = m.tx - m.x, dz = m.tz - m.z, d = hyp(dx, dz); if (d > 0.08) { let e = Math.atan2(-dz, dx) - m.ry; e = Math.atan2(Math.sin(e), Math.cos(e)); m.ry += clamp(e, -0.5 * dt, 0.5 * dt); if (Math.abs(e) < 0.6) { mv = Math.min(d, 0.3 * dt); m.x += (dx / d) * mv; m.z += (dz / d) * mv; } } }
        if (m.move) mv = m.move(m, dt, t) || 0;
        ob.position.set(m.x, m.y || 0.025, m.z); ob.rotation.y = m.ry;
        if (m.b) moveBeast(m.b, dt, t, mv, m.lie ? "lie" : m.bath ? null : mv > 0.0005 ? null : "graze");
        else if (m.p) { if (o.talk && t > (m.tk || 0)) { if (!o.mem.some((q2) => q2.p && TALK[q2.p.id] > t)) TALK[m.p.id] = t + rr(1.2, 3); m.tk = t + rr(2, 7); }
          step(m.p, dt, t, mv, (p) => { p.lean = 0; if (m.pose) m.pose(p, t, m, dt); else if (m.sit) { sitAt(p, m.sit); p.o.position.y += m.y || 0; p.lean = m.wash ? 0.55 : 0.08; p.o.userData.upper.rotation.z = -p.lean; if (m.wash) { const s = Math.sin(t * 5.2) * 0.09; grip(p, 0, 0.5 + s, 0.62, 0.1); grip(p, 1, 0.55 + s, 0.62, 0.08); } else { grip(p, 0, 0.3, 0.98, 0.12); grip(p, 1, 0.3, 0.98, 0.12); } } else if (o.kind === "rake") { p.lean = 0.16; p.o.userData.upper.rotation.z = -0.16; const s = m.w > 0 ? 0 : Math.sin(t * (o.sw ? 3.4 : 2.1)) * 0.05; setHand(p, 0, 0.27 + s, 1.0, 0.03); setHand(p, 1, 0.5 + s, 0.82, 0.05); } else if (o.kind === "chat" && TALK[p.id] > t) setHand(p, 1, 0.26, 1.08 + Math.sin(t * 3 + p.seed) * 0.07, 0.2); }, m.x, m.z); if (m.sit) m.p.o.position.y = m.sit - 0.84 * m.p.s + (m.y || 0); }
        if (!m.bath && !m.y) { const s = m.b ? (m.b.kind === "ox" ? [2.1 * m.b.s, 0.95] : [0.8, 0.4]) : m.p ? [0.72, 0.6] : null; s && shadow(m.x, m.z, m.ry, s[0], s[1]); }
      }
    }

    /* ---------- 鸡、鸭 ---------- */
    const birdG = (duck, cock) => { const g = Builder(), c = hex(0xffffff), Z = [[0, 1]], red = hex(duck ? 0xe08a2a : 0xd0241c), leg = hex(duck ? 0xe08a2a : 0xd8a24a), dk = hex(cock ? 0x1d3a30 : 0x9a9a9a);
      if (duck) { g.ball([0, 0.2, 0], [0.225, 0.12, 0.118], c, Z, { w: 10, h: 7, f: (p, d) => { if (d[0] < -0.3) p[1] += (d[0] + 0.3) ** 2 * 0.13; return p; } }); g.loft([[0.22, 0.13, 0.07], [0.36, 0.185, 0.04], [0.47, 0.195, 0.045], [0.515, 0.19, 0.025]].map(([y, x, r]) => ({ y, x, rf: r, rz: r * 0.9, c, b: Z })), 7); g.ball([0.265, 0.455, 0], [0.055, 0.0135, 0.026], red, Z, { w: 6, h: 4 }); }
      else { g.ball([0, 0.25, 0], [0.165, 0.115, 0.1], c, Z, { w: 10, h: 7, f: (p, d) => { p[1] += d[0] * d[0] * 0.047; return p; } }); g.loft([[0.27, 0.1, 0.06], [0.37, 0.137, 0.042], [0.45, 0.152, 0.04], [0.48, 0.15, 0.024]].map(([y, x, r], i) => ({ y, x, rf: r, rz: r * 0.9, c: cock && i ? hex(0xe0a048) : c, b: Z })), 7); g.ball([0.202, 0.436, 0], [0.026, 0.011, 0.011], leg, Z, { w: 5, h: 3 }); g.ball([0.15, 0.49, 0], [0.04, cock ? 0.035 : 0.018, 0.008], red, Z, { w: 6, h: 4 }); for (const s of cock ? [-1, 0, 1] : [0]) g.ball([-0.18 - (cock ? 0.035 : 0), 0.34 + (cock ? 0.05 : 0), s * 0.02], [cock ? 0.05 : 0.035, cock ? 0.13 : 0.085, 0.022], cock ? dk : c, Z, { w: 6, h: 4, rot: new ti(s * 0.15, 0, cock ? 0.85 : 0.6) }); }
      for (const s of [-1, 1]) { g.ball([-0.02, duck ? 0.225 : 0.265, s * (duck ? 0.1 : 0.088)], [duck ? 0.15 : 0.115, 0.066, 0.025], c.map((v) => v * 0.84), Z, { w: 7, h: 5 }); g.loft([[0, 0.013], [0.15, 0.012]].map(([y, r]) => ({ y, x: 0.01, z: s * 0.045, rf: r, rz: r, c: leg, b: Z })), 4); } return g.geo(false); };
    const HEN = [], DUCK = [], hc = [0xf1ead2, 0xa8683c, 0x35302c, 0xb8794a, 0xc79a5a, 0x8a5a38];
    { const ds = DOORS.filter((d) => d.d > 20 && !used.some((u) => hyp(u[0] - d.x, u[1] - d.z) < 4)); const nf = many(26, 11); for (let i = 0, k = 0; i < ds.length && k < nf; i += k < nf * 0.6 ? 2 : 5) { const d = ds[i], cx = d.x + d.s * 4 + d.c * rr(-3, 3), cz = d.z + d.c * 4 - d.s * rr(-3, 3); if (room(cx, cz, 1.4) < 1.1 || inPond(cx, cz) || roadDist(cx, cz) < 0.8) continue; k++; const n = many(5, 4); for (let j = 0; j < n; j++) HEN.push({ cx, cz, x: cx + rr(-0.8, 0.8), z: cz + rr(-0.8, 0.8), a: R() * 6, w: R() * 4, tx: cx, tz: cz, p: R() * 5, k: 0, cock: j === 0 && k % 2 === 0, c: pick(hc), hide: R() }); } }
    PONDS.forEach((p, i) => { let cx = 0, cz = 0; p.forEach((a) => { cx += a[0] / p.length; cz += a[1] / p.length; }); if (hyp(cx - HOME[0], cz - HOME[1]) > 330 || DUCK.length > many(34, 15)) return; const n = Math.min(many(7, 5), 2 + Math.round(Math.sqrt(p.length))), y = PLV[i] - 0.085; for (let k = 0, g = 0; k < n && g < 200; g++) { const x = cx + rr(-14, 14), z = cz + rr(-14, 14); if (!inPoly(x, z, p) || room(x, z, 2.4) < 2.2) continue; k++; DUCK.push({ pond: p, y, x, z, a: R() * 6, w: R() * 8, tx: x, tz: z, c: R() < 0.72 ? 0xf4f1e6 : 0x8a6a48, p: R() * 6 }); } });
    const birdMesh = (list, g) => { const m = new mi(g, cloth, Math.max(1, list.length)), c = new Be(); m.count = list.length; m.frustumCulled = false; m.castShadow = false; list.forEach((b, i) => { m.setColorAt(i, c.setHex(b.c)); b.i = i; b.m = m; }); G.add(m); return m; };
    const HM = [birdMesh(HEN.filter((h) => !h.cock), birdG(false, false)), birdMesh(HEN.filter((h) => h.cock).map((h) => ((h.c = 0xb0562a), h)), birdG(false, true)), birdMesh(DUCK, birdG(true, false))];
    function tickBirds(dt, t) {
      const h = X.hour, day = h > 5.6 && h < 18.8, hide = !day ? 1 : heavy() ? 0.85 : wet() ? 0.5 : X.season === "snow" ? 0.45 : 0; const cx = camP.x, cz = camP.z;
      for (const b of HEN) { const d = hyp(b.x - cx, b.z - cz), off = b.hide < hide; if (d > 130 && b.set && b.off === off) continue; b.off = off; b.set = 1; let mv = 0;
        if (!off) { const f = X.walk && d < 1.7; b.w -= dt; if (b.w < 0 || f) { if (f) { const a = Math.atan2(b.z - cz, b.x - cx) + rr(-0.5, 0.5); b.tx = b.x + Math.cos(a) * 1.6; b.tz = b.z + Math.sin(a) * 1.6; b.fast = 1; } else { const a = R() * TAU, r = rr(0.2, 2.6); b.tx = b.cx + Math.cos(a) * r; b.tz = b.cz + Math.sin(a) * r; b.fast = 0; } if (room(b.tx, b.tz, 0.5) < 0.35 || !free([b.x, b.z], [b.tx, b.tz], 0.2)) { b.tx = b.x; b.tz = b.z; } b.w = f ? 0.6 : rr(2, 9); } const dx = b.tx - b.x, dz = b.tz - b.z, l = hyp(dx, dz); if (l > 0.05) { const an = Math.atan2(-dz, dx); let e = an - b.a; e = Math.atan2(Math.sin(e), Math.cos(e)); b.a += e * Math.min(1, dt * 7); mv = Math.min(l, (b.fast ? 1.9 : 0.42) * dt); b.x += (dx / l) * mv; b.z += (dz / l) * mv; } b.p += dt * 2.4; b.k = mv > 0.0004 ? b.k * 0.8 : Math.max(0, Math.sin(b.p * 2.6)) * (Math.sin(b.p * 0.7) > -0.2 ? 1 : 0); }
        I0.position.set(b.x, off ? -50 : 0.028 + b.k * 0.03, b.z); I0.rotation.set(mv > 0.0004 ? Math.sin(t * 13 + b.p) * 0.07 : 0, b.a, -b.k * 0.9); I0.scale.setScalar(b.cock ? 1.1 : 0.95); I0.updateMatrix(); b.m.setMatrixAt(b.i, I0.matrix); b.m.instanceMatrix.needsUpdate = true; if (!off && d < 70) shadow(b.x, b.z, b.a, 0.4, 0.3); }
      for (const b of DUCK) { const off = !day || X.season === "snow", d = hyp(b.x - cx, b.z - cz); if (d > 240 && b.set && b.off === off) continue; b.off = off; b.set = 1; if (!off) { b.w -= dt; if (b.w < 0) { for (let k = 0; k < 6; k++) { const a = R() * TAU, r = rr(1, 9), x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r; if (inPoly(x, z, b.pond) && room(x, z, 2.2) > 1.9 && free([b.x, b.z], [x, z], 1.5)) { b.tx = x; b.tz = z; break; } } b.w = rr(5, 20); } const dx = b.tx - b.x, dz = b.tz - b.z, l = hyp(dx, dz); if (l > 0.1) { let e = Math.atan2(-dz, dx) - b.a; e = Math.atan2(Math.sin(e), Math.cos(e)); b.a += e * Math.min(1, dt * 1.6); const v = Math.min(l, 0.38 * dt); b.x += (dx / l) * v; b.z += (dz / l) * v; } } const dive = Math.sin(t * 0.6 + b.p * 7) > 0.93 ? 1 : 0; b.dv = (b.dv || 0) + (dive - (b.dv || 0)) * Math.min(1, dt * 4); I0.position.set(b.x, off ? -50 : b.y - HILL(b.x, b.z) + Math.sin(t * 1.7 + b.p) * 0.008, b.z); I0.rotation.set(0, b.a, -b.dv * 1.15); I0.scale.setScalar(1.05); I0.updateMatrix(); b.m.setMatrixAt(b.i, I0.matrix); b.m.instanceMatrix.needsUpdate = true; }
    }

    /* ---------- 水草、荷叶 ---------- */
    { const tx = Dt((c, s) => { const r = rnd(33); c.clearRect(0, 0, s, s); for (let i = 0; i < 20; i++) { const x = s * (0.2 + r() * 0.6), l = (r() - 0.5) * s * 0.5, h = s * (0.55 + r() * 0.42), v = (150 + r() * 105) | 0; c.strokeStyle = `rgb(${v},${v},${v})`; c.lineWidth = 2 + r() * 2.4; c.lineCap = "round"; c.beginPath(); c.moveTo(x, s); c.quadraticCurveTo(x + l * 0.2, s - h * 0.6, x + l, s - h); c.stroke(); if (r() < 0.22) { c.lineWidth = 7; c.strokeStyle = "#8a6a4a"; c.beginPath(); c.moveTo(x + l * 0.75, s - h * 0.86); c.lineTo(x + l, s - h); c.stroke(); } } }, 128); tx.wrapS = tx.wrapT = 1001;
      const a = new jt(1.1, 1.5).translate(0, 0.75, 0), g = $l([a, a.clone().rotateY(Math.PI / 2)]), nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0); const r = rnd(919), ls = []; let cl = 0; for (const b of BANKS) { if (VIL.W[b[5]][0] === "c") continue; if (r() < 0.16) cl = 1 + ((r() * 4) | 0); if (cl-- <= 0 || (LOW && r() < 0.5) || (washP && hyp(b[0] - washP[0], b[1] - washP[1]) < 4)) continue; for (let k = 0; k < 2; k++) { const d = 0.75 * b[4] + r() * 0.8, x = b[0] + b[2] * d - b[3] * (r() - 0.5) * 2, z = b[1] + b[3] * d + b[2] * (r() - 0.5) * 2; ls.push([x, PLV[b[5]] - 0.1 - HILL(x, z), z, r()]); } }
      const m = new Gt({ color: 0xffffff, map: tx, alphaTest: 0.36, side: 2, roughness: 1 }); E.swayLeaves(m); VG.flatLeaf(m); const im = new mi(g, m, ls.length); ls.forEach(([x, y, z, k], i) => { I0.position.set(x, y, z); I0.rotation.set(0, k * 9, 0); I0.scale.set(0.9 + k * 0.5, 0.65 + k * 0.6, 0.9 + k * 0.5); I0.updateMatrix(); im.setMatrixAt(i, I0.matrix); }); im.frustumCulled = false; G.add(im); onSeason.push((s) => { m.color.setHex({ spring: 0x9dbb62, summer: 0x6f9a48, autumn: 0xc0a35a, winter: 0xb59a68, snow: 0xd8d2c4 }[s]); });
      // 夏天的荷叶
      const wi = VIL.W.findIndex((q2, i) => q2[0] === "w" && i && hyp(q2[1][0] - HOME[0], q2[1][1] - HOME[1]) < 260), pd = wi >= 0 ? wi : 0, L = [], bk = BANKS.filter((b) => b[5] === pd); for (let i = 0; i < many(150, 60); i++) { const b = bk[Math.floor(Math.pow(r(), 1.4) * bk.length * 0.42)], d = 2.4 + r() * 5, x = b[0] + b[2] * d, z = b[1] + b[3] * d; if (inPoly(x, z, PONDS[pd]) && room(x, z, 1.5) > 1.1) L.push([x, z, r(), r()]); }
      const lf = Mk().add(new cn(0.42, 0.1, 9, 1, true).rotateX(Math.PI).translate(0, 0.03, 0), 0xffffff).tube([0, -0.5, 0], [0, -0.02, 0], 0.012, 0x7a9a50, 4).geo(), fl = Mk().ball(0, 0, 0, 0.09, 0.1, 0.09, 0xe89ab4, 7).ball(0, 0.05, 0, 0.04, 0.05, 0.04, 0xf0d070, 5).tube([0, -0.6, 0], [0, -0.05, 0], 0.01, 0x7a9a50, 4).geo(); const li = new mi(lf, VM, L.length), fi = new mi(fl, VM, L.length), c = new Be(); let nf = 0; L.forEach(([x, z, p, q2], i) => { const y = PLV[pd] - HILL(x, z); I0.position.set(x, y + 0.06 + p * 0.4, z); I0.rotation.set((q2 - 0.5) * 0.4, p * 6, (p - 0.5) * 0.4); I0.scale.setScalar(0.7 + q2 * 0.8); I0.updateMatrix(); li.setMatrixAt(i, I0.matrix); li.setColorAt(i, c.setHex(0x5a8a4a).multiplyScalar(0.8 + q2 * 0.5)); if (q2 > 0.8) { I0.position.y = y + 0.62 + p * 0.2; I0.rotation.set(0, 0, 0); I0.scale.setScalar(1); I0.updateMatrix(); fi.setMatrixAt(nf++, I0.matrix); } }); fi.count = nf; li.frustumCulled = fi.frustumCulled = false; G.add(li, fi); onSeason.push((s) => (li.visible = fi.visible = s === "summer")); }

    /* ---------- 晾的衣服、秋天院坝上晒的粮食 ---------- */
    const storyNow = () => X.show || ["bStory", "bStory2", "bStory3", "bStory4", "bStory5", "bStory6", "bStory7"].some((i) => { const b = document.getElementById(i); return b && /播放中/.test(b.textContent); });
    const dry = (() => {
      const cp = [], cc = [], ch = [], ci = [], k = Mk(), r = rnd(4411), gold = []; let n = 0;
      for (const y of VIL.Y) { if (y[5] === 2) continue; const [px, pz, L, W1, a] = y, c = Math.cos(a), s = Math.sin(a), wp = (u, v) => [px + c * u + s * v, pz - s * u + c * v]; if (hyp(px - HOME[0], pz - HOME[1]) > 210) continue;
        if (r() < 0.55 && L > 7) { const u = L * 0.22, v = W1 * 0.18, w9 = L * (0.42 + r() * 0.2), h9 = W1 * 0.5, cr = r() < 0.86; /* 晒玉米的多 */ const q4 = [[u - w9 / 2, v - h9 / 2], [u + w9 / 2, v - h9 / 2], [u + w9 / 2, v + h9 / 2], [u - w9 / 2, v + h9 / 2]].map(([i, j]) => wp(i, j)); if (q4.every(([x, z]) => room(x, z, 0.5) > 0.2 && roadDist(x, z) > 0.5)) gold.push([q4, cr]); }
        if (n < many(16, 7) && r() < 0.5 && L > 6) { const v = -W1 * 0.32, A = wp(-L * 0.4, v), B1 = wp(-L * 0.4 + 4.6, v); if (room(A[0], A[1], 0.6) < 0.4 || room(B1[0], B1[1], 0.6) < 0.4 || !free(A, B1, 0.3)) continue; n++; k.tube([A[0], 0, A[1]], [A[0], 2.0, A[1]], 0.03, 0x8a6a44).tube([B1[0], 0, B1[1]], [B1[0], 2.0, B1[1]], 0.03, 0x8a6a44).tube([A[0], 1.95, A[1]], [B1[0], 1.95, B1[1]], 0.006, 0x444444, 3); let u = 0.35; while (u < 4) { const wd = 0.42 + r() * 0.45, hh = r() < 0.25 ? 1.05 : 0.6 + r() * 0.2, col = hx(pick([0x4a6488, 0xb8483c, 0xe4e0d2, 0x7f9a58, 0x3d4350, 0xcfa0a4, 0xc8903a, 0x6a4a7a])), o = cp.length / 3, X9 = (q2) => [A[0] + ((B1[0] - A[0]) * q2) / 4.6, A[1] + ((B1[1] - A[1]) * q2) / 4.6], l = X9(u), m = X9(u + wd); cp.push(l[0], 1.94, l[1], m[0], 1.94, m[1], l[0], 1.94 - hh, l[1], m[0], 1.94 - hh, m[1]); for (let q2 = 0; q2 < 4; q2++) { cc.push(...col); ch.push(q2 > 1 ? hh : 0); } ci.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); u += wd + 0.12 + r() * 0.3; } } }
      const out = []; if (cp.length) { const g = new gt(); g.setAttribute("position", new Qe(cp, 3)); g.setAttribute("color", new Qe(cc, 3)); g.setAttribute("aH", new Qe(ch, 1)); g.setIndex(ci); g.computeVertexNormals(); const m = P(0xffffff, { vertexColors: true, side: 2 }); m.onBeforeCompile = (sh) => { sh.uniforms.uTm = E.U.time; sh.uniforms.uWd = E.U.wind; sh.vertexShader = "attribute float aH; uniform float uTm, uWd;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n{ float k = aH * (0.06 + 0.22 * uWd); transformed.xz += normal.xz * (sin(uTm * 2.1 + position.x * 1.3 + position.z) * k + uWd * aH * 0.12); transformed.y += aH * uWd * uWd * 0.08; }"); }; const o = mesh(g, m), pl = mesh(k.geo()); G.add(o, pl); out.push(o); }
      const gp = [], gc = [], gi = [], gu = [], gs9 = []; const mat = (q4, cr, L, W9, y) => { const o = gp.length / 3; q4.forEach(([x, z]) => gp.push(x, y, z)); gu.push(0, 0, L, 0, L, W9, 0, W9); for (let i = 0; i < 4; i++) { gc.push(...hx(cr ? 0xd2932f : 0xcdaa62)); gs9.push(L, W9, cr ? 1 : 0); } gi.push(o, o + 2, o + 1, o, o + 3, o + 2); };
      for (const [q4, cr] of gold) mat(q4, cr, hyp(q4[1][0] - q4[0][0], q4[1][1] - q4[0][1]), hyp(q4[2][0] - q4[1][0], q4[2][1] - q4[1][1]), 0.05); const nY = gi.length; for (const d of DRY) mat([[d.x - d.hl, d.z - d.hw], [d.x + d.hl, d.z - d.hw], [d.x + d.hl, d.z + d.hw], [d.x - d.hl, d.z + d.hw]], d.kind, d.hl * 2, d.hw * 2, 0.062);
      let go = null, gx9 = null; if (gp.length) { const g = new gt(); g.setAttribute("position", new Qe(gp, 3)); g.setAttribute("color", new Qe(gc, 3)); g.setAttribute("uv", new Qe(gu, 2)); g.setAttribute("aS", new Qe(gs9, 3)); g.setAttribute("normal", new Qe(gp.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(gi); const m = P(0xffffff, { vertexColors: true, side: 2, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -14 });
        m.onBeforeCompile = (sh) => { sh.uniforms.uAge = E.AGE; sh.vertexShader = "attribute vec3 aS; varying vec3 dP, dS; varying vec2 dU;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ndP = position; dS = aS; dU = uv;"); sh.fragmentShader = "varying vec3 dP, dS; varying vec2 dU; uniform sampler2D uAge; float dh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
          { vec3 A1 = texture2D(uAge, dP.xz * 0.13).rgb, A2 = texture2D(uAge, dP.xz * 0.61).rgb; vec2 e2 = min(dU, dS.xy - dU); float ed = min(e2.x, e2.y) - 0.34 * A1.r - 0.1 * A2.r; if (ed < 0.0) { if (ed < -0.22 || dh(floor(dP.xz * 46.0)) < 0.45 - ed * 2.6) discard; } // 边上撒得零零星星
            float near = 1.0 - smoothstep(6.0, 34.0, length(vViewPosition)), w9 = dU.y * 15.0 + 1.2 * sin(dU.x * 0.9 + A1.r * 3.0); float rk = sin(w9); // 木耙翻过的一道道沟
            diffuseColor.rgb *= (0.80 + 0.36 * A1.r) * (1.0 + 0.17 * rk * smoothstep(0.0, 0.3, ed)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.1, 0.82), A2.r * 0.35);
            vec2 q = dP.xz * (dS.z > 0.5 ? 62.0 : 88.0); diffuseColor.rgb *= mix(1.0, 0.72 + 0.56 * dh(floor(q)), near); diffuseColor.rgb *= 1.0 - 0.25 * (1.0 - smoothstep(0.0, 0.25, ed)); }`).replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n { float w9 = dU.y * 15.0 + 1.2 * sin(dU.x * 0.9 + texture2D(uAge, dP.xz * 0.13).r * 3.0); normal = normalize(normal + (viewMatrix * vec4(0.0, 0.0, -cos(w9) * 0.34, 0.0)).xyz); }"); };
        go = mesh(g, m); go.castShadow = false; go.receiveShadow = true; go.name = "grain"; G.add(go); go.userData.all = gi.length; go.userData.yard = nY; }
      // 摊子边上：压边的砖头、装粮食的蛇皮袋、簸箕
      { const kk = Mk(), r2 = rnd(5150); for (const d of DRY) { const zi = d.z - d.sd * (d.hw + 0.05); for (let u = -d.hl; u <= d.hl; u += 2.1) { const a = d.x + u + (r2() - 0.5) * 0.5; r2() < 0.7 ? kk.box(a - 0.12, a + 0.12, 0.04, 0.1, zi - 0.06, zi + 0.06, pick([0xa65a44, 0x9a5240, 0x8f8a80])) : kk.ball(a, 0.07, zi, 0.13, 0.09, 0.1, 0x8a867c, 6); }
          const ex = d.x + (r2() < 0.5 ? -1 : 1) * (d.hl + 0.75), ez = d.z + d.sd * 0.25, n2 = 2 + ((r2() * 3) | 0); for (let q = 0; q < n2; q++) { const sx = ex + (q % 2) * 0.66 - 0.28, sz = ez + (q > 1 ? 0.52 : 0) + (r2() - 0.5) * 0.1, c9 = pick([0xd9d3bf, 0xcfcab6, 0xd6d2c4]), hh = 0.6 + r2() * 0.12, tl = (r2() - 0.5) * 0.3; // 蛇皮袋：鼓肚子，口子拿绳扎着
            [[0, 0.27], [0.06, 0.32], [0.26, 0.31], [0.44, 0.25], [0.56, 0.14], [0.62, 0.045], [0.68, 0.06], [0.84, 0.15]].reduce((a9, b9) => { kk.add(new ce(b9[1], a9[1], (b9[0] - a9[0]) * hh / 0.7, 9, 1, true).scale(1, 1, 0.66).rotateY(q * 0.9 + 0.3).translate(sx + tl * b9[0] * b9[0], 0.045 + ((a9[0] + b9[0]) / 2) * hh / 0.7, sz), c9); return b9; }); }
          if (d.kind) { // 摊子头上一堆还没脱粒的玉米棒子
            const px2 = ex + (ex > d.x ? 1.5 : -1.5), nk = LOW ? 26 : 70; kk.ball(px2, 0.04, ez, 0.56, 0.3, 0.5, 0xb9822c, 9); for (let q = 0; q < nk; q++) { const a = r2() * TAU, rr2 = Math.sqrt(r2()) * 0.72, hy = 0.33 * Math.sqrt(Math.max(0, 1 - (rr2 / 0.62) ** 2)), cx2 = px2 + Math.cos(a) * rr2, cz2 = ez + Math.sin(a) * rr2 * 0.9, b2 = r2() * TAU, dy = (r2() - 0.5) * 0.12; kk.add(new qe(1, LOW ? 5 : 6, 4).scale(0.105, 0.029, 0.029).rotateZ(dy * 3).rotateY(b2).translate(cx2, 0.075 + hy, cz2), pick([0xe6b040, 0xdc9c30, 0xeec25a, 0xd08e34, 0xe9d9a0])); } }
          const bx = ex + (ex > d.x ? 0.75 : -0.75), bz = d.z + d.sd * 0.3; kk.add(new ce(0.36, 0.3, 0.09, 14, 1, true).translate(bx, 0.12, bz), 0xb8945a).add(new ce(0.3, 0.3, 0.02, 14).translate(bx, 0.09, bz), d.kind ? 0xd89a34 : 0xcda95e); }
        if (DRY.length) { gx9 = mesh(kk.geo()); gx9.receiveShadow = true; G.add(gx9); } }
      return () => { const h = X.hour, ok = !wet() && X.season !== "snow" && h > 7.2 && h < 18.4; for (const o of out) o.visible = ok; const st = dryOn() && !storyNow(); dryLive = st; if (gx9) gx9.visible = st; if (go) { go.visible = (ok && X.season === "autumn") || st; go.geometry.setDrawRange(st && !(ok && X.season === "autumn") ? go.userData.yard : 0, st ? 1e9 : go.userData.yard); } };
    })();

    /* ---------- 炊烟 ---------- */
    const softW = Dt((c, s) => { c.clearRect(0, 0, s, s); const r = rnd(12); for (let i = 0; i < 9; i++) { const x = s * (0.3 + r() * 0.4), y = s * (0.3 + r() * 0.4), q2 = s * (0.16 + r() * 0.16), g = c.createRadialGradient(x, y, 0, x, y, q2); g.addColorStop(0, "rgba(255,255,255,.5)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, s, s); } }, 64);
    const SU = { map: { value: softW }, uT: E.U.time, uCook: { value: 0 }, uWd: E.U.wind, col: { value: new Be(0xd6d2ca) }, px: { value: 1 } };
    { const cs = VG.CHIM.map((c) => [hyp(c[0] - HOME[0], c[2] - HOME[1]) - (c[3] ? 45 : 0) + R() * 60, c]).sort((a, b) => a[0] - b[0]).slice(0, many(70, 26)).map((c) => c[1]), per = many(9, 6), pos = [], ph = []; cs.forEach(([x, y, z], i) => { const k = R(); for (let j = 0; j < per; j++) { pos.push(x, y + HILL(x, z), z); ph.push(j / per + k, k, 0.7 + R() * 0.6); } }); const g = new gt(); g.setAttribute("position", new Qe(pos, 3)); g.setAttribute("aP", new Qe(ph, 3));
      const m = new ni({ uniforms: SU, vertexShader: "attribute vec3 aP; uniform float uT, uCook, uWd, px; varying float vA; void main(){ float t = fract(aP.x + uT * 0.075 * aP.z); vec3 p = position; p.y += t * (7.0 - 3.0 * uWd); p.x += t * t * (1.0 + uWd * 9.0) + sin(uT * 0.7 + aP.y * 30.0 + t * 5.0) * 0.35 * t; p.z += t * t * uWd * 3.0; vA = smoothstep(aP.y * 0.7, aP.y * 0.7 + 0.2, uCook) * smoothstep(0.0, 0.08, t) * (1.0 - t) * 0.42; vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(220.0, (0.5 + t * 2.6) * px * 620.0 / max(1.0, -mv.z)); if (vA < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }", fragmentShader: "uniform sampler2D map; uniform vec3 col; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(col, t.a * vA); }", transparent: true, depthWrite: false }); const o = new _r(g, m); o.frustumCulled = false; o.renderOrder = 5; G.add(o); SU.o = o; }

    /* ---------- 雨、雪、落叶：跟着镜头走，哪儿都下 ---------- */
    const WX = { uT: { value: 0 }, uC: { value: new w() }, uB: { value: new w(60, 20, 60) }, uW: { value: 0 }, uLen: { value: 0.6 }, uA: { value: 0.5 }, uCore: { value: 0 }, uH: { value: 0 }, px: { value: 1 }, col: { value: new Be(0xdde4ea) } };
    const wrap = "vec3 wrapB(vec3 q) { vec3 lo = vec3(uC.x - uB.x * 0.5, 0.0, uC.z - uB.z * 0.5); return lo + mod(q - lo, uB); } bool core(vec3 q) { return uCore > 0.5 && ((q.x > -2.0 && q.x < 34.0 && q.z > -1.0 && q.z < 29.5) || (q.x > -36.0 && q.x < 4.0 && q.z > 31.0 && q.z < 63.0)); }\n";
    const wxU = "uniform float uT, uW, uLen, uCore, uH, px; uniform vec3 uC, uB; varying float vA;\n";
    const mkRain = (N) => { const a = new Float32Array(N * 8), r = rnd(77); for (let i = 0; i < N; i++) { const x = r(), y = r(), z = r(); a.set([x, y, z, 0, x, y, z, 1], i * 8); } const g = new gt(); g.setAttribute("position", new Ct(new Float32Array(N * 6), 3)); g.setAttribute("aS", new Ct(a, 4));
      const m = new ni({ uniforms: WX, vertexShader: "attribute vec4 aS;\n" + wxU + wrap + "void main(){ float v = (8.0 + 4.0 * fract(aS.x * 17.3)) * (0.6 + uLen * 0.7); vec3 q = wrapB(vec3(aS.x * 997.0 + uT * uW * 2.2, aS.y * 997.0 - uT * v, aS.z * 997.0)); vA = 1.0; if (core(q)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } q += aS.w * vec3(-uW * 0.16, 1.0, 0.0) * uLen; q.y += uH; vec4 mv = viewMatrix * vec4(q, 1.0); vA = (1.0 - 0.6 * aS.w) * smoothstep(0.4, 2.0, -mv.z); gl_Position = projectionMatrix * mv; }", fragmentShader: "uniform vec3 col; uniform float uA; varying float vA; void main(){ gl_FragColor = vec4(col, vA * uA); }", transparent: true, depthWrite: false }); const o = new xr(g, m); o.frustumCulled = false; o.renderOrder = 6; G.add(o); return o; };
    const mkSnow = (N) => { const a = new Float32Array(N * 3), r = rnd(78); for (let i = 0; i < N * 3; i++) a[i] = r(); const g = new gt(); g.setAttribute("position", new Ct(a, 3)); const m = new ni({ uniforms: Object.assign({ map: { value: Jh } }, WX), vertexShader: wxU + wrap + "void main(){ float k = fract(position.x * 31.7); vec3 q = wrapB(vec3(position.x * 997.0 + sin(uT * 0.8 + k * 20.0) * 0.5 + uT * uW * 1.6, position.y * 997.0 - uT * (0.8 + k * 0.7) * (0.7 + uLen * 0.5), position.z * 997.0 + cos(uT * 0.6 + k * 13.0) * 0.4)); vA = 1.0; if (core(q)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } q.y += uH; vec4 mv = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp((0.05 + k * 0.05) * (0.7 + uLen) * px * 900.0 / max(0.5, -mv.z), 1.2 * px, 16.0 * px); vA = smoothstep(0.3, 1.5, -mv.z); }", fragmentShader: "uniform sampler2D map; uniform vec3 col; uniform float uA; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(col, t.a * vA * uA); }", transparent: true, depthWrite: false }); const o = new _r(g, m); o.frustumCulled = false; o.renderOrder = 6; G.add(o); return o; };
    const RAIN = mkRain(many(9000, 3600)), SNOW = mkSnow(many(9000, 3600));
    // 屋檐滴水、地上溅起的水花
    const DRIP = (() => { const a = [], s = [], r = rnd(79); for (const h of VIL.H) { if (h[5] === "f" || h[2] * h[3] < 34 || hyp(h[0] - HOME[0], h[1] - HOME[1]) > many(230, 90)) continue; const c = Math.cos(h[4]), n = Math.sin(h[4]), top = h[6] > 1 ? h[6] * 3.1 + 0.05 : 3.25, y0 = HILL(h[0], h[1]); for (const sd of [1, -1]) for (let u = -h[2] / 2; u < h[2] / 2; u += many(0.42, 0.8)) { const v = sd * (h[3] / 2 + 0.47), x = h[0] + c * u + n * v, z = h[1] - n * u + c * v; const k = r(); for (const e of [0, 1]) { a.push(x, y0, z); s.push(k, top, e); } } } const g = new gt(); g.setAttribute("position", new Qe(a, 3)); g.setAttribute("aS", new Qe(s, 3)); const m = new ni({ uniforms: WX, vertexShader: "attribute vec3 aS;\nuniform float uT; varying float vA; void main(){ float t = fract(aS.x * 7.0 + uT * 1.35); vec3 q = position; q.y += aS.y * (1.0 - t * t) + aS.z * 0.34 * t; vec4 mv = viewMatrix * vec4(q, 1.0); vA = 0.9 * (1.0 - smoothstep(30.0, 90.0, -mv.z)); gl_Position = projectionMatrix * mv; }", fragmentShader: "uniform vec3 col; uniform float uA; varying float vA; void main(){ gl_FragColor = vec4(col, vA * uA); }", transparent: true, depthWrite: false }); const o = new xr(g, m); o.frustumCulled = false; o.renderOrder = 6; G.add(o); return o; })();
    const SPL = (() => { const N = many(900, 350), a = new Float32Array(N * 3), r = rnd(80); for (let i = 0; i < N * 3; i++) a[i] = r(); const g = new gt(); g.setAttribute("position", new Ct(a, 3)); const m = new ni({ uniforms: Object.assign({ map: { value: Jh } }, WX), vertexShader: wxU + wrap + "void main(){ float c = uT * 2.4 + position.y * 7.0, i = floor(c), t = fract(c); vec2 h = fract(sin(vec2(position.x + i * 0.37, position.z + i * 0.71) * 143.7) * 4375.5); vec3 q = vec3(uC.x + (h.x - 0.5) * 34.0, 0.06 + t * 0.1 * (1.0 - t) * 4.0, uC.z + (h.y - 0.5) * 34.0); vA = 0.0; if (core(q)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } q.y += uH; vec4 mv = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (0.02 + 0.06 * t) * px * 900.0 / max(0.6, -mv.z); vA = (1.0 - t) * 0.6; }", fragmentShader: "uniform sampler2D map; uniform vec3 col; uniform float uA; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(col, t.a * vA * uA); }", transparent: true, depthWrite: false }); const o = new _r(g, m); o.frustumCulled = false; o.renderOrder = 6; G.add(o); return o; })();
    // 落叶、花瓣：从村里的树上飘下来，刮风时飞得多、飞得远
    const LU = { uT: E.U.time, uWd: E.U.wind, uAmt: { value: 0 }, px: { value: 1 }, ca: { value: new Be(0xc99a3a) }, cb: { value: new Be(0x9a7a3a) } };
    const LEAF = (() => { const a = [], s = [], r = rnd(81), tt = VIL.AT.filter((t) => hyp(t[0] - HOME[0], t[1] - HOME[1]) < 260); const per = many(4, 2); tt.forEach((t) => { for (let k = 0; k < per; k++) { a.push(t[0] + (r() - 0.5) * t[2] * 1.6, HILL(t[0], t[1]), t[1] + (r() - 0.5) * t[2] * 1.6); s.push(r(), r(), 3 + t[2] * 1.4); } }); const g = new gt(); g.setAttribute("position", new Qe(a, 3)); g.setAttribute("aS", new Qe(s, 3)); const m = new ni({ uniforms: LU, vertexShader: "attribute vec3 aS; uniform float uT, uWd, uAmt, px; varying float vA, vK; varying vec2 vR; void main(){ float t = fract(aS.x + uT * (0.05 + 0.05 * aS.y)); vec3 q = position; q.y += max(0.06, aS.z * (1.0 - t * 1.25)); float air = min(t, 0.8); q.x += sin(uT * 1.7 + aS.x * 40.0) * 0.5 * air + air * air * uWd * uWd * 26.0; q.z += cos(uT * 1.3 + aS.y * 40.0) * 0.4 * air + air * air * uWd * uWd * 9.0; vK = aS.y; float an = uT * (1.5 + 2.0 * aS.y) + aS.x * 30.0; if (t > 0.8) an = aS.x * 30.0; vR = vec2(cos(an), sin(an)); vec4 mv = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(0.17 * px * 900.0 / max(0.6, -mv.z), 1.0, 26.0 * px); vA = step(aS.y, uAmt) * smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.92, 1.0, t)); if (vA < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }", fragmentShader: "uniform vec3 ca, cb; varying float vA, vK; varying vec2 vR; void main(){ vec2 p = (gl_PointCoord - 0.5) * 2.0; p = vec2(p.x * vR.x - p.y * vR.y, p.x * vR.y + p.y * vR.x); if (p.x * p.x + p.y * p.y * 5.0 > 0.85) discard; gl_FragColor = vec4(mix(ca, cb, vK), vA); }", transparent: true, depthWrite: false }); const o = new _r(g, m); o.frustumCulled = false; o.renderOrder = 5; G.add(o); return o; })();
    onSeason.push((s) => { LU.ca.value.setHex({ spring: 0xf4c6d2, summer: 0x7d9a55, autumn: 0xd2a03c, winter: 0x9a8258, snow: 0x9a8258 }[s]); LU.cb.value.setHex({ spring: 0xf6efe6, summer: 0x66854a, autumn: 0xa86a30, winter: 0x7a6a4c, snow: 0x7a6a4c }[s]); });
    // 晨雾也铺到塘上、田里
    if (Yd.length && !PL) { const m0 = Yd[0]; PONDS.slice(0, many(12, 6)).forEach((p, i) => { let cx = 0, cz = 0; p.forEach((a) => { cx += a[0] / p.length; cz += a[1] / p.length; }); const e = new B(m0.geometry, m0.material.clone()); e.rotation.x = -Math.PI / 2; e.rotation.z = R() * 6; e.scale.setScalar(3.2); e.position.set(cx, 0.9 + (i % 3) * 0.5, cz); e.userData.base = e.position.clone(); e.userData.ph = R() * 6; e.renderOrder = 5; e.visible = false; Ae.add(e); Yd.push(e); }); }
    function tickWeather(dt) {
      const p = X.walk ? Le.position : Rt.target, D = X.walk ? 0 : Le.position.distanceTo(Rt.target), pr = wn.getPixelRatio(); WX.uT.value += dt; WX.uW.value = X.wind; WX.uH.value = HILL(p.x, p.z);
      const S = X.walk ? 32 : clamp(D * 1.7, 60, 1100); WX.uC.value.set(p.x, 0, p.z); WX.uB.value.set(S, X.walk ? 15 : clamp(D * 0.5, 16, 160), S); WX.uLen.value = X.walk ? 0.55 : clamp(D * 0.016, 0.6, 6); const inn = X.walk && inCore(p.x, p.z, 5); WX.uCore.value = X.walk && !PL ? 1 : 0; WX.px.value = SU.px.value = LU.px.value = pr;
      const rain = X.rain > 0, sn2 = X.snow > 0, dim = 1 - X.night * 0.62; RAIN.visible = rain; DRIP.visible = rain && (X.walk || D < 160); SPL.visible = rain && !!X.walk; SNOW.visible = sn2; WX.uA.value = sn2 ? 0.95 : X.walk ? 0.8 : 0.55; WX.col.value.setHex(sn2 ? 0xffffff : 0xdde4ea).multiplyScalar(dim); if (rain) { RAIN.geometry.setDrawRange(0, Math.round((X.rain < 1 ? 0.45 : 1) * RAIN.geometry.attributes.position.count / 2) * 2); }
      // 原来只罩着两家院子的雨雪：人在院子里还用它（会避开屋檐下），出了院子、从高处看就用全村的
      if (rain) { $s.visible = inn; jh.visible = !!X.walk && inCore(p.x, p.z, 45); } if (sn2) { ha.visible = inn; Qh.visible = !!X.walk && inCore(p.x, p.z, 45); }
      if (rain && !X.walk && D > 60) tu.visible = false; // 从高处看，屋檐滴水会糊成一条白边
      const s = X.season, w9 = X.weather === "大风"; LU.uAmt.value = rain || sn2 ? 0 : s === "autumn" ? (w9 ? 1 : 0.42) : s === "spring" ? (w9 ? 0.6 : 0.2) : w9 ? 0.35 : 0; LEAF.visible = LU.uAmt.value > 0;
      SU.uCook.value = clamp((X.cook - 0.22) / 0.5, 0, 1) * (rain ? 0.5 : 1); SU.o.visible = SU.uCook.value > 0.02; SU.col.value.setHex(0xd6d2ca).multiplyScalar(1 - X.night * 0.72);
    }

    /* ---------- 点一下路上的人，会跟你搭话 ---------- */
    const SAY = { farmer: ["下地去呀！", "今年的麦子长得好。", "歇会儿，地里活儿干不完。"], porter: ["菜刚从地里割的，新鲜着呢！", "借过借过，担子沉！"], old: ["吃了没有啊？", "慢慢走，不着急。", "哎哟，都长这么大啦！"], wife: ["上街买点东西去。", "有空来屋里坐！"], school: ["放学啦！", "作业还没写呢……", "快走，要迟到了！"], kids: ["来追我呀！", "嘻嘻，抓不着！"], bike: ["叮铃铃——让一让！", "去街上赶集！"], moto: ["突突突——走啦！"], cart: ["搭把手，上坡有点沉！", "拉回家喂牛的。"], tractor: ["突突突突……"], ox: ["莫怕，这牛温顺得很。", "牵去塘边喝口水。"], night: ["黑灯瞎火的，慢点走。", "看完电视回家喽。"], sit: ["来，坐这儿晒晒太阳。", "屋里喝口水再走！"], chat: ["听说他家要盖新房子了。", "可不是嘛！"], play: ["一起玩呀！", "你当老鹰，我当小鸡！"], wash: ["水不凉，洗着正好。"], dog: ["汪！汪汪！"], graze: ["哞——"], bath: ["哞——"], lie: ["呼……呼……"] };
    let bub = null; const sayAt = (txt, get, h) => { if (bub) { G.remove(bub.o); bub.el.remove(); } const el = document.createElement("div"); el.className = "bubble"; el.textContent = txt; const o = new Os(el); G.add(o); bub = { o, el, get, h, t: now() + 2.6 }; };
    { let dn = null; wn.domElement.addEventListener("pointerdown", (e) => (dn = [e.clientX, e.clientY, now()])); const ray = new zo(), nd = new oe();
      addEventListener("pointerup", (e) => { const d = dn; dn = null; if ((window.__pl || 0) !== PL || !d || e.target !== wn.domElement || Kt || hyp(e.clientX - d[0], e.clientY - d[1]) > 6 || now() - d[2] > 0.6) return; nd.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(nd, Le); const o = ray.ray.origin, v = ray.ray.direction; let best = null, bd = 1e9;
        const test = (x, y, z, r, f) => { V9.set(x - o.x, y - o.y, z - o.z); const t = V9.dot(v); if (t < 0.5 || t > (X.walk ? 40 : 160) || t > bd) return; V9.addScaledVector(v, -t); const m = Math.max(r, t * 0.012); if (V9.length() < m) { bd = t; best = f; } }; const hh = X.walk ? HILL(Le.position.x, Le.position.z) : 0;
        for (const g of GROUPS) if (g.on && g.vis) for (const m of g.mem) if (!m.off) test(m.x, HILL(m.x, m.z) - hh + (m.p ? 0.95 * m.p.s : 0.8), m.z, m.p ? 0.6 : 0.95, { m, kind: g.kind, p: m.p || m.rd }); for (const s of SPOTS) if (s.vis) for (const m of s.mem) if (m.p || m.b) test(m.x, HILL(m.x, m.z) - hh + 0.7, m.z, 0.7, { m, kind: s.kind, p: m.p });
        if (!best || inCore(best.m.x, best.m.z)) return; const wall = ray.intersectObjects(Oi, false).find((h) => Vd(h.object)); if (wall && wall.distance < bd - 0.5) return; e.stopImmediatePropagation(); const kd = best.m.b && best.kind === "ox" ? "graze" : best.kind, L = SAY[kd] || SAY.old; sayAt(L[(Math.random() * L.length) | 0], () => best.m, best.m.p ? 1.95 * best.m.p.s : best.m.b ? 1.7 * best.m.b.s : 2.0); if (best.p) TALK[best.p.id] = now() + 2.2; if (kd === "dog" && Re && Un) try { Xo.bark(Mn(new w(best.m.x, 0.5, best.m.z), Re.master), Re.ac.currentTime + 0.03); } catch (er) {} }, { capture: true }); }

    /* ---------- 每帧 ---------- */
    const story = ["bStory", "bStory2", "bStory3", "bStory4", "bStory5", "bStory6", "bStory7"].map((i) => document.getElementById(i)); let ls = 0, rnk = 0;
    ticks.push((dt0) => {
      const dt = Math.min(0.08, dt0 || 0.016), t = now(); FR++; camP.copy(Le.position); fru.setFromProjectionMatrix(fm.multiplyMatrices(Le.projectionMatrix, Le.matrixWorldInverse));
      tickWeather(dt); dry(); umbOn = wet() || X.snow > 0;
      const f = X.walk ? Le.position : Rt.target, D = X.walk ? 0 : Le.position.distanceTo(Rt.target); wide = clamp(D / 130, 0.3, 2.2); focus[0] = clamp(f.x, -520, 520); focus[1] = clamp(f.z, -330, 600);
      const inStory = X.show || story.some((b) => b && /播放中/.test(b.textContent)), hq = Math.round(X.hour * 8) / 8 + X.season + X.weather;
      if (hq !== sig) { const h0 = parseFloat(sig), big = !seeded || Math.abs(X.hour - h0) > 0.4 || sig.replace(/^[\d.]+/, "") !== hq.replace(/^[\d.]+/, ""); sig = hq; for (const s of SPOTS) s.want = !(window.__era > 0.5 && s.nw) && s.on(X.hour); seed(!seeded); seeded = true; if (big) ls = t; }
      nS = nB = nU = 0;
      // 走出去很远了：把看不见的几拨人挪到眼前这一片来
      if (FR % 12 === 0) { const g = GROUPS[rnk++ % GROUPS.length], lim2 = 150 + 120 * wide; if (g.on && hyp(g.x - focus[0], g.z - focus[1]) > lim2) { sph.center.set(g.x, 1, g.z); if (!fru.intersectsSphere(sph) || g.route.len - g.s < 5 || hyp(g.x - camP.x, g.z - camP.z) > 190) { drop(g); g.mem.forEach((m) => (m.live = 0)); g.wait = 0; } } }
      for (const g of GROUPS) { if (g.on) moveGroup(g, dt, t, (!PL && inStory && g.x > -75 && g.x < 95 && g.z < 4 && g.z > -20) || !!(life.hid && life.hid(g.x, g.z, g))); else if ((g.wait -= dt) < 0) { g.wait = rr(2, 6); if (active(g) && plan(g)) g.mem.forEach((m) => (m.live = 0)); } }
      for (const s of SPOTS) tickSpot(s, dt, t, false);
      tickBirds(dt, t); if (life.hook) life.hook(dt, t);
      shd.count = nS; shd.instanceMatrix.needsUpdate = true; shd.material.opacity = (LOW ? 0.6 : 0.36) * (1 - X.night * 0.6); beams.count = nB; beams.instanceMatrix.needsUpdate = true; beams.visible = nB > 0; umb.count = nU; umb.instanceMatrix.needsUpdate = true; umb.visible = nU > 0;
      if (bub) { const m = bub.get(); bub.o.position.set(m.x, bub.h + HILL(m.x, m.z), m.z); if (t > bub.t) { G.remove(bub.o); bub.el.remove(); bub = null; } }
    });
    const view = () => { FR++; camP.copy(Le.position); fru.setFromProjectionMatrix(fm.multiplyMatrices(Le.projectionMatrix, Le.matrixWorldInverse)); };
    const life = { view, cartW, TALK, oxC, GEO, person, step, setHand, grip, sitAt, shadow, beam, bake, bike, bikeG, motoG, motoW, cartG, stoolG, VL, VM, LOOK: PP.LOOK, hat, bare, spot, sayAt, beast, dogG, oxB, oxY, moveBeast, many, span, resig: () => { sig = ""; seeded = false; }, extraEng: [], nodeAt: (i) => [NX[i], NZ[i]], block, Mk, mesh, inCrop, free, GROUPS, SPOTS, HEN, DUCK, FOLK, DOORS, room, plan, at, engine: () => { let b = null, bd = 170; for (const g of [...life.extraEng, ...GROUPS]) if ((g.kind === "moto" || g.kind === "tractor") && g.vis) { const d = hyp(g.x - Le.position.x, g.z - Le.position.z); if (d < bd) { bd = d; b = g; } } return b; } };
    if (!PL) window.__life = life; return life;
  }
