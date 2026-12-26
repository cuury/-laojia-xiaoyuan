  /* ===================== 整个村子（照 2010 年 11 月的卫星图，2026-12）=====================
   * 数据在 vdata.js。这里负责：地面底色（一张画布，随季节重画）、路、房子、院墙、树、草垛、电线、沙盘底板
   */
  function buildVillage({ E, X, LOW, Kit, kitMat, litGeo, ticks, onSeason, rnd, hx }) {
    const G = new nt(); G.name = "village"; Ae.add(G);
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
    const HILL = (x, z) => { const t = Math.max(0, Math.min(1, (-235 - x) / 205)), u = Math.max(0, Math.min(1, (z - 45) / 105)); const d = Math.max(0, Math.min(1, (-66 - x) / 56)); return 8 * t * t * (3 - 2 * t) * (1 - u * u * (3 - 2 * u)) - 1.6 * d * d * (3 - 2 * d); };
    { const r0 = wn.render, v0 = new w(); wn.render = function (sc2, cam, ...a) { if (sc2 !== Ae || cam !== Le) return r0.call(wn, sc2, cam, ...a); const p = X.walk ? Le.position : Rt.target, h = HILL(p.x, p.z); if (Math.abs(h) < 0.001) return r0.call(wn, sc2, cam, ...a); v0.copy(Le.position); Le.position.y += h; Le.updateMatrixWorld(); try { return r0.call(wn, sc2, cam, ...a); } finally { Le.position.copy(v0); Le.updateMatrixWorld(); } }; }
    const PLX = [], PLZ = []; for (let x = -440; x <= -234; x += 10.25) PLX.push(x); for (let x = -122; x <= -65; x += 5.6) PLX.push(x); for (let z = 45; z <= 150; z += 10.5) PLZ.push(z);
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
        for (const [ax, L, a, b] of [[0, PLX, x0, x1], [2, x0 < -235 ? PLZ : [], z0, z1]]) for (const v of L) if (v > a && v < b) { const n = []; for (const p of ps) for (const h of cut2(p, ax, v)) if (h.length > 2) n.push(h); ps = n; }
        for (const p of ps) for (let k = 1; k < p.length - 1; k++) out.push(p[0], p[k], p[k + 1]);
      }
      const o = new gt(); let off = 0;
      N.forEach((n, k) => { const a = new Float32Array(out.length * S[k]); out.forEach((v, i) => { for (let j = 0; j < S[k]; j++) a[i * S[k] + j] = v[off + j]; }); off += S[k]; o.setAttribute(n, new Ct(a, S[k])); });
      return o;
    };
    const SEGS = []; // 走进村子时挡人的墙 [x0,z0,x1,z1]
    const cornersOf = (x, z, L, W, y, m = 0) => { const c = Math.cos(y), s = Math.sin(y), a = L / 2 + m, b = W / 2 + m; return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([i, j]) => [x + c * i + s * j, z - s * i + c * j]); };
    const inPoly = (x, z, p) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
    const HC = VIL.H.map((h) => cornersOf(h[0], h[1], h[2], h[3], h[4], 0.4));
    const HG = new Map(); HC.forEach((c, i) => { const xs = c.map((p) => p[0]), zs = c.map((p) => p[1]); for (let a = Math.floor(Math.min(...xs) / 12); a <= Math.floor(Math.max(...xs) / 12); a++) for (let b = Math.floor(Math.min(...zs) / 12); b <= Math.floor(Math.max(...zs) / 12); b++) { const k = a * 4096 + b; (HG.get(k) || HG.set(k, []).get(k)).push(i); } });
    const inHouse = (x, z) => { const l = HG.get(Math.floor(x / 12) * 4096 + Math.floor(z / 12)); return !!l && l.some((i) => inPoly(x, z, HC[i])); };
    const CORE = [[-1.2, -5.7, 36, 29.2], [-36.2, 31, 5, 63]]; // 两家院子：地面、东西都是单独做的
    const CUT = [[0, -0.35, 6.75, 28, 0.25, 0.3, 0.2, 0.2], [6.3, 1.05, 33.15, 28, 0.2, 0.3, 0.2, 0.2], [-34.3, 31.9, 2.8, 60.9, 5.8, 2.8, 3.4, 2.3]]; // 村子的地面在这两家院子里挖空
    const inCore = (x, z, m = 0) => CORE.some((b) => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m);
    VIL.W = VIL.W.map((w3) => { let p = w3.slice(1); for (const k of [0.22, 0.25, 0.25]) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], [b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k]]; }); const o = []; for (const a of p) if (!o.length || Math.hypot(a[0] - o[o.length - 1][0], a[1] - o[o.length - 1][1]) > 0.8) o.push(a); return [w3[0], ...o]; }); // 水塘边磨圆
    VIL.T = VIL.T.filter((t) => !inCore(t[0], t[1], 5) && !inHouse(t[0], t[1]));
    // 路：中线（算距离用）+ 接好路口的整张路面（画、建模用）
    const MAIN = VIL.MC, ALLR = [[5.2, ...MAIN], ...VIL.R], ROADS = [...VIL.RP, ...VIL.RO];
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

    /* ---------- 地面底色：田、院坝、踩出来的土、墙根的影子，画在画布上 ----------
     * 两张：村子中心一张细的，整块底板一张粗的（转成和底板一个方向，不浪费） */
    const P4 = VIL.P, len2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
    const mkCv = (px) => { const c = document.createElement("canvas"); c.width = c.height = px; const t = new zs(c); t.colorSpace = Ht; t.anisotropy = 8; return { c, t, px }; };
    const CIN = mkCv(LOW ? 1024 : 2048), COUT = mkCv(2048);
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
    const concrete = (c, col) => { c.strokeStyle = col; c.lineCap = "butt"; for (const [m, a] of [[4.5, 0.3], [2.6, 0.5], [1.2, 1]]) { c.globalAlpha = a; for (const r5 of [[5.2, ...MAIN], ...VIL.CR.map((i) => VIL.R[i])]) { c.beginPath(); for (let i = 1; i < r5.length; i++) i > 1 ? c.lineTo(...r5[i]) : c.moveTo(...r5[i]); c.lineWidth = r5[0] + m; c.stroke(); } } c.lineCap = "round"; };
    function paint1(CV, s) {
      const c = CV.c.getContext("2d"), p = PAL[s] || PAL.autumn, r = rnd(99), inner = CV === CIN, step = inner ? 0.9 : 2.6;
      const near2 = (x, z, m) => !inner || VIL.inQuad(VIL.P0, x, z, -m);
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, CV.px, CV.px); c.setTransform(...CV.m);
      c.lineJoin = c.lineCap = "round";
      const path = (ps) => { c.beginPath(); ps.forEach((q3, i) => (i ? c.lineTo(q3[0], q3[1]) : c.moveTo(q3[0], q3[1]))); c.closePath(); };
      const rpath = (g) => { c.beginPath(); for (const ps of g) { ps.forEach((q3, i) => (i ? c.lineTo(q3[0], q3[1]) : c.moveTo(q3[0], q3[1]))); c.closePath(); } }; // 带洞的路面
      const edge = (col, ls) => { c.strokeStyle = col; for (const g of ROADS) { rpath(g); for (const [m, a] of ls) { c.globalAlpha = a; c.lineWidth = m * 2; c.stroke(); } } }; // 路沿往外 m 米
      const HH = VIL.H.filter((h) => near2(h[0], h[1], 25)), box4 = (ps) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const a of ps) { x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); z0 = Math.min(z0, a[1]); z1 = Math.max(z1, a[1]); } return [x0, x1, z0, z1]; };
      const field = (k, ps, an) => {
        const [x0, x1, z0, z1] = box4(ps), D = Math.hypot(x1 - x0, z1 - z0) / 2 + 1; if (inner && !near2((x0 + x1) / 2, (z0 + z1) / 2, D)) return;
        c.save(); path(ps); c.globalAlpha = k === "m" ? 0.6 : k === "r" ? 0.85 : 0.95; c.fillStyle = k === "x" ? p.x[0] : k === "c" ? p.y : p[k]; c.fill(); c.clip();
        c.translate((x0 + x1) / 2, (z0 + z1) / 2); c.rotate(an);
        if (k === "x") { let v = -D; while (v < D) { const w3 = 5 + r() * r() * 26; c.globalAlpha = 0.95; c.fillStyle = p.x[(r() * p.x.length) | 0]; c.fillRect(-D, v, D * 2, w3); c.globalAlpha = 0.25; c.fillStyle = "#2c2114"; c.fillRect(-D, v, D * 2, 0.6); v += w3; } }
        if (k !== "m" && k !== "c" && k !== "r") for (let v = -D; v < D; v += step) { c.globalAlpha = p.row * (0.5 + r() * 0.8); c.fillStyle = "#2c2114"; c.fillRect(-D, v, D * 2, step * 0.36); c.globalAlpha *= 0.6; c.fillStyle = "#fff4d8"; c.fillRect(-D, v + step * 0.5, D * 2, step * 0.28); }
        for (let i = 0, n = Math.min(420, D * D * (inner ? 0.1 : 0.03)); i < n; i++) { c.globalAlpha = (0.05 + r() * 0.08) * (inner ? 1 : 0.45); c.fillStyle = r() < 0.5 ? "#2c2a14" : "#fff2c8"; c.beginPath(); c.arc((r() - 0.5) * 2 * D, (r() - 0.5) * 2 * D, (0.5 + r() * 2.4) * (inner ? 1 : 2.4), 0, TAU); c.fill(); }
        c.restore(); path(ps); c.globalAlpha = 0.4; c.strokeStyle = p.m; c.lineWidth = inner ? 0.7 : 1.4; c.stroke();
      };
      c.fillStyle = p.m; c.globalAlpha = 0.5; path(inner ? VIL.P0 : P4); c.fill();
      { for (let i = 0; i < 260; i++) { const a = P4[0], u = r(), v = r(); c.globalAlpha = 0.04 + r() * 0.07; c.fillStyle = [p.b, p.g, p.d, "#3c3a20"][(r() * 4) | 0]; c.beginPath(); c.ellipse(a[0] + (P4[1][0] - a[0]) * u + (P4[3][0] - a[0]) * v, a[1] + (P4[1][1] - a[1]) * u + (P4[3][1] - a[1]) * v, 10 + r() * 46, 8 + r() * 26, r() * 3, 0, TAU); c.fill(); } }
      for (const f of VIL.X) field(f[0], f.slice(2), f[1]);
      field("r", VIL.BK, 0); { c.strokeStyle = p.r; path(VIL.BK); for (const [m, a] of [[7, 0.18], [4, 0.25], [2, 0.3]]) { c.globalAlpha = a; c.lineWidth = m; c.stroke(); } }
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
      // 大伯家院子那块地的四边盖严，不露出一条直线
      if (inner) { const b = [[-34.5, 31.8], [3, 31.8], [3, 61], [-34.5, 61]]; c.strokeStyle = p.m; for (let i = 0; i < 9; i++) { path(b); c.globalAlpha = 0.24; c.lineWidth = 11 - i * 1.15; c.stroke(); } c.strokeStyle = p.d; for (let i = 0; i < 5; i++) { path(b); c.globalAlpha = 0.07; c.lineWidth = 7 - i * 1.2; c.stroke(); } }
      // 咱家屋后到马路这一溜：晒草、堆草垛踩出来的土场子
      if (inner) { const b = [[-5, -5], [37, -5], [36.5, 0.4], [-3.5, 0.4]]; c.fillStyle = c.strokeStyle = p.d; for (const [m, a] of [[3, 0.16], [2, 0.22], [1, 0.3], [0, 0.55]]) { path(b); c.globalAlpha = a; c.lineWidth = m * 2 + 0.01; c.stroke(); c.fill(); } for (let i = 0; i < 700; i++) { c.globalAlpha = 0.08 + r() * 0.2; c.strokeStyle = r() < 0.6 ? p.s : r() < 0.5 ? "#6d5a3c" : p.y; c.lineWidth = 0.05 + r() * 0.06; const x = -4 + r() * 40, z = -4.8 + r() * 5, a = r() * 6; c.beginPath(); c.moveTo(x, z); c.lineTo(x + Math.cos(a) * (0.2 + r() * 0.5), z + Math.sin(a) * (0.2 + r() * 0.5)); c.stroke(); } }
      // 路沿带起来的浮土，再把路面本身也画上（从很高的地方看，路也不断）
      edge(p.d, [[0.9, 0.3], [0.45, 0.45]]);
      c.fillStyle = s === "snow" ? "#c6c2b8" : "#c4ad86"; c.globalAlpha = 1; for (const g of ROADS) { rpath(g); c.fill("evenodd"); }
      c.save(); c.beginPath(); for (const g of ROADS) for (const ps of g) { ps.forEach((q3, i) => (i ? c.lineTo(...q3) : c.moveTo(...q3))); c.closePath(); } c.clip("evenodd"); concrete(c, s === "snow" ? "#b4b6b7" : "#99948b"); c.restore();
      // 田埂、塘埂上人走出来的土路
      c.strokeStyle = s === "snow" ? "#cfcdc8" : "#bda67c"; for (const [m, a] of [[1.4, 0.3], [0, 0.75]]) { c.globalAlpha = a; for (const k of VIL.K) { c.beginPath(); k.slice(1).forEach((q3, i) => (i ? c.lineTo(...q3) : c.moveTo(...q3))); c.lineWidth = k[0] + m; c.stroke(); } }
      // 塘埂：水塘外面一圈踩实的土；树林底下颜色深
      for (const w3 of VIL.W) { path(w3.slice(1)); c.globalAlpha = 0.85; c.strokeStyle = p.d; c.lineWidth = 6; c.stroke(); }
      c.fillStyle = s === "snow" ? "#cfd3d2" : "#4a4a2c"; for (const g of VIL.G) { path(g); c.globalAlpha = 0.6; c.fill(); }
      // 墙根、树下的暗影
      c.fillStyle = c.strokeStyle = s === "snow" ? "#5a6270" : "#1e1a12";
      for (const [m, a] of [[3.4, 0.07], [2, 0.1], [0.9, 0.16]]) { c.globalAlpha = a; for (const h of HH) { path(cornersOf(h[0], h[1], h[2], h[3], h[4], 0.1)); c.lineWidth = m; c.fill(); c.stroke(); } }
      for (const t of VIL.T) for (const k of [1.15, 0.85, 0.55]) { c.globalAlpha = s === "winter" || s === "snow" ? 0.05 : 0.11; c.beginPath(); c.arc(t[0], t[1], t[2] * k, 0, TAU); c.fill(); }
      // 细的那张：两家院子和马路跟前挖空，边上淡出；粗的那张：细的盖住的地方挖空
      c.globalCompositeOperation = "destination-out"; c.globalAlpha = 1; c.fillStyle = "#000";
      if (inner) {
        // 挖空的地方四边慢慢淡出：[x0,z0,x1,z1, 左,上,右,下各淡几米]
        for (const [x0, z0, x1, z1, fl, ft2, fr, fb] of CUT) { const n = Math.max(3, Math.round(Math.max(fl, ft2, fr, fb) * 4)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = x0 + fl * t, b = z0 + ft2 * t, d = x1 - fr * t, e = z1 - fb * t, q5 = Math.min(3, Math.max(fl, fb) * 1.2) * (0.4 + t); c.globalAlpha = 1 / (n - i); c.beginPath(); c.moveTo(a + q5, b); c.arcTo(d, b, d, e, q5); c.arcTo(d, e, a, e, q5); c.arcTo(a, e, a, b, q5); c.arcTo(a, b, d, b, q5); c.closePath(); c.fill(); } }
        // 咱家大门口到马路的土路，边上是踩出来的，不齐
        c.strokeStyle = "#000"; path(VIL.GD); for (let i = 0; i < 8; i++) { c.globalAlpha = 1 / (8 - i); c.lineWidth = 1.3 * (1 - i / 7) + 0.01; c.stroke(); c.fill(); }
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
    const PONDS = VIL.W.map((w3) => w3.slice(1)), GND = splitHill(flat([P4, ...PONDS], 0));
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
      sh.vertexShader = "varying vec3 vgP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvgP = (modelMatrix * vec4(position,1.0)).xyz;");
      sh.fragmentShader = `varying vec3 vgP; float vh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x),f.y);}\n` + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        { vec2 p = vgP.xz; float fd = 1.0 - smoothstep(10.0, 40.0, length(vViewPosition)); diffuseColor.rgb *= 0.9 + 0.2 * vn2(p * 1.7); diffuseColor.rgb *= 1.0 + fd * (0.22 * vn2(p * 9.0) + 0.16 * vn2(p * 31.0) - 0.19); diffuseColor.a *= smoothstep(0.02, 0.3, diffuseColor.a * (0.8 + 0.4 * vn2(p * 2.3))); }`);
      sh.fragmentShader = wetFrag(sh.fragmentShader, "vgP.xz", "vn2", "0.4");
    };
    return gmat; };
    const gm = new B(uvOf(within(GND, VIL.P0), CIN), mkG(CIN.t)); gm.position.y = 0.0225; gm.receiveShadow = true; gm.renderOrder = -1; G.add(gm);
    const gm2 = new B(uvOf(GND.clone(), COUT), mkG(COUT.t)); gm2.position.y = 0.01; gm2.renderOrder = -2; G.add(gm2);

    /* ---------- 路 ---------- */
    const CMASK = mkCv(1024); // 白 = 水泥路，黑 = 土路
    { fit(CMASK, P4); const c = CMASK.c.getContext("2d"); c.fillStyle = "#000"; c.fillRect(0, 0, CMASK.px, CMASK.px); c.setTransform(...CMASK.m); c.lineJoin = "round"; concrete(c, "#fff"); CMASK.t.colorSpace = ""; CMASK.t.needsUpdate = true; }
    const RSN = { value: 0 }, roadMats = [];
    const mkRoad = (force) => { // force：-1 看分布图，0 水泥，1 土路
      const m = P(Si.road, { side: 2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 }), M6 = CMASK.m.map((v) => v / CMASK.px);
      const U = { uMk: { value: CMASK.t }, uMa: { value: new w(M6[0], M6[2], M6[4]) }, uMb: { value: new w(M6[1], M6[3], M6[5]) }, uMf: { value: force }, uSn: RSN };
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, U, WETU);
        sh.vertexShader = "varying vec3 rP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nrP = (modelMatrix * vec4(position,1.0)).xyz;");
        sh.fragmentShader = "varying vec3 rP; uniform sampler2D uMk; uniform vec3 uMa, uMb; uniform float uMf, uSn; float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y);}\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
          { vec3 h1 = vec3(rP.xz, 1.0); float dirt = uMf >= 0.0 ? uMf : 1.0 - texture2D(uMk, vec2(dot(uMa, h1), 1.0 - dot(uMb, h1))).r;
            dirt = smoothstep(0.25, 0.75, dirt + (rn(rP.xz * 1.6) - 0.5) * 0.5);
            float n1 = rn(rP.xz * 0.35), n2 = rn(rP.xz * 5.0), n3 = rn(rP.xz * 0.9 + 7.0);
            vec3 cc = diffuseColor.rgb * (0.86 + 0.24 * n1) * (0.94 + 0.12 * n2); cc = mix(cc, vec3(0.42, 0.35, 0.26), 0.28 * smoothstep(0.5, 0.85, n3));
            vec3 dd = diffuseColor.rgb * mix(vec3(1.3, 1.1, 0.8), vec3(1.02, 0.98, 0.92), uSn) * (0.8 + 0.3 * n1) * (0.88 + 0.2 * n2) * (0.92 + 0.14 * rn(rP.xz * 14.0)); dd *= 1.0 - 0.16 * smoothstep(0.55, 0.9, n3);
            diffuseColor.rgb = mix(cc, dd, dirt); }`);
        sh.fragmentShader = wetFrag(sh.fragmentShader, "rP.xz", "rn", "0.9");
      };
      roadMats.push(m); return m;
    };
    const roadMat = mkRoad(-1);
    const smooth = (ps) => { if (ps.length < 3) return ps; const o = [ps[0]]; for (let i = 0; i < ps.length - 1; i++) { const a = ps[Math.max(0, i - 1)], b = ps[i], c = ps[i + 1], d = ps[Math.min(ps.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / 3)); for (let k = 1; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } return o; };
    const ribbon = (ps, wd2, y) => { const pos = [], idx = [], nor = []; ps.forEach((p, i) => { const a = ps[Math.max(0, i - 1)], b = ps[Math.min(ps.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, k = (wd2 / 2) * (1 + 0.05 * Math.sin(i * 1.7)); pos.push(p[0] + nx * k, y, p[1] + nz * k, p[0] - nx * k, y, p[1] - nz * k); nor.push(0, 1, 0, 0, 1, 0); if (i) { const o = i * 2; idx.push(o - 2, o, o - 1, o - 1, o, o + 1); } }); const g = new gt(); g.setAttribute("position", new Qe(pos, 3)); g.setAttribute("normal", new Qe(nor, 3)); g.setAttribute("uv", new Qe(pos.map((_, i) => 0).slice(0, (pos.length / 3) * 2), 2)); g.setIndex(idx); return g; };
    {
      const m = new B(splitHill($l(VIL.RP.map((g) => flat(g, 0.04)))), roadMat); m.receiveShadow = true; m.name = "roads"; G.add(m);
      // 底板外面：每条路接着往远处走
      const far = (gs, mat) => { if (!gs.length) return; const f = new B($l(gs), mat); f.name = "roadsFar"; E.FAR.add(f); }, rb = (r5) => ribbon(smooth(r5.slice(1)), r5[0], 0.04).toNonIndexed();
      far(VIL.RO.map((g) => splitHill(flat(g, 0.04))), roadMat); far(VIL.RE.filter((_, i) => VIL.RC.includes(i)).map(rb), mkRoad(0)); far(VIL.RE.filter((_, i) => !VIL.RC.includes(i)).map(rb), mkRoad(1));
      // 大门口到马路的土路，跟院子前面那块地是一样的土
      const d = new B(new xe(16.2, 0.0195, 5.704).translate(4.5, 0.00975, -2.848), Fi(15920354)); d.receiveShadow = true; d.castShadow = false; G.add(d); Nr(d);
    }

    /* ---------- 水泥院坝：伸缩缝、水渍用着色器画，近看边是直的 ---------- */
    {
      const pos = [], uv = [], nor = [], idx = [];
      VIL.Y.forEach((y, k) => { if (y[5] === 2) return; const c = cornersOf(y[0], y[1], y[2], y[3], y[4]), o = pos.length / 3, h = 0.028 + (k % 4) * 0.0008; c.forEach(([x, z]) => { pos.push(x, h, z); nor.push(0, 1, 0); }); uv.push(0, 0, y[2], 0, y[2], y[3], 0, y[3]); idx.push(o, o + 2, o + 1, o, o + 3, o + 2); });
      const g = new gt(); g.setAttribute("position", new Qe(pos, 3)); g.setAttribute("normal", new Qe(nor, 3)); g.setAttribute("uv", new Qe(uv, 2)); g.setIndex(idx);
      const m = P(0xcdc4b0, { side: 2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 });
      m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, WETU);
        sh.vertexShader = "varying vec2 yU; varying vec3 yP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nyU = uv; yP = (modelMatrix * vec4(position,1.0)).xyz;");
        sh.fragmentShader = "varying vec2 yU; varying vec3 yP; float yh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float yn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(yh(i),yh(i+vec2(1,0)),f.x),mix(yh(i+vec2(0,1)),yh(i+vec2(1,1)),f.x),f.y);}\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
          { vec2 cell = floor(yU / 3.6), q = abs(fract(yU / 3.6) - 0.5) * 3.6; float fw = fwidth(yU.x) + fwidth(yU.y), ln = smoothstep(1.8 - 0.035 - fw, 1.8 - 0.01, max(q.x, q.y)) * (1.0 - smoothstep(0.05, 0.5, fw));
            diffuseColor.rgb *= (0.94 + 0.1 * yh(cell)) * (0.86 + 0.22 * yn2(yP.xz * 0.6)) * (0.95 + 0.1 * yn2(yP.xz * 6.0));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.27, 0.2), 0.3 * smoothstep(0.55, 0.9, yn2(yP.xz * 0.45 + 3.0))); diffuseColor.rgb *= 1.0 - 0.45 * ln; }`);
        sh.fragmentShader = wetFrag(sh.fragmentShader, "yP.xz", "yn2", "0.7");
      };
      const mesh = new B(splitHill(g), m); mesh.receiveShadow = true; G.add(mesh);
      onSeason.push((s) => m.color.set((PAL[s] || PAL.autumn).y));
    }

    /* ---------- 水塘 ---------- */
    const WATER = -0.78, BANKS = [], PLV = PONDS.map((p) => Math.min(...p.map((a) => HILL(a[0], a[1]))) + WATER); // 每个塘的水面高（真实高度）；顶点里先减掉地势，显卡再加回来，水面就是平的
    const WU = { uT: E.U.time, uSky: { value: new Be(0xdfe6ea) } }, waters = [];
    for (const k of ["w", "d", "a"]) {
      const gs = VIL.W.filter((w3) => w3[0] === k).map((w3) => new Uo(new Lo(w3.slice(1).map(([x, z]) => new oe(x, -z))), { depth: 0.02, bevelEnabled: false }).rotateX(-Math.PI / 2).toNonIndexed());
      if (!gs.length) continue; VIL.W.filter((w3) => w3[0] === k).forEach((w3, i) => { const p = gs[i].attributes.position, L0 = PLV[VIL.W.indexOf(w3)]; for (let j = 0; j < p.count; j++) p.setY(j, p.getY(j) + L0 - HILL(p.getX(j), p.getZ(j))); });
      const col = { w: 0x3d5148, d: 0x26343a, a: 0x8fa964 }[k], m = P(col, { roughness: k === "a" ? 0.95 : 0.25, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -5 }); m.userData.c0 = col; m.userData.k = k;
      if (k === "a") m.onBeforeCompile = (sh) => {
        sh.vertexShader = "varying vec3 wP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nwP = (modelMatrix * vec4(position,1.0)).xyz;");
        sh.fragmentShader = `varying vec3 wP; float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float wn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}\n` + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
          { vec2 p = wP.xz; p += 3.0 * vec2(wn2(p * 0.12), wn2(p * 0.12 + 9.0)); float n = wn2(p * 0.055) * 0.55 + wn2(p * 0.16 + 4.0) * 0.28 + wn2(p * 0.6 + 8.0) * 0.17;
            float duck = smoothstep(0.38, 0.52, n + 0.1 * (wn2(p * 2.4) - 0.5)); vec3 wat = diffuseColor.rgb * vec3(0.42, 0.55, 0.62);
            diffuseColor.rgb = mix(wat, diffuseColor.rgb * (0.86 + 0.3 * wn2(p * 0.35 + 2.0)) * (0.9 + 0.2 * wn2(p * 7.0)), duck); }`);
      };
      if (k !== "a") m.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, WU);
        sh.vertexShader = "varying vec3 wP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nwP = (modelMatrix * vec4(position,1.0)).xyz;");
        sh.fragmentShader = `varying vec3 wP; uniform float uT; uniform vec3 uSky; float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float wn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}\n` + sh.fragmentShader
          .replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb *= 0.8 + 0.4 * wn2(wP.xz * 0.05);")
          .replace("#include <opaque_fragment>", `{ vec3 V2 = normalize(cameraPosition - wP); vec2 q = wP.xz * 0.9; float r1 = wn2(q + uT * 0.35) + wn2(q * 2.3 - uT * 0.5) - 1.0; float f = pow(1.0 - clamp(V2.y + r1 * 0.07 * (1.0 - V2.y), 0.0, 1.0), 3.0); outgoingLight = mix(outgoingLight, uSky, clamp(0.08 + f * 0.85, 0.0, 0.92)); }
          #include <opaque_fragment>`);
      };
      const mesh = new B($l(gs), m); mesh.receiveShadow = true; G.add(mesh); waters.push(m);
    }
    { // 塘边的土坡：岸上一圈踩实的土，往下是斜坡，水边一道湿泥
      const pos = [], idx = [], cols = { n: [], g: [], s: [] }, nr = rnd(515), step = LOW ? 3.2 : 2.1;
      const pal = { n: [0x9a855f, 0x947e58, 0x8a7350, 0x65543b, 0x453a2a], g: [0x7f8a4e, 0x7a8845, 0x7c7549, 0x615437, 0x453a2a], s: [0xe2e3e2, 0xdadcdd, 0xa9a59c, 0x5b544a, 0x35312b] }, hc = {}; for (const k in pal) hc[k] = pal[k].map(hx);
      PONDS.forEach((p0, wi2) => {
        let A = 0; p0.forEach((a, i) => { const b = p0[(i + 1) % p0.length]; A += a[0] * b[1] - b[0] * a[1]; });
        const ps = []; p0.forEach((a, i) => { const b = p0[(i + 1) % p0.length], n = Math.max(1, Math.round(len2(a, b) / step)); for (let k = 0; k < n; k++) ps.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); SEGS.push([a[0], a[1], b[0], b[1]]); });
        const n = ps.length, o = pos.length / 3, sg = A > 0 ? 1 : -1, deep = Math.min(1, Math.sqrt(Math.abs(A) / 2) / 22), w1 = nr() * 9, w2 = nr() * 9;
        ps.forEach((p, i) => {
          const a = ps[(i + n - 1) % n], b = ps[(i + 1) % n], l = len2(a, b) || 1, nx = (-(b[1] - a[1]) / l) * sg, nz = ((b[0] - a[0]) / l) * sg, u = (i / n) * TAU;
          const m = (0.95 + 0.28 * Math.sin(u * 7 + w1) + 0.2 * Math.sin(u * 17 + w2) + (nr() - 0.5) * 0.25) * deep, out = Math.max(0.1, Math.min(1.0, roadDist(p[0], p[1]) - 0.12)), j3 = (nr() - 0.5) * 0.06;
          const T0 = HILL(p[0], p[1]), Lw = PLV[wi2], ex2 = 1 + (T0 + WATER - Lw) * 0.8; // 塘在坡上时，高的那边岸坡长一些
          [[out, T0 + 0.03], [out * 0.35, T0 + 0.05 + 0.05 * out + j3], [-0.3 * m * ex2, T0 - 0.24 - (ex2 - 1) * 0.4 + j3], [-1.35 * m * ex2, Lw - 0.14], [-2.9 * m * ex2, Lw - 0.92]].forEach(([d, y0], k) => { const X9 = p[0] - nx * d, Z9 = p[1] - nz * d; pos.push(X9, y0 - HILL(X9, Z9), Z9); const v = 0.88 + nr() * 0.24; for (const c in cols) cols[c].push(...hc[c][k].map((q2) => q2 * v)); });
          BANKS.push([p[0], p[1], nx, nz, m, wi2, out]);
          for (let k = 0; k < 4; k++) { const c = o + i * 5 + k, d = o + ((i + 1) % n) * 5 + k; sg > 0 ? idx.push(c, c + 1, d, d, c + 1, d + 1) : idx.push(c, d, c + 1, d, d + 1, c + 1); }
        });
      });
      const g = new gt(); g.setAttribute("position", new Qe(pos, 3)); const ca = {}; for (const c in cols) ca[c] = new Qe(cols[c], 3); g.setAttribute("color", ca.n); g.setIndex(idx); g.computeVertexNormals();
      const m = P(0xffffff, { vertexColors: true, side: 2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 }), bm = new B(g, m); bm.receiveShadow = true; bm.name = "banks"; G.add(bm);
      onSeason.push((s) => { const sn2 = s === "snow"; g.setAttribute("color", sn2 ? ca.s : s === "summer" || s === "spring" ? ca.g : ca.n); waters.forEach((m) => { m.color.setHex(m.userData.c0); if (sn2) m.color.lerp(new Be(0xc2ced4), m.userData.k === "d" ? 0.35 : 0.6); else if (m.userData.k === "a" && s === "winter") m.color.setHex(0x74805a); }); });
      ticks.push(() => { WU.uSky.value.copy(!X.dio && Ae.background && Ae.background.isColor ? Ae.background : X.dio ? new Be(0xa9bcc6) : Nh).multiplyScalar(1 - X.night * 0.9); WETU.uSkyW.value.copy(WU.uSky.value); });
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
    const TILE = { g: [0x5d6164, 0x686a6b, 0x6f6c67], t: [0x6d4c3e, 0x614839], o: [0x96583f, 0x8c5140], e: [0x8c463a, 0x84453c], r: [0x5a2b2b, 0x61302f], b: [0x5b74a0, 0x7488b0], w: [0xdfe4e6, 0xe8ebec], s: [0x6b625a, 0x5f5a55] };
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
        K.box(M, -x - 0.25, x + 0.25, H, p0, -z - 0.25, z + 0.55, hx(0xb4b0a4), true);
        K.box(M, -x, x, p0, p1, z - t, z, wall); K.box(M, -x, x, p0, p1, -z, -z + t, side); K.box(M, -x, -x + t, p0, p1, -z, z, side); K.box(M, x - t, x, p0, p1, -z, z, side);
        if (two && r() < 0.6) { K.box(M, x - 2.6, x - 0.3, p0, p0 + 2.1, -z + 0.2, -z + 2.6, side); K.box(M, x - 2.8, x - 0.1, p0 + 2.1, p0 + 2.22, -z, -z + 2.8, trim, true); }
        return p1;
      }
      const tile = pick(TILE[st0] || TILE.g), e = shed ? 0.25 : 0.45, th = steel ? 0.06 : 0.14, ey = H - 0.04;
      if (shed) { // 单坡小棚
        const y1 = H + Math.min(0.9, W * 0.14); K.face(M, [[-x - e, ey + th, z + e], [x + e, ey + th, z + e], [x + e, y1 + th, -z - e], [-x - e, y1 + th, -z - e]], tile);
        K.face(M, [[-x - e, ey, z + e], [x + e, ey, z + e], [x + e, ey + th, z + e], [-x - e, ey + th, z + e]], tile.map((v) => v * 0.7)); K.face(M, [[x + e, y1, -z - e], [-x - e, y1, -z - e], [-x - e, y1 + th, -z - e], [x + e, y1 + th, -z - e]], tile.map((v) => v * 0.7));
        for (const s of [1, -1]) { const g = [[s * x, H, z], [s * x, H, -z], [s * x, y1, -z]]; K.face(M, s > 0 ? g : g.reverse(), side); const g2 = [[s * (x + e), ey, z + e], [s * (x + e), y1, -z - e], [s * (x + e), y1 + th, -z - e], [s * (x + e), ey + th, z + e]]; K.face(M, s > 0 ? g2 : g2.reverse(), tile.map((v) => v * 0.6)); }
        K.face(M, [[x, H, -z], [-x, H, -z], [-x, y1, -z], [x, y1, -z]], side);
        return y1;
      }
      const ry = H + (steel ? Math.min(1.3, W * 0.1) : Math.min(3.1, Math.max(1.1, W * 0.24)));
      for (const s of [1, -1]) {
        const q4 = (a, b, c2, d2) => (s > 0 ? [a, b, c2, d2] : [b, a, d2, c2]), zz = s * (z + e);
        K.face(M, q4([-x - e, ey + th, zz], [x + e, ey + th, zz], [x + e, ry + th, 0], [-x - e, ry + th, 0]), tile.map((v) => v * (s > 0 ? 1 : 0.94)));
        K.face(M, q4([x + e, ey, zz], [-x - e, ey, zz], [-x - e, ry, 0], [x + e, ry, 0]), hx(0x7d6c5a), [0, 0.35, s]);
        K.face(M, q4([-x - e, ey, zz], [x + e, ey, zz], [x + e, ey + th, zz], [-x - e, ey + th, zz]), tile.map((v) => v * 0.7));
        K.face(M, s > 0 ? [[x, H, z], [x, H, -z], [x, ry, 0]] : [[-x, H, -z], [-x, H, z], [-x, ry, 0]], side);
        const ex = s * (x + e), t2 = tile.map((v) => v * 0.7), a1 = [[ex, ey, z + e], [ex, ry, 0], [ex, ry + th, 0], [ex, ey + th, z + e]], a2 = [[ex, ry, 0], [ex, ey, -z - e], [ex, ey + th, -z - e], [ex, ry + th, 0]];
        K.face(M, s > 0 ? a1 : a1.reverse(), t2); K.face(M, s > 0 ? a2 : a2.reverse(), t2);
      }
      if (!steel) { if (!tiny || L > 5) CHIM.push([px + Math.cos(yaw) * x * 0.55, ry + 1, pz - Math.sin(yaw) * x * 0.55, tiny ? 1 : 0]); K.box(M, -x - e, x + e, ry + th - 0.04, ry + th + 0.14, -0.12, 0.12, tile.map((v) => v * 0.8)); K.box(M, x * 0.55, x * 0.55 + 0.55, H, ry + 0.8, -1, -0.5, hx(0x9c5a44)); h.chim = [px + Math.cos(yaw) * x * 0.55, ry + 1, pz - Math.sin(yaw) * x * 0.55]; }
      if (two && st0 === "g" && r() < 0.35) { const bx = -x * 0.4, y0 = H + (ry - H) * 0.45 + 0.2; K.face(M, [[bx, y0 - 0.25, z * 0.72], [bx + 1.3, y0 - 0.25, z * 0.72], [bx + 1.3, y0 + 0.75, z * 0.45], [bx, y0 + 0.75, z * 0.45]], hx(0x2a3348)); K.box(M, bx - 0.1, bx + 1.4, y0 + 0.7, y0 + 1.05, z * 0.36, z * 0.45, hx(0xc9ccd0)); }
      return ry;
    }
    const NEAR = [], chunks = {}, r = rnd(20260), SMALL = Kit(); // SMALL：两家附近的小房子，合成一块，有影子
    const wallK = {}; // 院墙跟着所在的那一片走
    const keyOf = (x, z) => Math.floor((x + 1000) / 210) + "," + Math.floor((z + 1000) / 210);
    VIL.H.forEach((h, i) => {
      const dx = Math.max(-36 - h[0], 0, h[0] - 36), dz = Math.max(-4 - h[1], 0, h[1] - 62), near = Math.hypot(dx, dz) < 34;
      const c = cornersOf(h[0], h[1], h[2], h[3], h[4], 0.02), T9 = HILL(h[0], h[1]), lvl = h[0] < -58 ? (a, n0) => { for (let i = n0; i < a.length; i += 3) a[i + 1] += T9 - HILL(a[i], a[i + 2]); } : null, w0 = WIN.a.p.length;
      c.forEach((p, k) => { const q2 = c[(k + 1) % 4]; SEGS.push([p[0], p[1], q2[0], q2[1]]); });
      const xs2 = c.map((p) => p[0]), zs2 = c.map((p) => p[1]), bb = [Math.min(...xs2), Math.max(...xs2), Math.min(...zs2), Math.max(...zs2)];
      if (bb[1] > -46 && bb[0] < 58 && bb[3] > -20 && bb[2] < 76) yn.push(Object.assign(bb, { id: undefined }));
      if (near && h[2] * h[3] < 34) vhouse(SMALL, h, r, true);
      else if (near) {
        const K = Kit(), top = vhouse(K, h, r, true), m = K.mesh(kitMat); m.castShadow = m.receiveShadow = true; G.add(m);
        const g2 = new B(m.geometry, new Gt({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false })); g2.visible = false; G.add(g2);
        NEAR.push({ m, gm: g2, box: new Zt(new w(bb[0] - 0.5, 0, bb[2] - 0.5), new w(bb[1] + 0.5, top + 0.4, bb[3] + 0.5)) });
      } else { const K = (chunks[keyOf(h[0], h[1])] ||= Kit()), n0 = K.pos.length; vhouse(K, h, r, false, (LOW && Math.hypot(h[0], h[1] - 30) > 120) || Math.hypot(h[0], h[1] - 30) > 330); lvl && lvl(K.pos, n0); }
      lvl && lvl(WIN.a.p, w0);
    });
    // 院墙：一圈一人多高的砖墙，正面留门
    VIL.Y.forEach((y) => {
      if (!y[5]) return;
      const [px, pz, L, W, yaw] = y, K = (chunks[keyOf(px, pz)] ||= Kit()), M = new ft().makeRotationY(yaw).setPosition(px, 0, pz), brick = hx([0xa4604a, 0x9c5a44, 0xb8b0a0][(r() * 3) | 0]), cap = hx(0x8f8a80), c = Math.cos(yaw), s = Math.sin(yaw);
      const put = (x0, z0, x1, z1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2)); for (let i = 0; i < n; i++) { const a = [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n], b = [x0 + ((x1 - x0) * (i + 1)) / n, z0 + ((z1 - z0) * (i + 1)) / n], wx = px + c * (a[0] + b[0]) / 2 + s * (a[1] + b[1]) / 2, wz = pz - s * (a[0] + b[0]) / 2 + c * (a[1] + b[1]) / 2; if (inHouse(wx, wz) || roadDist(wx, wz) < 0.8 || inCore(wx, wz, 0.5)) continue; const t = 0.12, X0 = Math.min(a[0], b[0]), X1 = Math.max(a[0], b[0]), Z0 = Math.min(a[1], b[1]), Z1 = Math.max(a[1], b[1]); K.box(M, X0 - t, X1 + t, 0, 1.9, Z0 - t, Z1 + t, brick); K.box(M, X0 - t - 0.05, X1 + t + 0.05, 1.9, 2, Z0 - t - 0.05, Z1 + t + 0.05, cap, true); SEGS.push([px + c * a[0] + s * a[1], pz - s * a[0] + c * a[1], px + c * b[0] + s * b[1], pz - s * b[0] + c * b[1]]); } };
      const a = L / 2, b = W / 2, sd = y[6] || 0; // 门开在哪边：0 正面 1 右 3 左（朝着路）
      const wall1 = (x0, z0, x1, z1, gate) => { if (!gate) return put(x0, z0, x1, z1); const l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, m = l / 2; put(x0, z0, x0 + ux * (m - 1.7), z0 + uz * (m - 1.7)); put(x0 + ux * (m + 1.7), z0 + uz * (m + 1.7), x1, z1); };
      wall1(-a, -b, -a, b, sd === 3); wall1(a, -b, a, b, sd === 1); if (sd !== 9) wall1(-a, b, a, b, sd !== 1 && sd !== 3);
      if (sd !== 9) for (const g of [-1.7, 1.7]) { const gx = sd === 1 ? a : sd === 3 ? -a : g, gz = sd === 1 || sd === 3 ? g : b; K.box(M, gx - 0.25, gx + 0.25, 0, 2.5, gz - 0.25, gz + 0.25, brick); K.box(M, gx - 0.32, gx + 0.32, 2.5, 2.62, gz - 0.32, gz + 0.32, cap, true); const cs = [[-0.25, -0.25], [0.25, -0.25], [0.25, 0.25], [-0.25, 0.25]].map(([i, j]) => [px + c * (gx + i) + s * (gz + j), pz - s * (gx + i) + c * (gz + j)]); cs.forEach((p, i) => SEGS.push([...p, ...cs[(i + 1) % 4]])); }
    });
    for (const k in chunks) { const m = chunks[k].mesh(kitMat); m.receiveShadow = true; G.add(m); }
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
      ticks.push(() => { LTU.uN.value = X.night; LTU.uH.value = X.hour; gm4.visible = X.night > 0.1; });
    }

    /* ---------- 树：树干带枝，冬天落叶后还有样子 ---------- */
    {
      const parts = [], br = rnd(17), lim = (x0, y0, z0, x1, y1, z1, r0, r1, n) => { const a = new w(x0, y0, z0), b = new w(x1, y1, z1), d = b.clone().sub(a), l = d.length(), g = new ce(r1, r0, l, n, 1, true).translate(0, l / 2, 0); g.applyQuaternion(new mn().setFromUnitVectors(new w(0, 1, 0), d.normalize())); g.translate(x0, y0, z0); parts.push(g); };
      lim(0, 0, 0, 0, 0.55, 0, 0.032, 0.02, 5);
      for (let i = 0; i < (LOW ? 6 : 10); i++) { const a = br() * TAU, y0 = 0.3 + br() * 0.26, L = 0.24 + br() * 0.16, x1 = Math.cos(a) * L * 0.5, z1 = Math.sin(a) * L * 0.5, y1 = y0 + L * 0.95; lim(0, y0, 0, x1, y1, z1, 0.014, 0.006, 3); for (let k = 0; k < 2; k++) { const b = a + (br() - 0.5) * 2; lim(x1 * 0.6, y0 + (y1 - y0) * 0.6, z1 * 0.6, x1 * 0.6 + Math.cos(b) * 0.1, y1 + br() * 0.06, z1 * 0.6 + Math.sin(b) * 0.1, 0.007, 0.003, 3); } }
      const tg = $l(parts), list = [];
      for (const [k0, [x, z, rad]] of VIL.T.entries()) {
        if (LOW && k0 % 2 && Math.hypot(x, z - 30) > 75) continue;
        const n = rad > 4.4 && !LOW ? 2 : 1; // 大树丛拆成两棵
        for (let k = 0; k < n; k++) { const a = R0() * TAU, d = n > 1 ? rad * 0.42 : 0, R = n > 1 ? rad * 0.72 : rad; const tx = x + Math.cos(a + k * Math.PI) * d, tz = z + Math.sin(a + k * Math.PI) * d; if (inHouse(tx, tz) || roadDist(tx, tz) < 0.5 || inCore(tx, tz, 5) || !VIL.inside(tx, tz, 2)) continue; list.push([tx, tz, R, R0() < 0.3 ? 1 : 0, R0()]); }
      }
      const n = list.length, tm = new mi(tg, P(0x5a4a3a, { roughness: 1 }), n), lmat = new Gt({ color: 0xffffff, map: fineLeaf, alphaTest: 0.34, side: 2, roughness: 0.9 }); E.swayLeaves(lmat); flatLeaf(lmat);
      const lg = (() => { // 一树叶子：小片多一些，近看不会是几片大叶子
        const a = [], N = LOW ? 36 : 56, ls = LOW ? 0.82 : 0.74; for (let i = 0; i < N; i++) { const g = new jt(ls, ls); g.applyQuaternion(new mn().setFromEuler(new ti(br() * 6.28, br() * 6.28, br() * 6.28))); const d = new w(br() - 0.5, (br() - 0.5) * 0.9, br() - 0.5).normalize().multiplyScalar(0.55 + Math.sqrt(br()) * 0.62); g.translate(d.x, d.y, d.z); const n3 = g.attributes.normal, p3 = g.attributes.position; for (let k = 0; k < n3.count; k++) { const v = new w(p3.getX(k), p3.getY(k) * 1.4, p3.getZ(k)).normalize(); n3.setXYZ(k, v.x, v.y, v.z); } a.push(g); }
        return $l(a); })();
      const cm = new mi(lg, lmat, n), o = new tn(), base = [], col = new Be(), c2 = new Be(), zero = new ft().makeScale(0, 0, 0);
      list.forEach(([x, z, R, ev, v], i) => { const h = Math.max(4.5, Math.min(11, R * 1.9 + 1.6 + v * 1.4)); o.position.set(x, 0, z); o.rotation.set(0, v * 9, 0); o.scale.set(h, h, h); o.updateMatrix(); tm.setMatrixAt(i, o.matrix); { const Rc = Math.max(R * 0.76, h * 0.25); o.position.set(x, h * 0.7, z); o.scale.set(Rc, h * 0.29, Rc); } o.updateMatrix(); cm.setMatrixAt(i, o.matrix); base.push(o.matrix.clone()); SEGS.push([x - 0.15, z, x + 0.15, z]); });
      tm.frustumCulled = cm.frustumCulled = false; tm.castShadow = cm.castShadow = !LOW; G.add(tm, cm);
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
    {
      const sp = LOW ? 8.4 : 5.8, pts = [], r3 = rnd(6161);
      for (const g of VIL.G) { const xs2 = g.map((p) => p[0]), zs2 = g.map((p) => p[1]); for (let x = Math.min(...xs2); x < Math.max(...xs2); x += sp) for (let z = Math.min(...zs2); z < Math.max(...zs2); z += sp) { const a = x + (r3() - 0.5) * 2.2, b = z + (r3() - 0.5) * 2.2; if (inPoly(a, b, g) && VIL.inside(a, b, 3) && !inHouse(a, b) && !inCore(a, b, 3) && roadDist(a, b) > 1.2) pts.push([a, b, r3(), r3()]); } }
      const leaf = [], r4 = rnd(31); for (let i = 0; i < (LOW ? 6 : 9); i++) { const g = new jt(1.5, 1.5); g.applyQuaternion(new mn().setFromEuler(new ti(r4() * 6.28, r4() * 6.28, r4() * 6.28))); const d = new w(r4() - 0.5, r4() - 0.5, r4() - 0.5).normalize().multiplyScalar(0.35 + r4() * 0.4); g.translate(d.x, d.y, d.z); const n = g.attributes.normal, p = g.attributes.position; for (let k = 0; k < 4; k++) { const v = new w(p.getX(k), p.getY(k) + 0.6, p.getZ(k)).normalize(); n.setXYZ(k, v.x, v.y, v.z); } leaf.push(g); }
      const mat = new Gt({ color: 0xffffff, map: fineLeaf, alphaTest: 0.34, side: 2, roughness: 0.95 }), n = pts.length, o = new tn(), c = new Be(), c2 = new Be();
      E.swayLeaves(mat); flatLeaf(mat);
      const cr = new mi($l(leaf), mat, n), tk = new mi(new ce(0.012, 0.02, 1, 4, 1, true).translate(0, 0.5, 0), P(0x5f5245, { roughness: 1 }), n);
      pts.forEach(([x, z, a, b], i) => { const h = 9 + a * 4.5, R = sp * (0.36 + b * 0.1) + (LOW ? 0 : 0.5); o.position.set(x, 0, z); o.rotation.set(0, a * 9, 0); o.scale.set(h, h * 0.9, h); o.updateMatrix(); tk.setMatrixAt(i, o.matrix); o.position.set(x, h * 0.62, z); o.scale.set(R, h * 0.36, R); o.updateMatrix(); cr.setMatrixAt(i, o.matrix); SEGS.push([x - 0.14, z, x + 0.14, z]); });
      cr.frustumCulled = tk.frustumCulled = false; G.add(cr, tk);
      onSeason.push((s) => { const C = { spring: [0x93b05e, 0x7c9a50], summer: [0x6f9150, 0x5a7b44], autumn: [0xa6954c, 0x7c8b4a], winter: [0x7d7264, 0x6b6256], snow: [0xc9cfd2, 0xb2b8ba] }[s]; pts.forEach(([, , a, b], i) => cr.setColorAt(i, c.setHex(C[0]).lerp(c2.setHex(C[1]), a).multiplyScalar(0.85 + b * 0.25))); cr.instanceColor.needsUpdate = true; });
    }

    /* ---------- 砖厂：码成一溜一溜晾着的砖坯，上面盖草帘子 ---------- */
    {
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
      // 电线杆：顺着马路和去东边的那条路
      const gs = [], wires = [];
      const line = (pts) => { let prev = null; for (const [x, z] of pts) { if (inHouse(x, z) || roadDist(x, z) < 0.45 || VIL.Y.some((y) => inPoly(x, z, cornersOf(y[0], y[1], y[2], y[3], y[4], 0.3)))) { continue; } gs.push(new ce(0.1, 0.15, 8, 6).translate(x, 4, z).toNonIndexed(), new xe(0.12, 0.12, 1.7).translate(x, 7.6, z).toNonIndexed()); SEGS.push([x - 0.12, z, x + 0.12, z]); if (prev && Math.hypot(prev[0] - x, prev[1] - z) < 60) for (const d of [-0.75, 0.75]) for (let k = 0; k < 8; k++) { const y = (t) => 7.7 - Math.sin(Math.PI * t) * 0.8, a = k / 8, b = (k + 1) / 8; wires.push(prev[0] + (x - prev[0]) * a, y(a), prev[1] + (z - prev[1]) * a + d, prev[0] + (x - prev[0]) * b, y(b), prev[1] + (z - prev[1]) * b + d); } prev = [x, z]; } };
      // 沿着一条路的一侧隔几十米一根：off 是离中线几米（正的在左手边）
      const along = (ps, gap, off, ok) => { const o = []; let acc = gap * 0.5; for (let i = 1; i < ps.length; i++) { const a = ps[i - 1], b = ps[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; let t = acc; for (; t < l; t += gap) { const x = a[0] + ((b[0] - a[0]) * t) / l + nx * off, z = a[1] + ((b[1] - a[1]) * t) / l + nz * off; if (VIL.inside(x, z, 2) && (!ok || ok(x, z))) o.push([x, z]); } acc = t - l; } return o; };
      line(along(MAIN, 34, -3.7, (x) => x < -34 || x > 46)); line(along(VIL.R[0].slice(1), 34, -3.7));
      G.add(new B($l(gs), P(0x8d877b)));
      const wg = new gt(); wg.setAttribute("position", new Qe(wires, 3)); G.add(new xr(wg, new Ns({ color: 0x2a2a2a, transparent: true, opacity: 0.5 })));
    }

    /* ---------- 沙盘：整个村子一块底板 ---------- */
    const PLATE = new nt(); Ae.add(PLATE);
    {
      const top = new B(uvOf(GND.clone(), COUT), ss.material); top.position.y = -0.01; top.receiveShadow = true; PLATE.add(top); Nr(top);
      const HH = 13, skirt = (ps, y0, y1, mat, uvK) => { const pos = [], uv = [], idx = []; let u = 0; ps.forEach((a, i) => { const b = ps[(i + 1) % ps.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = pos.length / 3; pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]); uv.push(u, 0, u + l / uvK, 0, u + l / uvK, _t.H, u, _t.H); idx.push(o, o + 2, o + 1, o, o + 3, o + 2); u += l / uvK; }); const g = new gt(); g.setAttribute("position", new Qe(pos, 3)); g.setAttribute("uv", new Qe(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return new B(g, mat); };
      const grow = (m) => { const p = VIL.P, cx = p.reduce((a, b) => a + b[0], 0) / 4, cz = p.reduce((a, b) => a + b[1], 0) / 4; return p.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz); return [x + ((x - cx) / l) * m, z + ((z - cz) / l) * m]; }); };
      const dense = VIL.P.flatMap((a, i) => { const b = VIL.P[(i + 1) % 4], n = Math.ceil(len2(a, b) / 10); return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });
      PLATE.add(skirt(dense, -HH, -0.01, new Gt({ map: Mg, roughness: 0.95, side: 2 }), 10));
      const wood = P(3878695, { roughness: 0.6, side: 2 }), b0 = grow(9); PLATE.add(skirt(b0, -HH - 4, -HH, wood, 4));
      const lid = new gt(); lid.setAttribute("position", new Qe(b0.flatMap(([x, z]) => [x, -HH, z]), 3)); lid.setIndex([0, 2, 1, 0, 3, 2]); lid.computeVertexNormals(); PLATE.add(new B(lid, wood));
    }
    // 原来两家院子各自的小底板不要了
    Wo.visible = false; q.uncle && q.uncle.traverse((m) => { if (m.isMesh && (Array.isArray(m.material) ? m.material.includes(_i) : m.geometry.type === "BoxGeometry" && m.position.y < -1)) m.visible = false; });
    { const a = 1150, sq = [[3 - a, 260 - a], [3 + a, 260 - a], [3 + a, 260 + a], [3 - a, 260 + a]], g = $l([splitHill(flat([sq, P4], 0)), GND.clone()].map((q2) => { q2.setAttribute("uv", new Ct(new Float32Array(q2.attributes.position.count * 2), 2)); return q2; })); ss.geometry = g; ss.rotation.set(0, 0, 0); ss.position.x = 0; ss.position.z = 0; Nr(ss); }
    // 远处的大田也跟着地势走
    E.FAR.updateMatrixWorld(true); E.FAR.traverse((m) => { if (!m.isMesh || m.isInstancedMesh) return; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; if (b.min.x + m.position.x > -66 || (b.max.x - b.min.x) < 40) return; const g = m.geometry.clone(); g.translate(m.position.x, 0, m.position.z); m.position.x = m.position.z = 0; m.geometry = splitHill(g); });
    const Gr0 = Gr;
    Gr = function (n, e) { Gr0(n, e); Wo.visible = false; hM.visible = pM.visible = false; PLATE.visible = n; ss.visible = !n; };
    PLATE.visible = Ti; hM.visible = pM.visible = false; // 原来门口那一截路和路边：换成村里整张的了

    /* ---------- 挡住视线的近处房子变淡；远近裁剪、雾跟着镜头高度走 ---------- */
    const ray = new zo(), hit = new w(); let far0 = 0;
    const story = ["bStory", "bStory2", "bStory3", "bStory4"].map((i) => document.getElementById(i));
    ticks.push(() => {
      const p = Le.position, inStory = X.show || story.some((b) => b && /播放中/.test(b.textContent));
      ray.ray.origin.copy(p); ray.ray.direction.copy(Rt.target).sub(p); const L = ray.ray.direction.length(); ray.ray.direction.normalize();
      const close = !X.walk && L < 230;
      for (const n of NEAR) {
        let g = false;
        if (close) { const h = ray.ray.intersectBox(n.box, hit); g = n.box.containsPoint(p) || (!!h && h.distanceTo(p) < L - 1); }
        n.m.visible = !g; n.gm.visible = g && !inStory;
      }
      if (Ae.fog) { const k = X.walk ? 1.7 : 1 + Math.max(0, p.y - 12) / 28 + Math.max(0, L - 60) / 60; Ae.fog.near *= k; Ae.fog.far *= k; }
      const want = X.walk ? 0.1 : Math.max(0.1, Math.min(4, L * 0.012)); if (Math.abs(want - Le.near) > Le.near * 0.2 || Le.far !== 5200) { Le.near = want; Le.far = 5200; Le.updateProjectionMatrix(); }
    });
    // 天上的东西（云、太阳、月亮、星星）跟着镜头走，放到远山外面去；从高处往下看时收起来
    const KS = 3.6, spr = [...nx, ...ix, Yo, E.moon]; spr.forEach((o) => o.scale.multiplyScalar(KS)); E.stars.scale.setScalar(KS);
    const m0 = E.moon.position.clone();
    ticks.push(() => {
      const p = Le.position, high = !X.walk && p.y > 42;
      E.moon.position.copy(m0);
      for (const o of spr) { o.position.x = p.x + (o.position.x - 12) * KS; o.position.z = p.z + (o.position.z - 28) * KS; o.position.y *= KS * 0.9; if (high && o !== E.moon) o.visible = false; }
      if (!high) for (const o of nx) o.visible = true;
      E.stars.position.set(p.x + 8 * KS, 0, p.z - 37 * KS); E.stars.visible = E.moon.visible = !high && X.night > 0.02;
    });
    Rt.maxDistance = 3200;
    let FLY = null;
    const flyTo = (p1, t1, sec) => { const o0 = Le.position.clone().sub(Rt.target), o1 = p1.clone().sub(t1); hn = null; FLY = { t: 0, sec, t0: Rt.target.clone(), t1: t1.clone(), l0: o0.length(), l1: o1.length(), d0: o0.normalize(), d1: o1.normalize() }; };
    const NOR = new w(0.842, 0, -0.54); // 真正的北边（卫星图朝上的方向）
    const overview = () => {
      const a = innerWidth / innerHeight, v = Math.tan((Le.fov * Math.PI) / 360), h = v * a, small = a < 1, R = Math.max((small ? 300 : 450) / h, 350 / v), el = 0.9, t = new w(-24, 0, 142);
      return [t.clone().addScaledVector(NOR, -Math.cos(el) * R).setY(Math.sin(el) * R), t];
    };
    ticks.push((dt) => {
      if (!FLY) return; if (X.walk || hn || X.show) { FLY = null; return; }
      const f = FLY; f.t += dt; const u = Math.max(0, Math.min(1, f.t / f.sec)), k = u * u * (3 - 2 * u), L = f.l0 * Math.pow(f.l1 / f.l0, k), kt = Math.abs(f.l1 - f.l0) < 1 ? k : (f.l0 - L) / (f.l0 - f.l1);
      Rt.target.lerpVectors(f.t0, f.t1, kt); Le.position.copy(f.d0).lerp(f.d1, k).normalize().multiplyScalar(L).add(Rt.target); Le.lookAt(Rt.target); if (u >= 1) FLY = null;
    });
    for (const ev of ["pointerdown", "wheel"]) wn.domElement.addEventListener(ev, () => (FLY = null), { passive: true });
    // 看全村时标出两家在哪儿（刚打开时不标）
    const pins = [["咱家", 16, 14], ["大伯家", -16, 48]].map(([t, x, z], i) => { const d = document.createElement("div"); d.className = i ? "vpin dn" : "vpin"; d.textContent = t; const o = new Os(d); o.position.set(x, i ? 0 : 6, z); o.visible = false; Ae.add(o); return o; });
    let pinOn = false;
    { const st3 = document.createElement("style"); st3.textContent = ".vpin{background:#b3372b;color:#fff;font-size:13px;line-height:1;padding:5px 9px;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.35);white-space:nowrap;margin-top:-22px}.vpin:after{content:'';position:absolute;left:50%;bottom:-6px;margin-left:-5px;border:5px solid transparent;border-top-color:#b3372b;border-bottom:0}.vpin.dn{margin-top:24px}.vpin.dn:after{bottom:auto;top:-6px;border:5px solid transparent;border-bottom-color:#b3372b;border-top:0}"; document.head.appendChild(st3); }
    ticks.push(() => { const far1 = Le.position.distanceTo(Rt.target) > 260 && !X.walk && !X.show; pins[0].visible = pinOn && far1; pins[1].visible = pinOn && far1 && !!(q.uncle && q.uncle.visible); });
    const bO = document.getElementById("bOrbit"), bV = document.createElement("button"); bV.className = "btn"; bV.id = "bVil"; bV.textContent = "全村"; bO.after(bV);
    bV.onclick = () => { if (document.getElementById("bWalk").classList.contains("pick")) return; if (qt) ws(false); const [p, t] = overview(); pinOn = true; bO.classList.remove("on"); bV.classList.add("on"); flyTo(p, t, 2.2); };
    bO.onclick = () => { bV.classList.remove("on"); if (qt) { ws(false); return; } bO.classList.add("on"); const p0 = Le.position.clone(), t0 = Rt.target.clone(); Gr(Ti); const p1 = Le.position.clone(), t1 = Rt.target.clone(); Le.position.copy(p0); Rt.target.copy(t0); flyTo(p1, t1, 2); };
    let wasWalk = false; ticks.push(() => { if (X.walk && !wasWalk) { bV.classList.remove("on"); const t = document.getElementById("toast"); if (t && /再点一次按钮/.test(t.textContent)) t.style.display = "none"; } wasWalk = X.walk; });
    const intro = () => { const p1 = Le.position.clone(), t1 = Rt.target.clone(), [p, t] = overview(); Le.position.copy(p); Rt.target.copy(t); Le.lookAt(t); FLY = { t: -1.4, sec: 5, t0: t, t1, l0: p.distanceTo(t), l1: p1.distanceTo(t1), d0: p.clone().sub(t).normalize(), d1: p1.clone().sub(t1).normalize() }; };
    // 出了院子一直往前走，会越走越快，村子大
    let fwdT = 0;
    ticks.push((dt) => { const go = X.walk && !window.__room && (En.w || En.arrowup || En["pad-f"]) && !inCore(Le.position.x, Le.position.z, 6); fwdT = go ? fwdT + dt : 0; window.__boost = 1 + Math.min(1.8, Math.max(0, fwdT - 1.2) * 0.6); });
    const YC = VIL.Y.map((y) => cornersOf(y[0], y[1], y[2], y[3], y[4], 0.15)), inYard = (x, z) => YC.some((c, i) => VIL.Y[i][5] !== 2 && Math.abs(VIL.Y[i][0] - x) + Math.abs(VIL.Y[i][1] - z) < 90 && inPoly(x, z, c));
    const fitTo = (px, Q) => { const CV = { px }; fit(CV, Q); return CV.m; };
    return { fitTo, WEEDP, ALLR, PLV, CHIM, LTU, HC, HG, HILL, BANKS, WATER, PONDS, flatLeaf, fineLeaf, cornersOf, WU, len2, G, NEAR, SEGS, inHouse, inCore, inPoly, inYard, roadDist, PLATE, intro };
  }
