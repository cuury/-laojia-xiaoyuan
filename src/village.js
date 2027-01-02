  /* ===================== 整个村子（照 2010 年 11 月的卫星图，2026-12）=====================
   * 数据在 vdata.js。这里负责：地面底色（一张画布，随季节重画）、路、房子、院墙、树、草垛、电线、沙盘底板
   */
  /* 三块共用这一份：咱村（PL = 0，数据 VIL）、姥爷家的村子（PL = 1，数据 VIL2）、两个村子当中那一片（PL = 2，数据 VIL3，用咱村的坐标），见 laoye.js。
   * ticksA = 站在哪边都要跑的（天色、灯）
   * 只有咱村才有的东西（两家院子、门口的坡、天上的云、按钮）都写在 if (!PL) 里；ticksG = 不管在哪个村都要跑的 */
  // 整片地方的地势（咱村坐标）：路口往西先有个小下坡（1.6 米），过了水塘往西南出村是一段长上坡（8 米），往姥爷家那边慢慢平下来
  const HILLW = (x, z) => { const t = Math.max(0, Math.min(1, (-235 - x) / 205)), u = Math.max(0, Math.min(1, (z - 45) / 105)), d = Math.max(0, Math.min(1, (-66 - x) / 56)), f = Math.max(0, Math.min(1, (z + 595) / 170)); return f <= 0 ? 0 : f * f * (3 - 2 * f) * (8 * t * t * (3 - 2 * t) * (1 - u * u * (3 - 2 * u)) - 1.6 * d * d * (3 - 2 * d)); };
  // 水渠的坡：离岸边几米（往渠里）、多高；水面在 -2.25
  const CANP = [[-1.3, 0.02], [-0.6, 0.07], [0.2, 0.02], [0.9, -0.24], [2.7, -1.22], [4.5, -2.3], [5.6, -2.9], [7.2, -3.6]];
  const CANY = (d) => { let i = 1; while (i < CANP.length - 1 && CANP[i][0] < d) i++; const a = CANP[i - 1], b = CANP[i], t = Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
  // 水渠上那座拱桥：中心、方向、半长、桥面中间比两头高多少（咱村坐标）；跟 app.src.js 里 project_vertex 那几个数一致
  const BRG = { x: 169.327, z: -1133.858, ux: 0.8467, uz: -0.5321, h: 19.5, r: 1.7 };
  // 姥爷家塘东边那条土渠：梯形的土埂，面宽 6.2 米、底宽 11.2 米、高 H 米，当中一条水沟，两边埂面走人骑车。离渠中线几米、多高；两头 R 米慢慢矮下去；水沟从 D0 米开到离头 D1 米
  const XQG = { H: 1.8, T: 3.1, F: 5.6, R: 8, D0: 8.8, D1: 10.6, W: 0.85 }, XQP = [[0.85, XQG.H - 0.02], [1.2, XQG.H], [3.1, XQG.H], [3.35, XQG.H - 0.09], [XQG.F, -0.05]];
  const XQY = (d) => { let i = 1; while (i < XQP.length - 1 && XQP[i][0] < d) i++; const a = XQP[i - 1], b = XQP[i], t = Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
  const XQS = () => VIL2.XQS || (VIL2.XQS = VIL2.XQ.reduce((o, p, i, l) => (o.push(i ? o[i - 1] + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), o), []));
  const XQK = (s) => { const S = XQS(), t = Math.max(0, Math.min(1, Math.min(s, S[S.length - 1] - s) / XQG.R)); return t * t * (3 - 2 * t); };
  // 离渠最近的那一点：d 离中线几米（西边正、东边负），s 顺着渠走了几米
  const XQN = (x, z) => { const l = VIL2.XQ, b = VIL2.XQB, S = XQS(), o = { d: 99, s: 0, x: 0, z: 0, tx: 1, tz: 0 }; if (x < b[0] - 20 || x > b[2] + 20 || z < b[1] - 20 || z > b[3] + 20) return o; let m = 1e9; for (let i = 1; i < l.length; i++) { const u = l[i - 1], ex = l[i][0] - u[0], ez = l[i][1] - u[1], L2 = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - u[0]) * ex + (z - u[1]) * ez) / L2)), a = x - u[0] - ex * t, c = z - u[1] - ez * t, d = a * a + c * c; if (d < m) { const L = Math.sqrt(L2); m = d; o.tx = ex / L; o.tz = ez / L; o.x = u[0] + ex * t; o.z = u[1] + ez * t; o.s = S[i - 1] + L * t; o.d = Math.sqrt(d) * (-a * o.tz + c * o.tx < 0 ? -1 : 1); } } return o; };
  const XQD = (x, z) => Math.abs(XQN(x, z).d);
  const XQR = (t) => 1 - 0.45 * t - 0.55 * t * t * (3 - 2 * t); // 上埂的坡：两头缓、当中稍陡
  // 人从上头过时脚下多高（姥爷家坐标）：埂面、两头的坡、边上上埂的坡（XR：[x, z, 往西 1 往东 -1, 多长, 半宽]）、过渠的石板；踩进沟里就矮一截
  const XQH = (x, z) => { const o = XQN(x, z), a = Math.abs(o.d); if (a > 18) return 0; const S = XQS(), k = XQK(o.s), G9 = XQG; let y = a < G9.F ? k * XQY(a) : 0; for (const p of VIL2.XR) if (o.d * p[2] > 2.5) { const q = Math.hypot(p[0] - x, p[1] - z); if (q > 20) continue; const v = Math.abs(o.s - (p[5] || (p[5] = XQN(p[0], p[1]).s))), t = Math.max(0, (a - G9.T) / p[3]); if (t < 1) { const h = G9.H * XQR(t); y = Math.max(y, Math.min(h, h - (v - p[4]) / 1.5)); } } for (const p of VIL2.XB) if (a < 1.1 && Math.abs(o.s - (p[2] || (p[2] = XQN(p[0], p[1]).s))) < 0.75) return G9.H + 0.08; if (a < G9.W && o.s > G9.D0 && o.s < S[S.length - 1] - G9.D1) y -= 0.42; return Math.max(0, y); };
  const LIFTW = (x, z, walk) => { const X9 = x + window.__org[0], Z9 = z + window.__org[1], a = X9 - BRG.x, b = Z9 - BRG.z, u = (a * BRG.ux + b * BRG.uz) / BRG.h; return HILLW(X9, Z9) + (walk && Math.abs(u) < 1 && Math.abs(b * BRG.ux - a * BRG.uz) < 1.9 ? BRG.r * (1 - u * u) : 0) + (walk ? XQH(X9 - VIL3.OFF[0], Z9 - VIL3.OFF[1]) : 0); };
  function buildVillage({ E, X, LOW, Kit, kitMat, litGeo, ticks, ticksG = ticks, ticksA = ticks, onSeason, rnd, hx, VIL, PL = 0, ROOT = Ae, FARG = E.FAR }) {
    const G = new nt(); G.name = "village"; ROOT.add(G);
    const flatLeaf = (m) => { const f0 = m.onBeforeCompile; m.onBeforeCompile = (sh, r5) => { f0 && f0(sh, r5); sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = normalize(vNormal);"); }; const k5 = m.customProgramCacheKey ? m.customProgramCacheKey() : ""; m.customProgramCacheKey = () => k5 + "|fl"; };
    // 细碎的树叶（原来那张叶子大，走到树底下看像芭蕉叶）
    const fineLeaf = Dt((c, s) => {
      const r6 = rnd(77); c.clearRect(0, 0, s, s);
      for (let i = 0; i < 330; i++) {
        const a = r6() * 6.283, d = Math.sqrt(r6()) * 0.46 * s, x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d, L = s * (0.034 + r6() * 0.022), v = (150 + r6() * 105) | 0;
        c.save(); c.translate(x, y); c.rotate(r6() * 6.283); c.fillStyle = `rgb(${v},${v},${(v * 0.92) | 0})`; c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -L * 0.72, L, 0); c.quadraticCurveTo(0, L * 0.72, -L, 0); c.fill(); c.restore();
      }
    }, 512); fineLeaf.wrapS = fineLeaf.wrapT = 1001;
    const TAU = Math.PI * 2, R0 = rnd(4242);
    /* ---------- 地势：路口往西先有个小下坡（1.6 米），过了水塘往西南出村是一段长上坡（8 米） ----------
     * 抬高是在显卡里按位置算的（见 app.src.js 里 project_vertex），走路、碰撞、点地都还按平地算，只在画的时候把镜头也抬上去 */
    const HILL = PL === 1 ? () => 0 : HILLW;
    if (!PL) { const r0 = wn.render, v0 = new w(); wn.render = function (sc2, cam, ...a) { if (sc2 !== Ae || cam !== Le) return r0.call(wn, sc2, cam, ...a); const p = X.walk ? Le.position : Rt.target, h = LIFTW(p.x, p.z, X.walk); if (Math.abs(h) < 0.001) return r0.call(wn, sc2, cam, ...a); v0.copy(Le.position); Le.position.y += h; Le.updateMatrixWorld(); try { return r0.call(wn, sc2, cam, ...a); } finally { Le.position.copy(v0); Le.updateMatrixWorld(); } }; }
    const PLX = [], PLZ = []; for (let x = -440; x <= -234; x += 10.25) PLX.push(x); for (let x = -122; x <= -65; x += 5.6) PLX.push(x); for (let z = 45; z <= 150; z += 10.5) PLZ.push(z); if (PL) for (let z = -595; z <= -425; z += 14.2) PLZ.push(z);
    // 多边形被一条直线 (第 ax 个数 = v) 切成两半
    const cut2 = (poly, ax, v) => { const A = [], B2 = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = a[ax] - v, db = b[ax] - v; if (da <= 0) A.push(a); if (da >= 0) B2.push(a); if (da * db < 0) { const t = da / (da - db), m = a.map((q, k) => q + (b[k] - q) * t); A.push(m); B2.push(m); } } return [A, B2]; };
    // 大块的三角形在坡上切细，好跟着地势弯
    const splitHill = (g0) => {
      const g = g0.index ? g0.toNonIndexed() : g0, N = Object.keys(g.attributes).sort((a, b) => (a === "position" ? -1 : b === "position" ? 1 : 0)), S = N.map((n) => g.attributes[n].itemSize), out = [], cnt = g.attributes.position.count;
      const vert = (i) => { const v = []; N.forEach((n, k) => { const a = g.attributes[n].array; for (let j = 0; j < S[k]; j++) v.push(a[i * S[k] + j]); }); return v; };
      for (let i = 0; i < cnt; i += 3) {
        const t = [vert(i), vert(i + 1), vert(i + 2)], xs = t.map((p) => p[0]), zs = t.map((p) => p[2]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
        if (x0 > -66 || (x1 - x0 < 5 && z1 - z0 < 5)) { out.push(...t); continue; }
        let ps = [t];
        for (const [ax, L, a, b] of [[0, PLX, x0, x1], [2, PL || x0 < -235 ? PLZ : [], z0, z1]]) for (const v of L) if (v > a && v < b) { const n = []; for (const p of ps) for (const h of cut2(p, ax, v)) if (h.length > 2) n.push(h); ps = n; }
        for (const p of ps) for (let k = 1; k < p.length - 1; k++) out.push(p[0], p[k], p[k + 1]);
      }
      const o = new gt(); let off = 0;
      N.forEach((n, k) => { const a = new Float32Array(out.length * S[k]); out.forEach((v, i) => { for (let j = 0; j < S[k]; j++) a[i * S[k] + j] = v[off + j]; }); off += S[k]; o.setAttribute(n, new Ct(a, S[k])); });
      return o;
    };
    const len9 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    // 小时候（九十年代）还没有的房子占的地方 [中心 x, z, 半长, 半宽, cos, sin]；和 app.src.js 里 project_vertex 那几个数一致
    const NEWB = PL ? [] : [[117.45, -29.45, 63.15, 19.75, 1, 0], [163.6, 14.45, 22.4, 20.05, 1, 0], [126.1, 9.5, 2.75, 5.4, 1, 0], [90.5, 4.9, 6.0, 10.7, 1, 0], [125.2, 61.4, 15.9, 9.6, 0.7071, -0.7071], [-46.7, -20.2, 8.8, 10.9, 1, 0], /* 后面那片地，小时候也是场 */ [107.5, -59.35, 47.5, 10.35, 1, 0], [101, -79.75, 40, 10.15, 1, 0], [99, -96.6, 27, 6.8, 1, 0]];
    const inNew = (x, z, m = 0) => NEWB.some((b) => { const a = x - b[0], c = z - b[1]; return Math.abs(a * b[4] - c * b[5]) < b[2] + m && Math.abs(a * b[5] + c * b[4]) < b[3] + m; });
    const keepE = (o) => { o.position.x = 1e-4; return o; }; // 不跟着沉下去的（地面、路、电线杆）：位置稍微偏一点点，显卡里认这个
    const SEGS = []; // 走进村子时挡人的墙 [x0,z0,x1,z1]
    const cornersOf = (x, z, L, W, y, m = 0) => { const c = Math.cos(y), s = Math.sin(y), a = L / 2 + m, b = W / 2 + m; return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([i, j]) => [x + c * i + s * j, z - s * i + c * j]); };
    const inPoly = (x, z, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
    const HC = VIL.H.map((h) => cornersOf(h[0], h[1], h[2], h[3], h[4], 0.4));
    const HG = new Map(); HC.forEach((c, i) => { const xs = c.map((p) => p[0]), zs = c.map((p) => p[1]); for (let a = Math.floor(Math.min(...xs) / 12); a <= Math.floor(Math.max(...xs) / 12); a++) for (let b = Math.floor(Math.min(...zs) / 12); b <= Math.floor(Math.max(...zs) / 12); b++) { const k = a * 4096 + b; (HG.get(k) || HG.set(k, []).get(k)).push(i); } });
    const inHouse = (x, z) => { const l = HG.get(Math.floor(x / 12) * 4096 + Math.floor(z / 12)); return !!l && l.some((i) => inPoly(x, z, HC[i])); };
    const CORE = PL ? [] : [[-1.2, -5.7, 36, 29.2], [-36.2, 31, 5, 63]]; // 两家院子：地面、东西都是单独做的
    const CUT = PL ? [] : [[0, -0.35, 6.75, 28, 0.25, 0.3, 0.2, 0.2], [6.3, 1.05, 33.15, 28, 0.2, 0.3, 0.2, 0.2], [-34.3, 31.9, 2.8, 60.9, 5.8, 2.8, 3.4, 2.3]]; // 村子的地面在这两家院子里挖空
    const inCore = (x, z, m = 0) => CORE.some((b) => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m);
    VIL.W = VIL.W.map((w3) => { if (w3[0] === "c") return w3; let p = w3.slice(1); for (const k of [0.22, 0.25, 0.25]) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], [b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k]]; }); const o = []; for (const a of p) if (!o.length || Math.hypot(a[0] - o[o.length - 1][0], a[1] - o[o.length - 1][1]) > 0.8) o.push(a); return [w3[0], ...o]; }); // 水塘边磨圆
    VIL.T = VIL.T.filter((t) => !inCore(t[0], t[1], 5) && !inHouse(t[0], t[1]));
    // 路：中线（算距离用）+ 接好路口的整张路面（画、建模用）
    const MAIN = VIL.MC, ALLR = [[VIL.MW || 5.2, ...MAIN], ...VIL.R, ...(VIL.BR ? [[3.0, ...Array.from({ length: 14 }, (_, i) => { const [a, b] = VIL.BR, t = -0.02 + (i / 13) * 1.04; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; })]] : [])], /* 最后一条是桥：村里人也从桥上过 */ ROADS = [...VIL.RP, ...VIL.RO];
    const RB = ALLR.map((r) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 1; i < r.length; i++) { x0 = Math.min(x0, r[i][0]); x1 = Math.max(x1, r[i][0]); z0 = Math.min(z0, r[i][1]); z1 = Math.max(z1, r[i][1]); } return [x0, x1, z0, z1]; });
    // 路沿按 10 米一条横带分好，查得快
    const BAND = new Map(); for (const g of VIL.RP) for (const ps of g) ps.forEach((a, i) => { const b = ps[(i + 1) % ps.length]; for (let k = Math.floor((Math.min(a[1], b[1]) - 10) / 10), e = Math.floor((Math.max(a[1], b[1]) + 10) / 10); k <= e; k++) (BAND.get(k) || BAND.set(k, []).get(k)).push([a[0], a[1], b[0], b[1]]); });
    const roadDist = (x, z) => { // 到路边还有几米（负的就是在路上）。离路远的只粗算，近了按真正的路沿算（路口的喇叭口也算路）
      let d = 60;
      ALLR.forEach((r, k) => { const b = RB[k], h = r[0] / 2; if (x < b[0] - d - h || x > b[1] + d + h || z < b[2] - d - h || z > b[3] + d + h) return; for (let i = 1; i < r.length - 1; i++) { const a = r[i], c = r[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - h); } });
      if (d > 9 || !VIL.inside(x, z, 1)) return d;
      let m = 1e9, odd = false;
      for (const [ax, az, bx, bz] of BAND.get(Math.floor(z / 10)) || []) { if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd; const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
      return m > 1e8 ? d : odd ? -m : m;
    };

    /* ---------- 互相让开：屋檐不插进隔壁，院墙不穿房子，树冠、灌木不从屋顶墙里长出来 ---------- */
    const HBX = VIL.H.map((h) => { const fl = h[6], two = fl > 1, tiny = h[2] * h[3] < 34, ey = two ? fl * 3.1 + 0.1 : h[5] === "s" ? 2.3 : tiny ? 2.45 : 3.3; return { x: h[0], z: h[1], a: h[2] / 2, b: h[3] / 2, c: Math.cos(h[4]), s: Math.sin(h[4]), ey, top: h[5] === "f" ? ey + 0.6 : ey + (h[5] === "s" ? 0.9 : Math.min(3.1, Math.max(1.1, h[3] * 0.24))), yaw: h[4] }; });
    const houseDist = (x, z, cap = 14) => { // 离最近的房子墙还有几米（里面是负的）、往外是哪个方向、哪一栋
      let best = [cap, 0, 0, -1]; for (let i = 0; i < HBX.length; i++) { const q = HBX[i], dx = x - q.x, dz = z - q.z; if (Math.abs(dx) + Math.abs(dz) > q.a + q.b + cap * 1.42) continue; const u = q.c * dx - q.s * dz, v = q.s * dx + q.c * dz, eu = Math.abs(u) - q.a, ev = Math.abs(v) - q.b; let d, nu, nv; if (eu < 0 && ev < 0) { if (eu > ev) { d = eu; nu = Math.sign(u) || 1; nv = 0; } else { d = ev; nu = 0; nv = Math.sign(v) || 1; } } else { const p = Math.max(0, eu), r = Math.max(0, ev); d = Math.hypot(p, r); nu = (p * Math.sign(u)) / d; nv = (r * Math.sign(v)) / d; } if (d < best[0]) best = [d, q.c * nu + q.s * nv, -q.s * nu + q.c * nv, i]; } return best; };
    { // 屋檐：跟隔壁挨着的那一边收短
      const strip = (q, sd, e) => { const c9 = e * 0.9, [u0, u1, v0, v1] = sd === 0 ? [-q.a - e, -q.a, -q.b - c9, q.b + c9] : sd === 1 ? [q.a, q.a + e, -q.b - c9, q.b + c9] : sd === 2 ? [-q.a - c9, q.a + c9, -q.b - e, -q.b] : [-q.a - c9, q.a + c9, q.b, q.b + e]; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [q.x + q.c * u + q.s * v, q.z - q.s * u + q.c * v]); };
      const pen = (A, B) => { let d = 1e9; for (const P of [A, B]) for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, p = A.map((k) => k[0] * nx + k[1] * nz), q = B.map((k) => k[0] * nx + k[1] * nz); d = Math.min(d, Math.max(...p) - Math.min(...q), Math.max(...q) - Math.min(...p)); } return d; };
      VIL.H.forEach((h, i) => { const q = HBX[i], nb = HBX.filter((o, j) => j !== i && Math.hypot(o.x - q.x, o.z - q.z) < q.a + q.b + o.a + o.b + 1); h.ev = [0, 1, 2, 3].map((sd) => { const E4 = h[5] === "f" ? [sd === 3 ? 0.55 : 0.25, 0.12, 0.01] : [h[5] === "s" ? 0.25 : 0.45, 0.3, 0.16, 0.02]; for (const e of E4) if (!nb.some((o) => { if (q.ey > o.top + 0.05) return false; const m = q.top < o.ey - 0.05 ? 0 : e; return pen(strip(q, sd, e), cornersOf(o.x, o.z, o.a * 2, o.b * 2, o.yaw, m)) > 0.012; })) return e; return 0.005; }); });
    }
    // 院墙：正面留门；碰到房子、马路、别家的墙就断开
    const WALLS = [], WSEG = [];
    const wallDist = (x, z, skip = -1) => { let b = [9, 0, 0]; for (const w of WSEG) { if (w[4] === skip) continue; if (x < Math.min(w[0], w[2]) - 5 || x > Math.max(w[0], w[2]) + 5 || z < Math.min(w[1], w[3]) - 5 || z > Math.max(w[1], w[3]) + 5) continue; const dx = w[2] - w[0], dz = w[3] - w[1], t = Math.max(0, Math.min(1, ((x - w[0]) * dx + (z - w[1]) * dz) / (dx * dx + dz * dz || 1))), ex = x - w[0] - dx * t, ez = z - w[1] - dz * t, d = Math.hypot(ex, ez); if (d < b[0]) b = [d, ex / (d || 1), ez / (d || 1)]; } return b; };
    VIL.Y.forEach((y, yi) => {
      if (!y[5]) return;
      const [px, pz, L, W, yaw] = y, c = Math.cos(yaw), s = Math.sin(yaw), wp = (u, v) => [px + c * u + s * v, pz - s * u + c * v], a = L / 2, b = W / 2, sd = y[6] || 0;
      const doorway = (x, z) => HBX.some((q9) => { const dx = x - q9.x, dz = z - q9.z; if (Math.abs(dx) + Math.abs(dz) > 24) return false; const u = dx * q9.c - dz * q9.s, v = dx * q9.s + dz * q9.c; return v > q9.b - 0.2 && v < q9.b + 1.5 && Math.abs(u) < q9.a - 0.4; }); // 厢房门口不砌墙
      const put = (x0, z0, x1, z1) => {
        const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(l / 0.2)), ok = []; for (let i = 0; i <= n; i++) { const p = wp(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n); ok.push(houseDist(p[0], p[1], 2)[0] > 0.15 && roadDist(p[0], p[1]) > 0.5 && !inCore(p[0], p[1], 0.5) && wallDist(p[0], p[1], yi)[0] > 0.2 && !doorway(p[0], p[1])); }
        const mx = px < -50 ? 2.2 : 9; for (let i = 0; i <= n; ) { if (!ok[i]) { i++; continue; } let j = i; while (j < n && ok[j + 1] && ((j + 1 - i) * l) / n <= mx) j++; if (((j - i) * l) / n > 0.5) { const A = [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n], B2 = [x0 + ((x1 - x0) * j) / n, z0 + ((z1 - z0) * j) / n]; WALLS.push([yi, ...A, ...B2, !ok[i - 1], !ok[j + 1]]); } i = j === i ? i + 1 : j < n && ok[j + 1] ? j : j + 1; }
      };
      const wall1 = (x0, z0, x1, z1, gate) => { if (!gate) return put(x0, z0, x1, z1); const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, m = l / 2; put(x0, z0, x0 + ux * (m - 1.7), z0 + uz * (m - 1.7)); put(x0 + ux * (m + 1.7), z0 + uz * (m + 1.7), x1, z1); };
      const n0 = WALLS.length; wall1(-a, -b, -a, b, sd === 3); wall1(a, -b, a, b, sd === 1); if (sd !== 9) wall1(-a, b, a, b, sd !== 1 && sd !== 3);
      for (let i = n0; i < WALLS.length; i++) { const w = WALLS[i]; WSEG.push([...wp(w[1], w[2]), ...wp(w[3], w[4]), yi]); }
    });
    // 电线杆的位置：[x, z, 横担方向 x, z]
    const LINES = [[[MAIN, 38, -3.2]], [[VIL.R[0].slice(1), 36, -2.85]]].map((l) => l.flatMap(([ps, gap, off]) => {
      const L = [0]; for (let i = 1; i < ps.length; i++) L.push(L[i - 1] + len9(ps[i - 1], ps[i])); const T9 = L[L.length - 1], P9 = (t) => { let i = 1; while (i < L.length - 1 && L[i] < t) i++; const a = ps[i - 1], b = ps[i], l = L[i] - L[i - 1] || 1, k = (t - L[i - 1]) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, -dz, dx]; };
      const okp = (x, z) => VIL.inside(x, z, 1.5) && houseDist(x, z, 3)[0] > 0.9 && wallDist(x, z)[0] > 0.45 && roadDist(x, z) > 0.34 && !inCore(x, z, 0.3) && !VIL.W.some((w3) => inPoly(x, z, w3.slice(1)));
      const o = []; for (let t = 14; t < T9; t += gap) { let hit = null; for (let k = 0; k < 28 && !hit; k++) { const u = t + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 1.2; if (u < 0 || u > T9) continue; const [x, z, nx, nz] = P9(u); for (const d of [off, off - 0.5]) { const a = x + nx * d, b = z + nz * d; if (okp(a, b)) { hit = [a, b, nx, nz]; break; } } } if (hit) o.push(hit); } return o; }));
    const lineDist = (x, z) => { let b = [9, 0, 0]; for (const l of LINES) for (let i = 1; i < l.length; i++) { const p = l[i - 1], q = l[i]; if (x < Math.min(p[0], q[0]) - 7 || x > Math.max(p[0], q[0]) + 7 || z < Math.min(p[1], q[1]) - 7 || z > Math.max(p[1], q[1]) + 7) continue; const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))), ex = x - p[0] - dx * t, ez = z - p[1] - dz * t, d = Math.hypot(ex, ez); if (d < b[0]) b = [d, ex / (d || 1), ez / (d || 1)]; } return b; };
    // 各家院门口：门外一小块不长灌木杂草、不堆东西
    const GATES = []; VIL.Y.forEach((y) => { const sd = y[6] || 0; if (!y[5] || sd === 9) return; const c = Math.cos(y[4]), s = Math.sin(y[4]), [u, v, nu, nv] = sd === 1 ? [y[2] / 2, 0, 1, 0] : sd === 3 ? [-y[2] / 2, 0, -1, 0] : [0, y[3] / 2, 0, 1]; GATES.push([y[0] + c * u + s * v, y[1] - s * u + c * v, c * nu + s * nv, -s * nu + c * nv]); });
    const atGate = (x, z, r = 0) => GATES.some((g) => { const dx = x - g[0], dz = z - g[1]; if (Math.abs(dx) + Math.abs(dz) > 12) return false; const f = dx * g[2] + dz * g[3], l = Math.abs(dx * g[3] - dz * g[2]); return f > -0.8 - r && f < 3.6 + r && l < 1.7 + r; });
    // 树：树冠够不着房子、碰不着电线；挤在两栋房子中间的就长得小一点，实在没地方的不要
    { const r9 = rnd(40404), out = []; let mv = 0, sm = 0, dr = 0;
      for (const [x0, z0, rad] of VIL.T) { const n = rad > 4.4 && !LOW ? 2 : 1; for (let k = 0, a0 = r9() * TAU; k < n; k++) {
        let R = n > 1 ? rad * 0.72 : rad, x = x0 + Math.cos(a0 + k * Math.PI) * (n > 1 ? rad * 0.42 : 0), z = z0 + Math.sin(a0 + k * Math.PI) * (n > 1 ? rad * 0.42 : 0); const X0 = x, Z0 = z;
        const crown = (R1) => { const h1 = Math.max(4.5, Math.min(11, R1 * 1.9 + 2.3)); return Math.max(R1 * 0.76, h1 * 0.25) * 1.12; };
        for (let it = 0; it < 60; it++) { const h = houseDist(x, z, 6), w = wallDist(x, z), y9 = lineDist(x, z), g = crown(R) - h[0], g2 = 0.55 - w[0], g3 = R > 1.6 ? crown(R) + 0.9 - y9[0] : 0; if (g <= 0.02 && g2 <= 0.02 && g3 <= 0.02) break; if (g3 > 0.02 && g3 > g) { x += y9[1] * Math.min(0.35, g3); z += y9[2] * Math.min(0.35, g3); } else if (g > 0.02) { x += h[1] * Math.min(0.35, g); z += h[2] * Math.min(0.35, g); } else { x += w[1] * Math.min(0.3, g2); z += w[2] * Math.min(0.3, g2); } if (Math.hypot(x - X0, z - Z0) > 4) break; }
        const d = Math.min(houseDist(x, z, 9)[0], R > 1.6 ? lineDist(x, z)[0] - 0.8 : 9); if (d < crown(R) - 0.1) { while (R > 1.4 && crown(R) > d + 0.1) R -= 0.1; if (crown(R) > d + 0.35) { dr++; continue; } sm++; }
        if (wallDist(x, z)[0] < 0.35 || roadDist(x, z) < 0.5 || inCore(x, z, 5) || !VIL.inside(x, z, 2) || VIL.W.some((w3) => inPoly(x, z, w3.slice(1)))) { dr++; continue; } if (Math.hypot(x - X0, z - Z0) > 0.1) mv++; out.push([x, z, R]); } }
      VIL.T = out; VIL.AT = out.concat(VIL.TT.map((t) => [t[0], t[1], 2.9]), (VIL.HS || []).map((t) => [t[0], t[1], 3.1])); /* HS：姥爷家周围的槐树（lyj.js） */ window.__treeFix = [mv, sm, dr, out.length, VIL.TT.length]; } // AT：矮树、高树合在一起
    { const out = []; for (const [x0, z0, R0] of VIL.S) { let x = x0, z = z0, R = R0; for (let it = 0; it < 30; it++) { const h = houseDist(x, z, 5), w = wallDist(x, z), g = R * 1.15 + 0.1 - h[0], g2 = R * 1.1 - w[0]; if (g <= 0.02 && g2 <= 0.02) break; const q = g > g2 ? [g, h[1], h[2]] : [g2, w[1], w[2]]; x += q[1] * Math.min(0.3, q[0]); z += q[2] * Math.min(0.3, q[0]); if (Math.hypot(x - x0, z - z0) > 2.4) break; } R = Math.min(R, (houseDist(x, z, 5)[0] - 0.05) / 1.15, wallDist(x, z)[0] / 1.05); if (R > 0.42 && !atGate(x, z, R)) out.push([x, z, R]); } VIL.S = out; }

    /* ---------- 地面底色：田、院坝、踩出来的土、墙根的影子，画在画布上 ----------
     * 两张：村子中心一张细的，整块底板一张粗的（转成和底板一个方向，不浪费） */
    const P4 = VIL.P, len2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    const mkCv = (px) => { const c = document.createElement("canvas"); c.width = c.height = px; const t = new zs(c); t.colorSpace = Ht; t.anisotropy = 8; return { c, t, px }; };
    const CIN = mkCv(LOW ? 1024 : 2048), COUT = mkCv(LOW && PL ? 1536 : 2048);
    // 画布变换：世界坐标 (x,z) → 像素
    const fit = (CV, Q) => { const o = Q[0], w1 = len2(Q[0], Q[1]), h1 = len2(Q[0], Q[3]), ux = (Q[1][0] - o[0]) / w1, uz = (Q[1][1] - o[1]) / w1, vx = (Q[3][0] - o[0]) / h1, vz = (Q[3][1] - o[1]) / h1, a = CV.px / w1, b = CV.px / h1; CV.m = [ux * a, vx * b, uz * a, vz * b, -(ux * o[0] + uz * o[1]) * a, -(vx * o[0] + vz * o[1]) * b]; CV.k = a; };
    fit(CIN, VIL.P0); fit(COUT, P4);
    const WEEDP = []; // 荒草丛 [x, z, 半径, 0..1]，weeds.js 填；地面底色跟着斑驳
    const PAL = {
      spring: { r: "#a9765a", b: "#8f6f4e", g: "#7f9f4a", m: "#8a9a58", s: "#a08a62", y: "#c9c1ae", d: "#a8926c", row: 0.2, x: ["#84994f", "#c2b04a", "#78904a", "#8d7350", "#c9b850", "#8a9c58"] },
      summer: { r: "#a06f55", b: "#7d8a4a", g: "#6c8a42", m: "#728a4a", s: "#8d9452", y: "#cbc4b2", d: "#a08c68", row: 0.16, x: ["#6d8248", "#788a52", "#647a44", "#808c58", "#728650"] },
      autumn: { r: "#b07a5c", b: "#96764f", g: "#8f8b52", m: "#8c8350", s: "#c9ab68", y: "#cdc4b0", d: "#ab9268", row: 0.22, x: ["#92744c", "#837a4a", "#9c8052", "#87694a", "#a08a56", "#77784a", "#8f7650"] },
      winter: { r: "#9c6c54", b: "#8a6b4c", g: "#74884c", m: "#8a7f56", s: "#b59c68", y: "#c4bdac", d: "#9c8564", row: 0.2, x: ["#7a8652", "#84694e", "#82895a", "#8c745a", "#727f4e"] },
      snow: { r: "#ddd2cc", b: "#dfe0e0", g: "#dde2de", m: "#e6e8ea", s: "#e4e2dc", y: "#e2e4e6", d: "#d8d6d0", row: 0.1, x: ["#e6e8ea", "#dde1de", "#e2e2e0", "#d9dcda"] },
    };
    // 哪几条是水泥路（马路、东北街、西北庄子那条、砖厂边上那条），别的都是土路；接头的地方慢慢过渡
    const concrete = (c, col) => { c.strokeStyle = col; c.lineCap = "butt"; for (const [m, a] of [[4.5, 0.3], [2.6, 0.5], [1.2, 1]]) { c.globalAlpha = a; for (const r5 of [...(PL ? [] : [[5.2, ...MAIN]]), ...VIL.CR.map((i) => VIL.R[i])]) { c.beginPath(); for (let i = 1; i < r5.length; i++) i > 1 ? c.lineTo(...r5[i]) : c.moveTo(...r5[i]); c.lineWidth = r5[0] + m; c.stroke(); } } c.lineCap = "round"; };
    function paint1(CV, s) {
      const c = CV.c.getContext("2d"), p = PAL[s] || PAL.autumn, r = rnd(99), inner = CV === CIN, step = inner ? (PL === 2 ? 1.5 : 0.9) : PL === 2 ? 4.2 : 2.6;
      const near2 = (x, z, m) => !inner || VIL.inQuad(VIL.P0, x, z, -m);
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, CV.px, CV.px); c.setTransform(...CV.m);
      c.lineJoin = c.lineCap = "round";
      const path = (ps) => { c.beginPath(); ps.forEach((q3, i) => (i ? c.lineTo(q3[0], q3[1]) : c.moveTo(q3[0], q3[1]))); c.closePath(); };
      const rpath = (g) => { c.beginPath(); for (const ps of g) { ps.forEach((q3, i) => (i ? c.lineTo(q3[0], q3[1]) : c.moveTo(q3[0], q3[1]))); c.closePath(); } }; // 带洞的路面
      const edge = (col, ls) => { c.strokeStyle = col; for (const g of ROADS) { rpath(g); for (const [m, a] of ls) { c.globalAlpha = a; c.lineWidth = m * 2; c.stroke(); } } }; // 路沿往外 m 米
      const HH = VIL.H.filter((h) => near2(h[0], h[1], 25) && !(window.__eraGround && inNew(h[0], h[1]))), box4 = (ps) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const a of ps) { x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); z0 = Math.min(z0, a[1]); z1 = Math.max(z1, a[1]); } return [x0, x1, z0, z1]; };
      const field = (k, ps, an) => {
        const [x0, x1, z0, z1] = box4(ps), D = Math.hypot(x1 - x0, z1 - z0) / 2 + 1; if (inner && !near2((x0 + x1) / 2, (z0 + z1) / 2, D)) return;
        c.save(); path(ps); c.globalAlpha = k === "m" ? 0.6 : k === "r" ? 0.85 : 0.95; c.fillStyle = k === "x" ? p.x[0] : k === "c" ? p.y : k === "v" ? p.b : p[k]; c.fill(); c.clip();
        c.translate((x0 + x1) / 2, (z0 + z1) / 2); c.rotate(an);
        if (k === "x") { let v = -D; while (v < D) { const w3 = 5 + r() * r() * 26; c.globalAlpha = 0.95; c.fillStyle = p.x[(r() * p.x.length) | 0]; c.fillRect(-D, v, D * 2, w3); c.globalAlpha = 0.25; c.fillStyle = "#2c2114"; c.fillRect(-D, v, D * 2, 0.6); v += w3; } }
        if (k !== "m" && k !== "c" && k !== "r") for (let v = -D; v < D; v += step) { c.globalAlpha = p.row * (0.5 + r() * 0.8); c.fillStyle = "#2c2114"; c.fillRect(-D, v, D * 2, step * 0.36); c.globalAlpha *= 0.6; c.fillStyle = "#fff4d8"; c.fillRect(-D, v + step * 0.5, D * 2, step * 0.28); }
        for (let i = 0, n = Math.min(PL === 2 ? 60 : 420, D * D * (inner ? 0.1 : 0.03)); i < n; i++) { c.globalAlpha = (0.05 + r() * 0.08) * (inner ? (PL === 2 ? 0.3 : 1) : 0.45); c.fillStyle = r() < 0.5 ? "#2c2a14" : "#fff2c8"; c.beginPath(); c.arc((r() - 0.5) * 2 * D, (r() - 0.5) * 2 * D, (0.5 + r() * 2.4) * (inner ? 1 : 2.4), 0, TAU); c.fill(); }
        c.restore(); path(ps); c.globalAlpha = 0.4; c.strokeStyle = p.m; c.lineWidth = inner ? 0.7 : 1.4; c.stroke();
      };
      c.fillStyle = p.m; c.globalAlpha = 0.5; path(inner ? VIL.P0 : P4); c.fill();
      { for (let i = 0; i < 260; i++) { const a = P4[0], u = r(), v = r(); c.globalAlpha = 0.04 + r() * 0.07; c.fillStyle = [p.b, p.g, p.d, "#3c3a20"][(r() * 4) | 0]; c.beginPath(); c.ellipse(a[0] + (P4[1][0] - a[0]) * u + (P4[3][0] - a[0]) * v, a[1] + (P4[1][1] - a[1]) * u + (P4[3][1] - a[1]) * v, 10 + r() * 46, 8 + r() * 26, r() * 3, 0, TAU); c.fill(); } }
      for (const f of VIL.X) field(f[0], f.slice(2), f[1]);
      if (VIL.BK.length) { field("r", VIL.BK, 0); c.strokeStyle = p.r; path(VIL.BK); for (const [m, a] of [[7, 0.18], [4, 0.25], [2, 0.3]]) { c.globalAlpha = a; c.lineWidth = m; c.stroke(); } }
      // 荒草丛底下颜色深、发乱；空地上一块块踩秃的土、枯草
      { const r8 = rnd(2718), WG = { spring: ["#6f8f3c", "#86a04a", "#5f7a36"], summer: ["#4f6f30", "#5f7f3a", "#456428"], autumn: ["#8c7a40", "#7a6c3a", "#9a8048"], winter: ["#84704a", "#73623f", "#927d55"], snow: ["#cfd2d0", "#c4c4bc", "#d8dad8"] }[s], DG = s === "snow" ? ["#d2cfc8", "#c9c4ba"] : [p.d, p.b, "#8a7452", p.s];
        for (const [x, z, R9, k] of WEEDP) { if (!near2(x, z, R9 + 4)) continue; const n = inner ? 16 : 5; for (let i = 0; i < n; i++) { const a = r8() * TAU, d = Math.sqrt(r8()) * R9 * 1.05, q9 = R9 * (0.22 + r8() * 0.4); c.globalAlpha = (0.12 + r8() * 0.2) * (inner ? 1 : 1.5); c.fillStyle = WG[(r8() * 3) | 0]; c.beginPath(); c.ellipse(x + Math.cos(a) * d, z + Math.sin(a) * d, q9, q9 * (0.5 + r8() * 0.5), r8() * 3, 0, TAU); c.fill(); } }
        const Q = inner ? VIL.P0 : P4, N9 = inner ? (LOW ? 2600 : 5200) : 1500; for (let i = 0; i < N9; i++) { const u = r8(), v = r8(), x = Q[0][0] + (Q[1][0] - Q[0][0]) * u + (Q[3][0] - Q[0][0]) * v, z = Q[0][1] + (Q[1][1] - Q[0][1]) * u + (Q[3][1] - Q[0][1]) * v, q9 = inner ? 0.25 + r8() * r8() * 1.9 : 1 + r8() * 4; c.globalAlpha = 0.07 + r8() * 0.17; c.fillStyle = r8() < 0.45 ? DG[(r8() * DG.length) | 0] : WG[(r8() * 3) | 0]; c.beginPath(); c.ellipse(x, z, q9, q9 * (0.4 + r8() * 0.6), r8() * 3, 0, TAU); c.fill(); } }
      // 房前屋后踩出来的土
      c.fillStyle = c.strokeStyle = p.d;
      for (const [m, a] of [[9, 0.10], [6.5, 0.14], [4.2, 0.2], [2.2, 0.3]]) { c.globalAlpha = a; for (const h of HH) { path(cornersOf(h[0], h[1], h[2], h[3], h[4], m * 0.5)); c.lineWidth = m; c.fill(); c.stroke(); } }
      // 路两边的土肩
      edge(p.d, [[2.6, 0.16], [1.6, 0.26]]);
      // 近处的田：垄沟顺着最长的那条边
      for (const f of VIL.F) { const ps = f.slice(1); let best = 0, an = 0; ps.forEach((a, i) => { const b = ps[(i + 1) % ps.length], L = len2(a, b); if (L > best) { best = L; an = Math.atan2(b[1] - a[1], b[0] - a[0]); } }); field(f[0], ps, an); }
      // 小时候：楼房后面那片地还是场，把垄沟盖掉
      if (window.__eraGround && !PL) { const b = [[61, -48.5], [155.4, -48.5], [155, -69.2], [141.4, -71], [140.6, -89.4], [126.6, -91], [125.6, -103.2], [72.6, -103.2], [71, -90.6], [61.4, -89.4]]; c.fillStyle = c.strokeStyle = p.m; for (const [m, a] of [[1.6, 0.35], [0.7, 0.5], [0, 0.96]]) { path(b); c.globalAlpha = a; c.lineWidth = m * 2 + 0.01; c.stroke(); c.fill(); } c.fillStyle = c.strokeStyle = p.d; path(b); c.globalAlpha = 0.22; c.fill(); }
      // 大伯家院子那块地的四边盖严，不露出一条直线
      if (inner && !PL) { const b = [[-34.5, 31.8], [3, 31.8], [3, 61], [-34.5, 61]]; c.strokeStyle = p.m; for (let i = 0; i < 9; i++) { path(b); c.globalAlpha = 0.24; c.lineWidth = 11 - i * 1.15; c.stroke(); } c.strokeStyle = p.d; for (let i = 0; i < 5; i++) { path(b); c.globalAlpha = 0.07; c.lineWidth = 7 - i * 1.2; c.stroke(); } }
      // 咱家屋后到马路这一溜：晒草、堆草垛踩出来的土场子
      if (inner && !PL) { const b = [[-5, -5], [37, -5], [36.5, 0.4], [-3.5, 0.4]]; c.fillStyle = c.strokeStyle = p.d; for (const [m, a] of [[3, 0.16], [2, 0.22], [1, 0.3], [0, 0.55]]) { path(b); c.globalAlpha = a; c.lineWidth = m * 2 + 0.01; c.stroke(); c.fill(); } for (let i = 0; i < 700; i++) { c.globalAlpha = 0.08 + r() * 0.2; c.strokeStyle = r() < 0.6 ? p.s : r() < 0.5 ? "#6d5a3c" : p.y; c.lineWidth = 0.05 + r() * 0.06; const x = -4 + r() * 40, z = -4.8 + r() * 5, a = r() * 6; c.beginPath(); c.moveTo(x, z); c.lineTo(x + Math.cos(a) * (0.2 + r() * 0.5), z + Math.sin(a) * (0.2 + r() * 0.5)); c.stroke(); } }
      // 路沿带起来的浮土，再把路面本身也画上（从很高的地方看，路也不断）
      edge(p.d, [[0.9, 0.3], [0.45, 0.45]]);
      c.fillStyle = s === "snow" ? "#c6c2b8" : "#c4ad86"; c.globalAlpha = 1; for (const g of ROADS) { rpath(g); c.fill("evenodd"); }
      c.save(); c.beginPath(); for (const g of ROADS) for (const ps of g) { ps.forEach((q3, i) => (i ? c.lineTo(...q3) : c.moveTo(...q3))); c.closePath(); } c.clip("evenodd"); concrete(c, s === "snow" ? "#b4b6b7" : "#99948b"); c.restore();
      // 院门口踩秃的一块
      c.strokeStyle = p.d; for (const g of GATES) for (const [w9, a9] of [[4, 0.2], [2.8, 0.35], [1.8, 0.5]]) { if (!near2(g[0], g[1], 8)) continue; c.globalAlpha = a9; c.lineWidth = w9; c.beginPath(); c.moveTo(g[0], g[1]); c.lineTo(g[0] + g[2] * 3.4, g[1] + g[3] * 3.4); c.stroke(); }
      // 田埂、塘埂上人走出来的土路
      c.strokeStyle = s === "snow" ? "#cfcdc8" : "#bda67c"; for (const [m, a] of [[1.4, 0.3], [0, 0.75]]) { c.globalAlpha = a; for (const k of VIL.K) { c.beginPath(); k.slice(1).forEach((q3, i) => (i ? c.lineTo(...q3) : c.moveTo(...q3))); c.lineWidth = k[0] + m; c.stroke(); } }
      // 塘埂：水塘外面一圈踩实的土；树林底下颜色深
      for (const w3 of VIL.W) { path(w3.slice(1)); c.globalAlpha = 0.85; c.strokeStyle = p.d; c.lineWidth = 6; c.stroke(); }
      c.fillStyle = s === "snow" ? "#cfd3d2" : "#4a4a2c"; for (const g of VIL.G) { path(g); c.globalAlpha = 0.6; c.fill(); }
      // 墙根、树下的暗影
      c.fillStyle = c.strokeStyle = s === "snow" ? "#5a6270" : "#1e1a12";
      for (const [m, a] of [[3.4, 0.07], [2, 0.1], [0.9, 0.16]]) { c.globalAlpha = a; for (const h of HH) { path(cornersOf(h[0], h[1], h[2], h[3], h[4], 0.1)); c.lineWidth = m; c.fill(); c.stroke(); } }
      for (const t of VIL.AT) for (const k of [1.15, 0.85, 0.55]) { c.globalAlpha = s === "winter" || s === "snow" ? 0.05 : 0.11; c.beginPath(); c.arc(t[0], t[1], t[2] * k, 0, TAU); c.fill(); }
      // 细的那张：两家院子和马路跟前挖空，边上淡出；粗的那张：细的盖住的地方挖空
      c.globalCompositeOperation = "destination-out"; c.globalAlpha = 1; c.fillStyle = "#000";
      if (inner) {
        // 挖空的地方四边慢慢淡出：[x0,z0,x1,z1, 左,上,右,下各淡几米]
        for (const [x0, z0, x1, z1, fl, ft2, fr, fb] of CUT) { const n = Math.max(3, Math.round(Math.max(fl, ft2, fr, fb) * 4)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = x0 + fl * t, b = z0 + ft2 * t, d = x1 - fr * t, e = z1 - fb * t, q5 = Math.min(3, Math.max(fl, fb) * 1.2) * (0.4 + t); c.globalAlpha = 1 / (n - i); c.beginPath(); c.moveTo(a + q5, b); c.arcTo(d, b, d, e, q5); c.arcTo(d, e, a, e, q5); c.arcTo(a, e, a, b, q5); c.arcTo(a, b, d, b, q5); c.closePath(); c.fill(); } }
        // 咱家大门口到马路的土路，边上是踩出来的，不齐
        if (!PL) { c.strokeStyle = "#000"; path(VIL.GD); for (let i = 0; i < 8; i++) { c.globalAlpha = 1 / (8 - i); c.lineWidth = 1.3 * (1 - i / 7) + 0.01; c.stroke(); c.fill(); } }
      }
      // 两张画布接头的地方互相淡入淡出，不留一条直边
      const pc = VIL.P0.reduce((a, b) => [a[0] + b[0] / 4, a[1] + b[1] / 4], [0, 0]), shr = (m) => VIL.P0.map(([x, z]) => { const l = Math.hypot(x - pc[0], z - pc[1]); return [x - ((x - pc[0]) / l) * m, z - ((z - pc[1]) / l) * m]; });
      if (inner) for (const [w4, a] of [[26, 0.22], [19, 0.3], [12, 0.45], [5, 0.9]]) { path(VIL.P0); c.globalAlpha = a; c.lineWidth = w4; c.strokeStyle = "#000"; c.stroke(); }
      else for (const [m, a] of [[4, 0.25], [9, 0.35], [14, 0.55], [20, 1]]) { path(shr(m)); c.globalAlpha = a; c.fill(); }
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; CV.t.needsUpdate = true;
    }
    const paint = (s) => { paint1(CIN, s); paint1(COUT, s); };
    // 一整张平的面（带洞），只留朝上的面
    const flat = (g, y) => {
      const sh = new Lo(g[0].map(([x, z]) => new oe(x, -z))); sh.holes = g.slice(1).map((r5) => new Lo(r5.map(([x, z]) => new oe(x, -z))));
      const e = new Uo(sh, { depth: 0.01, bevelEnabled: false }).rotateX(-Math.PI / 2), t = e.index ? e.toNonIndexed() : e, a = t.attributes.position, n = t.attributes.normal, pos = [];
      for (let i = 0; i < a.count; i += 3) if (n.getY(i) > 0.5) for (let k = 0; k < 3; k++) pos.push(a.getX(i + k), y, a.getZ(i + k));
      const o = new gt(); o.setAttribute("position", new Qe(pos, 3)); o.setAttribute("normal", new Qe(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); o.setAttribute("uv", new Qe(new Float32Array((pos.length / 3) * 2), 2)); return o;
    };
    // 村子的地面：整块底板挖掉水塘；坡上切细
    const PONDS = VIL.W.map((w3) => w3.slice(1)), GND = ((g9) => (PL === 1 ? g9 : splitHill(g9)))(PL ? $l(VIL.GP.map((g) => flat([g, ...PONDS.filter((p, i) => VIL.W[i][0] !== "c" && inPoly(p[0][0], p[0][1], g))], 0))) : flat([P4, ...PONDS], 0)); // 姥爷家：水渠把地切成两块
    // 只要四边形 Q 里面的部分
    const within = (g, Q) => { const a = g.attributes.position.array, pos = [], c = Q.reduce((s2, p) => [s2[0] + p[0] / 4, s2[1] + p[1] / 4], [0, 0]); const E4 = Q.map((p, i) => { const q2 = Q[(i + 1) % 4]; let nx = -(q2[1] - p[1]), nz = q2[0] - p[0]; const l = Math.hypot(nx, nz); nx /= l; nz /= l; let d = nx * p[0] + nz * p[1]; if (nx * c[0] + nz * c[1] < d) { nx = -nx; nz = -nz; d = -d; } return [nx, nz, d]; });
      for (let i = 0; i < a.length; i += 9) { let p = [0, 3, 6].map((k) => [a[i + k], a[i + k + 2]]); for (const [nx, nz, d] of E4) { const o = []; for (let k = 0; k < p.length; k++) { const u = p[k], v = p[(k + 1) % p.length], du = nx * u[0] + nz * u[1] - d, dv = nx * v[0] + nz * v[1] - d; if (du >= 0) o.push(u); if (du * dv < 0) { const t = du / (du - dv); o.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); } } p = o; if (p.length < 3) break; } for (let k = 1; k < p.length - 1; k++) for (const v of [p[0], p[k], p[k + 1]]) pos.push(v[0], 0, v[1]); }
      const o = new gt(); o.setAttribute("position", new Qe(pos, 3)); o.setAttribute("normal", new Qe(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return o; };
    const uvOf = (g, CV) => { const a = g.attributes.position, uv = new Float32Array(a.count * 2), m = CV.m; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i); uv[i * 2] = (m[0] * x + m[2] * z + m[4]) / CV.px; uv[i * 2 + 1] = 1 - (m[1] * x + m[3] * z + m[5]) / CV.px; } g.setAttribute("uv", new Ct(uv, 2)); return g; };
    // 下雨：路面、院坝、泥地变深，低的地方积水映着天
    const WETU = { uWet: E.ENVU.uWet, uSkyW: { value: new Be(0xdfe6ea) } };
    const wetFrag = (fs, P9, fn, amt) => "uniform float uWet; uniform vec3 uSkyW; float wetP = 0.0;\n" + fs.replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        if (uWet > 0.01) { diffuseColor.rgb *= 1.0 - 0.3 * uWet; float pn = ${fn}(${P9} * 0.23 + 11.0) * 0.6 + ${fn}(${P9} * 0.8 + 3.0) * 0.4; wetP = uWet * uWet * ${amt} * smoothstep(0.66, 0.72, pn) * (1.0 - 0.8 * smoothstep(40.0, 170.0, length(vViewPosition))); roughnessFactor = mix(roughnessFactor, 0.4, uWet * 0.6); }`)
      .replace("#include <opaque_fragment>", `if (wetP > 0.0) { float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.0); outgoingLight = mix(outgoingLight * (1.0 - 0.35 * wetP), uSkyW * vec3(0.56, 0.6, 0.66), wetP * (0.25 + 0.5 * fr)); }
        #include <opaque_fragment>`);
    const mkG = (map) => { const gmat = P(0xffffff, { map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 1 });
    gmat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, WETU);
      sh.vertexShader = "varying vec3 vgP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvgP = (modelMatrix * vec4(position,1.0)).xyz + vec3(uOrg.x, 0.0, uOrg.y);");
      sh.fragmentShader = `varying vec3 vgP; float vh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x),f.y);}\n` + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        { vec2 p = vgP.xz; float fd = 1.0 - smoothstep(10.0, 40.0, length(vViewPosition)); diffuseColor.rgb *= 0.9 + 0.2 * vn2(p * 1.7); diffuseColor.rgb *= 1.0 + fd * (0.22 * vn2(p * 9.0) + 0.16 * vn2(p * 31.0) - 0.19); diffuseColor.a *= smoothstep(0.02, 0.3, diffuseColor.a * (0.8 + 0.4 * vn2(p * 2.3))); }`);
      sh.fragmentShader = wetFrag(sh.fragmentShader, "vgP.xz", "vn2", "0.4");
    };
    return gmat; };
    const gm = new B(uvOf(within(GND, VIL.P0), CIN), mkG(CIN.t)); gm.position.y = 0.0225; gm.receiveShadow = true; gm.renderOrder = -1; G.add(keepE(gm));
    const gm2 = new B(uvOf(GND.clone(), COUT), mkG(COUT.t)); gm2.position.y = 0.01; gm2.renderOrder = -2; G.add(keepE(gm2));

    /* ---------- 路 ---------- */
    const CMASK = mkCv(LOW && PL ? 512 : 1024); // 白 = 水泥路，黑 = 土路
    { fit(CMASK, P4); const c = CMASK.c.getContext("2d"); c.fillStyle = "#000"; c.fillRect(0, 0, CMASK.px, CMASK.px); c.setTransform(...CMASK.m); c.lineJoin = "round"; concrete(c, "#fff"); CMASK.t.colorSpace = ""; CMASK.t.needsUpdate = true; }
    const RSN = { value: 0 }, roadMats = [];
    const mkRoad = (force) => { // force：-1 看分布图，0 水泥，1 土路
      const m = P(Si.road, { side: 2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 }), M6 = CMASK.m.map((v) => v / CMASK.px); if (PL === 1) { const [ox, oz] = VIL3.OFF; M6[4] -= M6[0] * ox + M6[2] * oz; M6[5] -= M6[1] * ox + M6[3] * oz; } /* 着色器里一律用咱村坐标 */
      const U = { uMk: { value: CMASK.t }, uMa: { value: new w(M6[0], M6[2], M6[4]) }, uMb: { value: new w(M6[1], M6[3], M6[5]) }, uMf: { value: force }, uSn: RSN, uAge: E.AGE };
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U, WETU);
        sh.vertexShader = "varying vec3 rP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nrP = (modelMatrix * vec4(position,1.0)).xyz + vec3(uOrg.x, 0.0, uOrg.y);");
        sh.fragmentShader = "varying vec3 rP; uniform sampler2D uMk; uniform vec3 uMa, uMb; uniform float uMf, uSn; uniform sampler2D uAge; float jl(float d, float w, float fp) { return (1.0 - smoothstep(w * 0.5, w * 0.5 + fp, d)) * min(1.0, w / max(fp, 1e-4)); } float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y);}\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
          { vec3 h1 = vec3(rP.xz, 1.0); float dirt = uMf >= 0.0 ? uMf : 1.0 - texture2D(uMk, vec2(dot(uMa, h1), 1.0 - dot(uMb, h1))).r;
            dirt = smoothstep(0.25, 0.75, dirt + (rn(rP.xz * 1.6) - 0.5) * 0.5);
            float n1 = rn(rP.xz * 0.35), n2 = rn(rP.xz * 5.0), n3 = rn(rP.xz * 0.9 + 7.0);
            vec3 A1 = texture2D(uAge, rP.xz * 0.047).rgb, A2 = texture2D(uAge, rP.xz * 0.21 + 0.43).rgb, A3 = texture2D(uAge, rP.zx * 0.0125 + 0.2).rgb; float near = 1.0 - smoothstep(18.0, 70.0, length(vViewPosition));
            // 水泥路：发白、一块一块深浅不同，伸缩缝、裂缝，起皮露石子，补过的疤，车轮压出来的两道
            vec3 cc = diffuseColor.rgb * vec3(1.17, 1.13, 1.04) * (0.84 + 0.30 * A1.r) * (0.90 + 0.20 * mix(0.5, A2.g, near)); float mainR = step(abs(rP.z + 7.7), 2.75) * step(-62.0, rP.x) * step(rP.x, 178.0);
            // 伸缩缝：细细一道，积了灰，断断续续
            float sx = rP.x / 4.6, brk = (0.25 + 0.75 * smoothstep(0.34, 0.62, A2.r)) * (1.0 - 0.7 * uSn), js = jl((0.5 - abs(fract(sx) - 0.5)) * 4.6, 0.016, fwidth(rP.x) * 1.2) * brk, mid = jl(abs(rP.z + 7.7 + 0.02 * (A2.r - 0.5)), 0.012, fwidth(rP.z) * 1.2) * brk * 0.7;
            cc *= mix(1.0, 0.96 + 0.06 * rh(vec2(floor(sx + 0.5), step(rP.z, -7.7))), mainR);
            float lane = mainR * (exp(-pow((abs(rP.z + 7.7) - 1.05) / 0.42, 2.0))); cc *= 1.0 - 0.07 * lane;
            float spall = smoothstep(0.66, 0.70, A1.r * 0.62 + A2.r * 0.42 + 0.05 * (A2.g - 0.5)); vec3 stone = mix(vec3(0.27, 0.24, 0.20), vec3(0.50, 0.47, 0.42), smoothstep(0.35, 0.75, texture2D(uAge, rP.xz * 0.9).g)); cc = mix(cc, stone, spall * 0.72);
            cc = mix(cc, cc * vec3(0.72, 0.74, 0.78), smoothstep(0.775, 0.785, A3.r + 0.03 * (A2.r - 0.5)) * 0.8); // 后来补的一块
            cc = mix(cc, cc * vec3(0.80, 0.70, 0.56), 0.75 * smoothstep(0.42, 0.72, A1.r * 0.4 + n3 * 0.55)); // 带上来的泥
            cc *= 1.0 - max(0.34 * max(js, mid) * mainR, 0.44 * (1.0 - 0.5 * uSn) * max(A1.b, 0.75 * A2.b * step(0.52, A1.r)) * near);
            vec3 dd = diffuseColor.rgb * mix(vec3(1.3, 1.1, 0.8), vec3(1.02, 0.98, 0.92), uSn) * (0.8 + 0.3 * n1) * (0.88 + 0.2 * n2) * (0.92 + 0.14 * rn(rP.xz * 14.0)); dd *= 1.0 - 0.16 * smoothstep(0.55, 0.9, n3); dd = mix(dd, dd * 0.68, smoothstep(0.62, 0.72, A1.r * 0.6 + A2.r * 0.42) * 0.8); dd = mix(dd, vec3(0.42, 0.37, 0.30), 0.5 * near * step(0.86, texture2D(uAge, rP.xz * 0.62).g)); // 坑洼、石子
            diffuseColor.rgb = mix(cc, dd, dirt); }`);
        sh.fragmentShader = wetFrag(sh.fragmentShader, "rP.xz", "rn", "0.9");
      };
      roadMats.push(m); return m;
    };
    const roadMat = mkRoad(-1);
    const smooth = (ps) => { if (ps.length < 3) return ps; const o = [ps[0]]; for (let i = 0; i < ps.length - 1; i++) { const a = ps[Math.max(0, i - 1)], b = ps[i], c = ps[i + 1], d = ps[Math.min(ps.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 3)); for (let k = 1; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } return o; };
    const ribbon = (ps, wd2, y) => { const pos = [], idx = [], nor = []; ps.forEach((p, i) => { const a = ps[Math.max(0, i - 1)], b = ps[Math.min(ps.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, k = (wd2 / 2) * (1 + 0.05 * Math.sin(i * 1.7)); pos.push(p[0] + nx * k, y, p[1] + nz * k, p[0] - nx * k, y, p[1] - nz * k); nor.push(0, 1, 0, 0, 1, 0); if (i) { const o = i * 2; idx.push(o - 2, o, o - 1, o - 1, o, o + 1); } }); const g = new gt(); g.setAttribute("position", new Qe(pos, 3)); g.setAttribute("normal", new Qe(nor, 3)); g.setAttribute("uv", new Qe(pos.map((_, i) => 0).slice(0, (pos.length / 3) * 2), 2)); g.setIndex(idx); return g; };
    {
      const m = new B(splitHill($l(VIL.RP.map((g) => flat(g, 0.04)))), roadMat); m.receiveShadow = true; m.name = "roads"; G.add(keepE(m));
      // 底板外面：每条路接着往远处走
      const far = (gs, mat) => { if (!gs.length) return; const f = new B($l(gs), mat); f.name = "roadsFar"; FARG.add(f); }, rb = (r5) => ribbon(smooth(r5.slice(1)), r5[0], 0.04).toNonIndexed();
      const [ox9, oz9] = PL === 1 ? VIL3.OFF : [0, 0], outJ = (p) => !VIL.inQuad(VIL3.P, p[0] + ox9, p[1] + oz9, 2.5); VIL.RO = VIL.RO.filter((g) => outJ([g[0].reduce((a, b) => a + b[0], 0) / g[0].length, g[0].reduce((a, b) => a + b[1], 0) / g[0].length])); { const k9 = VIL.RE.map((r5) => outJ(r5[4])); VIL.RC = VIL.RC.filter((i) => k9[i]).map((i) => k9.slice(0, i).filter(Boolean).length); VIL.RE = VIL.RE.filter((_, i) => k9[i]); }
      far(VIL.RO.map((g) => splitHill(flat(g, 0.04))), roadMat); far(VIL.RE.filter((_, i) => VIL.RC.includes(i)).map(rb), mkRoad(0)); far(VIL.RE.filter((_, i) => !VIL.RC.includes(i)).map(rb), mkRoad(1));
      // 路边的泥土、草皮盖上路沿，边是啃过的，不是一条直线
      { const ep = [], eu = [], ei2 = []; for (const g of VIL.RP) for (const [hi9, ps] of g.entries()) { let u = R0() * 90, A = 0; ps.forEach((a, i) => { const b = ps[(i + 1) % ps.length]; A += a[0] * b[1] - b[0] * a[1]; }); const n = ps.length, o = ep.length / 3, nm = ps.map((p, i) => { const a = ps[(i + n - 1) % n], b = ps[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); for (let i = 0; i <= n; i++) { const p = ps[i % n], q = nm[i % n], sg = (A > 0 ? 1 : -1) * (hi9 ? -1 : 1); if (i) u += Math.hypot(p[0] - ps[i - 1][0], p[1] - ps[i - 1][1]); for (const [d, v] of [[-0.85, 0], [1.05, 1]]) { ep.push(p[0] + q[0] * d * sg, 0.041, p[1] + q[1] * d * sg); eu.push(u, v); } if (i) { const k = o + i * 2; sg > 0 ? ei2.push(k - 2, k - 1, k, k - 1, k + 1, k) : ei2.push(k - 2, k, k - 1, k - 1, k, k + 1); } } }
        const g = new gt(); g.setAttribute("position", new Qe(ep, 3)); g.setAttribute("uv", new Qe(eu, 2)); g.setAttribute("normal", new Qe(ep.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(ei2);
        const em = P(0xffffff, { transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -10 }); em.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, WETU, { uAge: E.AGE }); sh.vertexShader = "varying vec2 eU; varying vec3 eP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\neU = uv; eP = position;"); sh.fragmentShader = "varying vec2 eU; varying vec3 eP; uniform sampler2D uAge; uniform float uWet;\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
          { vec3 A1 = texture2D(uAge, eP.xz * 0.055 + 0.11).rgb, A2 = texture2D(uAge, eP.xz * 0.24).rgb; float in1 = A1.r * 0.62 + A2.r * 0.38 + 0.12 * (A2.g - 0.5), a = smoothstep(eU.y - 0.05, eU.y + 0.05, in1 * 0.92 + 0.02) * smoothstep(0.0, 0.22, eU.y + 0.14 * A2.r); // 越往路中间越少
            diffuseColor.rgb *= (0.78 + 0.36 * A2.r) * (0.86 + 0.28 * A2.g) * (1.0 - 0.3 * uWet); diffuseColor.a = a * 0.96; if (a < 0.02) discard; }`); };
        const e9 = new B(splitHill(g), em); e9.receiveShadow = true; e9.renderOrder = 1; e9.name = "roadEdge"; G.add(keepE(e9)); onSeason.push((s) => em.color.setHex({ spring: 0xa08f62, summer: 0x94885c, autumn: 0xaa9366, winter: 0xa28a62, snow: 0xd9d7d0 }[s] || 0xaa9366)); }
      // 大门口到马路的土路，跟院子前面那块地是一样的土
      if (!PL) { const d = new B(new xe(16.2, 0.0195, 5.704).translate(4.5, 0.00975, -2.848), Fi(15920354)); d.receiveShadow = true; d.castShadow = false; G.add(d); Nr(d); }
    }

    let yardMat = null;
    /* ---------- 水泥院坝：伸缩缝、水渍用着色器画，近看边是直的 ---------- */
    {
      const pos = [], uv = [], nor = [], idx = [], asz = [];
      VIL.Y.forEach((y, k) => { if (y[5] === 2) return; const c = cornersOf(y[0], y[1], y[2], y[3], y[4]), o = pos.length / 3, h = 0.028 + (k % 4) * 0.0008; c.forEach(([x, z]) => { pos.push(x, h, z); nor.push(0, 1, 0); }); uv.push(0, 0, y[2], 0, y[2], y[3], 0, y[3]); for (let q = 0; q < 4; q++) asz.push(y[2], y[3]); idx.push(o, o + 2, o + 1, o, o + 3, o + 2); });
      const g = new gt(); g.setAttribute("position", new Qe(pos, 3)); g.setAttribute("normal", new Qe(nor, 3)); g.setAttribute("uv", new Qe(uv, 2)); g.setAttribute("aSz", new Qe(asz, 2)); g.setIndex(idx);
      const m = P(0xcdc4b0, { side: 2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 });
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, WETU, { uAge: E.AGE, uSn: RSN });
        sh.vertexShader = "attribute vec2 aSz; varying vec2 yU, yS; varying vec3 yP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nyU = uv; yS = aSz; yP = (modelMatrix * vec4(position,1.0)).xyz + vec3(uOrg.x, 0.0, uOrg.y);");
        sh.fragmentShader = "varying vec2 yU, yS; varying vec3 yP; uniform sampler2D uAge; uniform float uSn; float jl(float d, float w, float fp) { return (1.0 - smoothstep(w * 0.5, w * 0.5 + fp, d)) * min(1.0, w / max(fp, 1e-4)); } float yh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float yn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(yh(i),yh(i+vec2(1,0)),f.x),mix(yh(i+vec2(0,1)),yh(i+vec2(1,1)),f.x),f.y);}\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
          { vec2 cell = floor(yU / 3.6), q = abs(fract(yU / 3.6) - 0.5) * 3.6; float ln = max(jl(1.8 - q.x, 0.014, fwidth(yU.x) * 1.2), jl(1.8 - q.y, 0.014, fwidth(yU.y) * 1.2)) * (1.0 - uSn);
            vec3 A1 = texture2D(uAge, yP.xz * 0.06 + 0.61).rgb, A2 = texture2D(uAge, yP.xz * 0.27).rgb; float near = 1.0 - smoothstep(18.0, 70.0, length(vViewPosition)); vec2 e2 = min(yU, yS - yU); float ed = min(e2.x, e2.y);
            if (ed < 0.42 * smoothstep(0.42, 0.8, A2.r) + 0.05 * A2.g - 0.02) discard; // 边角磕掉了，不是一条直线
            vec3 c = diffuseColor.rgb * (0.94 + 0.07 * yh(cell)) * (0.80 + 0.34 * A1.r) * (0.92 + 0.16 * mix(0.5, A2.g, near));
            c = mix(c, c * vec3(0.66, 0.62, 0.52), 0.8 * smoothstep(0.55, 0.72, A1.r * 0.55 + A2.r * 0.5)); float ring = abs(A1.r - 0.45); c *= 0.9 + 0.1 * smoothstep(0.0, 0.04, ring);
            c = mix(c, vec3(0.30, 0.32, 0.17), 0.55 * (1.0 - smoothstep(0.0, 1.1, ed)) * smoothstep(0.4, 0.75, A2.r)); c = mix(c, vec3(0.42, 0.34, 0.23), 0.45 * (1.0 - smoothstep(0.1, 0.9, ed)));
            c *= 1.0 - 0.44 * (1.0 - 0.8 * uSn) * max(A1.b, 0.7 * A2.b * step(0.5, A1.r)) * near; ln *= 0.25 + 0.75 * smoothstep(0.34, 0.62, A2.r); c *= 1.0 - 0.32 * ln; diffuseColor.rgb = c; }`);
        sh.fragmentShader = wetFrag(sh.fragmentShader, "yP.xz", "yn2", "0.7");
      };
      yardMat = m; const mesh = new B(splitHill(g), m); mesh.receiveShadow = true; G.add(mesh);
      onSeason.push((s) => m.color.set((PAL[s] || PAL.autumn).y));
    }

    /* ---------- 水塘 ---------- */
    const WATER = -0.78, BANKS = [], PLV = PONDS.map((p, i) => (VIL.W[i][0] === "c" ? -2.25 : Math.min(...p.map((a) => HILL(a[0], a[1]))) + WATER)); // 每个塘的水面高（真实高度）；顶点里先减掉地势，显卡再加回来，水面就是平的
    const WU = { uT: E.U.time, uSky: { value: new Be(0xdfe6ea) }, uSkyH: { value: new Be(0xdfe6ea) }, uSkyZ: { value: new Be(0x6fa0d8) }, uSun: { value: new w(0, 1, 0) }, uSunC: { value: new Be(0) }, uWind: E.U.wind, uRain: { value: 0 }, uIce: { value: 0 }, uAge: E.AGE, uWn: { value: null }, uSd: { value: null }, uRef: { value: null }, uTM: { value: new ft() }, uRefY: { value: 999 }, uNight: { value: 0 }, uPlant: { value: new Be(0x7f9a48) }, uPk: { value: 1 } }, waters = [];
    { // 风吹的水纹：几十道长短、方向不一的小波叠起来，存成一张无缝的坡度图
      const N = 256, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), im = x.createImageData(N, N), d = im.data, r = rnd(3107), wv = []; for (let i = 0; i < (LOW ? 22 : 34); i++) { const k = 2 + Math.pow(r(), 1.5) * 30, a = (r() + r() + r() - 1.5) * 1.5, p = Math.round(Math.cos(a) * k), q = Math.round(Math.sin(a) * k); if (!p && !q) continue; const kk = Math.hypot(p, q); wv.push([p, q, r() * TAU, Math.pow(kk, -0.62), kk]); }
      const gx = new Float32Array(N * N), gz = new Float32Array(N * N); let mx = 0; for (const [p, q, ph, am, kk] of wv) for (let j2 = 0; j2 < N; j2++) for (let i = 0; i < N; i++) { const v = Math.cos(((p * i + q * j2) / N) * TAU + ph) * am, o = j2 * N + i; gx[o] += (v * p) / kk; gz[o] += (v * q) / kk; } for (let o = 0; o < N * N; o++) mx = Math.max(mx, Math.abs(gx[o]), Math.abs(gz[o]));
      for (let o = 0; o < N * N; o++) { d[o * 4] = 128 + (gx[o] / mx) * 127; d[o * 4 + 1] = 128 + (gz[o] / mx) * 127; d[o * 4 + 2] = 128; d[o * 4 + 3] = 255; } x.putImageData(im, 0, 0); const t = new zs(c); t.wrapS = t.wrapT = ds; t.anisotropy = 4; t.colorSpace = ""; WU.uWn.value = t; }
    const SDC = [], SDM = 9; { // 每个塘一格：离岸几米（浅水、浮萍、泥色都按它来）
      const N = LOW ? 64 : 128, K = Math.ceil(Math.sqrt(PONDS.length)), c = document.createElement("canvas"); c.width = c.height = N * K; const x = c.getContext("2d"), im = x.createImageData(N * K, N * K), d = im.data;
      PONDS.forEach((p, i) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, A = 0; p.forEach((a, k) => { const b = p[(k + 1) % p.length]; x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); z0 = Math.min(z0, a[1]); z1 = Math.max(z1, a[1]); A += a[0] * b[1] - b[0] * a[1]; }); const L = Math.max(x1 - x0, z1 - z0) * 1.04, cx = (x0 + x1) / 2 - L / 2, cz = (z0 + z1) / 2 - L / 2, ox = (i % K) * N, oz = Math.floor(i / K) * N;
        SDC.push([ox / (N * K), oz / (N * K), 1 / K / L, cx, cz, Math.min(1, Math.sqrt(Math.abs(A) / 2) / 22)]);
        const cut9 = (a, b) => { if (VIL.W[i][0] !== "c") return false; const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; return !VIL.CE.some((l) => { for (let q = 1; q < l.length; q++) { const u = l[q - 1], v = l[q], ex = v[0] - u[0], ez = v[1] - u[1], t = Math.max(0, Math.min(1, ((x - u[0]) * ex + (z - u[1]) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(x - u[0] - ex * t, z - u[1] - ez * t) < 6) return true; } return false; }); }; // 水渠两头是断面，不算岸
        const E9 = p.map((a, k) => [a, p[(k + 1) % p.length]]).filter(([a, b]) => !cut9(a, b)).map(([a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1]; return [a[0], a[1], dx, dz, 1 / (dx * dx + dz * dz || 1)]; });
        for (let j2 = 0; j2 < N; j2++) for (let i2 = 0; i2 < N; i2++) { const X9 = cx + ((i2 + 0.5) / N) * L, Z9 = cz + ((j2 + 0.5) / N) * L; let m = SDM * SDM; for (const e of E9) { const px = X9 - e[0], pz = Z9 - e[1], t = Math.max(0, Math.min(1, (px * e[2] + pz * e[3]) * e[4])), ex = px - e[2] * t, ez = pz - e[3] * t, q = ex * ex + ez * ez; if (q < m) m = q; } const o = ((oz + j2) * N * K + ox + i2) * 4; d[o] = d[o + 1] = d[o + 2] = inPoly(X9, Z9, p) ? (Math.sqrt(m) / SDM) * 255 : 0; d[o + 3] = 255; } });
      x.putImageData(im, 0, 0); const t = new zs(c); t.generateMipmaps = false; t.minFilter = 1006; t.flipY = false; t.colorSpace = ""; WU.uSd.value = t; }
    for (const k of ["w", "d", "a", "c"]) { // c = 水渠
      const gs = VIL.W.filter((w3) => w3[0] === k).map((w3) => new Uo(new Lo(w3.slice(1).map(([x, z]) => new oe(x, -z))), { depth: 0.02, bevelEnabled: false }).rotateX(-Math.PI / 2).toNonIndexed());
      if (!gs.length) continue; VIL.W.filter((w3) => w3[0] === k).forEach((w3, i) => { const p = gs[i].attributes.position, wi = VIL.W.indexOf(w3), L0 = PLV[wi], S9 = SDC[wi], aq = new Float32Array(p.count * 4); for (let j = 0; j < p.count; j++) { const x = p.getX(j), z = p.getZ(j); p.setY(j, p.getY(j) + L0 - HILL(x, z)); aq.set([S9[0] + (x - S9[3]) * S9[2], S9[1] + (z - S9[4]) * S9[2], L0 + 0.02, S9[5]], j * 4); } gs[i].setAttribute("aQ", new Ct(aq, 4)); });
      const cs = { w: [0x8a7e58, 0x46553f], d: [0x6b6a4a, 0x303d33], a: [0x6f7048, 0x39472f], c: [0x8c8a66, 0x3c5a50] }[k], cov = { w: 0.1, d: 0.3, a: 0.93, c: 0 }[k];
      const m = P(cs[1], { roughness: 0.9, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }), U = { uShal: { value: new Be(cs[0]) }, uCov: { value: cov }, uFl: { value: new oe(0, 0) } }; m.userData.k = k; if (k === "c") { U.uFl.value.set(0.5314, 0.8471).multiplyScalar(0.55); U.uIce = { value: 0 }; } // 水渠的水往东流，冬天也不上冻
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, WU, U);
        sh.vertexShader = "attribute vec4 aQ; varying vec4 wQ; varying vec3 wP; varying vec4 wR; uniform mat4 uTM;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nwP = (modelMatrix * vec4(position, 1.0)).xyz; wP.y = aQ.z; wQ = aQ; wR = uTM * vec4(wP, 1.0);");
        sh.fragmentShader = `varying vec4 wQ, wR; varying vec3 wP; uniform vec2 uFl; uniform float uT, uWind, uRain, uIce, uRefY, uCov, uNight, uPk; uniform vec3 uSkyH, uSkyZ, uSun, uSunC, uShal, uPlant; uniform sampler2D uAge, uWn, uSd, uRef;
          float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} vec2 wN2; float wSd, wPl, wF; vec3 wA1, wA2;
          vec2 rings(vec2 p, float t) { vec2 n = vec2(0.0); for (int i = 0; i < 2; i++) { vec2 q = p * (1.15 + 0.6 * float(i)) + float(i) * 7.3, c = floor(q), f = fract(q) - 0.5; float h0 = wh(c + 3.1), a = t * 1.25 + h0 * 7.0, k = floor(a), tt = fract(a); vec2 o = (vec2(wh(c + k * 0.37), wh(c.yx + k * 0.71)) - 0.5) * 0.45, d = f - o; float r = length(d), w9 = r - tt * 0.42; n += d / max(r, 0.02) * sin(w9 * 62.0) * exp(-abs(w9) * 24.0) * (1.0 - tt); } return n; }\n` + sh.fragmentShader
          .replace("#include <color_fragment>", `#include <color_fragment>
            { vec2 p = wP.xz; wSd = texture2D(uSd, wQ.xy).r * ${SDM.toFixed(1)}; float wl = 1.05 * wQ.w, dep = max(0.0, wSd - wl); wA1 = texture2D(uAge, p * 0.021).rgb; wA2 = texture2D(uAge, p * 0.17 + 0.3).rgb; float dist = length(vViewPosition), near = 1.0 - smoothstep(14.0, 60.0, dist);
              float puff = smoothstep(0.30, 0.68, texture2D(uAge, p * 0.0085 + vec2(0.0035, 0.0021) * uT).r), amp = mix(0.22, 1.0, puff) * (0.45 + 1.7 * uWind) * smoothstep(0.0, 2.5, dep + 0.5); // 一片平一片皱
              vec2 pf = p - uFl * uT; vec2 a = texture2D(uWn, pf * 0.071 + uT * vec2(0.013, 0.006)).rg * 2.0 - 1.0, b = texture2D(uWn, vec2(pf.x * 0.8 + pf.y * 0.6, pf.y * 0.8 - pf.x * 0.6) * 0.19 + uT * vec2(0.03, -0.011)).rg * 2.0 - 1.0, c = texture2D(uWn, pf * 0.53 - uT * vec2(-0.05, 0.03)).rg * 2.0 - 1.0; b = vec2(b.x * 0.8 - b.y * 0.6, b.x * 0.6 + b.y * 0.8);
              wN2 = (a * 0.55 + b * 0.45 + c * 0.38 * near) * amp * 0.17 * (1.0 - uIce); if (uRain > 0.02 && dist < 70.0) wN2 += rings(p, uT) * 0.22 * uRain * (1.0 - dist / 70.0);
              vec3 body = mix(uShal, diffuseColor.rgb, smoothstep(0.0, 3.2, dep + (wA1.r - 0.5) * 1.6)); body *= 0.82 + 0.36 * wA1.r; body = mix(body, body * vec3(1.12, 1.05, 0.82), wA2.r * 0.4);
              // 浮萍、水草、漂着的叶子：靠岸、背风的地方多
              float cv = uCov * uPk, f9 = wA1.r * 0.5 + wA2.r * 0.32 + 0.18 * texture2D(uAge, p * 0.9).g + 0.26 * exp(-dep * 0.55); wPl = smoothstep(1.02 - cv * 0.72, 1.07 - cv * 0.72, f9 + (cv > 0.8 ? 0.22 : 0.0)) * smoothstep(0.02, 0.2, dep);
              float speck = step(1.0 - 0.05 * uPk, wh(floor(p * 9.0))) * step(0.5, wA2.r) * near * exp(-dep * 0.22); wPl = max(wPl, speck * 0.9);
              diffuseColor.rgb = mix(body, uPlant * (0.72 + 0.5 * wA2.r) * (0.8 + 0.4 * texture2D(uAge, p * 1.7).g), wPl);
              diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.42, 0.47, 0.49), vec3(0.74, 0.77, 0.79), smoothstep(0.3, 0.7, wA1.r * 0.6 + wA2.r * 0.4)) * (1.0 - 0.35 * wA1.b), uIce * smoothstep(-0.1, 0.5, 0.9 - dep * 0.12 + wA1.r * 0.5));
              diffuseColor.a = max(smoothstep(-0.12, 0.72 * wQ.w, wSd - wl) * 0.94 + 0.06, uIce); }`)
          .replace("#include <opaque_fragment>", `{ vec3 V2 = normalize(cameraPosition - wP), N2 = normalize(vec3(-wN2.x, 1.0, -wN2.y)); float ct = max(dot(N2, V2), 0.03); wF = 0.025 + 0.93 * pow(1.0 - ct, 4.2); vec3 R2 = reflect(-V2, N2); R2.y = abs(R2.y);
            vec3 sky = mix(uSkyH, uSkyZ, pow(clamp(R2.y, 0.0, 1.0), 0.5)); float seen = 0.0;
            if (abs(wQ.z - uRefY) < 0.05) { vec2 u = wR.xy / wR.w, o = -wN2 * vec2(0.55, 1.0) * (0.35 + 0.5 * min(1.0, 14.0 / max(4.0, wR.w))); vec4 t1 = texture2D(uRef, u + o), t2 = texture2D(uRef, u + o * 1.8 + vec2(0.0, 0.006)), t3 = texture2D(uRef, u + o * 0.4 - vec2(0.0, 0.006)); vec4 t = t1 * 0.5 + t2 * 0.25 + t3 * 0.25; sky = t.rgb + sky * (1.0 - t.a); seen = 1.0; }
            else sky = mix(vec3(0.045, 0.06, 0.035) * (1.0 - 0.9 * uNight), sky, smoothstep(0.015, 0.13, R2.y + 0.03 * (wA1.r - 0.5))); // 远处的塘：岸上树影压着水边
            float k = wF * (1.0 - 0.86 * wPl) * (1.0 - 0.72 * uIce); outgoingLight = mix(outgoingLight, sky, clamp(k, 0.0, 0.95));
            float sp = pow(max(dot(R2, uSun), 0.0), 420.0) * 7.0 + pow(max(dot(R2, uSun), 0.0), 60.0) * 0.10; outgoingLight += uSunC * sp * (1.0 - wPl) * (1.0 - uIce * 0.8); diffuseColor.a = max(diffuseColor.a, k * 0.9); }
          #include <opaque_fragment>`);
      };
      const mesh = new B($l(gs), m); mesh.receiveShadow = true; mesh.renderOrder = 1; mesh.name = "water"; G.add(mesh); waters.push(mesh);
    }
    // 水里的倒影：把镜头翻到水面底下再画一遍，只画近处那个塘（手机上小一点、隔一帧画一次）
    if (PL !== 2) { const MC = new Cn(45, 1, 0.1, 5200), sz = new oe(), cp = new w(), dv = new w(), up = new w(), tg = new w(), cl = new kt(), q4 = new kt(), vp = new kt(); let rt = null, fr = 0, on = false, busy = false;
      const PB = PONDS.map((p, i) => { let x = 0, z = 0; p.forEach((a) => { x += a[0] / p.length; z += a[1] / p.length; }); return [new ms(new w(x, PLV[i], z), Math.max(...p.map((a) => Math.hypot(a[0] - x, a[1] - z)))), i]; });
      const pick9 = () => { const H = X.walk ? LIFTW(Le.position.x, Le.position.z, true) : LIFTW(Rt.target.x, Rt.target.z); cp.copy(Le.position); cp.y += H; if (X.dio && !X.walk) return -1; let b = -1, bd = LOW ? 34 : 110; Le.updateMatrixWorld(); const fm = new ft().multiplyMatrices(Le.projectionMatrix, Le.matrixWorldInverse), F9 = new Da().setFromProjectionMatrix(fm); for (const [sp, i] of PB) { const d = Math.max(0, Math.hypot(sp.center.x - cp.x, sp.center.z - cp.z) - sp.radius) + Math.max(0, cp.y - PLV[i] - 14) * 2.2; if (d < bd && F9.intersectsSphere(sp)) { bd = d; b = i; } } return b; };
      const hideN = ["weeds", "windows", "glow", "roadEdge", "roadsFar"];
      const pass = (i) => { const y = PLV[i] + 0.02, r = LOW ? 0.34 : 0.6; wn.getDrawingBufferSize(sz); const W9 = Math.max(64, Math.round(sz.x * r)), H9 = Math.max(64, Math.round(sz.y * r)); if (!rt) { rt = new Ii(W9, H9, {}); rt.texture.colorSpace = Ht; WU.uRef.value = rt.texture; } else if (rt.width !== W9 || rt.height !== H9) rt.setSize(W9, H9);
        MC.projectionMatrix.copy(Le.projectionMatrix); MC.position.set(cp.x, 2 * y - cp.y, cp.z); Le.getWorldDirection(dv); up.set(0, 1, 0).applyQuaternion(Le.quaternion); tg.set(MC.position.x + dv.x, MC.position.y - dv.y, MC.position.z + dv.z); MC.up.set(up.x, -up.y, up.z); MC.lookAt(tg); MC.updateMatrixWorld();
        WU.uTM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(MC.projectionMatrix).multiply(MC.matrixWorldInverse);
        // 水面以下的不画
        { const n = new w(0, 1, 0).transformDirection(MC.matrixWorldInverse), p0 = new w(cp.x, y - 0.02, cp.z).applyMatrix4(MC.matrixWorldInverse); cl.set(n.x, n.y, n.z, -p0.dot(n)); const pm = MC.projectionMatrix.elements; q4.x = (Math.sign(cl.x) + pm[8]) / pm[0]; q4.y = (Math.sign(cl.y) + pm[9]) / pm[5]; q4.z = -1; q4.w = (1 + pm[10]) / pm[14]; cl.multiplyScalar(2 / cl.dot(q4)); pm[2] = cl.x; pm[6] = cl.y; pm[10] = cl.z + 1; pm[14] = cl.w; MC.projectionMatrixInverse.copy(MC.projectionMatrix).invert(); }
        const bg = Ae.background, r0 = wn.getRenderTarget(), hid = [], a0 = wn.getClearAlpha(), fg = Ae.fog; Ae.background = null; for (const n of [...waters, ...HID()]) if (n && n.visible) { n.visible = false; hid.push(n); }
        wn.getClearColor(cc9); wn.setClearColor(0, 0); wn.setRenderTarget(rt); wn.clear(); try { r1.call(wn, Ae, MC); } finally { wn.setRenderTarget(r0); wn.setClearColor(cc9, a0); Ae.background = bg; for (const n of hid) n.visible = true; } WU.uRefY.value = y; };
      window.__wref = () => ({ rt, on, y: WU.uRefY.value }); const cc9 = new Be(); let HL = null; const HID = () => { if (!HL || fr % 240 === 0) { HL = [ss]; Ae.traverse((o) => { if (hideN.includes(o.name) || o.userData.noref) HL.push(o); }); } return HL; };
      const r1 = wn.render; wn.render = function (sc2, cam, ...a) { if (sc2 === Ae && cam === Le && !busy && (window.__pl || 0) === PL) { busy = true; try { fr++; if (!LOW || fr % 2 || !on) { const i = Math.abs(window.__qlv || 0) > 1 && LOW ? -1 : pick9(); on = i >= 0; if (on) pass(i); else WU.uRefY.value = 999; } } finally { busy = false; } } return r1.call(wn, sc2, cam, ...a); }; }
    { // 塘边的土坡：岸上一圈踩实的土，往下是斜坡，水边一道湿泥
      const pos = [], idx = [], cols = { n: [], g: [], s: [] }, nr = rnd(515), step = LOW ? 3.2 : 2.1;
      const pal = { n: [0x9a855f, 0x947e58, 0x8a7350, 0x65543b, 0x453a2a], g: [0x7f8a4e, 0x7a8845, 0x7c7549, 0x615437, 0x453a2a], s: [0xe2e3e2, 0xdadcdd, 0xa9a59c, 0x5b544a, 0x35312b] }, hc = {}; for (const k in pal) hc[k] = pal[k].map(hx);
      PONDS.forEach((p0, wi2) => {
        let A = 0; p0.forEach((a, i) => { const b = p0[(i + 1) % p0.length]; A += a[0] * b[1] - b[0] * a[1]; });
        const ps = []; p0.forEach((a, i) => { const b = p0[(i + 1) % p0.length], n = Math.max(1, Math.round(len2(a, b) / step)); for (let k = 0; k < n; k++) ps.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); { // 桥头那儿不挡
          const cut3 = (u, v) => { for (const q2 of VIL.BR || []) if (len2(u, q2) < 0.7) { const l = len2(u, v); return [u[0] + ((v[0] - u[0]) * 1.75) / l, u[1] + ((v[1] - u[1]) * 1.75) / l]; } return u; }, u1 = cut3(a, b), v1 = cut3(b, a); SEGS.push([u1[0], u1[1], v1[0], v1[1]]); } });
        const n = ps.length, o = pos.length / 3, sg = A > 0 ? 1 : -1, deep = Math.min(1, Math.sqrt(Math.abs(A) / 2) / 22), w1 = nr() * 9, w2 = nr() * 9;
        ps.forEach((p, i) => {
          const a = ps[(i + n - 1) % n], b = ps[(i + 1) % n], l = len2(a, b) || 1, nx = (-(b[1] - a[1]) / l) * sg, nz = ((b[0] - a[0]) / l) * sg, u = (i / n) * TAU;
          const m = (0.95 + 0.28 * Math.sin(u * 7 + w1) + 0.2 * Math.sin(u * 17 + w2) + (nr() - 0.5) * 0.25) * deep, out = Math.max(0.1, Math.min(1.0, roadDist(p[0], p[1]) - 0.12)), j3 = (nr() - 0.5) * 0.06;
          const T0 = HILL(p[0], p[1]), Lw = PLV[wi2], ex2 = 1 + (T0 + WATER - Lw) * 0.8; // 塘在坡上时，高的那边岸坡长一些
          [[out + 0.12, T0 - 0.16], [out, T0 + 0.03], [out * 0.35, T0 + 0.05 + 0.05 * out + j3], [-0.3 * m * ex2, T0 - 0.24 - (ex2 - 1) * 0.4 + j3], [-1.35 * m * ex2, Lw - 0.14], [-2.9 * m * ex2, Lw - 0.92]].forEach(([d, y0], k) => { const X9 = p[0] - nx * d, Z9 = p[1] - nz * d; pos.push(X9, y0 - HILL(X9, Z9), Z9); const v = 0.88 + nr() * 0.24; for (const c in cols) cols[c].push(...hc[c][Math.max(0, k - 1)].map((q2) => q2 * v)); });
          BANKS.push([p[0], p[1], nx, nz, m, wi2, out]);
          if (VIL.W[wi2][0] === "c") return; // 水渠的坡是水泥板砌的，在 laoye.js 里
          for (let k = 0; k < 5; k++) { const c = o + i * 6 + k, d = o + ((i + 1) % n) * 6 + k; sg > 0 ? idx.push(c, c + 1, d, d, c + 1, d + 1) : idx.push(c, d, c + 1, d, d + 1, c + 1); }
        });
      });
      const g = new gt(); g.setAttribute("position", new Qe(pos, 3)); const ca = {}; for (const c in cols) ca[c] = new Qe(cols[c], 3); g.setAttribute("color", ca.n); g.setIndex(idx); g.computeVertexNormals();
      const m = P(0xffffff, { vertexColors: true, side: 2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 }), bm = new B(g, m); bm.receiveShadow = true; bm.name = "banks"; G.add(bm);
      onSeason.push((s) => { const sn2 = s === "snow"; g.setAttribute("color", sn2 ? ca.s : s === "summer" || s === "spring" ? ca.g : ca.n); WU.uIce.value = sn2 ? 1 : 0; WU.uPlant.value.setHex({ spring: 0x8fae52, summer: 0x7d9f42, autumn: 0x9a8a48, winter: 0x7d7450, snow: 0x9a9a8a }[s]); WU.uPk.value = { spring: 0.75, summer: 1, autumn: 0.9, winter: 0.5, snow: 0.2 }[s]; });
      const px9 = (bg, v) => { try { const im = bg.image, c = im.getContext("2d"), d = c.getImageData((im.width / 2) | 0, Math.min(im.height - 1, Math.floor(im.height * v)), 1, 1).data; return `rgb(${d[0]},${d[1]},${d[2]})`; } catch (e) { return null; } }; let st9 = 0, sk9 = null, sH = new Be(0xdfe6ea), sZ = new Be(0x6fa0d8);
      ticksA.push(() => { WU.uSky.value.copy(!X.dio && Ae.background && Ae.background.isColor ? Ae.background : X.dio ? new Be(0xa9bcc6) : Nh).multiplyScalar(1 - X.night * 0.9); WETU.uSkyW.value.copy(WU.uSky.value);
        const bg = Ae.background; if (X.dio) { sH.setHex(0xc3ccd0); sZ.setHex(0x8ea9bd); } else if (bg && bg.isColor) { sH.copy(bg); sZ.copy(bg).multiplyScalar(0.8); } else if (bg && (bg !== sk9 || st9++ > 40)) { sk9 = bg; st9 = 0; const a = px9(bg, 0.6), b = px9(bg, 0.04); a && sH.setStyle(a); b && sZ.setStyle(b); }
        const nk = bg && bg.isColor && !X.dio ? 1 : 1 - X.night * 0.92; WU.uSkyH.value.copy(sH).multiplyScalar(nk); WU.uSkyZ.value.copy(sZ).multiplyScalar(nk); WU.uNight.value = X.night; WU.uRain.value = X.rain; WU.uSun.value.copy(ri.position).sub(ri.target.position).normalize(); WU.uSunC.value.copy(ri.color).multiplyScalar(X.rain > 0 || X.weather === "阴" || X.weather === "下雪" ? 0.05 : ri.intensity * (1 - 0.8 * X.night)); });
    }

    /* ---------- 房子 ---------- */
    // 窗户、门灯：天擦黑陆续亮，睡觉时间各家不一样，早起的先亮。aL = [多黑才开, 几点以后开, 几点关, 早上几点开]，aK = 灯的颜色（0 黄灯泡 1 节能灯 2 看电视）
    const LTU = { uN: { value: 0 }, uH: { value: 9 }, uTm: E.U.time };
    const LON = "attribute vec4 aL; attribute float aK; uniform float uN, uH, uTm; varying float vOn, vKd; float lampOn() { float ev = step(12.0, uH) * smoothstep(aL.x - 0.05, aL.x + 0.05, uN) * smoothstep(aL.y - 0.02, aL.y + 0.02, uH) * (1.0 - smoothstep(aL.z - 0.02, aL.z + 0.02, uH)); float mo = (1.0 - step(12.0, uH)) * smoothstep(aL.w - 0.02, aL.w + 0.02, uH) * smoothstep(0.1, 0.3, uN); return max(ev, mo); }\n";
    const LCOL = "vec3 lampCol(float k, float t) { return k < 0.5 ? vec3(1.0, 0.62, 0.26) : k < 1.5 ? vec3(0.98, 0.9, 0.72) : vec3(0.42, 0.58, 0.95) * (0.75 + 0.25 * sin(t * 7.0) * sin(t * 2.3 + 1.0)); }\n";
    const WinB = () => { const a = { p: [], n: [], c: [], u: [], l: [], k: [] }, idx = []; return { a, n: () => idx.length / 3,
      quad(M, pts, c, l, k, vt = 1) { const o = a.p.length / 3, v = pts.map((p) => new w(...p).applyMatrix4(M)), n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize(); v.forEach((p, i) => { a.p.push(p.x, p.y, p.z); a.n.push(n.x, n.y, n.z); a.c.push(...c); a.u.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? vt : 0); a.l.push(...l); a.k.push(k); }); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); },
      geo() { const g = new gt(); for (const [k, nm, sz] of [["p", "position", 3], ["n", "normal", 3], ["c", "color", 3], ["u", "uv", 2], ["l", "aL", 4], ["k", "aK", 1]]) g.setAttribute(nm, new Qe(a[k], sz)); g.setIndex(idx); return g; } }; };
    const WIN = WinB(), GLOW = WinB(), rl = rnd(7070), OFF4 = [9, 99, 0, 99], CHIM = [], DOORS = [];
    const TILE = { g: [0x9c9488, 0xa59b8d, 0x928a80, 0x9a958c], t: [0x8a6a58, 0x7f6656, 0x94755f], o: [0xb0714e, 0xa56a4c, 0xb87a55], e: [0xa5604c, 0x9c5c4c], r: [0x8c524c, 0x935a52], b: [0x6e86ae, 0x8396b8], w: [0xd6d9d6, 0xdedfda], s: [0x958a7d, 0x877d72, 0x8f8a82] }; // 照卫星图取的色：旧瓦晒得发白，偏暖灰
    function vhouse(K, h, r, near, lite) {
      const [px, pz, L, W, yaw, st0, fl, cem] = h, M = new ft().makeRotationY(yaw).setPosition(px, 0, pz);
      const tiny = L * W < 34, lived = !tiny && st0 !== "s" && st0 !== "w" && !(st0 === "b" && fl < 2) && rl() < 0.92, thr = 0.3 + rl() * 0.5, offT = 20.2 + 2.6 * Math.pow(rl(), 0.75), mor = rl() < 0.42 ? 4.9 + rl() * 1.2 : 99, kd = rl() < 0.58 ? 0 : 1, tv = rl() < 0.5;
      const kit = tiny && L * W > 11 && rl() < 0.75 ? [0.22 + rl() * 0.3, 0, 18.7 + rl() * 1.1, rl() < 0.4 ? 5 + rl() * 0.8 : 99] : null; // 厨房：做饭时亮
      const x = L / 2, z = W / 2, two = fl > 1, shed = st0 === "s", steel = st0 === "w" || (st0 === "b" && !two), flat = st0 === "f";
      const H = two ? fl * 3.1 + 0.1 : shed ? 2.15 + r() * 0.3 : tiny ? 2.45 : steel ? 3.1 : 3.3;
      const pick = (a) => hx(a[(r() * a.length) | 0]);
      const rf5 = r(), cement = cem || (two && rf5 < 0.62), CEM = [0xa9a69e, 0x9f9c95, 0xb3b0a7, 0x989690]; // 楼房多半是水泥抹面，灰的；有的正面贴白瓷砖
      const wall = cement && (cem || rf5 < 0.4) ? pick(CEM) : two ? pick([0xe2ddd0, 0xd9d4c8, 0xe6dbc8, 0xd3d6d2]) : shed || st0 === "t" || st0 === "o" ? pick([0x99604c, 0x8f5a48, 0xa36f5b, 0x9c6652]) : pick([0xd8d0c0, 0x99604c, 0xcfc8ba, 0xa36f5b]);
      const side = cement ? pick(CEM) : two && r() < 0.3 ? hx(0xa86a52) : wall, trim = hx(0xc9c4b8), dark = hx(0x232a30), blue = hx(0x4d6f86), wood = hx(0x5a3a28), red = hx(0xa8281e), door = r() < 0.5 ? hx(0x7a2f26) : hx(0x5a4030);
      K.box(M, -x, x, 0, H, -z, z, side); K.box(M, -x, x, 0, H, z, z + 0.04, wall);
      K.box(M, -x - 0.03, x + 0.03, px < -58 ? -0.7 : 0, 0.45, -z - 0.03, z + 0.07, hx(0x8f8a80));
      const n = shed ? Math.max(1, Math.round(L / 6)) : tiny && L < 7 ? 1 : Math.min(7, Math.max(3, Math.round(L / 3.5)) | 1), bw = L / n;
      const win = (cx, y, ww, hh, zz, back, up) => {
        const s = back ? -1 : 1, z1 = zz * s, a = (p, q3) => (s > 0 ? [z1 + p, z1 + q3] : [z1 - q3, z1 - p]), _u = r();
        const q9 = rl(), li = !lived ? OFF4 : back ? (q9 < 0.35 ? [thr + 0.05, 18.6 + q9 * 3, offT + 0.2, 99] : OFF4) : up ? (q9 < 0.62 ? [thr, 19 + q9 * 2.4, Math.min(22.6, offT + 0.25), q9 < 0.2 ? mor : 99] : OFF4) : q9 < 0.8 ? [thr + q9 * 0.05, 0, offT - q9 * 0.5, mor] : OFF4;
        if (!lite) K.box(M, cx - ww / 2 - 0.08, cx + ww / 2 + 0.08, y - 0.08, y + hh + 0.08, ...a(-0.02, 0.05), trim, true);
        WIN.quad(M, (s > 0 ? [[-1, 0], [1, 0], [1, 1], [-1, 1]] : [[1, 0], [-1, 0], [-1, 1], [1, 1]]).map(([i, j]) => [cx + (i * ww) / 2, y + j * hh, z1 + s * 0.06]), two ? blue : dark, li, !back && !up && tv && Math.abs(cx) < bw * 1.2 && cx > 0 ? 2 : kd);
        if (near) { K.box(M, cx - 0.025, cx + 0.025, y, y + hh, ...a(0.05, 0.085), two ? hx(0xdfe2e2) : wood); K.box(M, cx - ww / 2, cx + ww / 2, y + hh * 0.66, y + hh * 0.66 + 0.04, ...a(0.05, 0.085), two ? hx(0xdfe2e2) : wood); }
        if (near || !(LOW || lite)) K.box(M, cx - ww / 2 - 0.14, cx + ww / 2 + 0.14, y - 0.16, y - 0.08, ...a(-0.02, 0.14), trim, true);
      };
      for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) {
        const cx = -x + bw * (i + 0.5), y = f * 3.1;
        if (shed) { K.box(M, cx - 0.45, cx + 0.45, 0.05, 1.85, z + 0.02, z + 0.07, door); continue; }
        if (steel) { K.box(M, cx - Math.min(1.5, bw * 0.4), cx + Math.min(1.5, bw * 0.4), 0.05, 2.5, z + 0.02, z + 0.07, i % 2 ? hx(0x8b949a) : hx(0x6f7a82)); continue; }
        if (f === 0 && i === n >> 1) {
          K.box(M, cx - 0.78, cx + 0.78, 0.1, 2.5, z + 0.02, z + 0.07, trim); K.box(M, cx - 0.66, cx + 0.66, 0.1, 2.35, z + 0.06, z + 0.09, door);
          for (const s of [-1, 1]) K.box(M, cx + s * 0.94 - 0.1, cx + s * 0.94 + 0.1, 0.75, 2.2, z + 0.04, z + 0.055, red); K.box(M, cx - 0.66, cx + 0.66, 2.55, 2.75, z + 0.04, z + 0.055, red);
          K.box(M, cx - 1.2, cx + 1.2, 0, 0.12, z, z + 0.9, hx(0x9a958a));
          if (!tiny) h.door = [px + Math.cos(yaw) * cx + Math.sin(yaw) * z, pz - Math.sin(yaw) * cx + Math.cos(yaw) * z];
          if (lived) { // 堂屋：有的人家傍晚门开着，灯光照到门前
            const open = rl() < 0.5, l1 = [thr, 0, offT - 0.4 - rl() * 0.8, mor], lamp = rl() < 0.5, l2 = [thr + 0.05, 0, offT - 0.2, rl() < 0.3 ? mor : 99], G4 = (l, k, x0, x1, y0, y1, zz, vt) => GLOW.quad(M, [[x0, y0, zz], [x1, y0, zz], [x1, y0 + (y1 - y0) * (vt || 1), zz], [x0, y0 + (y1 - y0) * (vt || 1), zz]], [1, 1, 1], l, k, vt), P5 = (l, k, x0, x1, z0, z1, a5) => GLOW.quad(M, [[x0, 0.115, z1], [x1, 0.115, z1], [x1, 0.115, z0], [x0, 0.115, z0]], [a5, a5, a5], l, k);
            if (open) { WIN.quad(M, [[cx - 0.62, 0.14, z + 0.1], [cx + 0.62, 0.14, z + 0.1], [cx + 0.62, 2.32, z + 0.1], [cx - 0.62, 2.32, z + 0.1]], door, l1, kd); P5(l1, kd, cx - 2.6, cx + 2.6, z - 1.8, z + 5.4, 0.62); }
            else P5(l1, kd, -x * 0.8, x * 0.8, z - 1.6, z + 3.6, 0.3);
            if (lamp) { G4(l2, kd, cx - 2.6, cx + 2.6, 0.2, 5.0, z + 0.12, two ? 1 : (H - 0.25) / 4.8); G4(l2, 3, cx - 0.2, cx + 0.2, 2.72, 3.08, z + 0.32); P5(l2, kd, cx - 4.2, cx + 4.2, z - 2.6, z + 6.4, 0.66); }
          } else if (kit) { WIN.quad(M, [[cx - 0.6, 0.14, z + 0.1], [cx + 0.6, 0.14, z + 0.1], [cx + 0.6, 2.2, z + 0.1], [cx - 0.6, 2.2, z + 0.1]], door, kit, 0); GLOW.quad(M, [[cx - 1.9, 0.115, z + 3.6], [cx + 1.9, 0.115, z + 3.6], [cx + 1.9, 0.115, z - 1.4], [cx - 1.9, 0.115, z - 1.4]], [0.5, 0.5, 0.5], kit, 0); }
        } else win(cx, y + 1.0, Math.min(1.6, bw * 0.5), 1.4, z + 0.04, false, f > 0);
        if ((near || !(LOW || lite)) && i % 2 === 0) win(cx, y + 1.5, 0.9, 0.9, z, true);
      }
      if (tiny && kit && st0 !== "f") CHIM.push([px - Math.cos(yaw) * x * 0.5, H + 0.9, pz + Math.sin(yaw) * x * 0.5, 1]);
      for (let f = 1; f < fl; f++) K.box(M, -x - 0.12, x + 0.12, f * 3.1 - 0.1, f * 3.1 + 0.06, -z - 0.05, z + 0.2, trim, true);
      if (flat) {
        const t = 0.12, p0 = H + 0.16, p1 = H + (two ? 0.75 : 0.5);
        K.box(M, -x - h.ev[0], x + h.ev[1], H, p0, -z - h.ev[2], z + h.ev[3], hx(0xb4b0a4), true);
        K.box(M, -x, x, p0, p1, z - t, z, wall); K.box(M, -x, x, p0, p1, -z, -z + t, side); K.box(M, -x, -x + t, p0, p1, -z, z, side); K.box(M, x - t, x, p0, p1, -z, z, side);
        if (two && r() < 0.6) { K.box(M, x - 2.6, x - 0.3, p0, p0 + 2.1, -z + 0.2, -z + 2.6, side); K.box(M, x - 2.8, x - 0.1, p0 + 2.1, p0 + 2.22, -z, -z + 2.8, trim, true); }
        return p1;
      }
      const tile = pick(TILE[st0] || TILE.g), [el, er, eb, ef] = h.ev, th = steel ? 0.06 : 0.14, ey = H - 0.04;
      if (shed) { // 单坡小棚
        const y1 = H + Math.min(0.9, W * 0.14); K.face(M, [[-x - el, ey + th, z + ef], [x + er, ey + th, z + ef], [x + er, y1 + th, -z - eb], [-x - el, y1 + th, -z - eb]], tile);
        K.face(M, [[-x - el, ey, z + ef], [x + er, ey, z + ef], [x + er, ey + th, z + ef], [-x - el, ey + th, z + ef]], tile.map((v) => v * 0.7)); K.face(M, [[x + er, y1, -z - eb], [-x - el, y1, -z - eb], [-x - el, y1 + th, -z - eb], [x + er, y1 + th, -z - eb]], tile.map((v) => v * 0.7));
        for (const s of [1, -1]) { const g = [[s * x, H, z], [s * x, H, -z], [s * x, y1, -z]]; K.face(M, s > 0 ? g : g.reverse(), side); const xs = s > 0 ? x + er : -x - el, g2 = [[xs, ey, z + ef], [xs, y1, -z - eb], [xs, y1 + th, -z - eb], [xs, ey + th, z + ef]]; K.face(M, s > 0 ? g2 : g2.reverse(), tile.map((v) => v * 0.6)); }
        K.face(M, [[x, H, -z], [-x, H, -z], [-x, y1, -z], [x, y1, -z]], side);
        { const at = (v) => ey + ((y1 - ey) * (z + ef - v)) / (2 * z + ef + eb), yf = at(z), yb = at(-z); if (yf > H) K.face(M, [[-x, H, z], [x, H, z], [x, yf, z], [-x, yf, z]], side); for (const s of [1, -1]) { const g = [[s * x, H, z], [s * x, y1, -z], [s * x, Math.max(yb, y1), -z], [s * x, Math.max(yf, H), z]]; K.face(M, s > 0 ? g : g.reverse(), side); } }
        return y1;
      }
      const ry = H + (steel ? Math.min(1.3, W * 0.1) : Math.min(3.1, Math.max(1.1, W * 0.24)));
      for (const s of [1, -1]) {
        const q4 = (a, b, c2, d2) => (s > 0 ? [a, b, c2, d2] : [b, a, d2, c2]), zz = s > 0 ? z + ef : -z - eb;
        K.face(M, q4([-x - el, ey + th, zz], [x + er, ey + th, zz], [x + er, ry + th, 0], [-x - el, ry + th, 0]), tile.map((v) => v * (s > 0 ? 1 : 0.94)));
        K.face(M, q4([x + er, ey, zz], [-x - el, ey, zz], [-x - el, ry, 0], [x + er, ry, 0]), hx(0x7d6c5a), [0, 0.35, s]);
        K.face(M, q4([-x - el, ey, zz], [x + er, ey, zz], [x + er, ey + th, zz], [-x - el, ey + th, zz]), tile.map((v) => v * 0.7));
        K.face(M, s > 0 ? [[x, H, z], [x, H, -z], [x, ry, 0]] : [[-x, H, -z], [-x, H, z], [-x, ry, 0]], side);
        // 墙一直砌到瓦底下，屋檐和墙之间不透天
        const yw = (e) => ey + ((ry - ey) * e) / (z + e), yf = yw(ef), yb = yw(eb), y9 = s > 0 ? yf : yb, zw = s * z;
        if (y9 > H + 0.01) K.face(M, q4([-x, H, zw], [x, H, zw], [x, y9, zw], [-x, y9, zw]), side);
        const gx = s * x, t3 = [[gx, H, z], [gx, ry, 0], [gx, yf, z]], t4 = [[gx, H, -z], [gx, yb, -z], [gx, ry, 0]]; if (yf > H + 0.01) K.face(M, s > 0 ? t3 : t3.reverse(), side); if (yb > H + 0.01) K.face(M, s > 0 ? t4 : t4.reverse(), side);
        const ex = s > 0 ? x + er : -x - el, t2 = tile.map((v) => v * 0.7), a1 = [[ex, ey, z + ef], [ex, ry, 0], [ex, ry + th, 0], [ex, ey + th, z + ef]], a2 = [[ex, ry, 0], [ex, ey, -z - eb], [ex, ey + th, -z - eb], [ex, ry + th, 0]];
        K.face(M, s > 0 ? a1 : a1.reverse(), t2); K.face(M, s > 0 ? a2 : a2.reverse(), t2);
      }
      if (!steel) { if (!tiny || L > 5) CHIM.push([px + Math.cos(yaw) * x * 0.55, ry + 1, pz - Math.sin(yaw) * x * 0.55, tiny ? 1 : 0]); K.box(M, -x - el, x + er, ry + th - 0.04, ry + th + 0.14, -0.12, 0.12, tile.map((v) => v * 0.8)); K.box(M, x * 0.55, x * 0.55 + 0.55, H, ry + 0.8, -1, -0.5, hx(0x9c5a44)); h.chim = [px + Math.cos(yaw) * x * 0.55, ry + 1, pz - Math.sin(yaw) * x * 0.55]; }
      if (two && st0 === "g" && r() < 0.35) { const bx = -x * 0.4, y0 = H + (ry - H) * 0.45 + 0.2; K.face(M, [[bx, y0 - 0.25, z * 0.72], [bx + 1.3, y0 - 0.25, z * 0.72], [bx + 1.3, y0 + 0.75, z * 0.45], [bx, y0 + 0.75, z * 0.45]], hx(0x2a3348)); K.box(M, bx - 0.1, bx + 1.4, y0 + 0.7, y0 + 1.05, z * 0.36, z * 0.45, hx(0xc9ccd0)); }
      return ry;
    }
    const NEAR = [], chunks = {}, r = rnd(20260), SMALL = Kit(); // SMALL：两家附近的小房子，合成一块，有影子
    const wallK = {}; // 院墙跟着所在的那一片走
    const keyOf = (x, z) => Math.floor((x + 1000) / 210) + "," + Math.floor((z + 1000) / 210);
    VIL.H.forEach((h, i) => {
      const dx = Math.max(-36 - h[0], 0, h[0] - 36), dz = Math.max(-4 - h[1], 0, h[1] - 62), near = PL ? (VIL.NR || []).some((n9) => Math.hypot(h[0] - n9[0], h[1] - n9[1]) < 24) : Math.hypot(dx, dz) < 34;
      const c = cornersOf(h[0], h[1], h[2], h[3], h[4], 0.02), T9 = HILL(h[0], h[1]), lvl = h[0] < -58 ? (a, n0) => { for (let i = n0; i < a.length; i += 3) a[i + 1] += T9 - HILL(a[i], a[i + 2]); } : null, w0 = WIN.a.p.length;
      c.forEach((p, k) => { const q2 = c[(k + 1) % 4]; SEGS.push([p[0], p[1], q2[0], q2[1]]); });
      const xs2 = c.map((p) => p[0]), zs2 = c.map((p) => p[1]), bb = [Math.min(...xs2), Math.max(...xs2), Math.min(...zs2), Math.max(...zs2)];
      if (!PL && bb[1] > -46 && bb[0] < 58 && bb[3] > -20 && bb[2] < 76) yn.push(Object.assign(bb, { id: undefined }));
      if (h[8]) return; // 姥爷家的两栋另外做（lyj.js）
      if (near && h[2] * h[3] < 34) vhouse(SMALL, h, r, true);
      else if (near) {
        const K = Kit(), top = vhouse(K, h, r, true), m = K.mesh(kitMat); m.castShadow = m.receiveShadow = true; G.add(m);
        const g2 = new B(m.geometry, new Gt({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false })); g2.visible = false; G.add(g2);
        NEAR.push({ m, gm: g2, box: new Zt(new w(bb[0] - 0.5, 0, bb[2] - 0.5), new w(bb[1] + 0.5, top + 0.4, bb[3] + 0.5)) });
      } else { const K = (chunks[keyOf(h[0], h[1])] ||= Kit()), n0 = K.pos.length; vhouse(K, h, r, false, (LOW && Math.hypot(h[0], h[1] - 30) > 120) || Math.hypot(h[0], h[1] - 30) > 330); lvl && lvl(K.pos, n0); }
      lvl && lvl(WIN.a.p, w0);
    });
    // 院墙：一圈一人多高的砖墙，正面留门
    { const YB = VIL.Y.map(() => hx([0xa4604a, 0x9c5a44, 0xb8b0a0][(r() * 3) | 0])), cap = hx(0x8f8a80);
      const frame = (y) => ({ K: (chunks[keyOf(y[0], y[1])] ||= Kit()), M: new ft().makeRotationY(y[4]).setPosition(y[0], 0, y[1]) });
      WALLS.forEach((w, i) => { const y = VIL.Y[w[0]], { K, M } = frame(y), t = 0.12, along = Math.abs(w[3] - w[1]) > Math.abs(w[4] - w[2]), X0 = Math.min(w[1], w[3]), X1 = Math.max(w[1], w[3]), Z0 = Math.min(w[2], w[4]), Z1 = Math.max(w[2], w[4]), a = VIL.Y[w[0]][2] / 2, b = VIL.Y[w[0]][3] / 2, c4 = (v, m) => (Math.abs(Math.abs(v) - m) < 0.05 ? t : 0); // 墙角处两段墙接上
        const x0 = along ? X0 - (c4(X0, a) && Z1 > b - 0.05 ? -t : 0) : X0 - t, x1 = along ? X1 - (c4(X1, a) ? t : 0) : X1 + t, z0 = along ? Z0 - t : Z0, z1 = along ? Z1 + t : Z1 + c4(Z1, b);
        const hh = 1.9 + (((i * 37) % 7) - 3) * 0.012; K.box(M, x0, x1, 0, hh, z0, z1, YB[w[0]]); K.box(M, x0 - (along ? 0 : 0.05), x1 + (along ? 0 : 0.05), hh, hh + 0.1, z0 - (along ? 0.05 : 0), z1 + (along ? 0.05 : 0), cap, true); SEGS.push(WSEG[i].slice(0, 4)); });
      VIL.Y.forEach((y, yi) => { const sd = y[6] || 0; if (!y[5] || sd === 9) return; const { K, M } = frame(y), [px, pz, L, W, yaw] = y, a = L / 2, b = W / 2, c = Math.cos(yaw), s = Math.sin(yaw), brick = YB[yi]; for (const g of [-1.7, 1.7]) { const gx = sd === 1 ? a : sd === 3 ? -a : g, gz = sd === 1 || sd === 3 ? g : b, wx = px + c * gx + s * gz, wz = pz - s * gx + c * gz; if (houseDist(wx, wz, 2)[0] < 0.36 || roadDist(wx, wz) < 0.3 || wallDist(wx, wz, yi)[0] < 0.4 || inCore(wx, wz, 0.4)) continue; K.box(M, gx - 0.25, gx + 0.25, 0, 2.5, gz - 0.25, gz + 0.25, brick); K.box(M, gx - 0.32, gx + 0.32, 2.5, 2.62, gz - 0.32, gz + 0.32, cap, true); const cs = [[-0.25, -0.25], [0.25, -0.25], [0.25, 0.25], [-0.25, 0.25]].map(([i, j]) => [px + c * (gx + i) + s * (gz + j), pz - s * (gx + i) + c * (gz + j)]); cs.forEach((p, i) => SEGS.push([...p, ...cs[(i + 1) % 4]])); } });
    }
    for (const k in chunks) { const m = chunks[k].mesh(kitMat); m.receiveShadow = true; m.castShadow = PL === 1 && !LOW; G.add(m); }
    { const m = SMALL.mesh(kitMat); m.castShadow = m.receiveShadow = true; G.add(m); }
    { // 窗户
      const m = new Gt({ vertexColors: true, roughness: 0.4 }), g = WIN.geo();
      m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, LTU);
        sh.vertexShader = LON + "varying vec2 wU;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvOn = lampOn(); vKd = aK; wU = uv;");
        sh.fragmentShader = "varying float vOn, vKd; varying vec2 wU; uniform float uTm;\n" + LCOL + sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          if (vOn > 0.01) { vec2 q = wU - 0.5; float cur = mix(1.0, 0.62, smoothstep(0.24, 0.3, abs(q.x))) * (0.8 + 0.35 * wU.y) * (1.0 - 0.5 * smoothstep(0.42, 0.5, max(abs(q.x), abs(q.y)))); totalEmissiveRadiance += lampCol(vKd, uTm) * vOn * cur * 0.78; diffuseColor.rgb *= 1.0 - 0.7 * vOn; }`); };
      const mesh = new B(g, m); mesh.name = "windows"; G.add(mesh);
      // 灯光照在墙上、地上的光晕
      const gm3 = new ji({ color: 0xffffff, vertexColors: true, transparent: true, blending: 2, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -12 });
      gm3.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, LTU);
        sh.vertexShader = LON + "varying vec2 wU; varying vec3 gC;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvOn = lampOn(); vKd = aK; wU = uv; gC = color; if (vOn < 0.01) transformed = vec3(0.0, -500.0, 0.0);");
        sh.fragmentShader = "varying float vOn, vKd; varying vec2 wU; varying vec3 gC; uniform float uTm;\n" + LCOL + sh.fragmentShader.replace("#include <opaque_fragment>", `vec2 q = (wU - 0.5) * 2.0; float d = clamp(1.0 - dot(q, q), 0.0, 1.0); vec3 gl = vKd > 2.5 ? vec3(1.0, 0.86, 0.6) * smoothstep(0.0, 0.8, d) * 1.4 : lampCol(min(vKd, 1.0), uTm) * vec3(1.0, 0.9, 0.78) * d * d * d * 0.4; outgoingLight = gl * vOn * gC; diffuseColor.a = 1.0;
          #include <opaque_fragment>`); };
      const gm4 = new B(GLOW.geo(), gm3); gm4.name = "glow"; gm4.renderOrder = 4; gm4.frustumCulled = false; G.add(gm4);
      ticksA.push(() => { LTU.uN.value = X.night; LTU.uH.value = X.hour; gm4.visible = X.night > 0.1; });
    }

    /* ---------- 树：树干带枝，冬天落叶后还有样子 ---------- */
    {
      const parts = [], br = rnd(17), lim = (x0, y0, z0, x1, y1, z1, r0, r1, n) => { const a = new w(x0, y0, z0), b = new w(x1, y1, z1), d = b.clone().sub(a), l = d.length(), g = new ce(r1, r0, l, n, 1, true).translate(0, l / 2, 0); g.applyQuaternion(new mn().setFromUnitVectors(new w(0, 1, 0), d.normalize())); g.translate(x0, y0, z0); parts.push(g); };
      lim(0, 0, 0, 0, 0.55, 0, 0.032, 0.02, 5);
      for (let i = 0; i < 6; i++) { const a = br() * TAU, y0 = 0.3 + br() * 0.26, L = 0.24 + br() * 0.16, x1 = Math.cos(a) * L * 0.5, z1 = Math.sin(a) * L * 0.5, y1 = y0 + L * 0.95; lim(0, y0, 0, x1, y1, z1, 0.014, 0.006, 3); for (let k = 0; k < 2; k++) { const b = a + (br() - 0.5) * 2; lim(x1 * 0.6, y0 + (y1 - y0) * 0.6, z1 * 0.6, x1 * 0.6 + Math.cos(b) * 0.1, y1 + br() * 0.06, z1 * 0.6 + Math.sin(b) * 0.1, 0.007, 0.003, 3); } }
      const tg = $l(parts), list = [];
      for (const [k0, [x, z, R]] of VIL.T.entries()) { if (LOW && k0 % 2 && Math.hypot(x, z - 30) > 75) continue; list.push([x, z, R, R0() < 0.3 ? 1 : 0, R0()]); }
      const n = list.length, tm = new mi(tg, P(0x5a4a3a, { roughness: 1 }), n), lmat = new Gt({ color: 0xffffff, map: fineLeaf, alphaTest: 0.34, side: 2, roughness: 0.9 }); E.swayLeaves(lmat); flatLeaf(lmat);
      const lg = (() => { // 一树叶子：小片多一些，近看不会是几片大叶子
        const a = [], N = LOW || PL === 2 ? 36 : 44, ls = LOW || PL === 2 ? 0.84 : 0.8; for (let i = 0; i < N; i++) { const g = new jt(ls, ls); g.applyQuaternion(new mn().setFromEuler(new ti(br() * 6.28, br() * 6.28, br() * 6.28))); const d = new w(br() - 0.5, (br() - 0.5) * 0.9, br() - 0.5).normalize().multiplyScalar(0.55 + Math.sqrt(br()) * 0.62); g.translate(d.x, d.y, d.z); const n3 = g.attributes.normal, p3 = g.attributes.position; for (let k = 0; k < n3.count; k++) { const v = new w(p3.getX(k), p3.getY(k) * 1.4, p3.getZ(k)).normalize(); n3.setXYZ(k, v.x, v.y, v.z); } a.push(g); }
        return $l(a); })();
      const cm = new mi(lg, lmat, n), o = new tn(), base = [], col = new Be(), c2 = new Be(), zero = new ft().makeScale(0, 0, 0);
      list.forEach(([x, z, R, ev, v], i) => { const h = Math.max(4.5, Math.min(11, R * 1.9 + 1.6 + v * 1.4)); o.position.set(x, 0, z); o.rotation.set(0, v * 9, 0); o.scale.set(h, h, h); o.updateMatrix(); tm.setMatrixAt(i, o.matrix); { const Rc = Math.max(R * 0.76, h * 0.25); o.position.set(x, h * 0.7, z); o.scale.set(Rc, h * 0.29, Rc); } o.updateMatrix(); cm.setMatrixAt(i, o.matrix); base.push(o.matrix.clone()); SEGS.push([x - 0.15, z, x + 0.15, z]); });
      tm.frustumCulled = cm.frustumCulled = false; tm.castShadow = cm.castShadow = !LOW && PL !== 2; G.add(tm, cm);
      // 鸟瞰、放回忆时，挡在镜头前的树先隐去
      const gone = new Map(), tb = list.map((_, i) => { const m = new ft(); tm.getMatrixAt(i, m); return m; }), v1 = new w(), v2 = new w(); let fr = 0;
      ticks.push(() => {
        if (fr++ % 6) return;
        const p = Le.position, L = v1.subVectors(Rt.target, p).length(); v1.normalize(); let ch = false;
        list.forEach(([x, z, R], i) => {
          let hide = false;
          if (!X.walk && L < 260) { v2.set(x - p.x, 5 - p.y, z - p.z); const t = v2.dot(v1); if (v2.length() < R + 5) hide = true; else if (t > 0 && t < L * 0.9) { const d = v2.addScaledVector(v1, -t).length(); hide = d < R * 0.9 + 1.2; } }
          if (hide && !gone.has(i)) { const m = new ft(); cm.getMatrixAt(i, m); gone.set(i, m); cm.setMatrixAt(i, zero); tm.setMatrixAt(i, zero); ch = true; }
          else if (!hide && gone.has(i)) { cm.setMatrixAt(i, gone.get(i)); tm.setMatrixAt(i, tb[i]); gone.delete(i); ch = true; }
        });
        if (ch) cm.instanceMatrix.needsUpdate = tm.instanceMatrix.needsUpdate = true;
      });
      onSeason.push((s) => {
        gone.forEach((_, i) => tm.setMatrixAt(i, tb[i])); tm.instanceMatrix.needsUpdate = true;
        const C = { spring: [0xa8bf6a, 0x8aa858], summer: [0x7d9a55, 0x66854a], autumn: [0xc99a3a, 0x93903f], winter: [0x6e6a52, 0x6e6a52], snow: [0xe8ecef, 0xe8ecef] }[s] || [0x7d9a55, 0x66854a];
        list.forEach(([, , , ev, v], i) => { cm.setMatrixAt(i, (s === "winter" || s === "snow") && !ev ? zero : base[i]); ev ? col.setHex(s === "snow" ? 0xc9d3d0 : 0x5c7a50) : (s === "spring" && v > 0.86 ? col.setHex(v > 0.93 ? 0xf0b7c4 : 0xf3ece2) : col.setHex(C[0]).lerp(c2.setHex(C[1]), v)); cm.setColorAt(i, col.multiplyScalar(0.82 + v * 0.26)); });
        cm.instanceMatrix.needsUpdate = true; if (cm.instanceColor) cm.instanceColor.needsUpdate = true;
        gone.clear();
        RSN.value = s === "snow" ? 0.85 : 0; for (const m of roadMats) { m.color.setHex(Si.road); if (s === "snow") m.color.lerp(c2.setHex(0xe6e9ec), 0.36); }
        paint(s);
      });
    }

    /* ---------- 房子之间的灌木、竹丛 ---------- */
    {
      const r7 = rnd(8181), leaf = [], N5 = LOW ? 10 : 20; for (let i = 0; i < N5; i++) { const a = r7() * TAU, el = Math.pow(r7(), 0.8), rad = Math.sqrt(1 - el * el * 0.8) * (0.35 + 0.45 * r7()), sz = (LOW ? 0.95 : 0.72) * (0.85 + r7() * 0.3), g = new jt(sz, sz); g.applyQuaternion(new mn().setFromEuler(new ti(r7() * 6.28, r7() * 6.28, r7() * 6.28))); const d = new w(Math.cos(a) * rad, 0.2 + el * 0.66, Math.sin(a) * rad); g.translate(d.x, d.y, d.z); const n = g.attributes.normal, p = g.attributes.position; for (let k = 0; k < 4; k++) { const v = new w(p.getX(k), p.getY(k) * 0.9 + 0.25, p.getZ(k)).normalize(); n.setXYZ(k, v.x, v.y, v.z); if (p.getY(k) < 0) p.setY(k, 0); } leaf.push(g); }
      const ls = VIL.S.filter((s5, i) => (!LOW || i % 5 < 3 || Math.hypot(s5[0], s5[1] - 30) < 60) && !inHouse(s5[0], s5[1]) && !inCore(s5[0], s5[1], 1.5) && roadDist(s5[0], s5[1]) > s5[2] * 0.6), n = ls.length, mat = new Gt({ color: 0xffffff, map: fineLeaf, alphaTest: 0.34, side: 2, roughness: 0.95 }), im = new mi($l(leaf), mat, n), o = new tn(), c = new Be(), c2 = new Be(), kd = ls.map(() => [r7(), r7(), r7()]);
      E.swayLeaves(mat); flatLeaf(mat);
      ls.forEach(([x, z, R], i) => { const [a, b] = kd[i], h = R * (0.95 + b * 0.9); o.position.set(x, -0.06, z); o.rotation.set(0, a * 7, 0); o.scale.set(R * 1.4, h * 1.15, R * 1.4); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (R > 1) SEGS.push([x - R * 0.35, z, x + R * 0.35, z]); });
      im.frustumCulled = false; im.receiveShadow = true; G.add(im);
      onSeason.push((s) => { const C = { spring: [0x8fae58, 0x6f9448], summer: [0x6d9049, 0x54783e], autumn: [0x9a8a45, 0x7a7a42], winter: [0x857a5a, 0x6f6a4e], snow: [0xcfd4d6, 0xb4babb] }[s]; kd.forEach(([a, , e], i) => { const ev = e < 0.3; ev ? c.setHex(s === "snow" ? 0xb9c4c0 : 0x5a7a4c) : c.setHex(C[0]).lerp(c2.setHex(C[1]), a); im.setColorAt(i, c.multiplyScalar(0.78 + a * 0.3)); }); im.instanceColor.needsUpdate = true; });
    }

    /* ---------- 成片的树林（杨树、杉树） ---------- */
    if (VIL.G.length) {
      const sp = LOW ? 8.4 : 5.8, pts = [], r3 = rnd(6161);
      for (const g of VIL.G) { const xs2 = g.map((p) => p[0]), zs2 = g.map((p) => p[1]); for (let x = Math.min(...xs2); x < Math.max(...xs2); x += sp) for (let z = Math.min(...zs2); z < Math.max(...zs2); z += sp) { const a = x + (r3() - 0.5) * 2.2, b = z + (r3() - 0.5) * 2.2; if (inPoly(a, b, g) && VIL.inside(a, b, 3) && houseDist(a, b, 6)[0] > 2.6 && !inCore(a, b, 3) && roadDist(a, b) > 1.2) pts.push([a, b, r3(), r3()]); } }
      const leaf = [], r4 = rnd(31); for (let i = 0; i < (LOW ? 6 : 9); i++) { const g = new jt(1.5, 1.5); g.applyQuaternion(new mn().setFromEuler(new ti(r4() * 6.28, r4() * 6.28, r4() * 6.28))); const d = new w(r4() - 0.5, r4() - 0.5, r4() - 0.5).normalize().multiplyScalar(0.35 + r4() * 0.4); g.translate(d.x, d.y, d.z); const n = g.attributes.normal, p = g.attributes.position; for (let k = 0; k < 4; k++) { const v = new w(p.getX(k), p.getY(k) + 0.6, p.getZ(k)).normalize(); n.setXYZ(k, v.x, v.y, v.z); } leaf.push(g); }
      const mat = new Gt({ color: 0xffffff, map: fineLeaf, alphaTest: 0.34, side: 2, roughness: 0.95 }), n = pts.length, o = new tn(), c = new Be(), c2 = new Be();
      E.swayLeaves(mat); flatLeaf(mat);
      const cr = new mi($l(leaf), mat, n), tk = new mi(new ce(0.012, 0.02, 1, 4, 1, true).translate(0, 0.5, 0), P(0x5f5245, { roughness: 1 }), n);
      pts.forEach(([x, z, a, b], i) => { const h = 9 + a * 4.5, R = sp * (0.36 + b * 0.1) + (LOW ? 0 : 0.5); o.position.set(x, 0, z); o.rotation.set(0, a * 9, 0); o.scale.set(h, h * 0.9, h); o.updateMatrix(); tk.setMatrixAt(i, o.matrix); o.position.set(x, h * 0.62, z); o.scale.set(R, h * 0.36, R); o.updateMatrix(); cr.setMatrixAt(i, o.matrix); SEGS.push([x - 0.14, z, x + 0.14, z]); });
      cr.frustumCulled = tk.frustumCulled = false; G.add(cr, tk);
      onSeason.push((s) => { const C = { spring: [0x93b05e, 0x7c9a50], summer: [0x6f9150, 0x5a7b44], autumn: [0xa6954c, 0x7c8b4a], winter: [0x7d7264, 0x6b6256], snow: [0xc9cfd2, 0xb2b8ba] }[s]; pts.forEach(([, , a, b], i) => cr.setColorAt(i, c.setHex(C[0]).lerp(c2.setHex(C[1]), a).multiplyScalar(0.85 + b * 0.25))); cr.instanceColor.needsUpdate = true; });
    }

    /* ---------- 高大的杨树、水杉：塘边、田头、房子后面，一长就是一片 ---------- */
    {
      const all = VIL.TT.filter(([x, z, , k], i) => { const Rc = k ? 2.2 : 2.8; return lineDist(x, z)[0] > Rc + 0.9 && wallDist(x, z)[0] > 0.45 && !(LOW && i % 5 > 2 && Math.hypot(x, z - 30) > 90); });
      const mk9 = (kind, L9) => { // 按 16 米高做一棵：树干、往上抱的枝、一层层的叶子；冬天只剩枝干
        const r9 = rnd(kind ? 919 : 717), wood = [], leaf = [], H = 16, limb = (a, b, r0, r1, n) => { const p = new w(...a), d = new w(...b).sub(p), l = d.length(), g = new ce(r1, r0, l, n, 1, true).translate(0, l / 2, 0); g.applyQuaternion(new mn().setFromUnitVectors(new w(0, 1, 0), d.normalize())); g.translate(...a); wood.push(g); };
        const rad = kind ? (t) => 2.15 * Math.pow(1 - t, 0.8) + 0.12 : (t) => 2.75 * Math.pow(Math.sin(Math.PI * (t * 0.84 + 0.13)), 0.75), y0 = kind ? 2.2 : 4.2;
        limb([0, 0, 0], [0.05, 8, 0.04], kind ? 0.24 : 0.22, 0.13, L9 ? 5 : 7); limb([0.05, 8, 0.04], [0, H * 0.97, 0], 0.13, 0.03, L9 ? 4 : 5);
        const nb = L9 ? 7 : kind ? 26 : 20; for (let i = 0; i < nb; i++) { const t = 0.02 + (0.86 * (i + r9() * 0.8)) / nb, a = i * 2.4 + r9() * 0.7, R = rad(Math.min(1, t + 0.12)) * (0.62 + r9() * 0.2), y = y0 + (H - y0) * t, up = kind ? R * 0.32 : R * (1.35 + r9() * 0.4) * (1 - 0.45 * t), e = [Math.cos(a) * R, Math.min(H * 0.99, y + up), Math.sin(a) * R]; limb([0, y, 0], e, 0.055 * (1.1 - t), 0.014, 3); if (!L9 && !kind) { const b = a + (r9() - 0.5) * 1.8; limb([e[0] * 0.5, y + up * 0.5, e[2] * 0.5], [e[0] * 0.5 + Math.cos(b) * 0.7, Math.min(H, y + up * 0.5 + 1.3), e[2] * 0.5 + Math.sin(b) * 0.7], 0.022, 0.008, 3); } }
        const N = L9 ? 30 : 104, sz = L9 ? 2.1 : 1.32; for (let i = 0; i < N; i++) { const t = Math.pow((i + r9()) / N, kind ? 1.25 : 0.92), R = rad(t), a = i * 2.39996 + r9(), q = Math.sqrt(0.22 + 0.78 * r9()), g = new jt(sz * (0.8 + r9() * 0.45) * (kind ? 0.55 + 0.6 * (1 - t) : 1), sz * (0.8 + r9() * 0.45) * (kind ? 0.7 : 1)); g.applyQuaternion(new mn().setFromEuler(new ti(r9() * 6.28, r9() * 6.28, r9() * 6.28))); const X9 = Math.cos(a) * R * q, Z9 = Math.sin(a) * R * q, Y9 = y0 + (H - y0) * t + (r9() - 0.5) * 0.5; g.translate(X9, Y9, Z9); const n = g.attributes.normal, p = g.attributes.position, col = new Float32Array(12); for (let k = 0; k < 4; k++) { const v = new w(p.getX(k), 0.9 + (t - 0.4) * 2.2, p.getZ(k)).normalize(); n.setXYZ(k, v.x, v.y, v.z); const c = (0.52 + 0.42 * q) * (0.74 + 0.32 * t) * (0.94 + 0.12 * r9()); col.set([c, c, c], k * 3); } g.setAttribute("color", new Ct(col, 3)); leaf.push(g); }
        return [$l(wood), $l(leaf)]; };
      const lm = new Gt({ color: 0xffffff, map: fineLeaf, alphaTest: 0.34, side: 2, roughness: 0.95, vertexColors: true }), wm = P(0x6a5f52, { roughness: 1 }), sets = [], o = new tn(), c = new Be(), c2 = new Be(), r2 = rnd(515), zero = new ft().makeScale(0, 0, 0); E.swayLeaves(lm); flatLeaf(lm);
      const C9 = PL === 1 ? VIL.HM : [8, 24], R9 = PL === 2 ? 0 : 58; /* 远处的叶子片少一些、大一些，看着一样，省一大半 */ for (const kind of [0, 1]) { for (const near of [true, false]) { const ls = all.filter(([x, z, , k]) => k === kind && Math.hypot(x - C9[0], z - C9[1]) < R9 === near); if (!ls.length) continue; const G2 = mk9(kind, LOW || !near); const wd = new mi(G2[0], wm, ls.length), lf = new mi(G2[1], lm, ls.length), S9 = { kind, wd, lf, ls, mt: [], v: ls.map(() => r2()), gone: new Set() }; ls.forEach(([x, z, h], i) => { const k = h / 16, f = 0.86 + r2() * 0.3; o.position.set(x, 0, z); o.rotation.set((r2() - 0.5) * 0.05, r2() * TAU, (r2() - 0.5) * 0.05); o.scale.set(k * f, k, k * f); o.updateMatrix(); wd.setMatrixAt(i, o.matrix); lf.setMatrixAt(i, o.matrix); S9.mt.push(o.matrix.clone()); SEGS.push([x - 0.2, z, x + 0.2, z], [x, z - 0.2, x, z + 0.2]); }); wd.frustumCulled = lf.frustumCulled = false; wd.castShadow = lf.castShadow = near && !LOW; wd.name = lf.name = "tall"; G.add(wd, lf); sets.push(S9); } }
      onSeason.push((s) => { const C = [{ spring: [0x9fbd62, 0x82a552], summer: [0x7a9f4e, 0x5f8440], autumn: [0xc7a23c, 0x9d9442], winter: [0, 0], snow: [0, 0] }, { spring: [0x9cc067, 0x86ad58], summer: [0x70985a, 0x5a824a], autumn: [0xc98546, 0xae6a3a], winter: [0, 0], snow: [0, 0] }]; for (const S9 of sets) { S9.lf.visible = s !== "winter" && s !== "snow"; const q = C[S9.kind][s] || C[S9.kind].autumn; S9.v.forEach((v, i) => S9.lf.setColorAt(i, c.setHex(q[0]).lerp(c2.setHex(q[1]), v).multiplyScalar(0.92 + v * 0.2))); S9.lf.instanceColor.needsUpdate = true; } wm.color.setHex(s === "snow" ? 0x857e76 : 0x6a5f52); });
      // 从高处看院子时，挡在镜头前面的先隐去
      const v1 = new w(), v2 = new w(); let fr = 0; ticks.push(() => { if (fr++ % 6) return; const p = Le.position, L = v1.subVectors(Rt.target, p).length(); v1.normalize(); for (const S9 of sets) { let ch = false; S9.ls.forEach(([x, z, h], i) => { let hide = false; if (!X.walk && L < 170) for (const y of [h * 0.35, h * 0.75]) { v2.set(x - p.x, y - p.y, z - p.z); const t = v2.dot(v1); if (v2.length() < 7 || (t > 0 && t < L * 0.86 && v2.addScaledVector(v1, -t).length() < 3.6)) hide = true; } if (hide !== S9.gone.has(i)) { const m = hide ? zero : S9.mt[i]; S9.wd.setMatrixAt(i, m); S9.lf.setMatrixAt(i, m); hide ? S9.gone.add(i) : S9.gone.delete(i); ch = true; } }); if (ch) S9.wd.instanceMatrix.needsUpdate = S9.lf.instanceMatrix.needsUpdate = true; } });
    }

    /* ---------- 砖厂：码成一溜一溜晾着的砖坯，上面盖草帘子 ---------- */
    if (VIL.B.length) {
      const list = [], r8 = rnd(808);
      for (const ps of VIL.B) {
        let best = 0, an = 0; ps.forEach((a, i) => { const b = ps[(i + 1) % ps.length], L = len2(a, b); if (L > best) { best = L; an = Math.atan2(b[1] - a[1], b[0] - a[0]); } });
        const c = Math.cos(an), s = Math.sin(an), cx = ps.reduce((a, b) => a + b[0], 0) / ps.length, cz = ps.reduce((a, b) => a + b[1], 0) / ps.length;
        for (let v = -23; v < 23; v += 1.95) for (let u = -25; u < 25; u += 2.8) { const L = 2.6, at = (t) => [cx + c * (u + t) - s * v, cz + s * (u + t) + c * v]; if ([-L / 2, 0, L / 2].every((t) => inPoly(...at(t), ps)) && roadDist(...at(0)) > 1.4 && r8() > 0.05) { const [x, z] = at((r8() - 0.5) * 0.12); list.push([x, z, an, 0.8 + r8() * 0.35, r8()]); SEGS.push([x - c * 1.3, z - s * 1.3, x + c * 1.3, z + s * 1.3]); } }
      }
      const tint = (g, c0) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new Be(c0); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute("color", new Qe(a, 3)); return g.toNonIndexed(); };
      const body = [tint(new xe(2.62, 1.1, 0.7).translate(0, 0.6, 0), 0xb0694c)], cover = [tint(new xe(2.76, 0.12, 0.98).translate(0, 1.22, 0), 0xffffff)];
      if (!LOW) { for (const y of [0.42, 0.78]) body.push(tint(new xe(2.66, 0.06, 0.74).translate(0, y, 0), 0x8a4f3a)); for (const d of [1, -1]) cover.push(tint(new xe(2.76, 0.5, 0.05).rotateX(0.18 * d).translate(0, 0.98, 0.49 * d), 0xe6e6e6)); }
      const mb = new mi($l(body), P(0xffffff, { vertexColors: true, roughness: 1 }), list.length), mc = new mi($l(cover), P(0x4a4038, { vertexColors: true, roughness: 1 }), list.length), o = new tn(), c3 = new Be();
      list.forEach(([x, z, an, h, v], i) => { o.position.set(x, 0, z); o.rotation.set(0, -an, 0); o.scale.set(1, h, 1); o.updateMatrix(); mb.setMatrixAt(i, o.matrix); mc.setMatrixAt(i, o.matrix); mb.setColorAt(i, c3.setScalar(0.85 + v * 0.25)); mc.setColorAt(i, v < 0.12 ? c3.setRGB(2.6, 2.3, 1.7) : c3.setScalar(0.75 + v * 0.5)); });
      mb.frustumCulled = mc.frustumCulled = false; G.add(mb, mc);
      onSeason.push((s) => { mc.material.color.setHex(s === "snow" ? 0xe4e6e8 : 0x4a4038); });
    }

    /* ---------- 晒场上的草垛、电线杆 ---------- */
    {
      const st2 = []; for (const f of VIL.F) if (f[0] === "s") { const ps = f.slice(1), xs2 = ps.map((p) => p[0]), zs2 = ps.map((p) => p[1]), x0 = Math.min(...xs2), x1 = Math.max(...xs2), z0 = Math.min(...zs2), z1 = Math.max(...zs2); for (let x = x0 + 1.5; x < x1; x += 3.4) for (let z = z0 + 1.5; z < z1; z += 3.4) { const a = x + (R0() - 0.5) * 1.6, b = z + (R0() - 0.5) * 1.6; if (inPoly(a, b, ps) && inPoly(a + 1, b + 1, ps) && !inHouse(a, b) && roadDist(a, b) > 1) st2.push([a, b, 0.75 + R0() * 0.5]); } }
      const g = $l([new ce(0.62, 0.7, 0.6, 9).translate(0, 0.3, 0).toNonIndexed(), new cn(0.74, 0.75, 9).translate(0, 0.95, 0).toNonIndexed()]), im = new mi(g, P(0xc7a45e, { roughness: 1 }), st2.length), o = new tn(), c = new Be();
      st2.forEach(([x, z, s], i) => { o.position.set(x, 0, z); o.rotation.set(0, R0() * 6, 0); o.scale.set(s, s * (0.85 + R0() * 0.3), s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setScalar(0.8 + R0() * 0.3)); });
      im.frustumCulled = false; im.castShadow = !LOW; G.add(im);
      onSeason.push((s) => { im.visible = s !== "summer" && s !== "spring"; im.material.color.setHex(s === "snow" ? 0xe2ddd2 : s === "winter" ? 0xb3965f : 0xcfab62); });
      // 电线杆：沿着主路从头立到尾，再从路口接到东边那条街；一根不断，挡着的地方就往前后挪一点
      const gs = [], wires = [], wiresE = [], POLES = LINES.map((ps) => ps);
      const at9 = (p) => [[p[0] + p[2] * 0.75, 7.72, p[1] + p[3] * 0.75], [p[0] - p[2] * 0.75, 7.72, p[1] - p[3] * 0.75]];
      const wire = (a, b, sag, n = 8, wires9 = wires) => { for (let k = 0; k < n; k++) { const f = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t]; wires9.push(...f(k / n), ...f((k + 1) / n)); } };
      for (const ps of POLES) ps.forEach((p, i) => { const an = Math.atan2(-p[3], p[2]); gs.push(new ce(0.1, 0.16, 8, 7).translate(p[0], 4, p[1]).toNonIndexed(), new xe(1.8, 0.1, 0.1).rotateY(an).translate(p[0], 7.5, p[1]).toNonIndexed()); for (const e of at9(p)) gs.push(new ce(0.035, 0.05, 0.16, 5).translate(e[0], 7.63, e[2]).toNonIndexed()); SEGS.push([p[0] - 0.12, p[1], p[0] + 0.12, p[1]]);
        if (i) { const q = ps[i - 1], A = at9(q), C = at9(p), L = Math.hypot(p[0] - q[0], p[1] - q[1]); [0, 1].forEach((k) => wire(A[k], C[k], Math.min(0.85, L * 0.018))); } });
      if (POLES[1] && POLES[1].length) { let b = null, bd = 1e9; const e = POLES[1][0]; for (const p of POLES[0]) { const d = Math.hypot(p[0] - e[0], p[1] - e[1]); if (d < bd) { bd = d; b = p; } } if (b) { const A = at9(b), C = at9(e); [0, 1].forEach((k) => wire(A[k], C[k], 0.5)); } }
      { // 进户线：每根杆子拉一根到跟前那家的屋檐下
        const used = new Set(); for (const ps of POLES) for (const p of ps) { let best = null, bd = 17; HBX.forEach((h, i) => { if (used.has(i) || h.a * h.b < 9 || h.ey < 3 || Math.abs(h.x - p[0]) + Math.abs(h.z - p[1]) > 34) return; for (const sg of [1, -1]) for (const u of [-0.7, 0, 0.7]) { const v = sg * (h.b + 0.06), x = h.x + h.c * u * h.a + h.s * v, z = h.z - h.s * u * h.a + h.c * v, d = Math.hypot(x - p[0], z - p[1]); if (d >= bd || roadDist((x + p[0]) / 2, (z + p[1]) / 2) < 0) continue; let ok = true; for (let t = 0.1; t < 0.97 && ok; t += 0.06) if (houseDist(p[0] + (x - p[0]) * t, p[1] + (z - p[1]) * t, 1)[0] < 0.05 || VIL.AT.some((q) => Math.hypot(q[0] - p[0] - (x - p[0]) * t, q[1] - p[1] - (z - p[1]) * t) < q[2] * 0.95)) ok = false; if (ok) { bd = d; best = [x, h.ey - 0.35, z, i]; } } }); if (best) { used.add(best[3]); wire([p[0], 7.1, p[1]], best, 0.35, 5, inNew(best[0], best[2]) ? wiresE : wires); } } }
      G.add(keepE(new B($l(gs), P(0x9a958a))));
      const wg = new gt(); wg.setAttribute("position", new Qe(wires, 3)); G.add(keepE(new xr(wg, new Ns({ color: 0x2a2a2a, transparent: true, opacity: 0.6 }))));
      { const wg2 = new gt(); wg2.setAttribute("position", new Qe(wiresE, 3)); const w2 = keepE(new xr(wg2, new Ns({ color: 0x2a2a2a, transparent: true, opacity: 0.6 }))); G.add(w2); ticks.push(() => (w2.visible = !(window.__era > 0.02))); }
    }

    /* ---------- 沙盘：整个村子一块底板 ---------- */
    const PLATE = new nt(); ROOT.add(PLATE);
    {
      const top = new B(uvOf(GND.clone(), COUT), ss.material); top.position.y = -0.01; top.receiveShadow = true; PLATE.add(keepE(top)); Nr(top);
      if (PL === 2) { const HH = 13, skirt = (ps, y0, y1, mat, uvK) => { const pos = [], uv = [], idx = [], top = y1; let u = 0; ps.forEach((a, i) => { const b = ps[(i + 1) % ps.length]; y1 = a[2] && b[2] && top > -1 ? -2.27 : top; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = pos.length / 3; pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]); uv.push(u, 0, u + l / uvK, 0, u + l / uvK, _t.H, u, _t.H); idx.push(o, o + 2, o + 1, o, o + 3, o + 2); u += l / uvK; }); const g = new gt(); g.setAttribute("position", new Qe(pos, 3)); g.setAttribute("uv", new Qe(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return new B(g, mat); };
      const grow = (m) => { const p = VIL.P, cx = p.reduce((a, b) => a + b[0], 0) / 4, cz = p.reduce((a, b) => a + b[1], 0) / 4; return p.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz); return [x + ((x - cx) / l) * m, z + ((z - cz) / l) * m]; }); };
      const dense = VIL.P.flatMap((a, i) => { const b = VIL.P[(i + 1) % 4], n = Math.ceil(len2(a, b) / 10); return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });
      if (VIL.CEJ) for (const e of [0, -1]) { const at = (l) => l[e < 0 ? l.length - 1 : 0], p = VIL.CEJ.map(at); let s0 = 0, bd = 1e9; VIL.P.forEach((a, i) => { const b = VIL.P[(i + 1) % 4], l = len2(a, b), d = Math.abs(((b[0] - a[0]) * (p[0][1] - a[1]) - (b[1] - a[1]) * (p[0][0] - a[0])) / l); if (d < bd) { bd = d; s0 = i; } }); /* 水渠穿过哪条边，就在那条边上开口 */
        const a = VIL.P[s0], q2 = p.map((v) => [v[0], v[1], 1]).sort((u, v) => len2(a, u) - len2(a, v)), d0 = len2(a, q2[0]), d1 = len2(a, q2[1]); let i0 = dense.findIndex((v) => len2(v, a) < 0.01), i = i0; const n = Math.ceil(len2(a, VIL.P[(s0 + 1) % 4]) / 10); const seg = dense.slice(i0, i0 + n), out = [...seg.filter((v) => len2(a, v) < d0 - 0.05), ...q2, ...seg.filter((v) => len2(a, v) > d1 + 0.05)]; dense.splice(i0, n, ...out); }
      PLATE.add(skirt(dense, -HH, -0.01, new Gt({ map: Mg, roughness: 0.95, side: 2 }), 10));
      const wood = P(3878695, { roughness: 0.6, side: 2 }), b0 = grow(9); PLATE.add(skirt(b0, -HH - 4, -HH, wood, 4));
      const lid = new gt(); lid.setAttribute("position", new Qe(b0.flatMap(([x, z]) => [x, -HH, z]), 3)); lid.setIndex([0, 2, 1, 0, 3, 2]); lid.computeVertexNormals(); PLATE.add(new B(lid, wood)); }
    }
    if (!PL) {
    // 原来两家院子各自的小底板不要了
    Wo.visible = false; q.uncle && q.uncle.traverse((m) => { if (m.isMesh && (Array.isArray(m.material) ? m.material.includes(_i) : m.geometry.type === "BoxGeometry" && m.position.y < -1)) m.visible = false; });
    ss.rotation.set(0, 0, 0); ss.position.x = 1e-4; ss.position.z = 0; Nr(ss); // 实景的大地面在 laoye.js 里拼（两个村子连着）
    // 远处的大田也跟着地势走
    E.FAR.updateMatrixWorld(true); E.FAR.traverse((m) => { if (!m.isMesh || m.isInstancedMesh) return; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; if (b.min.x + m.position.x > -66 || (b.max.x - b.min.x) < 40) return; const g = m.geometry.clone(); g.translate(m.position.x, 0, m.position.z); m.position.x = m.position.z = 0; m.geometry = splitHill(g); });
    const Gr0 = Gr;
    Gr = function (n, e) { Gr0(n, e); Wo.visible = false; hM.visible = pM.visible = false; PLATE.visible = n; ss.visible = !n; };
    PLATE.visible = Ti; hM.visible = pM.visible = false; // 原来门口那一截路和路边：换成村里整张的了
    }

    /* ---------- 挡住视线的近处房子变淡；远近裁剪、雾跟着镜头高度走 ---------- */
    const ray = new zo(), hit = new w(); let far0 = 0;
    const story = ["bStory", "bStory2", "bStory3", "bStory4", "bStory5", "bStory6", "bStory7"].map((i) => document.getElementById(i));
    ticks.push(() => {
      const p = Le.position, inStory = X.show || story.some((b) => b && /播放中/.test(b.textContent));
      ray.ray.origin.copy(p); ray.ray.direction.copy(Rt.target).sub(p); const L = ray.ray.direction.length(); ray.ray.direction.normalize();
      const close = !X.walk && L < 230;
      for (const n of NEAR) {
        let g = false;
        if (close) { const h = ray.ray.intersectBox(n.box, hit); g = n.box.containsPoint(p) || (!!h && h.distanceTo(p) < L - 1); }
        n.m.visible = !g; n.gm.visible = g && !inStory;
      }
      if (Ae.fog) { const k = X.walk ? 2.1 : Math.max(2.1, 1 + Math.max(0, p.y - 12) / 28 + Math.max(0, L - 60) / 60); /* 低处远一点的树别一下就白了 */ Ae.fog.near *= k * (window.__fogK || 1); Ae.fog.far *= k * (window.__fogK || 1); }
      const want = X.walk ? 0.1 : Math.max(0.1, Math.min(4, L * 0.012)); if (Math.abs(want - Le.near) > Le.near * 0.2 || Le.far !== 5200) { Le.near = want; Le.far = 5200; Le.updateProjectionMatrix(); }
    });
    let intro, flyTo, shift;
    if (!PL) {
    // 天上的东西（云、太阳、月亮、星星）跟着镜头走，放到远山外面去；从高处往下看时收起来
    const KS = 3.6, spr = [...nx, ...ix, Yo, E.moon]; spr.forEach((o) => o.scale.multiplyScalar(KS)); E.stars.scale.setScalar(KS);
    const m0 = E.moon.position.clone();
    ticksG.push(() => {
      const p = Le.position, high = !X.walk && p.y > 42;
      E.moon.position.copy(m0);
      for (const o of spr) { o.position.x = p.x + (o.position.x - 12) * KS; o.position.z = p.z + (o.position.z - 28) * KS; o.position.y *= KS * 0.9; if (high && o !== E.moon) o.visible = false; }
      if (!high) for (const o of nx) o.visible = true;
      E.stars.position.set(p.x + 8 * KS, 0, p.z - 37 * KS); E.stars.visible = E.moon.visible = !high && X.night > 0.02;
    });
    Rt.maxDistance = 3200;
    let FLY = null;
    flyTo = (p1, t1, sec) => { const o0 = Le.position.clone().sub(Rt.target), o1 = p1.clone().sub(t1); hn = null; FLY = { t: 0, sec, t0: Rt.target.clone(), t1: t1.clone(), l0: o0.length(), l1: o1.length(), d0: o0.normalize(), d1: o1.normalize() }; };
    const NOR = new w(0.842, 0, -0.54); // 真正的北边（卫星图朝上的方向）
    const overview = () => {
      const a = innerWidth / innerHeight, v = Math.tan((Le.fov * Math.PI) / 360), h = v * a, small = a < 1, R = Math.max((small ? 300 : 450) / h, 350 / v), el = 0.9, t = new w(-24, 0, 142);
      return [t.clone().addScaledVector(NOR, -Math.cos(el) * R).setY(Math.sin(el) * R), t];
    };
    ticksG.push((dt) => {
      if (!FLY) return; if (X.walk || hn || X.show) { FLY = null; return; }
      const f = FLY; f.t += dt; const u = Math.max(0, Math.min(1, f.t / f.sec)), k = u * u * (3 - 2 * u), L = f.l0 * Math.pow(f.l1 / f.l0, k), kt = Math.abs(f.l1 - f.l0) < 1 ? k : (f.l0 - L) / (f.l0 - f.l1);
      Rt.target.lerpVectors(f.t0, f.t1, kt); Le.position.copy(f.d0).lerp(f.d1, k).normalize().multiplyScalar(L).add(Rt.target); Le.lookAt(Rt.target); if (u >= 1) FLY = null;
    });
    for (const ev of ["pointerdown", "wheel"]) wn.domElement.addEventListener(ev, () => (FLY = null), { passive: true });
    shift = (dx, dz) => { if (FLY) for (const v of [FLY.t0, FLY.t1]) { v.x += dx; v.z += dz; } };
    // 看全村时标出两家在哪儿（刚打开时不标）
    const pins = [["咱家", 16, 14], ["大伯家", -16, 48]].map(([t, x, z], i) => { const d = document.createElement("div"); d.className = i ? "vpin dn" : "vpin"; d.textContent = t; const o = new Os(d); o.position.set(x, i ? 0 : 6, z); o.visible = false; Ae.add(o); return o; });
    let pinOn = false;
    { const st3 = document.createElement("style"); st3.textContent = ".vpin{background:#b3372b;color:#fff;font-size:13px;line-height:1;padding:5px 9px;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.35);white-space:nowrap;margin-top:-22px}.vpin:after{content:'';position:absolute;left:50%;bottom:-6px;margin-left:-5px;border:5px solid transparent;border-top-color:#b3372b;border-bottom:0}.vpin.dn{margin-top:24px}.vpin.dn:after{bottom:auto;top:-6px;border:5px solid transparent;border-bottom-color:#b3372b;border-top:0}"; document.head.appendChild(st3); }
    ticksG.push(() => { const far1 = Le.position.distanceTo(Rt.target) > 260 && !X.walk && !X.show; pins[0].visible = pinOn && far1; pins[1].visible = pinOn && far1 && !!(q.uncle && q.uncle.visible); });
    const bO = document.getElementById("bOrbit"), bV = document.createElement("button"); bV.className = "btn"; bV.id = "bVil"; bV.textContent = "全村"; bO.after(bV);
    bV.onclick = () => { if (document.getElementById("bWalk").classList.contains("pick")) return; if (qt) ws(false); const [p, t] = overview(); pinOn = true; bO.classList.remove("on"); bV.classList.add("on"); flyTo(p, t, 2.2); };
    bO.onclick = () => { bV.classList.remove("on"); if (qt) { ws(false); return; } bO.classList.add("on"); const p0 = Le.position.clone(), t0 = Rt.target.clone(); Gr(Ti); const p1 = Le.position.clone(), t1 = Rt.target.clone(); Le.position.copy(p0); Rt.target.copy(t0); flyTo(p1, t1, 2); };
    let wasWalk = false; ticksG.push(() => { if (X.walk && !wasWalk) { bV.classList.remove("on"); const t = document.getElementById("toast"); if (t && /再点一次按钮/.test(t.textContent)) t.style.display = "none"; } wasWalk = X.walk; });
    intro = () => { const p1 = Le.position.clone(), t1 = Rt.target.clone(), [p, t] = overview(); Le.position.copy(p); Rt.target.copy(t); Le.lookAt(t); FLY = { t: -1.4, sec: 5, t0: t, t1, l0: p.distanceTo(t), l1: p1.distanceTo(t1), d0: p.clone().sub(t).normalize(), d1: p1.clone().sub(t1).normalize() }; };
    // 出了院子一直往前走，会越走越快，村子大
    let fwdT = 0;
    ticksG.push((dt) => { const go = X.walk && !window.__room && (En.w || En.arrowup || En["pad-f"]) && !inCore(Le.position.x, Le.position.z, 6); fwdT = go ? fwdT + dt : 0; window.__boost = 1 + Math.min(1.8, Math.max(0, fwdT - 1.2) * 0.6); });
    }
    const YC = VIL.Y.map((y) => cornersOf(y[0], y[1], y[2], y[3], y[4], 0.15)), inYard = (x, z) => YC.some((c, i) => VIL.Y[i][5] !== 2 && Math.abs(VIL.Y[i][0] - x) + Math.abs(VIL.Y[i][1] - z) < 90 && inPoly(x, z, c));
    // 「编辑」里挪过的东西，不许压到村里别家的房子；以前存下来的位置压着了就退回原处
    if (!PL) { const bx = new Zt(), free9 = (id) => { const o = q[id]; if (!o) return true; const tree = /tree|pear|jujube|persimmon|poplar/i.test(id) || (o.userData && o.userData.kind === "tree"); if (tree) { const p = o.getWorldPosition(new w()); return houseDist(p.x, p.z, 3)[0] > 0.8; } o.updateWorldMatrix(true, true); bx.makeEmpty(); o.traverse((m) => { if (m.isMesh && m.geometry) { m.geometry.boundingBox || m.geometry.computeBoundingBox(); bx.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); } }); if (bx.isEmpty()) return true; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) if (houseDist(bx.min.x + ((bx.max.x - bx.min.x) * i) / 6, bx.min.z + ((bx.max.z - bx.min.z) * j) / 6, 2)[0] < 0.02) return false; return true; };
      window.__spotFree = free9; for (const [id, o] of Object.entries(q)) { const h = o.userData && o.userData.home; if (!h || id === "uncle" || (Math.abs(o.position.x - h.x) < 0.01 && Math.abs(o.position.z - h.z) < 0.01)) continue; if (!free9(id)) { o.position.x = h.x; o.position.z = h.z; _n(id); } } }
    // 在村里点一处走起来：挪到旁边空一点的地方，再转到看得远的方向，不要一睁眼就在灌木丛里、墙跟前
    const startSpot = (x0, z0, yaw) => {
      if (inCore(x0, z0, 0)) return [x0, z0, yaw];
      const near = [...VIL.S.map((s) => [s[0], s[1], s[2] * 1.25]), ...VIL.AT.map((t) => [t[0], t[1], 0.5])].filter((s) => Math.abs(s[0] - x0) < 34 && Math.abs(s[1] - z0) < 34), hit = (x, z, m) => inCrop9(x, z) || houseDist(x, z, 3)[0] < m || wallDist(x, z)[0] < m * 0.6 || near.some((s) => Math.hypot(s[0] - x, s[1] - z) < s[2] + m) || VIL.W.some((w3) => inPoly(x, z, w3.slice(1)));
      const see = (x, z, a) => { let d = 1.5; for (; d < 16; d += 1) if (hit(x - Math.sin(a) * d, z - Math.cos(a) * d, 0.5)) break; return d; };
      let best = null, bs = -1e9; for (let r = 0; r <= 14; r += 2) for (let k = 0; k < (r ? 12 : 1); k++) { const x = x0 + Math.cos((k / 12) * TAU + r) * r, z = z0 + Math.sin((k / 12) * TAU + r) * r; if (!VIL.inside(x, z, 4) || inCore(x, z, 0.5) || Sh(x, z) || hit(x, z, 1.1)) continue; for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 3.1]) { const sc = see(x, z, yaw + da) * 1.2 - r * 0.55 - Math.abs(da) * 2.2 + (roadDist(x, z) < 0 ? 8 : 0); if (sc > bs) { bs = sc; best = [x, z, yaw + da]; } } }
      return best || [x0, z0, yaw]; };
    if (!PL) window.__startSpot = startSpot;
    const inCrop9 = (x, z) => VIL.X.some((f) => inPoly(x, z, f.slice(2)));
    const fitTo = (px, Q) => { const CV = { px }; fit(CV, Q); return CV.m; };
    for (const s of SEGS) if (inNew((s[0] + s[2]) / 2, (s[1] + s[3]) / 2)) s[4] = 1;
    return { VIL, yardMat, startSpot, flyTo, shift: (a, b) => shift && shift(a, b), splitHill, mkRoad, ribbon, smooth, ticksA, flat, uvOf, GND, COUT, wallMat: kitMat, repaint: () => paint(X.season), inNew, keepE, NEWB, atGate, houseDist, wallDist, HBX, WU, waters, fitTo, WEEDP, ALLR, PLV, CHIM, LTU, HC, HG, HILL, BANKS, WATER, PONDS, SDC, flatLeaf, fineLeaf, cornersOf, len2, G, NEAR, SEGS, inHouse, inCore, inPoly, inYard, roadDist, PLATE, intro };
  }
