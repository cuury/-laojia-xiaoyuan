  /* ===================== 姥爷家（2026-12）=====================
   * 另一个村子：数据在 vdata2.js（照 2014 年的卫星图描的），盖法跟咱村一模一样（village.js / life.js / weeds.js 传进去 PL = 1）。
   * 第一次点「去姥爷家」才盖，平时不占手机；到了那边，咱村整个收起来不画、不算。
   * 两个村子共用一块场子（都在原点附近），所以光、雨雪、镜头都不用另做。
   */
  function buildPlace({ E, X, LOW, Kit, kitMat, litGeo, rnd, hx, VG, LIFE, TG, buildFields }) {
    const $ = (s) => document.getElementById(s), HM = VIL2.HM, hyp = Math.hypot, TAU = Math.PI * 2;
    const HOMEG = new nt(), ROOT = new nt(), FARG = new nt(), T2 = [], S2 = [];
    HOMEG.visible = ROOT.visible = false; HOMEG.name = "home"; ROOT.name = "laoye"; ROOT.add(FARG); Ae.add(HOMEG, ROOT);
    let B9 = null, on = false, dirty = true, busy = false;
    const sky = new Set([ea, ri, ri.target, E.stars, E.moon, Yo, ...nx, ...ix, HOMEG, ROOT]), stay = (o) => sky.has(o) || o.isLight || o.isCamera;

    /* ---------- 水渠上的桥：窄窄一座水泥桥 ---------- */
    function bridge(V, vm) {
      const [a, b] = VIL2.BR, L = hyp(b[0] - a[0], b[1] - a[1]), h = L / 2 + 0.9, M = new ft().makeRotationY(Math.atan2(-(b[1] - a[1]), b[0] - a[0])).setPosition((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2), K = Kit(), c = hx(0xaaa498), d = hx(0x8f8a7e), e = hx(0xbab4a6);
      K.box(M, -h, h, -0.36, 0.05, -1.75, 1.75, c, true); K.box(M, -h, h, -0.75, -0.36, -1.3, -0.95, d, true); K.box(M, -h, h, -0.75, -0.36, 0.95, 1.3, d, true);
      for (const s of [-1, 1]) { const z = s * 1.66; K.box(M, -h, h, 0.05, 0.17, z - 0.09, z + 0.09, e); for (let x = -h + 0.1; x <= h; x += (2 * h - 0.2) / Math.round(L / 2.1)) K.box(M, x - 0.07, x + 0.07, 0.17, 0.82, z - 0.07, z + 0.07, e); K.box(M, -h, h, 0.78, 0.9, z - 0.06, z + 0.06, e, true); K.box(M, -h, h, 0.42, 0.5, z - 0.045, z + 0.045, e, true); }
      for (const u of [-0.27, 0, 0.27]) { K.box(M, u * L - 0.42, u * L + 0.42, -0.98, -0.75, -1.6, 1.6, d, true); for (const z of [-0.95, 0.95]) K.box(M, u * L - 0.27, u * L + 0.27, -6, -0.98, z - 0.27, z + 0.27, d); }
      for (const s of [-1, 1]) K.box(M, Math.min(s * h, s * (h - 1.5)), Math.max(s * h, s * (h - 1.5)), -3, -0.36, -2.1, 2.1, d);
      const m = K.mesh(vm); m.castShadow = !LOW; m.receiveShadow = true; m.name = "bridge"; ROOT.add(m);
      { const g = new jt(2 * h, 3.1).rotateX(-Math.PI / 2).translate(0, 0.056, 0); g.applyMatrix4(M); const n = 4, uv = g.attributes.uv; g.setAttribute("aSz", new Qe(Array(n * 2).fill(4000), 2)); for (let i = 0; i < n; i++) uv.setXY(i, 60 + uv.getX(i) * 2 * h, 60 + uv.getY(i) * 3.1); const t = new B(g, V.yardMat); t.receiveShadow = true; ROOT.add(t); } // 桥面：旧水泥
      const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; for (const s of [-1, 1]) V.SEGS.push([a[0] - ux * 0.8 - uz * 1.68 * s, a[1] - uz * 0.8 + ux * 1.68 * s, b[0] + ux * 0.8 - uz * 1.68 * s, b[1] + uz * 0.8 + ux * 1.68 * s]);
    }

    /* ---------- 大水渠：两边水泥板砌的坡，桥边上有下到水边的台阶 ---------- */
    function canal(V, vm) {
      const CS = [[-0.7, 0.03], [-0.55, 0.13], [0.3, 0.13], [0.42, 0.02], [4.9, -2.72], [6.4, -3.5]], pos = [], uv = [], sz = [], idx = []; // 剖面：[离坎几米（往渠里）, 高]
      VIL2.CE.forEach((l0, side) => {
        const ps = [l0[0]]; for (let i = 1; i < l0.length; i++) { const a = l0[i - 1], b = l0[i], n = Math.max(1, Math.round(hyp(b[0] - a[0], b[1] - a[1]) / 6)); for (let k = 1; k <= n; k++) ps.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
        let L = 0; const o = pos.length / 3, m = CS.length, sg = side ? -1 : 1;
        ps.forEach((p, i) => {
          const a = ps[Math.max(0, i - 1)], b = ps[Math.min(ps.length - 1, i + 1)], l = hyp(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * sg, nz = ((b[0] - a[0]) / l) * sg; if (i) L += hyp(p[0] - ps[i - 1][0], p[1] - ps[i - 1][1]); let w9 = 0;
          CS.forEach(([d, y], k) => { if (k) w9 += hyp(d - CS[k - 1][0], y - CS[k - 1][1]); pos.push(p[0] + nx * d, y, p[1] + nz * d); uv.push(40 + L, 40.4 + w9); sz.push(4000, 4000); if (i && k) { const A = o + (i - 1) * m + k - 1, C = o + i * m + k - 1; side ? idx.push(A, C, A + 1, C, C + 1, A + 1) : idx.push(A, A + 1, C, C, A + 1, C + 1); } });
        });
      });
      let g = new gt(); g.setAttribute("position", new Qe(pos, 3)); g.setAttribute("uv", new Qe(uv, 2)); g.setAttribute("aSz", new Qe(sz, 2)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); const cm = V.yardMat.clone(); cm.onBeforeCompile = V.yardMat.onBeforeCompile; cm.polygonOffset = false; S2.push(() => cm.color.copy(V.yardMat.color)); const m = new B(g, cm); m.receiveShadow = true; m.name = "canal"; ROOT.add(m);
      const [a, b] = VIL2.BR, L = hyp(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, K = Kit(), M = new ft().makeRotationY(Math.atan2(-uz, ux)).setPosition(a[0] + uz * 9, 0, a[1] - ux * 9), c = hx(0xb4ae9f), d = hx(0x9c9688); // 局部 +x 朝渠里
      for (let i = 0; i < 13; i++) { const x = 0.3 + i * 0.36, y = 0.2 - i * 0.217; K.box(M, x, x + 0.4, y - 0.6, y, -1.1, 1.1, i % 2 ? c : d); }
      for (const z of [-1.24, 1.24]) { K.face(M, [[0.2, 0.42, z + 0.12], [5.1, -2.5, z + 0.12], [5.1, -2.5, z - 0.12], [0.2, 0.42, z - 0.12]], d); K.face(M, [[0.2, -0.4, z + 0.12], [5.1, -3.3, z + 0.12], [5.1, -2.5, z + 0.12], [0.2, 0.42, z + 0.12]], d); K.face(M, [[0.2, 0.42, z - 0.12], [5.1, -2.5, z - 0.12], [5.1, -3.3, z - 0.12], [0.2, -0.4, z - 0.12]], d); K.box(M, 0.1, 0.22, -0.4, 0.42, z - 0.12, z + 0.12, d); }
      const st = K.mesh(vm); st.receiveShadow = true; ROOT.add(st);
    }

    /* ---------- 底板外面：大田、远树、别的村子、远山（实景里才看得见） ---------- */
    function farther(V) {
      const R = 1100, P4 = VIL2.P, sq = [[-R, -R], [R, -R], [R, R], [-R, R]], ring = V.flat([sq, P4], 0), CV = { c: document.createElement("canvas"), px: 1024 }; CV.c.width = CV.c.height = 1024; const tx = new zs(CV.c); tx.colorSpace = Ht; tx.anisotropy = 4;
      const uv0 = (g) => { g.setAttribute("uv", new Ct(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
      const gd = new B($l([uv0(ring.clone()), uv0(V.GND.clone())]), ss.material); gd.receiveShadow = true; Nr(gd); FARG.add(gd);
      const pos = ring.attributes.position, uv = new Float32Array(pos.count * 2); for (let i = 0; i < pos.count; i++) { uv[i * 2] = (pos.getX(i) + R) / (2 * R); uv[i * 2 + 1] = 1 - (pos.getZ(i) + R) / (2 * R); } ring.setAttribute("uv", new Ct(uv, 2));
      const fm = P(0xffffff, { map: tx, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), fd = new B(ring, fm); fd.position.y = 0.008; fd.renderOrder = -3; fd.receiveShadow = true; FARG.add(fd);
      const NOR = [0.8471, -0.5314], EAS = [0.5314, 0.8471], r0 = rnd(515), plots = []; // 田块跟着正南正北走
      for (let n = -1300; n < 1300; ) { const h = 70 + r0() * 90; for (let e = -1300 - r0() * 90; e < 1300; ) { const w9 = 90 + r0() * 170; plots.push([e + 3, n + 3, w9 - 6, h - 6, r0() < 0.35, r0(), (r0() - 0.5) * 0.12]); e += w9; } n += h; }
      const COL = { spring: ["#84994f", "#c2b04a", "#78904a", "#8d7350", "#8a9c58"], summer: ["#6d8248", "#788a52", "#647a44", "#808c58", "#728650"], autumn: ["#92744c", "#837a4a", "#9c8052", "#87694a", "#8f7650"], winter: ["#7a8652", "#84694e", "#82895a", "#8c745a", "#727f4e"], snow: ["#e6e8ea", "#dde1de", "#e2e2e0", "#d9dcda"] };
      S2.push((s) => { const c = CV.c.getContext("2d"), k = 1024 / (2 * R), r = rnd(99), cs = COL[s]; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1024, 1024); c.setTransform(EAS[0] * k, EAS[1] * k, -NOR[0] * k, -NOR[1] * k, 512, 512); // 横是东，竖是南
        for (const [e, n, w9, h, vr, , t] of plots) { c.save(); c.translate(e + w9 / 2, n + h / 2); c.rotate(t); c.beginPath(); c.rect(-w9 / 2, -h / 2, w9, h); c.clip(); const D = vr ? w9 : h; for (let v = 0; v < D; ) { const q2 = 8 + r() * r() * 40; c.globalAlpha = 0.86; c.fillStyle = cs[(r() * cs.length) | 0]; vr ? c.fillRect(-w9 / 2 + v, -h / 2, q2, h) : c.fillRect(-w9 / 2, -h / 2 + v, w9, q2); v += q2; } c.restore(); } tx.needsUpdate = true; });
      // 水渠接着往两头流
      { const cl = VIL2.CL, st2 = P(0x46645c, { roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -30 }), bk = P(0xb5ad9b, { roughness: 1, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -26 }), gw = [], gb = []; for (const [p, q2] of [[cl[0], cl[1]], [cl[cl.length - 1], cl[cl.length - 2]]]) { const l = hyp(p[0] - q2[0], p[1] - q2[1]), ux = (p[0] - q2[0]) / l, uz = (p[1] - q2[1]) / l, an = Math.atan2(-uz, ux), put = (g, w9, off, y) => { const L = 700; g.push(new xe(L, 0.02, w9).rotateY(an).translate(p[0] + ux * (L / 2 - 7.6) - uz * off, y, p[1] + uz * (L / 2 - 7.6) + ux * off)); }; put(gw, 28, 0, 0.03); put(gb, 5.5, 16.6, 0.026); put(gb, 5.5, -16.6, 0.026); } FARG.add(new B($l(gw), st2), new B($l(gb), bk)); S2.push((s) => { st2.color.setHex(s === "snow" ? 0x9aa6ab : 0x46645c); bk.color.setHex(s === "snow" ? 0xdfe0df : 0xb5ad9b); }); }
      // 远树：田边一行一行的，还有别的村子那一簇一簇的
      { const T = E.trees, ls = [], r = rnd(717), road = VIL2.RE.flatMap((q2) => q2.slice(1)), ok = (x, z) => !VIL2.inside(x, z, -9) && hyp(x, z) < 900 && !road.some((p) => Math.abs(p[0] - x) + Math.abs(p[1] - z) < 9) && Math.abs((x - 170) * NOR[0] + (z + 110) * NOR[1]) > 24;
        for (let i = 0; i < (LOW ? 16 : 34); i++) { const a = r() * TAU, d = 330 + r() * 480, x = Math.cos(a) * d, z = Math.sin(a) * d, v = r() < 0.6 ? EAS : NOR, n = 7 + r() * 12; for (let k = 0; k < n; k++) { const p = [x + v[0] * k * 7.5 + r(), z + v[1] * k * 7.5 + r()]; ok(...p) && ls.push([...p, 0]); } }
        const VS = [[-560, 330], [600, 80], [-80, 640], [330, 560], [-640, -260], [430, -480]]; for (const [x, z] of VS) for (let k = 0; k < (LOW ? 14 : 30); k++) { const a = r() * TAU, d = Math.sqrt(r()) * 105, p = [x + Math.cos(a) * d, z + Math.sin(a) * d]; ok(...p) && ls.push([...p, 1]); }
        const n = ls.length, tk = new mi(T.trunk.geometry, T.trunk.material, n), cr = new mi(T.crown.geometry, T.crown.material, n), o = new tn(), c = new Be(), c2 = new Be(), z0 = new ft().makeScale(0, 0, 0), base = [], kv = ls.map(() => r());
        ls.forEach(([x, z, k], i) => { const h = k ? 6 + r() * 5 : 10 + r() * 5, w9 = k ? 2.6 + r() * 1.6 : 1.7 + r() * 0.7; o.rotation.set(0, r() * 6, 0); o.position.set(x, 0, z); o.scale.set(1.2, h * 0.5, 1.2); o.updateMatrix(); tk.setMatrixAt(i, o.matrix); o.position.y = h * 0.62; o.scale.set(w9, k ? w9 * 0.85 : h * 0.42, w9); o.updateMatrix(); cr.setMatrixAt(i, o.matrix); base.push(o.matrix.clone()); });
        tk.frustumCulled = cr.frustumCulled = false; FARG.add(tk, cr); S2.push((s) => { const q2 = { spring: [0xa8bf6a, 0x8aa858], summer: [0x7d9a55, 0x66854a], autumn: [0xc99a3a, 0x9a8a3a], winter: [0x6e6a52, 0x6e6a52], snow: [0xe8ecef, 0xe8ecef] }[s], bare = s === "winter" || s === "snow"; kv.forEach((v, i) => { cr.setMatrixAt(i, bare && v > 0.2 ? z0 : base[i]); cr.setColorAt(i, c.setHex(q2[0]).lerp(c2.setHex(q2[1]), v).multiplyScalar(0.85 + v * 0.25)); }); cr.instanceMatrix.needsUpdate = cr.instanceColor.needsUpdate = true; });
        const K = Kit(), rb = rnd(818); for (const [x, z] of VS) for (let k = 0; k < (LOW ? 9 : 20); k++) { const a = rb() * TAU, d = Math.sqrt(rb()) * 90, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (!ok(px, pz)) continue; const M = new ft().makeRotationY(-0.56).setPosition(px, 0, pz), L = 5 + rb() * 2, W = 3.6, H = 3.3, t = hx([0x8f877c, 0x8a6a58, 0x989085][(rb() * 3) | 0]), w9 = hx([0x99604c, 0xb8a892, 0xa36f5b][(rb() * 3) | 0]); K.box(M, -L, L, 0, H, -W, W, w9); K.face(M, [[-L, H, W + 0.4], [L, H, W + 0.4], [L, H + 1.9, 0], [-L, H + 1.9, 0]], t); K.face(M, [[L, H, -W - 0.4], [-L, H, -W - 0.4], [-L, H + 1.9, 0], [L, H + 1.9, 0]], t); K.face(M, [[L, H, W], [L, H, -W], [L, H + 1.9, 0]], w9); K.face(M, [[-L, H, -W], [-L, H, W], [-L, H + 1.9, 0]], w9); } FARG.add(K.mesh(kitMat)); }
      for (const h of E.hills) { const m = h.clone(); m.position.x -= 3; m.position.z -= 260; FARG.add(m); }
    }

    function build() {
      const o = { E, X, LOW, rnd, hx, VIL: VIL2, PL: 1, ROOT, ticks: T2, onSeason: S2 };
      const V = buildVillage({ ...o, Kit, kitMat, litGeo, FARG }); { const vm = LIFE.VM.clone(); vm.roughness = 1; vm.side = 0; bridge(V, vm); canal(V, vm); }
      const L = buildLife({ ...o, VG: V, GEO0: LIFE.GEO });
      buildWeeds({ ...o, VG: V, LIFE: L, uSn: kitMat.userData.uSn, kitMat }); buildFields({ VIL: VIL2, VG: V, PL: 1, ROOT, onSeason: S2 }); farther(V);
      if (LOW) ROOT.traverse((m0) => { const m = m0.material; if (m && !Array.isArray(m) && m.transparent && m.side === 2) m.forceSinglePass = true; });
      B9 = { V, L };
    }
    const season = () => { dirty = false; for (const f of S2) try { f(X.season); } catch (e) { console.warn(e); } };

    /* ---------- 换地方：咱村的东西全挪进一个不画的筐里 ---------- */
    const lbl = [];
    const sweep = () => { for (const c of Ae.children.slice()) if (!stay(c)) HOMEG.add(c); };
    const hush = () => HOMEG.traverse((c) => { if (c.isCSS2DObject && c.layers.mask) { lbl.push([c, c.layers.mask]); c.layers.mask = 0; } });
    let help0 = "", view0 = null, spot0 = null, base = null; const last = new w(), foc = new w();
    const EYE = () => { const a = innerWidth / innerHeight < 1; return [new w(HM[0] - 86, a ? 118 : 74, HM[1] + 84), new w(HM[0] - (a ? 4 : 12), 0, HM[1] + (a ? 2 : 10))]; };
    const OVER = () => { const a = innerWidth / innerHeight, v = Math.tan((Le.fov * Math.PI) / 360), h = v * a, R = Math.max((a < 1 ? 190 : 330) / h, 260 / v), el = 0.9, t = new w(0, 0, 22); return [new w(t.x - 0.842 * Math.cos(el) * R, Math.sin(el) * R, t.z + 0.54 * Math.cos(el) * R), t]; };
    const START = { x: 0, z: 0, yaw: 0 };
    function enter() {
      if (qt) ws(false); view0 = [Le.position.clone(), Rt.target.clone(), Le.fov];
      on = true; window.__pl = 1; sweep(); hush(); if (dirty) season();
      ROOT.visible = true; HOMEG.visible = false; B9.V.PLATE.visible = Ti; FARG.visible = !Ti;
      spot0 = window.__startSpot; window.__startSpot = B9.V.startSpot;
      { const m = VIL2.MC; let i = 1; while (i < m.length - 2 && hyp(m[i][0] - VIL2.GO[0], m[i][1] - VIL2.GO[1]) > hyp(m[i + 1][0] - VIL2.GO[0], m[i + 1][1] - VIL2.GO[1])) i++; const a = m[i], b = m[i + 1]; /* 南边村口 */ START.x = a[0]; START.z = a[1]; START.yaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); }
      ri.shadow.camera.left = ri.shadow.camera.bottom = -58; ri.shadow.camera.right = ri.shadow.camera.top = 58; ri.shadow.camera.updateProjectionMatrix(); base = null;
      help0 = HELP ? HELP.textContent : ""; tip(); document.body.classList.add("pl2"); $("bLaoye").textContent = "回咱家"; const p = $("panel"); p && (p.style.display = "none");
      const [c, t] = OVER(), [c1, t1] = EYE(); Le.fov = 45; Le.updateProjectionMatrix(); Le.position.copy(c); Rt.target.copy(t); Le.lookAt(t); $("bOrbit").classList.add("on"); $("bVil").classList.remove("on"); setTimeout(() => on && VG.flyTo(c1, t1, 3.2), 500);
    }
    function leave() {
      if (qt) ws(false); on = false; window.__pl = 0; ROOT.visible = false; for (const c of HOMEG.children.slice()) Ae.add(c); for (const [c, m] of lbl) c.layers.mask = m; lbl.length = 0;
      window.__startSpot = spot0; ri.shadow.camera.left = ri.shadow.camera.bottom = -36; ri.shadow.camera.right = ri.shadow.camera.top = 36; ri.shadow.camera.updateProjectionMatrix(); if (base) ri.position.copy(base).add(ln); ri.target.position.copy(ln); wn.shadowMap.needsUpdate = true;
      if (HELP) HELP.textContent = help0; document.body.classList.remove("pl2"); $("bLaoye").textContent = "去姥爷家"; $("bOrbit").classList.add("on"); $("bVil").classList.remove("on");
      if (view0) { Le.position.copy(view0[0]); Rt.target.copy(view0[1]); Le.fov = view0[2]; Le.updateProjectionMatrix(); } Gr(Ti, true); bi(+bn.value);
    }

    /* ---------- 路上：一张画出来的小地图，走着走着就到了 ---------- */
    const css = document.createElement("style"); css.textContent = `
      body.pl2 #bEra,body.pl2 #bEdit,body.pl2 #bInside,body.pl2 #bUncle,body.pl2 #bAnim,body.pl2 #bLabel,body.pl2 #bShow,body.pl2 #bSnowman,body.pl2 #bTell,body.pl2 .homeonly{display:none!important}
      #trip{position:fixed;inset:0;z-index:40;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#efe7d6;opacity:0;pointer-events:none;transition:opacity .35s;color:#4a3d2e;font-size:17px}
      #trip.on{opacity:1;pointer-events:auto} #trip svg{width:min(78vw,430px);height:auto} #trip small{font-size:13px;color:#8b7d68;min-height:18px}
      #trip .go{stroke-dasharray:1;stroke-dashoffset:1} #trip.on .go{transition:stroke-dashoffset 1.25s ease-in-out .2s;stroke-dashoffset:0} #trip.rev .go{stroke-dashoffset:-1} #trip.rev.on .go{stroke-dashoffset:0}`; document.head.appendChild(css);
    const trip = document.createElement("div"); trip.id = "trip"; trip.innerHTML = `<svg viewBox="0 0 320 210" fill="none"><g stroke="#cdbf9f" stroke-width="1.2">${Array.from({ length: 13 }, (_, i) => `<path d="M${14 + i * 23} 74l${8 + (i % 3) * 3} ${i % 2 ? 58 : 118}"/>`).join("")}</g>
      <path d="M0 30C80 34 200 28 320 16" stroke="#8fb0b4" stroke-width="11"/><path d="M92 37V22" stroke="#8a7a62" stroke-width="4"/>
      <g fill="#b98a68">${[[72, 48], [88, 52], [104, 47], [80, 62], [98, 63], [112, 60]].map(([x, y]) => `<path d="M${x} ${y}l7-5 7 5v7h-14z"/>`).join("")}</g><g fill="#a08a72">${[[236, 140], [252, 146], [268, 138], [244, 158], [262, 160], [228, 152]].map(([x, y]) => `<path d="M${x} ${y}l7-5 7 5v7h-14z"/>`).join("")}</g>
      <path d="M232 150L214 140 178 132 128 134 116 100 104 72" stroke="#e2d2ac" stroke-width="7" stroke-linejoin="round"/><path class="go" pathLength="1" d="M232 150L214 140 178 132 128 134 116 100 104 72" stroke="#b3372b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <g font-size="13" fill="#4a3d2e"><text x="246" y="186">咱家</text><text x="128" y="58">姥爷家</text></g></svg><div></div><small></small>`; document.body.appendChild(trip);
    const [tt, ts] = [trip.children[1], trip.children[2]], nap = (ms) => new Promise((r) => setTimeout(r, ms));
    async function go(to) {
      if (busy || to === on || X.show) return; if (Kt) $("bEdit").click(); busy = true; try {
        trip.classList.toggle("rev", !to); void trip.offsetWidth; tt.textContent = to ? "出门往西，过了田里的十字路口往北……" : "顺着原路往回走……"; ts.textContent = to && !B9 ? "头一回去，要多等几秒" : ""; trip.classList.add("on"); await nap(1650);
        if (to) { if (!B9) build(); enter(); } else leave(); await nap(60);
      } catch (e) { console.error(e); if (!window.__pplErr) window.__pplErr = String((e && e.stack) || e); if (to && on) leave(); Zn("没去成，再点一次试试"); } finally { trip.classList.remove("on"); busy = false; }
    }

    /* ---------- 按钮、走路、镜头：在姥爷家时换成那边的 ---------- */
    const bt = document.createElement("button"); bt.className = "btn"; bt.id = "bLaoye"; bt.textContent = "去姥爷家"; $("bVil").after(bt); bt.onclick = () => go(!on);
    for (const id of ["bMem", "bPlay"]) { const b = $(id); b && b.parentNode.classList.add("homeonly"); }
    const alt = (id, f) => { const b = $(id), o = b.onclick; b.onclick = function (ev) { return on ? f(ev, o) : o.call(b, ev); }; };
    alt("bOrbit", () => { $("bVil").classList.remove("on"); if (qt) { ws(false); return; } $("bOrbit").classList.add("on"); VG.flyTo(...EYE(), 2); });
    alt("bVil", () => { if ($("bWalk").classList.contains("pick")) return; if (qt) ws(false); $("bOrbit").classList.remove("on"); $("bVil").classList.add("on"); VG.flyTo(...OVER(), 2.2); });
    alt("bWalk", (ev, o) => { const was = lc; o.call($("bWalk"), ev); if (!qt && !was) Zn("点一下想去的地方，就从那里走起来；再点一次按钮，从村口走进去"); });
    const HELP = $("help"), tip = () => { if (HELP && HELP.textContent) HELP.textContent = qt ? "拖动看四周 · WASD/方向键走路（按住 Shift 走快）· 手机用右下角按钮 · 双击地面直接走过去" : "拖动旋转 · 滚轮/双指缩放 · 右键平移 · 点路上的人，会跟你搭话"; };
    { const ws0 = ws; ws = function (n, e) { if (!on) return ws0(n, e); ws0(n, n && !e ? START : e); tip(); }; }
    { const g0 = Gr; Gr = function (n, e) { g0(n, e); if (!on) return; B9.V.PLATE.visible = n; FARG.visible = !n; if (!e) { const [p, t] = EYE(); Le.position.copy(p); Rt.target.copy(t); Le.fov = 45; Le.updateProjectionMatrix(); Le.lookAt(t); } }; }
    { const s0 = Sh, [a, b] = VIL2.BR, L = hyp(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, onBr = (x, z) => { const u = (x - a[0]) * ux + (z - a[1]) * uz, v = (z - a[1]) * ux - (x - a[0]) * uz; return u > -1 && u < L + 1 && Math.abs(v) < 1.7; };
      Sh = (x, z) => (on ? !VIL2.inside(x, z, 3) || B9.L.room(x, z, 0.5) < 0.3 || (!onBr(x, z) && B9.V.PONDS.some((p) => B9.V.inPoly(x, z, p))) : s0(x, z)); }
    { const h0 = hi; hi = (n) => { h0(n); dirty = true; if (on) season(); }; }
    let GO = null; { const f0 = FM; FM = function (n, e) { if (!on || e) return f0(n, e); const p = Le.position, L = hyp(n.x - p.x, n.z - p.z), ux = (n.x - p.x) / L, uz = (n.z - p.z) / L; let d = 0; while (d + 0.2 < L && !Sh(p.x + ux * (d + 0.2), p.z + uz * (d + 0.2))) d += 0.2; if (d > 0.5) GO = { x: p.x, z: p.z, ux, uz, L: d, t: 0, dur: Math.max(0.6, Math.min(9, d / 3.2)), yaw: Math.atan2(-ux, -uz) }; return true; }; }
    T2.push((dt) => { if (!GO) return; if (!qt || Object.values(En).some(Boolean)) { GO = null; return; } GO.t += dt; const k = Math.min(1, GO.t / GO.dur), s = GO.L * k * k * (3 - 2 * k); Le.position.set(GO.x + GO.ux * s, 1.6, GO.z + GO.uz * s); vi = Sc(vi, GO.yaw, Math.min(1, dt * 4)); if (k >= 1) GO = null; });
    // 日头跟着看的地方走，影子才落得到
    let fr = 0, nc = 0, st9 = ""; T2.push(() => {
      if (Ae.children.length !== nc) { sweep(); hush(); nc = Ae.children.length; }
      if (!base || ri.position.distanceToSquared(last) > 1e-6) base = ri.position.clone().sub(ln); // 刚调过时间：光的方向变了
      const p = X.walk ? Le.position : Rt.target; const nx9 = Math.round(p.x / 4) * 4, nz9 = Math.round(p.z / 4) * 4, mv = nx9 !== foc.x || nz9 !== foc.z; foc.set(nx9, 0, nz9); ri.target.position.copy(foc); ri.position.copy(base).add(foc); last.copy(ri.position);
      fr++; const k = X.season + X.weather + Math.round(X.hour * 8); if (wn.shadowMap.enabled && (LOW ? mv || k !== st9 : fr % 2 === 0)) wn.shadowMap.needsUpdate = true; st9 = k;
    });
    const all = [...TG, ...T2]; let n2 = T2.length;
    const api = { ticks: () => { if (T2.length !== n2) { n2 = T2.length; all.length = 0; all.push(...TG, ...T2); } return all; }, go, get on() { return on; }, get b() { return B9; }, build: () => B9 || build(), enter: () => { if (!B9) build(); enter(); }, leave, ROOT, HOMEG, FARG, EYE, OVER };
    window.__laoye = api; api.V = VIL2; return api;
  }
