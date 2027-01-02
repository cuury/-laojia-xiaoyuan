  /* ===================== 姥爷家、两个村子当中那一片（2026-12）=====================
   * 三块地方按真实位置连成一整片：咱村（VIL）、当中的大田和十字路口（VIL3）、姥爷家的村子（VIL2），盖法都一样（village.js）。
   * 程序里“原点”只有一个：在咱村这边时原点是咱家（__org = 0），走到、飞到、拖到姥爷家那边，原点就换到姥爷家（__org = VIL3.OFF），
   * 整片地方反方向挪一下，看着一点不动。这样两边的人、牲口、点哪儿走哪儿都照旧按自己村的坐标算。
   * 在哪边，另一边就只留个样子（人不动）；看不见、被雾挡着的整块不画。姥爷家的人和杂草头一回过去才放。
   */
  function buildPlace({ E, X, LOW, Kit, kitMat, litGeo, rnd, hx, VG, LIFE, TG, TA, buildFields }) {
    const $ = (s) => document.getElementById(s), HM = VIL2.HM, OF = VIL3.OFF, hyp = Math.hypot, TAU = Math.PI * 2, OG = window.__org, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));
    const HOMEG = new nt(), HOMEV = new nt(), ROOT = new nt(), WORLD = new nt(), MIDG = new nt(); HOMEG.name = "homeyard"; HOMEV.name = "home"; ROOT.name = "laoye"; WORLD.name = "world"; MIDG.name = "between";
    ROOT.position.set(OF[0], 0, OF[1]); ROOT.userData.noref = MIDG.userData.noref = true; WORLD.add(E.FAR, ss, MIDG); Ae.add(HOMEG, HOMEV, ROOT, WORLD);
    const T2 = [], S2 = [], S3 = [], pre = [], post = []; let on = false, V2, V3, LYJ = null, DITCH = null, L2 = null, L3 = null, dirty = false, busy = false;
    const sky = new Set([ea, ri, ri.target, E.stars, E.moon, Yo, ...nx, ...ix, HOMEG, HOMEV, ROOT, WORLD]), stay = (o) => sky.has(o) || o.isLight || o.isCamera;

    /* ---------- 水渠上的拱桥：照老照片做的，一个大拱跨过去，两头肩膀上各有两个小拱洞，桥面中间高，两边各一道矮矮的实心护栏 ---------- */
    const uSn9 = kitMat.userData.uSn, yI = (u) => 0.95 - 3.28 * (u / 14.6) * (u / 14.6), yT = (u) => 0.05 + BRG.r * (1 - (u / BRG.h) * (u / BRG.h));
    function bridge(V) {
      const [a, b] = VIL2.BR, L = hyp(b[0] - a[0], b[1] - a[1]), W9 = 1.8, h = BRG.h + 0.5, S = new Lo(), P9 = [];
      for (let i = 0; i <= 26; i++) { const u = -h + (2 * h * i) / 26; P9.push(new oe(u, Math.max(0.05, yT(u)))); } // 桥面
      P9.push(new oe(h, -2.2), new oe(17.2, -3.6), new oe(14.75, -3.6)); for (let i = 0; i <= 30; i++) { const u = 14.6 - (29.2 * i) / 30; P9.push(new oe(u, yI(u))); } P9.push(new oe(-14.75, -3.6), new oe(-17.2, -3.6), new oe(-h, -2.2)); S.setFromPoints(P9);
      for (const s of [-1, 1]) for (const c of [10.15, 12.75]) { const r = 0.98, lo = (u) => yI(u) + 0.52, top = yT(c) - 0.3 - r, q = []; for (let i = 0; i <= 14; i++) { const t = Math.PI * (i / 14), u = c + Math.cos(t) * r; q.push([u, Math.max(lo(u) + 0.02, top + Math.sin(t) * r)]); } for (let i = 0; i <= 5; i++) { const u = c - r + (2 * r * i) / 5; q.push([u, lo(u)]); } const H = new Ba(); H.setFromPoints((s < 0 ? q.map(([u, y]) => [-u, y]).reverse() : q).map(([u, y]) => new oe(u, y))); S.holes.push(H); }
      // 护栏：顺着桥面起伏，上面压一层石条，两头各一个墩子
      const PH = 0.62, gs = [new Uo(S, { depth: 2 * W9, bevelEnabled: false, steps: 1 }).translate(0, 0, -W9)], rail = (y0, y1, z0, z1, e) => { const R9 = new Lo(), q = []; for (let i = 0; i <= 26; i++) { const u = -e + (2 * e * i) / 26; q.push(new oe(u, yT(u) + y1)); } for (let i = 26; i >= 0; i--) { const u = -e + (2 * e * i) / 26; q.push(new oe(u, yT(u) + y0)); } R9.setFromPoints(q); gs.push(new Uo(R9, { depth: z1 - z0, bevelEnabled: false, steps: 1 }).translate(0, 0, z0)); };
      const post = (u0, u1, y0, y1, z0, z1) => { const R9 = new Lo([new oe(u0, y0), new oe(u1, y0), new oe(u1, y1), new oe(u0, y1)]); gs.push(new Uo(R9, { depth: z1 - z0, bevelEnabled: false, steps: 1 }).translate(0, 0, z0)); };
      for (const s of [-1, 1]) { const z = (a9, b9) => (s < 0 ? [-b9, -a9] : [a9, b9]); rail(-0.1, PH - 0.1, ...z(1.58, W9), BRG.h); rail(PH - 0.1, PH, ...z(1.53, W9 + 0.05), BRG.h); for (const e of [-1, 1]) { const u0 = e < 0 ? -BRG.h - 0.42 : BRG.h; post(u0, u0 + 0.42, -0.6, 0.86, ...z(1.47, W9 + 0.09)); post(u0 - 0.04, u0 + 0.46, 0.86, 0.95, ...z(1.43, W9 + 0.13)); } }
      const g = $l(gs), m = new Gt({ color: 0x69665d, roughness: 1 }); m.defines = { ...m.defines, NOHILL: 1 }; g.computeVertexNormals();
      m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { uAge: E.AGE, uSn: uSn9, uWet: E.ENVU.uWet }); sh.vertexShader = "varying vec3 bP, bN;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nbP = position; bN = normal;");
        sh.fragmentShader = `varying vec3 bP, bN; uniform sampler2D uAge; uniform float uSn, uWet; float bh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}\n` + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
          { vec3 c = diffuseColor.rgb; bool sd = abs(bN.z) > 0.5, tp = bN.y > 0.5 && bP.y > max(0.03, 1.65 - 1.7 * bP.x * bP.x / 380.25) && abs(bP.z) < 1.55 && abs(bP.x) < 20.01; vec2 q = sd ? bP.xy : bP.zx; if (!sd) q.x += 40.0;
            vec3 A1 = texture2D(uAge, q * 0.075 + 0.2).rgb, A2 = texture2D(uAge, q * 0.31 + 0.6).rgb; float near = 1.0 - smoothstep(20.0, 80.0, length(vViewPosition));
            if (tp) { c = mix(vec3(0.40, 0.36, 0.29), vec3(0.50, 0.46, 0.39), A1.r) * (0.8 + 0.4 * A2.g); c = mix(c, vec3(0.30, 0.31, 0.17), 0.6 * smoothstep(1.1, 1.7, abs(bP.z) + 0.5 * (A2.r - 0.5))); c = mix(c, vec3(0.86, 0.88, 0.91), uSn * 0.9); } // 桥面：踩实的土和碎石，边上长草
            else { float yi = 0.95 - 3.28 * bP.x * bP.x / 213.16, sl = 6.56 * bP.x / 213.16, ds = (bP.y - yi) / sqrt(1.0 + sl * sl); bool ring = sd && ds < 0.46 && abs(bP.x) < 14.8;
              vec2 b = ring ? vec2(ds / 0.46, bP.x * sqrt(1.0 + sl * sl * 0.33) / 0.36) : vec2(q.x / 0.62 + 0.5 * mod(floor(q.y / 0.27), 2.0), q.y / 0.27); vec2 id = floor(b), f = abs(fract(b) - 0.5); if (ring) { id.x = 7.0; f.x = f.x * 0.98; } // 一块一块的石头
              float fw = fwidth(b.x) + fwidth(b.y), jn = (1.0 - smoothstep(0.42, 0.42 + 0.06 + fw, 1.0 - max(f.x * 0.96, f.y))) ; jn = smoothstep(0.44, 0.49, max(f.x, f.y)) * (1.0 - smoothstep(0.25, 0.9, fw));
              c *= (0.80 + 0.34 * bh(id)) * (0.74 + 0.5 * A1.r) * (0.9 + 0.2 * mix(0.5, A2.g, near)); c *= 1.0 - 0.42 * jn;
              c *= 1.0 - 0.42 * smoothstep(0.46, 0.8, texture2D(uAge, vec2(q.x * 0.31, q.y * 0.02 + 0.4)).r); // 雨水淌下来的黑印
              c = mix(c, vec3(0.13, 0.145, 0.10), 0.62 * (1.0 - smoothstep(-2.2, -1.1, bP.y + 0.5 * (A1.r - 0.5)))); c = mix(c, vec3(0.20, 0.22, 0.13), 0.4 * smoothstep(0.6, 0.8, A2.r)); if (bN.y < -0.3) c *= 0.7; if (bN.y > 0.5) c = mix(c * 1.12, vec3(0.86, 0.88, 0.91), uSn * 0.92); }
            diffuseColor.rgb = c * (1.0 - 0.24 * uWet); }`); };
      const t = new B(g, m); t.position.set((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2); t.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); t.castShadow = !LOW; t.receiveShadow = true; t.name = "bridge"; ROOT.add(t);
      const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; for (const s of [-1, 1]) V.SEGS.push([a[0] - ux * 0.8 - uz * 1.5 * s, a[1] - uz * 0.8 + ux * 1.5 * s, b[0] + ux * 0.8 - uz * 1.5 * s, b[1] + uz * 0.8 + ux * 1.5 * s]);
    }

    /* ---------- 水渠两边的坡：长满草的土坡，水边一道湿泥 ---------- */
    const pal = { n: [0x9a855f, 0x9c8a55, 0x978350, 0x8f7a4a, 0x86704a, 0x64543a, 0x463b2a, 0x3a3226], g: [0x7f8a4e, 0x748a42, 0x6c8540, 0x66803e, 0x62783c, 0x5a5838, 0x453b2a, 0x3a3226], s: [0xe2e3e2, 0xe4e6e8, 0xdfe2e4, 0xd6d9da, 0xcfd0ce, 0x8f887c, 0x4a4238, 0x35312b] };
    const bankM = new Gt({ color: 0xffffff, vertexColors: true, roughness: 1, side: 2 }); bankM.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, { uAge: E.AGE, uWet: E.ENVU.uWet, uSn: uSn9 }); sh.vertexShader = "varying vec3 cP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ncP = (modelMatrix * vec4(position,1.0)).xyz + vec3(uOrg.x, 0.0, uOrg.y);"); sh.fragmentShader = "varying vec3 cP; uniform sampler2D uAge; uniform float uWet, uSn;\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        { vec3 A1 = texture2D(uAge, cP.xz * 0.05).rgb, A2 = texture2D(uAge, cP.xz * 0.27 + 0.3).rgb, A3 = texture2D(uAge, cP.xz * 1.3).rgb; float nr = 1.0 - smoothstep(12.0, 60.0, length(vViewPosition)); diffuseColor.rgb *= (0.72 + 0.56 * A1.r) * (0.8 + 0.4 * A2.r) * (1.0 + 0.5 * nr * (A3.g - 0.5)) * (1.0 - 0.25 * uWet); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.43, 0.34, 0.23), 0.55 * (1.0 - uSn) * smoothstep(0.62, 0.74, A1.r * 0.5 + A2.r * 0.5)); }`); };
    function canal(CE, to, S) {
      const pos = [], idx = [], cols = { n: [], g: [], s: [] }, m = CANP.length, r = rnd(2611), hc = {}; for (const k in pal) hc[k] = pal[k].map(hx);
      CE.forEach((l0, side) => {
        const ps = [l0[0]], st = LOW ? 5 : 3; for (let i = 1; i < l0.length; i++) { const a = l0[i - 1], b = l0[i], n = Math.max(1, Math.round(hyp(b[0] - a[0], b[1] - a[1]) / st)); for (let k = 1; k <= n; k++) ps.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
        const o = pos.length / 3, sg = side ? -1 : 1, e9 = ps.length - 1;
        ps.forEach((p, i) => { const a = ps[Math.max(0, i - 1)], b = ps[Math.min(e9, i + 1)], l = hyp(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * sg, nz = ((b[0] - a[0]) / l) * sg, J9 = i && i < e9 ? 1 : 0, w9 = J9 * (0.4 * Math.sin(i * 0.31 + side) + 0.3 * Math.sin(i * 0.83) + (r() - 0.5) * 0.5);
          CANP.forEach(([d, y], k) => { const D = d + (k > 2 && k < 7 ? w9 * (k < 5 ? 0.7 : 1) : 0), v = 0.9 + r() * 0.2; pos.push(p[0] + nx * D, y + (k > 1 && k < 6 ? J9 * (r() - 0.5) * 0.12 : 0), p[1] + nz * D); for (const c in cols) cols[c].push(...hc[c][k].map((q) => q * v)); if (i && k) { const A = o + (i - 1) * m + k - 1, C = o + i * m + k - 1; side ? idx.push(A, C, A + 1, C, C + 1, A + 1) : idx.push(A, A + 1, C, C, A + 1, C + 1); } }); }); });
      const g = new gt(), ca = {}; g.setAttribute("position", new Qe(pos, 3)); for (const c in cols) ca[c] = new Qe(cols[c], 3); g.setAttribute("color", ca.n); g.setIndex(idx); g.computeVertexNormals(); const t = new B(g, bankM); t.receiveShadow = true; t.name = "canal"; to.add(t);
      S.push((s) => g.setAttribute("color", s === "snow" ? ca.s : s === "summer" || s === "spring" ? ca.g : ca.n));
    }

    /* ---------- 大底板外面：大田、远树、别的庄子、远山（实景里才看得见） ---------- */
    function farther() {
      const R = 2700, C0 = [-60, -420], J = VIL3.P, flat = VG.flat, sq = [[C0[0] - R, C0[1] - R], [C0[0] + R, C0[1] - R], [C0[0] + R, C0[1] + R], [C0[0] - R, C0[1] + R]], N = LOW ? 1536 : 2048, cv = document.createElement("canvas"); cv.width = cv.height = N; const tx = new zs(cv); tx.colorSpace = Ht; tx.anisotropy = 8;
      const uv0 = (g) => { g.setAttribute("uv", new Ct(new Float32Array(g.attributes.position.count * 2), 2)); return g; }, ring = V3.splitHill(flat([sq, VIL3.JH], 0));
      ss.geometry = $l([uv0(ring.clone()), uv0(VG.GND.clone()), uv0(V3.GND.clone()), uv0(V2.GND.clone().translate(OF[0], 0, OF[1]))]); // 实景的大地面：整片一张
      E.FAR.children[0].visible = false;
      const p9 = ring.attributes.position, uv = new Float32Array(p9.count * 2); for (let i = 0; i < p9.count; i++) { uv[i * 2] = (p9.getX(i) - C0[0] + R) / (2 * R); uv[i * 2 + 1] = 1 - (p9.getZ(i) - C0[1] + R) / (2 * R); } ring.setAttribute("uv", new Ct(uv, 2));
      const fd = new B(ring, P(0xffffff, { map: tx, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); fd.position.set(1e-4, 0.008, 0); fd.renderOrder = -3; E.FAR.add(fd);
      const NOR = [0.8471, -0.5314], EAS = [0.5314, 0.8471], r0 = rnd(515), plots = []; // 田块跟着正南正北走
      for (let n = -2800; n < 2800; ) { const h = 70 + r0() * 90; for (let e = -2800 - r0() * 90; e < 2800; ) { const w9 = 90 + r0() * 170; plots.push([e + 3, n + 3, w9 - 6, h - 6, r0() < 0.45, (r0() - 0.5) * 0.12]); e += w9; } n += h; }
      const COL = { spring: ["#84994f", "#c2b04a", "#78904a", "#8d7350", "#8a9c58"], summer: ["#6d8248", "#788a52", "#647a44", "#808c58", "#728650"], autumn: ["#92744c", "#837a4a", "#9c8052", "#87694a", "#8f7650"], winter: ["#7a8652", "#84694e", "#82895a", "#8c745a", "#727f4e"], snow: ["#e6e8ea", "#dde1de", "#e2e2e0", "#d9dcda"] };
      S3.push((s) => { const c = cv.getContext("2d"), k = N / (2 * R), r = rnd(99), cs = COL[s]; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, N, N); c.setTransform(EAS[0] * k, EAS[1] * k, -NOR[0] * k, -NOR[1] * k, N / 2, N / 2); // 横是东，竖是南
        for (const [e, n, w9, h, vr, t] of plots) { c.save(); c.translate(e + w9 / 2, n + h / 2); c.rotate(t); c.beginPath(); c.rect(-w9 / 2, -h / 2, w9, h); c.clip(); const D = vr ? w9 : h; for (let v = 0; v < D; ) { const q2 = 8 + r() * r() * 40; c.globalAlpha = 0.86; c.fillStyle = cs[(r() * cs.length) | 0]; vr ? c.fillRect(-w9 / 2 + v, -h / 2, q2, h) : c.fillRect(-w9 / 2, -h / 2 + v, w9, q2); v += q2; } c.restore(); } tx.needsUpdate = true; });
      // 路接着往远处走
      { const outs = []; for (const r5 of [[VIL3.MW, ...VIL3.MC], ...VIL3.R]) for (const e of [0, 1]) { const l = r5.slice(1), a = e ? l[l.length - 1] : l[0], b = e ? l[Math.max(0, l.length - 4)] : l[Math.min(l.length - 1, 3)]; if (VIL.inQuad(J, a[0], a[1], 4) || VIL.inQuad(VIL.P, a[0], a[1], -3) || VIL.inQuad(VIL2.P, a[0] - OF[0], a[1] - OF[1], -3)) continue; { let bl = null, bd = 95; for (const c of VIL3.CX) for (const l of c) { const d = hyp(l[0][0] - a[0], l[0][1] - a[1]); if (d < bd) { bd = d; bl = l; } } /* 渠边的路：顺着水渠走，不横过去 */
          if (bl) { const u = bl[0], v = bl[1], l9 = hyp(v[0] - u[0], v[1] - u[1]), off = ((a[0] - u[0]) * -(v[1] - u[1]) + (a[1] - u[1]) * (v[0] - u[0])) / l9, q = [[a[0], a[1]]]; for (let i = 1; i < bl.length; i++) { const p0 = bl[i - 1], p1 = bl[i], l8 = hyp(p1[0] - p0[0], p1[1] - p0[1]), n = Math.max(1, Math.round(l8 / 25)); for (let k = 1; k <= n; k++) { const t = k / n, x = p0[0] + (p1[0] - p0[0]) * t - ((p1[1] - p0[1]) / l8) * off, z = p0[1] + (p1[1] - p0[1]) * t + ((p1[0] - p0[0]) / l8) * off; if (hyp(x - q[q.length - 1][0], z - q[q.length - 1][1]) > 8 && (x - a[0]) * (v[0] - u[0]) + (z - a[1]) * (v[1] - u[1]) > 0) q.push([x, z]); } } outs.push(V3.splitHill(V3.ribbon(V3.smooth(q), r5[0], 0.04).toNonIndexed())); continue; } }
        const h = Math.atan2(a[1] - b[1], a[0] - b[0]), q = [[a[0] - Math.cos(h) * 0.6, a[1] - Math.sin(h) * 0.6]], am = 0.1 * (outs.length % 2 ? 1 : -1); let x = a[0], z = a[1]; for (let s = 20; s < 760; s += 20) { const t = h + am * Math.sin(s / 150); x += Math.cos(t) * 20; z += Math.sin(t) * 20; q.push([x, z]); } outs.push(V3.splitHill(V3.ribbon(V3.smooth(q), r5[0], 0.04).toNonIndexed())); }
        if (outs.length) { const f = new B($l(outs), V3.mkRoad(1)); f.name = "roadsFar"; E.FAR.add(f); } }
      // 水渠接着往两头流
      for (const [k, [A, B1]] of VIL3.CX.entries()) { // 东边那截接着当中那一片的水，西边那截接着姥爷家的水
        const V = k ? V2 : V3, VL = V.VIL, wi = VL.W.findIndex((q) => q[0] === "c"), S9 = V.SDC[wi], mw = V.waters.find((m) => m.material.userData.k === "c").material, n0 = VL.CE[0][VL.CE[0].length >> 1], n1 = VL.CE[1].reduce((a, b) => (hyp(b[0] - n0[0], b[1] - n0[1]) < hyp(a[0] - n0[0], a[1] - n0[1]) ? b : a)), Q9 = [S9[0] + ((n0[0] + n1[0]) / 2 - S9[3]) * S9[2], S9[1] + ((n0[1] + n1[1]) / 2 - S9[4]) * S9[2], V.PLV[wi] + 0.02, S9[5]], pos = [], id = [], n = 24;
        const at = (l, t) => { const L = [0]; for (let i = 1; i < l.length; i++) L.push(L[i - 1] + hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); const s = t * L[l.length - 1]; let i = 1; while (i < l.length - 1 && L[i] < s) i++; const k = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k]; };
        for (let i = 0; i <= n; i++) { const a = at(A, i / n), b = at(B1, i / n), o = pos.length / 3; pos.push(a[0] + (b[0] - a[0]) * 0.05, Q9[2], a[1] + (b[1] - a[1]) * 0.05, a[0] + (b[0] - a[0]) * 0.95, Q9[2], a[1] + (b[1] - a[1]) * 0.95); if (i) { const P9 = (k) => [pos[k * 3], pos[k * 3 + 2]], [p, q, t] = [P9(o - 2), P9(o - 1), P9(o)]; (q[0] - p[0]) * (t[1] - p[1]) - (q[1] - p[1]) * (t[0] - p[0]) < 0 ? id.push(o - 2, o - 1, o, o - 1, o + 1, o) : id.push(o - 2, o, o - 1, o - 1, o, o + 1); } }
        const g = new gt(), cnt = pos.length / 3; g.setAttribute("position", new Qe(pos, 3)); g.setAttribute("normal", new Qe(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute("uv", new Qe(new Float32Array(cnt * 2), 2)); g.setAttribute("aQ", new Qe(Array.from({ length: cnt }, () => Q9).flat(), 4)); g.setIndex(id); const t = new B(g, mw); t.renderOrder = 1; t.name = "water"; E.FAR.add(t); V2.waters.push(t);
      }
      {
        for (const [k, l] of VIL3.CX.entries()) canal(k ? l.map((q) => q.slice().reverse()) : l, E.FAR, S3); }
      { const K = Kit(), rb = rnd(818); for (const [x, z, R9] of VIL3.VS) for (let k = 0; k < (LOW ? 14 : 34); k++) { const a = rb() * TAU, d = Math.sqrt(rb()) * R9, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (VIL.inQuad(J, px, pz, -9)) continue; const M = new ft().makeRotationY(-0.56).setPosition(px, 0, pz), L = 5 + rb() * 2, W = 3.6, H = 3.3, t = hx([0x8f877c, 0x8a6a58, 0x989085][(rb() * 3) | 0]), w9 = hx([0x99604c, 0xb8a892, 0xa36f5b][(rb() * 3) | 0]); K.box(M, -L, L, 0, H, -W, W, w9); K.face(M, [[-L, H, W + 0.4], [L, H, W + 0.4], [L, H + 1.9, 0], [-L, H + 1.9, 0]], t); K.face(M, [[L, H, -W - 0.4], [-L, H, -W - 0.4], [-L, H + 1.9, 0], [L, H + 1.9, 0]], t); K.face(M, [[L, H, W], [L, H, -W], [L, H + 1.9, 0]], w9); K.face(M, [[-L, H, -W], [-L, H, W], [-L, H + 1.9, 0]], w9); } E.FAR.add(K.mesh(kitMat)); }
      // 远山：跟着镜头走，怎么走都在天边
      for (const h of E.hills) { h.geometry.translate(-3, 0, -260); h.geometry.scale(2.25, 2.25, 2.25); } post.push(() => { for (const h of E.hills) h.position.set(Le.position.x + OG[0], 0, Le.position.z + OG[1]); });
    }

    /* ---------- 盖起来：村子的样子一开始就有，人和杂草等过去了再放 ---------- */
    const o9 = { E, X, LOW, rnd, hx };
    const cull = (g) => g.traverse((m) => { if (m.isInstancedMesh && m.count && m.name !== "carpet") { m.computeBoundingSphere(); m.boundingSphere.radius += 14; m.frustumCulled = true; } const t = m.material; if (LOW && t && !Array.isArray(t) && t.transparent && t.side === 2) t.forceSinglePass = true; });
    const FAR2 = new nt(); ROOT.add(FAR2); post.push(() => { FAR2.visible = !X.dio; }); // 大底板外面的路：沙盘里不露
    const TM = [performance.now()], tk = (n) => TM.push(n, Math.round(performance.now() - TM[0]));
    V3 = buildVillage({ ...o9, VIL: VIL3, PL: 2, ROOT: MIDG, ticks: [], ticksA: TA, onSeason: S3, Kit, kitMat, litGeo, FARG: E.FAR }); tk('V3');
    V2 = buildVillage({ ...o9, VIL: VIL2, PL: 1, ROOT, ticks: T2, ticksA: TA, onSeason: S2, Kit, kitMat, litGeo, FARG: FAR2 }); tk('V2');
    { const J = (LYJ = buildLyj({ E, X, LOW, LIFE, rnd, ROOT, V: V2, uSn: uSn9, onSeason: S2 })); post.push(() => J.tick()); } bridge(V2); canal(VIL2.CE, ROOT, S2); DITCH = buildDitch({ E, X, LOW, LIFE, rnd, ROOT, V: V2, bankM, onSeason: S2 }); post.push((dt) => { if (on) DITCH.tick(dt || 0.016); }); canal(VIL3.CE, MIDG, S3); tk('canal'); farther(); tk('far'); buildFields({ VIL: VIL3, VG: V3, PL: 2, ROOT: MIDG, onSeason: S3 }); buildFields({ VIL: VIL2, VG: V2, PL: 1, ROOT, onSeason: S2 }); tk('fields'); cull(MIDG); cull(ROOT); tk('cull'); window.__tm9 = TM;
    const seas = (l) => { for (const f of l) try { f(X.season); } catch (e) { console.warn(e); } };
    { const h0 = hi; let tm = 0, first = 1; hi = (n) => { h0(n); clearTimeout(tm); if (first) { first = 0; const t = performance.now(); seas(S3); const u = performance.now(); seas(S2); TM.push('S3', Math.round(u - t), 'S2', Math.round(performance.now() - u)); return; } const Q = [...S3, ...S2], one = () => { const f = Q.shift(); if (!f) return; try { f(X.season); } catch (e) { console.warn(e); } tm = setTimeout(one, 30); }; tm = setTimeout(one, 60); }; } // 换季：咱村先变，别处错开一点，免得卡一下
    const more = () => { if (L2) return; const n = ROOT.children.length, k = S2.length; L2 = buildLife({ ...o9, VIL: VIL2, PL: 1, ROOT, ticks: T2, onSeason: S2, VG: V2, GEO0: LIFE.GEO }); LYJ.folk(L2); DITCH.folk(L2); buildWeeds({ ...o9, VIL: VIL2, PL: 1, ROOT, ticks: T2, onSeason: S2, VG: V2, LIFE: L2, uSn: uSn9, kitMat }); seas(S2.slice(k)); if (LOW) ROOT.traverse((m0) => { const m = m0.material; if (m && !Array.isArray(m) && m.transparent && m.side === 2) m.forceSinglePass = true; }); };
    // 当中那一片：挡人的东西，走进去才长草
    const mkRoom = (SEGS) => { const CS = 3, M9 = new Map(), key = (a, b) => a * 8192 + b, block = (s) => { for (let a = Math.floor(Math.min(s[0], s[2]) / CS); a <= Math.floor(Math.max(s[0], s[2]) / CS); a++) for (let b = Math.floor(Math.min(s[1], s[3]) / CS); b <= Math.floor(Math.max(s[1], s[3]) / CS); b++) { const k = key(a, b); (M9.get(k) || M9.set(k, []).get(k)).push(s); } }; SEGS.forEach(block); return { block, room: (x, z, cap = 2.9) => { if (V3.inHouse(x, z)) return -1; let d = cap; const n = Math.ceil(cap / CS), i0 = Math.floor(x / CS), j0 = Math.floor(z / CS); for (let i = i0 - n; i <= i0 + n; i++) for (let j = j0 - n; j <= j0 + n; j++) { const l = M9.get(key(i, j)); if (l) for (const s of l) { const dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), e = hyp(x - s[0] - dx * t, z - s[1] - dz * t); if (e < d) d = e; } } return d; } }; };
    const R3 = mkRoom(V3.SEGS), T3 = [], CR3 = VIL3.F.filter((f) => f[0] !== "m").map((f) => f.slice(1)), inM = (x, z, m) => VIL3.inside(x, z, m);
    const grass = () => { if (L3) return; const k = S3.length; L3 = buildWeeds({ ...o9, VIL: VIL3, PL: 2, ROOT: MIDG, ticks: T3, onSeason: S3, VG: V3, LIFE: { ...R3, inCrop: (x, z) => CR3.some((p) => V3.inPoly(x, z, p)), DOORS: [], SPOTS: [], HEN: [], nodeAt: () => null, Mk: LIFE.Mk, mesh: LIFE.mesh }, uSn: uSn9, kitMat }) || 1; seas(S3.slice(k)); };

    /* ---------- 换原点：镜头和整片地方一起挪，看着不动 ---------- */
    const lbl = [], isV = (c) => c === VG.G || c === VG.PLATE || c.name === "weeds" || c.name === "fields";
    const sweep = () => { for (const c of Ae.children.slice()) if (!stay(c)) (isV(c) ? HOMEV : HOMEG).add(c); };
    const hush = () => { for (const g of [HOMEG, HOMEV]) g.traverse((c) => { if (c.isCSS2DObject && c.layers.mask) { lbl.push([c, c.layers.mask]); c.layers.mask = 0; } }); };
    const START = { x: 0, z: 0, yaw: 0 }; { const m = VIL2.MC; let i = 1; while (i < m.length - 2 && hyp(m[i][0] - VIL2.GO[0], m[i][1] - VIL2.GO[1]) > hyp(m[i + 1][0] - VIL2.GO[0], m[i + 1][1] - VIL2.GO[1])) i++; const a = m[i], b = m[i + 1]; START.x = a[0]; START.z = a[1]; START.yaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); } // 南边村口
    function frame(p) {
      if (p === on) return; if (p) more(); const s = p ? -1 : 1, dx = OF[0] * s, dz = OF[1] * s; if (p && Kt) $("bEdit").click();
      Le.position.x += dx; Le.position.z += dz; Rt.target.x += dx; Rt.target.z += dz; VG.shift(dx, dz); if (WG) { WG.x += dx; WG.z += dz; }
      on = p; window.__pl = p ? 1 : 0; OG[0] = p ? OF[0] : 0; OG[1] = p ? OF[1] : 0; for (const g of [HOMEG, HOMEV, WORLD]) g.position.set(-OG[0], 0, -OG[1]); ROOT.position.set(OF[0] - OG[0], 0, OF[1] - OG[1]);
      if (p) { sweep(); hush(); nc = Ae.children.length; } else { for (const g of [HOMEG, HOMEV]) for (const c of g.children.slice()) Ae.add(c); for (const [c, m] of lbl) c.layers.mask = m; lbl.length = 0; En.__stop = true; setTimeout(() => delete En.__stop, 200); }
      for (const g of [ROOT, HOMEV]) g.traverse((c) => { if (c.name === "carpet") c.visible = false; }); if (!p) for (const c of Ae.children) if (c.name === "weeds") c.traverse((m) => { if (m.name === "carpet") m.visible = false; });
      tip(); document.body.classList.toggle("pl2", p); $("bLaoye").textContent = p ? "回咱家" : "去姥爷家"; const q0 = $("panel"); q0 && p && (q0.style.display = "none"); // 菜单跟着换
      (p ? VG : V2).WU.uRefY.value = 999; // 离开的那边，水里的倒影收掉
      Le.updateMatrixWorld(); wn.shadowMap.needsUpdate = true;
    }
    // 走着、拖着看的地方过了当中那条线，就换到那边
    pre.push(() => { if (Nt || X.show) return; if (X.walk || TR || Le.position.distanceTo(Rt.target) < 520) { const z = (X.walk ? Le.position.z : Rt.target.z) + OG[1]; if (!on && z < -330 && (X.walk || TR) && !L2) more(); if (!on && z < -520) frame(true); else if (on && z > -480) frame(false); } });
    window.__startSpot = ((s0) => (x, z, yaw) => { if (on ? VIL2.inside(x, z, 3) : VIL.inside(x, z, 3)) return (on ? V2.startSpot : s0)(x, z, yaw); const r = V3.startSpot(x + OG[0], z + OG[1], yaw); return [r[0] - OG[0], r[1] - OG[1], r[2]]; })(window.__startSpot);

    /* ---------- 走路 ---------- */
    let WG = null; // 双击地面：直着走过去
    { const s0 = Sh, [a, b] = VIL2.BR, L = hyp(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, onBr = (x, z) => { const u = (x - a[0]) * ux + (z - a[1]) * uz, v = (z - a[1]) * ux - (x - a[0]) * uz; return u > -1 && u < L + 1 && Math.abs(v) < 1.7; };
      const mid = (x, z) => !VIL.inQuad(VIL3.P, x, z, 3) || R3.room(x, z, 0.5) < 0.3 || V3.PONDS.some((p) => V3.inPoly(x, z, p));
      Sh = (x, z) => (on && VIL2.inside(x, z, 3) ? L2.room(x, z, 0.5) < 0.3 || (!onBr(x, z) && V2.PONDS.some((p) => V2.inPoly(x, z, p))) : !on && (window.__room || VIL.inside(x, z, 3)) ? s0(x, z) : mid(x + OG[0], z + OG[1])); }
    { const f0 = FM; FM = function (n, e) { const p = Le.position; if (e || !qt || (!on && VIL.inside(n.x, n.z, 3) && VIL.inside(p.x, p.z, 3))) return f0(n, e); const L = hyp(n.x - p.x, n.z - p.z), ux = (n.x - p.x) / L, uz = (n.z - p.z) / L; let d = 0; while (d + 0.2 < L && !Sh(p.x + ux * (d + 0.2), p.z + uz * (d + 0.2))) d += 0.2; if (d > 0.5) WG = { x: p.x, z: p.z, ux, uz, L: d, t: 0, dur: Math.max(0.6, Math.min(9, d / 3.2)), yaw: Math.atan2(-ux, -uz) }; return true; }; }
    post.push((dt) => { if (!WG) return; if (!qt || Object.values(En).some(Boolean)) { WG = null; return; } WG.t += dt; const k = Math.min(1, WG.t / WG.dur), s = WG.L * k * k * (3 - 2 * k); Le.position.set(WG.x + WG.ux * s, 1.6, WG.z + WG.uz * s); vi = Sc(vi, WG.yaw, Math.min(1, dt * 4)); if (k >= 1) WG = null; });

    /* ---------- 走着去、走着回来（人在 ride.js） ---------- */
    let TR = null; const WAY = VIL3.WAY, WL = [0]; for (let i = 1; i < WAY.length; i++) WL.push(WL[i - 1] + hyp(WAY[i][0] - WAY[i - 1][0], WAY[i][1] - WAY[i - 1][1])); const WT = WL[WL.length - 1];
    const way = (s, o) => { s = clamp(s, 0, WT); let i = 1; while (i < WAY.length - 1 && WL[i] < s) i++; const k = (s - WL[i - 1]) / (WL[i] - WL[i - 1] || 1), a = WAY[i - 1], b = WAY[i]; return o.set(a[0] + (b[0] - a[0]) * k, 0, a[1] + (b[1] - a[1]) * k); };
    const EN9 = (e, n, y) => { const K = VIL2.KT, a = e - 146.8, b = -94.05 - n, c = Math.cos(K[4]), d = Math.sin(K[4]); return new w(K[0] + c * a + d * b, y, K[1] - d * a + c * b); }, EYE = () => { const a = innerWidth / innerHeight < 1; return a ? [EN9(121, -168, 64), EN9(114, -116, 0)] : [EN9(131.5, -156, 37), EN9(126, -115, 0)]; }; // 站在马路南头往北看：左边姥爷家，右边大舅家
    const OVER = () => { const a = innerWidth / innerHeight, v = Math.tan((45 * Math.PI) / 360), h = v * a, R = Math.max((a < 1 ? 190 : 330) / h, 260 / v), el = 0.9, t = new w(0, 0, 22); return [new w(t.x - 0.842 * Math.cos(el) * R, Math.sin(el) * R, t.z + 0.54 * Math.cos(el) * R), t]; };
    let raw9 = false; const HOMEV0 = () => { const p = Le.position.clone(), t = Rt.target.clone(), f = Le.fov; raw9 = true; try { Gr(Ti); } finally { raw9 = false; } const o = [Le.position.clone(), Rt.target.clone(), Le.fov]; Le.position.copy(p); Rt.target.copy(t); Le.fov = f; Le.updateProjectionMatrix(); return o; }; // 咱家的老位置
    const pA = new w(), pB = new w(), pC = new w(), pD = new w(), UPV = new w(0, 1, 0);
    function go(to) {
      if (busy || X.show || TR) return; if (Kt) $("bEdit").click(); const c0 = Le.position.clone(), walk = qt; let t0; if (walk) { Le.getWorldDirection(pA); t0 = c0.clone().addScaledVector(pA, 30); ws(false); Le.position.copy(c0); Rt.target.copy(t0); } else t0 = Rt.target.clone();
      if (to && !L2) Zn("头一回去，稍等一下……"); busy = true; document.body.classList.add("trip"); $("bVil").classList.remove("on"); both = false;
      setTimeout(() => { try { if (to) more(); const [c1, t1, f1] = to ? [...EYE(), 45] : HOMEV0(), add = (v, x, z) => v.add(new w(x, 0, z)); c0.x += OG[0]; c0.z += OG[1]; t0.x += OG[0]; t0.z += OG[1]; if (to) { add(c1, OF[0], OF[1]); add(t1, OF[0], OF[1]); }
        // 从离眼下最近的那一段路走起
        let s0 = RIDE.sOf(t0.x, t0.z); const S = RIDE.S; if (to) s0 = s0 < 70 ? 0 : Math.min(s0, S - 50); else s0 = s0 > S - 70 ? S : Math.max(s0, 50); RIDE.start(to, s0);
        TR = { to, t: 0, sp: 1, e: 0, c0, t0, c1, t1, f0: Le.fov, f1 }; Zn(to ? "去姥爷家，边走边玩（嫌慢就点一下屏幕）" : "回咱家（嫌慢就点一下屏幕）"); } catch (e) { console.error(e); if (!window.__pplErr) window.__pplErr = String((e && e.stack) || e); done(); Zn("没去成，再点一次试试"); } }, to && !L2 ? 90 : 0);
    }
    const RIDE = buildRide({ X, LOW, LIFE, rnd, OG, WORLD, mine: () => (on ? L2 : LIFE), water: () => V2 }), T0 = 3.2, T1 = 4.8, T2e = 4.6; // 开头几秒落到跟前；到了以后先看他们说话，再慢慢升起来
    const done = () => { if (TR) RIDE.end(TR.to); TR = null; busy = false; window.__fogK = 1; document.body.classList.remove("trip"); $("bOrbit").classList.add("on"); };
    post.push((dt) => {
      if (TR) { const q = TR, d = dt * (q.sp += ((q.fast ? 3 : 1) - q.sp) * Math.min(1, dt * 2.5)); q.t += d; q.e = RIDE.move(d, dt); const h9 = RIDE.cam(pA, pB), k0 = ease(q.t / T0), k1 = ease((q.e - T1) / T2e), kx = ease(q.t / (T0 * 0.86)), y1 = ease((q.e - T1) / (T2e * 0.9));
        pC.copy(q.c0).lerp(pA, kx).lerp(q.c1, k1); pC.y = q.c0.y + (pA.y - q.c0.y) * k0; pC.y += (q.c1.y - pC.y) * y1; pD.copy(q.t0).lerp(pB, kx).lerp(q.t1, k1); Le.fov = q.f0 + (45 - q.f0) * k0 + (q.f1 - 45) * k1; Le.updateProjectionMatrix(); window.__fogK = 1 + 1.4 * h9 * k0 * (1 - k1);
        Rt.target.set(pD.x - OG[0], pD.y, pD.z - OG[1]); Le.position.set(pC.x - OG[0], pC.y, pC.z - OG[1]); Le.lookAt(Rt.target); if (q.e >= T1 + T2e) done(); }
      RIDE.tick(dt, on);
    });
    { let d0 = null; addEventListener("pointerdown", (e) => { d0 = TR && TR.t > 0.5 && e.isPrimary ? [e.clientX, e.clientY, performance.now()] : null; }); addEventListener("pointerup", (e) => { if (d0 && TR && e.isPrimary && hyp(e.clientX - d0[0], e.clientY - d0[1]) < 14 && performance.now() - d0[2] < 500) TR.fast = !TR.fast; d0 = null; }); } // 点一下快，再点一下慢回来；手指划到、碰到不算

    /* ---------- 两个村子一起看 ---------- */
    let both = false;
    const ALL = () => { const a = innerWidth / innerHeight, v = Math.tan((Le.fov * Math.PI) / 360), h = v * a; if (a < 1) { const R = 330 / h, el = 0.62, t = new w(0, 0, -430); return [new w(t.x + 0.06 * R, Math.sin(el) * R, t.z + Math.cos(el) * R), t]; } const R = Math.max(780 / h, 720 / v), el = 1.12, t = new w(-40, 0, -390); return [new w(t.x - 0.842 * Math.cos(el) * R, Math.sin(el) * R, t.z + 0.54 * Math.cos(el) * R), t]; };
    const pins = [["咱家", 16, 14], ["姥爷家", OF[0] + HM[0], OF[1] + HM[1]]].map(([t, x, z]) => { const d = document.createElement("div"); d.className = "vpin"; d.textContent = t; const o = new Os(d); o.position.set(x, 10, z); o.visible = false; WORLD.add(o); return o; });
    post.push(() => { const v = both && !X.walk && !X.show && !TR && Le.position.distanceTo(Rt.target) > 420; for (const o of pins) o.visible = v; if (both && X.walk) both = false; });

    /* ---------- 看不见的整块不画 ---------- */
    const FR = new Da(), FMX = new ft(), SP = new ms(), sph = [[HOMEV, -60, 60, 650], [HOMEG, 4, 30, 60], [ROOT, OF[0], OF[1], 430]].map(([g, x, z, r]) => ({ g, x, z, r }));
    const seen = (x, z, r) => { SP.center.set(x - OG[0], 4, z - OG[1]); SP.radius = r; const d = SP.center.distanceTo(Le.position) - r; if (d < 0) return true; if (Ae.fog && d > Ae.fog.far) return false; SP.radius = r * 1.1 + 20; return FR.intersectsSphere(SP); };
    post.push(() => {
      Le.updateMatrixWorld(); FR.setFromProjectionMatrix(FMX.multiplyMatrices(Le.projectionMatrix, Le.matrixWorldInverse));
      for (const s of sph) { let v = seen(s.x, s.z, s.r); if (s.g === HOMEG && v && on && LOW) v = hyp(Le.position.x + OG[0] - s.x, Le.position.y, Le.position.z + OG[1] - s.z) < 420; if (s.g === ROOT || on) s.g.visible = v; }
      if (on) { const x = Le.position.x, z = Le.position.z; MIDG.visible = !Ae.fog || !VIL.inQuad(VIL2.P, x, z, Ae.fog.far); } else MIDG.visible = !Ae.fog || !VIL.inQuad(VIL.P, Le.position.x, Le.position.z, Ae.fog.far);
      ROOT.userData.noref = !on; MIDG.userData.noref = (on ? VIL2 : VIL).inside(Le.position.x, Le.position.z, 40);
    });
    // 走进当中那一片：脚下的草（在姥爷家那边时，先把镜头换算成咱村坐标再算）
    post.push((dt) => { const x = Le.position.x + OG[0], z = Le.position.z + OG[1], near = inM(x, z, -25) && (X.walk || Le.position.y < 60) && !TR; if (!L3 && !TR && (X.walk || Le.position.y < 60) && inM(x, z, -170)) grass(); /* 离得还远就长好，别走到跟前才冒出来 */ if (!L3) return; const p = Le.position, t = Rt.target; p.x += OG[0]; p.z += OG[1]; t.x += OG[0]; t.z += OG[1]; try { for (const f of T3) f(dt); } finally { p.x -= OG[0]; p.z -= OG[1]; t.x -= OG[0]; t.z -= OG[1]; } if (!near && !inM(t.x + OG[0], t.z + OG[1], -25)) for (const c of car3 || (car3 = [].concat(...MIDG.children.filter((g) => g.name === "weeds").map((g) => g.children.filter((m) => m.name === "carpet"))))) c.visible = false; });
    let car3 = null;

    // 隔着一公里看不见的不画、不算影子：人、杂草、院里的零碎；走近了再放出来
    { const far9 = (x, z, d) => { const a = Le.position.x + OG[0] - x, b = Le.position.z + OG[1] - z; return a * a + b * b + Le.position.y * Le.position.y * 0.3 > d * d; }, grp = (R, ns) => R.children.filter((c) => ns.includes(c.name)); let n0 = -1, n1 = -1, ga = [], gb = [], sv = new Map(), side = -1;
      post.push(() => { if (Ae.children.length !== n0) { n0 = Ae.children.length; ga = grp(Ae, ["life", "weeds"]); } if (ROOT.children.length !== n1) { n1 = ROOT.children.length; gb = grp(ROOT, ["life", "weeds", "lyj"]); side = -1; }
        const A = far9(2, 28, 620), B9 = far9(OF[0] + HM[0], OF[1] + HM[1], 620); for (const g of ga) g.visible = !A; for (const g of gb) g.visible = !B9;
        const s9 = far9(2, 28, 300) ? (far9(OF[0] + HM[0], OF[1] + HM[1], 300) ? 2 : 1) : 0; if (s9 !== side) { side = s9; ROOT.traverse((m) => { if (!m.isMesh) return; if (!sv.has(m)) sv.set(m, m.castShadow); m.castShadow = s9 === 0 ? false : sv.get(m); }); } }); }
    // 日头：在院子里照着院子；到了姥爷家、走到田里，就跟着看的地方走，影子才落得到
    let base = null, foll = false, fr = 0, nc = 0, st9 = ""; const last = new w(1e9, 0, 0), foc = new w(), box9 = (n) => { const c = ri.shadow.camera; c.left = c.bottom = -n; c.right = c.top = n; c.updateProjectionMatrix(); };
    post.push(() => {
      if (on && Ae.children.length !== nc) { sweep(); hush(); nc = Ae.children.length; }
      const p = X.walk ? Le.position : Rt.target, f = on || (!X.show && !VIL.inside(p.x, p.z, 0)); if (ri.position.distanceToSquared(last) > 1e-6) base = null; // 刚调过时间：光的方向变了
      if (f !== foll) { foll = f; box9(f ? 58 : 36); wn.shadowMap.needsUpdate = true; if (!f) { if (base) ri.position.copy(base).add(ln); ri.target.position.copy(ln); last.set(1e9, 0, 0); base = null; } }
      if (!f) return; if (!base) base = ri.position.clone().sub(ln);
      const nx9 = Math.round(p.x / 4) * 4, nz9 = Math.round(p.z / 4) * 4, mv = nx9 !== foc.x || nz9 !== foc.z; foc.set(nx9, 0, nz9); ri.target.position.copy(foc); ri.position.copy(base).add(foc); last.copy(ri.position);
      fr++; const k = X.season + X.weather + Math.round(X.hour * 8); if (wn.shadowMap.enabled && (LOW ? mv || k !== st9 : fr % (window.__shEvery || 2) === 0)) wn.shadowMap.needsUpdate = true; st9 = k;
    });

    /* ---------- 按钮、镜头：在姥爷家时换成那边的 ---------- */
    const css = document.createElement("style"); css.textContent = `body.pl2 #bEra,body.pl2 #bEdit,body.pl2 #bInside,body.pl2 #bUncle,body.pl2 #bAnim,body.pl2 #bLabel,body.pl2 #bShow,body.pl2 #bSnowman,body.pl2 #bTell,body.pl2 .homeonly,body:not(.pl2) #bYe,body:not(.pl2) #bJiu{display:none!important} body.trip #bar{pointer-events:none;opacity:.55} body.trip #pad{display:none!important}`; document.head.appendChild(css);
    const mkb = (id, t, at, f) => { const b = document.createElement("button"); b.className = "btn"; b.id = id; b.textContent = t; at.after(b); b.onclick = f; return b; };
    // 在姥爷家那边：一点就飞到姥爷家院子、大舅家院子跟前
    const NEAR9 = { bYe: () => { const a = innerWidth / innerHeight < 1 ? 1.5 : 1, t = EN9(107.8, -119, 0.8), p = EN9(107.8 + 2.4 * a, -119 - 20.5 * a, 15 * a); return [p, t]; }, bJiu: () => { const a = innerWidth / innerHeight < 1 ? 1.55 : 1, t = EN9(146.2, -106.2, 1.2), p = EN9(146.2 - 12 * a, -106.2 - 18.5 * a, 13.5 * a); return [p, t]; } };
    for (const [id, t] of [["bJiu", "大舅家"], ["bYe", "姥爷家"]]) mkb(id, t, $("bOrbit"), () => { if (!on || busy || X.show || $("bWalk").classList.contains("pick")) return; if (qt) ws(false); both = false; for (const k of ["bOrbit", "bVil", "bYe", "bJiu"]) $(k).classList.toggle("on", k === id); VG.flyTo(...NEAR9[id](), 1.9); });
    post.push(() => { for (const id of ["bYe", "bJiu"]) if ($(id).classList.contains("on") && (!on || qt || both || $("bOrbit").classList.contains("on") || $("bVil").classList.contains("on"))) $(id).classList.remove("on"); });
    const bA = mkb("bBoth", "两个村", $("bVil"), () => { if (busy || X.show || $("bWalk").classList.contains("pick")) return; if (qt) ws(false); const [p, t] = ALL(); p.x -= OG[0]; p.z -= OG[1]; t.x -= OG[0]; t.z -= OG[1]; both = true; $("bOrbit").classList.remove("on"); $("bVil").classList.remove("on"); bA.classList.add("on"); VG.flyTo(p, t, 2.6); });
    mkb("bLaoye", "去姥爷家", bA, () => go(!on)); post.push(() => bA.classList.toggle("on", both));
    for (const id of ["bMem", "bPlay"]) { const b = $(id); b && b.parentNode.classList.add("homeonly"); }
    const alt = (id, f) => { const b = $(id), o = b.onclick; b.onclick = function (ev) { if (busy) return; both = false; return on ? f(ev, o) : o.call(b, ev); }; };
    alt("bOrbit", () => { $("bVil").classList.remove("on"); if (qt) { ws(false); return; } $("bOrbit").classList.add("on"); VG.flyTo(...EYE(), 2); });
    alt("bVil", () => { if ($("bWalk").classList.contains("pick")) return; if (qt) ws(false); $("bOrbit").classList.remove("on"); $("bVil").classList.add("on"); VG.flyTo(...OVER(), 2.2); });
    alt("bWalk", (ev, o) => { const was = lc; o.call($("bWalk"), ev); if (!qt && !was) Zn("点一下想去的地方，就从那里走起来；再点一次按钮，从村口走进去"); });
    const HELP = $("help"), tip = () => { if (HELP && HELP.textContent) HELP.textContent = qt ? "拖动看四周 · WASD/方向键走路（按住 Shift 走快）· 手机用右下角按钮 · 双击地面直接走过去" + (on ? "" : " · 走到门口点一下门就能进屋") : on ? "拖动旋转 · 滚轮放大（指哪儿放大哪儿）· 双击飞近 · 右键平移 · 点路上的人，会跟你搭话" : "拖动旋转 · 滚轮放大（指哪儿放大哪儿）· 右键平移 · 点人、鸡鸭、压水井试试"; };
    { const ws0 = ws; ws = function (n, e) { if (!on) return ws0(n, e); ws0(n, n && !e ? START : e); tip(); }; }
    { const g0 = Gr; Gr = function (n, e) { g0(n, e); V2.PLATE.visible = V3.PLATE.visible = n; if (!on || e || raw9) return; const [p, t] = EYE(); Le.position.copy(p); Rt.target.copy(t); Le.fov = 45; Le.updateProjectionMatrix(); Le.lookAt(t); }; }
    V2.PLATE.visible = V3.PLATE.visible = Ti;
    for (const f of TA) pre.push(f); // 天色、灯：三块地方一起变

    const all = [...TG, ...T2]; let n2 = T2.length;
    const api = { S2, S3, pre, post, ticks: () => { if (T2.length !== n2) { n2 = T2.length; all.length = 0; all.push(...TG, ...T2); } return all; }, go, frame, more, grass, get on() { return on; }, get trip() { return TR; }, get b() { return { V: V2, L: L2 }; }, V3, HOMEG, HOMEV, ROOT, WORLD, MIDG, EYE, OVER, ALL, way, WT };
    window.__laoye = api; api.V = VIL2; api.home = () => { const t0 = !!TR; if (t0) done(); if (!on && !t0) return; if (on) frame(false); const [c, t9] = HOMEV0(); Le.position.copy(c); Rt.target.copy(t9); hn = null; Le.lookAt(Rt.target); Le.updateMatrixWorld(); }; return api;
  }
