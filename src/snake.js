  /* ===================== 回忆：柿子蛇（2026-12-27 重排）=====================
   * 哥哥用线把小柿子一个一个穿起来，拖在地上当蛇，吓唬妹妹；妹妹喊爸爸，爸爸拿着铁锹跑来，
   * 一看是柿子，大家笑成一团。人是另外排的一套，院子里原来那几个先藏起来，放完再出来。
   * 五页，和原来一样：以前看着画面录的翻页时间照样能用。
   */
  function buildSnake({ X, LOW, LIFE: L, rnd, H, K }) {
    const $ = (s) => document.getElementById(s), { step, setHand, sitAt, VL, VM, Mk, mesh } = L, { put, lean, look, reach, stepAt, laugh, sm, clamp } = K, PI = Math.PI, hyp = Math.hypot, W = (x, y, z) => new w(x, y, z);
    const N = 9, GAP = 0.125, YD = 0.02, A = [20.15, 10.95], HX = 22.68, RC = [23.5, 11.4], RR = 1.35, DAD = [21.9, 10.55], KID = [23.95, 11.2], HID = [21.05, 10.05];
    const BIRD = Object.keys(q).filter((k) => /^(chicken|duck)/.test(k) && q[k].visible);
    const S = { id: 0, t: 0, d: 0, cut: true, fol: null }; let O = null; const V = new w(), C1 = new w(), C2 = new w(), M9 = new ft(), Q9 = new mn(), S9 = new w(1, 1, 1), YY = new w(0, 1, 0);
    const RUN = H.mkPath([[A[0], A[1]], [20.6, 11.5], [21.4, 11.5], [22.2, 11.0], [22.85, 10.62]]), DPA = H.mkPath([[18.6, 9.5], [20, 9.65], [21.1, 10.0], DAD]), GPA = H.mkPath([[22.9, 12.75], [21.9, 12.1], [21.2, 11.2], HID]), GOUT = H.mkPath([HID, [21.5, 9.55], [22.2, 9.45], [22.95, 9.8]]);
    function make() {
      VL.sgirl = Object.assign({}, L.LOOK.girl); const CG = new nt(); Ae.add(CG); const pr = (id, s) => { const p = L.person(id, s); p.o.rotation.order = "YXZ"; CG.add(p.o); return p; }, o = { CG, boy: pr("eboy", 0.8), girl: pr("sgirl", 0.74), dad: pr("edad2", 1) };
      // 一颗小柿子：扁扁的，带个柿蒂；串起来的一共九颗
      const pg = (() => { const k = Mk(); k.add(new qe(0.06, LOW ? 12 : 18, LOW ? 8 : 12).scale(0.84, 1, 1), 0xe8731c); for (let i = 0; i < 4; i++) k.add(new qe(0.026, 6, 4).scale(0.24, 1, 0.6).translate(0, 0.022, 0).rotateX((i / 4) * PI * 2 + 0.4).translate(0.046, 0, 0), 0x5d6e34); k.add(new ce(0.006, 0.006, 0.02, 5).rotateZ(PI / 2).translate(0.058, 0, 0), 0x6b5030); return k.geo(); })(), pm = new Gt({ vertexColors: true, roughness: 0.42 });
      o.sn = new mi(pg, pm, N); o.sn.frustumCulled = false; o.sn.castShadow = true; CG.add(o.sn); o.one = new B(pg, pm); o.one.frustumCulled = false; CG.add(o.one);
      { const g = new gt(); g.setAttribute("position", new Ct(new Float32Array((N + 2) * 3), 3)); o.ln = new Na(g, new Ns({ color: 0xf2ead6 })); o.ln.frustumCulled = false; CG.add(o.ln); }
      // 小板凳、一匾柿子
      { const k = Mk(), r = rnd(17), sx = A[0], sz = A[1] - 0.05, st = L.stoolG.clone().translate(sx, 0, sz); k.raw(st.index ? st.toNonIndexed() : st); const tx = sx + 0.62, tz = sz + 0.42; k.add(new ce(0.3, 0.25, 0.07, 20, 1, true).translate(tx, 0.055, tz), 0xb8945a).add(new ce(0.26, 0.26, 0.012, 20).translate(tx, 0.03, tz), 0xc9a66a); for (let i = 0; i < 15; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.19; k.add(new qe(0.056, 10, 7).scale(1, 0.84, 1).translate(tx + Math.cos(a) * d, 0.08 + (i > 9 ? 0.07 : 0), tz + Math.sin(a) * d * 0.95), i % 3 ? 0xe8731c : 0xd9621a).add(new ce(0.024, 0.02, 0.008, 4).translate(tx + Math.cos(a) * d, 0.13 + (i > 9 ? 0.07 : 0), tz + Math.sin(a) * d * 0.95), 0x5d6e34); } o.set = mesh(k.geo()); CG.add(o.set); o.tray = W(tx, 0.16, tz); }
      // 妹妹在地上画了格子跳房子
      { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 128; const c = cv.getContext("2d"), r = rnd(3); c.strokeStyle = "rgba(246,240,226,.9)"; c.lineWidth = 3.4; c.lineCap = "round"; const li = (a, b, d, e) => { for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(a + r() * 2, b + r() * 2); c.lineTo(d + r() * 2, e + r() * 2); c.stroke(); } }; for (let i = 0; i <= 4; i++) li(10 + i * 48, 34, 10 + i * 48, 94); li(10, 34, 202, 34); li(10, 94, 202, 94); c.beginPath(); c.arc(202, 64, 30, -PI / 2, PI / 2); c.stroke(); c.fillStyle = "rgba(246,240,226,.85)"; c.font = "bold 30px sans-serif"; c.textAlign = "center"; for (let i = 0; i < 4; i++) c.fillText(String(i + 1), 34 + i * 48, 75); const m = new B(new jt(2.5, 1.25).rotateX(-PI / 2), new Gt({ map: new zs(cv), transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -12 })); m.position.set(HX + 0.92, 0.035, 10.55); m.renderOrder = 3; CG.add(m); }
      // 铁锹
      o.sh = new nt(); o.sh.add(mesh(Mk().tube([-0.7, 0, 0], [0.62, 0, 0], 0.017, 0xa8814e, 7).tube([0.6, 0, 0], [0.72, 0, 0], 0.024, 0x4c5054, 8).box(0.7, 1.0, -0.008, 0.008, -0.11, 0.11, 0x8d9499).geo())); o.dad.o.add(o.sh);
      return o;
    }

    /* ---------- 那条「蛇」 ---------- */
    const P9 = Array.from({ length: N }, () => new w()), H9 = new w(), TR = []; let shown = N;
    const lay = (i, g) => { const d = 0.16 + i * GAP; return g.set(KID[0] - 0.3 - d * 0.93, 0.055, KID[1] + 0.12 + 0.16 * Math.sin(i * 0.95) * Math.min(1, i * 0.4)); }; // 摊在地上弯弯扭扭
    const hang = (i, t, g) => g.set(H9.x + Math.sin(t * 3.1 - i * 0.5) * 0.018 * i, H9.y - 0.09 - i * 0.108, H9.z + Math.cos(t * 2.3 - i * 0.4) * 0.01 * i);
    function drag(p, dt, t, amp) { // 拖着走：跟着走过的路，左右扭
      const o = p.o.position, l = TR[TR.length - 1]; if (!l || hyp(o.x - l[0], o.z - l[1]) > 0.04) { TR.push([o.x, o.z]); if (TR.length > 300) TR.shift(); }
      for (let i = 0; i < N; i++) { let r = 0.52 + i * GAP, x = o.x, z = o.z, j = TR.length - 1, nx = 0, nz = 0; while (j >= 0) { const [a, b] = TR[j], u = hyp(a - x, b - z); if (u > 1e-5) { nx = (a - x) / u; nz = (b - z) / u; } if (u >= r) { x += nx * r; z += nz * r; r = 0; break; } r -= u; x = a; z = b; j--; } if (r > 0) { x += nx * r; z += nz * r; } const s = Math.sin(i * 1.05 - t * 8.5) * amp * Math.min(1, 0.35 + i * 0.22); P9[i].set(x - nz * s, 0.055, z + nx * s); } }
    const seed = (x, z, ry) => { TR.length = 0; for (let i = 60; i >= 0; i--) TR.push([x - Math.cos(ry) * i * 0.04, z + Math.sin(ry) * i * 0.04]); };
    function draw(vis, hx, hy, hz) {
      const o = O, pos = o.ln.geometry.attributes.position; o.sn.count = vis; o.sn.visible = vis > 0; o.ln.visible = vis > 0; pos.setXYZ(0, hx, hy, hz); let px = hx, py = hy, pz = hz;
      for (let i = 0; i < N; i++) { const p = P9[Math.min(i, Math.max(0, vis - 1))]; if (i < vis) { V.set(px - p.x, py - p.y, pz - p.z).normalize(); Q9.setFromUnitVectors(C2.set(1, 0, 0), V); M9.compose(p, Q9, S9); o.sn.setMatrixAt(i, M9); px = p.x; py = p.y; pz = p.z; } pos.setXYZ(i + 1, p.x, p.y, p.z); } pos.setXYZ(N + 1, px, py, pz); pos.needsUpdate = true; o.sn.instanceMatrix.needsUpdate = true;
    }
    const wp = (p, x, y, z, g) => { const c = Math.cos(p.o.rotation.y), s = Math.sin(p.o.rotation.y); return g.set(p.o.position.x + x * c + z * s, p.o.position.y + y, p.o.position.z - x * s + z * c); }; // 身前一点换成院子里的位置

    const wa = (p, x, y, z, g) => { wp(p, x, 0, z, g); g.y = y; return g; }; // 坐着的时候整个人往下沉，高低按地面算

    /* ---------- 每帧 ---------- */
    const T1 = () => (PG.mode === "play" && PG.caps ? [4.4, 9.2, 0.5] : [2.6, 4.8, 0.42]);
    function frame(dt, t) {
      if (!S.id || !O) return; const o = O, { boy, girl, dad } = o, T = (S.t += dt), pt = Le.aspect < 0.9, id = S.id; dad.o.visible = false; o.one.visible = false; o.set.visible = id <= 2;
      let vis = N;
      if (id === 1) { // 坐在小板凳上穿柿子，一边瞄着妹妹
        const [ta, tb, cy] = T1(), n = T > tb ? Math.min(N, (T - tb) / cy) : 0, c = Math.floor(n), f = n - c, busy = T > tb && n < N, ry = -PI / 2 + 0.28; put(boy, A[0], A[1], ry, YD);
        const cnt = busy ? c + sm((f - 0.6) / 0.4) : n >= N ? N : 0; vis = Math.min(N, busy && f > 0.6 ? c + 1 : c);
        let h1 = null; stepAt(boy, dt, t, 0, (p) => { sitAt(p, 0.33); const peek = T < tb ? sm((T - ta * 0.55) / 0.5) : n >= N ? 1 : 0; lean(p, busy ? 0.34 : 0.2); look(p, peek * 1.0, busy ? -0.42 : peek ? 0.05 : -0.3); p.mo = peek ? 1.9 : 1.1; p.o.updateMatrix(); reach(p, 0, wa(p, 0.36, 0.6, -0.07, H9)); if (busy) { wa(p, 0.36, 0.62, 0.05, C1); const g = f < 0.3 ? 1 - f / 0.3 : f < 0.6 ? (f - 0.3) / 0.3 : 0; const q9 = f < 0.6 ? (f < 0.3 ? 1 - sm(g) : 1 - sm(g)) : 0; C2.copy(o.tray); C2.y += 0.1; h1 = W(C1.x + (C2.x - C1.x) * q9, C1.y + (C2.y - C1.y) * q9 + Math.sin(q9 * PI) * 0.06, C1.z + (C2.z - C1.z) * q9); reach(p, 1, h1); } else reach(p, 1, wa(p, 0.34, 0.54, 0.08, C1)); });
        if (busy && f > 0.3 && f < 0.6 && h1) { o.one.visible = true; o.one.position.copy(h1); o.one.position.y += 0.03; }
        // 穿好的顺着线往下滑：手 → 膝盖前 → 地上
        const G = [[0.37, 0.6, -0.06], [0.52, 0.44, 0], [0.63, 0.2, 0.06], [0.7, 0.056, 0.14], [0.76, 0.056, 0.34], [0.64, 0.056, 0.54], [0.76, 0.056, 0.76], [0.63, 0.056, 0.97], [0.74, 0.056, 1.2]];
        for (let i = 0; i < N; i++) { let d = Math.max(0, cnt - i - 0.55) * GAP, j = 0; for (; j < G.length - 2; j++) { const l = hyp(G[j + 1][0] - G[j][0], G[j + 1][1] - G[j][1], G[j + 1][2] - G[j][2]); if (d <= l) break; d -= l; } const l = hyp(G[j + 1][0] - G[j][0], G[j + 1][1] - G[j][1], G[j + 1][2] - G[j][2]), k = Math.min(1, d / l); wa(boy, G[j][0] + (G[j + 1][0] - G[j][0]) * k, G[j][1] + (G[j + 1][1] - G[j][1]) * k, G[j][2] + (G[j + 1][2] - G[j][2]) * k, P9[vis - 1 - i >= 0 ? vis - 1 - i : i]); }
        H9.y += 0.02; draw(vis, H9.x, H9.y, H9.z);
      }
      if (id === 2) { // 拖着「蛇」悄悄从背后过来
        const up = sm(T / 0.6), v = T < 0.6 ? 0 : T < 4 ? 0.8 : 1.4; S.d = Math.min(RUN.len, S.d + v * dt); const [x, z, r] = H.on(RUN, S.d), go = v > 0 && S.d < RUN.len, end = S.d >= RUN.len; put(boy, x, z, end ? 0.05 : r, YD);
        stepAt(boy, dt, t, go ? v * dt : 0, (p) => { if (up < 1) sitAt(p, 0.33 + 0.5 * p.s * up); lean(p, end ? 0.22 + 0.08 * Math.sin(t * 9) : 0.16); look(p, 0, 0.1); p.mo = T > 3.8 ? 1.6 + 1.4 * Math.abs(Math.sin(t * 8)) : 1.8; if (end) reach(p, 0, wp(p, 0.3, 1.05 + 0.06 * Math.sin(t * 11), -0.24, C1)); reach(p, 1, wp(p, end ? 0.34 : 0.06, end ? 0.66 : 0.56, 0.24, H9)); });
        drag(boy, dt, t, go ? 0.055 : 0.075); if (end) for (let i = 0; i < N; i++) { const k = sm((T - 4.2) / 0.5), a = i * GAP; P9[i].lerp(C1.set(x + 0.32 + a * 0.93, 0.055, z + 0.46 + 0.075 * Math.sin(i * 1.0 - t * 9) * Math.min(1, 0.4 + i * 0.2) + a * 0.2), k); } draw(N, H9.x, H9.y, H9.z);
      }
      if (id === 3) { // 追着妹妹转圈
        const a = -1.35 + T * 1.75, b = a - 1.95, tn = (q9) => Math.atan2(-Math.cos(q9), -Math.sin(q9)); put(boy, RC[0] + Math.cos(b) * RR, RC[1] + Math.sin(b) * RR, tn(b), YD + Math.abs(Math.sin(boy.step)) * 0.03); stepAt(boy, dt, t, 1.75 * RR * dt, (p) => { lean(p, 0.12); look(p, 0.1, 0.05); p.mo = 1.8 + 1.2 * Math.abs(Math.sin(t * 8)); reach(p, 1, wp(p, -0.04, 0.6, 0.26, H9)); }); drag(boy, dt, t, 0.07); draw(N, H9.x, H9.y, H9.z);
        put(girl, RC[0] + Math.cos(a) * RR, RC[1] + Math.sin(a) * RR, tn(a), YD + Math.abs(Math.sin(girl.step)) * 0.05); stepAt(girl, dt, t, 1.75 * RR * dt, (p) => { lean(p, 0.02); look(p, 0.75, 0.05); p.mo = 2.6 + Math.abs(Math.sin(t * 7)) * 1.4; setHand(p, 0, 0.16, 1.42 + 0.1 * Math.sin(t * 13), -0.34); setHand(p, 1, 0.16, 1.42 - 0.1 * Math.sin(t * 13), 0.34); });
      }
      if (id >= 4) { // 爸爸拿着铁锹跑来 → 一看是柿子 → 都笑了
        const five = id === 5, dd = five ? DPA.len : Math.min(DPA.len, T * 2.7), [x, z, r] = H.on(DPA, dd), run = dd < DPA.len, lift = five ? sm((T - 2.1) / 0.8) : 0, ha = five ? sm((T - 7) / 0.5) : 0, hb = five ? sm((T - 4.7) / 0.4) : 0, top = five && (S.end || T > (PG.caps ? 10.6 : 9.6)) ? 1 : 0; S.top = (S.top || 0) + (top - (S.top || 0)) * Math.min(1, dt * 7);
        put(dad, x, z, run ? r : -0.35, YD); stepAt(dad, dt, t, run ? 2.7 * dt : 0, (p) => { const bend = five ? sm(T / 0.5) * (1 - sm((T - 2.2) / 0.5)) : run ? 0.1 : 0.35; if (ha > 0.05) { laugh(p, t, ha, 0); } else { lean(p, run ? 0.1 : 0.08 + 0.42 * bend); look(p, 0, -0.12 - 0.3 * bend + 0.1 * lift); p.mo = run ? 2.4 : !five ? 1.4 + 1.6 * Math.abs(Math.sin(t * 8)) : lift ? 1.6 : 1.1; } const rz = run ? 0.35 : five ? -0.62 - 0.1 * bend + 0.02 * Math.sin(t * 5) * bend - 0.25 * ha : -0.3; H.hold(p, o.sh, 0.4, run ? 1.0 : 0.95, 0.12, rz, -0.42, 0.22); });
        // 哥哥：先装作没事，再把那一串提起来，得意地笑
        put(boy, KID[0], KID[1], PI - 0.12, YD + (hb && !ha && T < 7 ? Math.abs(Math.sin(t * 7)) * 0.035 : 0)); stepAt(boy, dt, t, 0, (p) => { if (hb > 0.05) { laugh(p, t, hb * 0.85, 0); } else { lean(p, 0.04 + 0.1 * (1 - lift)); look(p, 0, 0.12); p.mo = 1.8; } const hy = 0.62 + 0.52 * lift; C1.copy(wp(p, 0.26 + 0.12 * lift, hy, 0.2, C2)); if (S.top > 0.01) C1.lerp(wp(p, 0.12, 1.52, 0.16, C2), S.top); H9.copy(C1); reach(p, 1, H9); if (S.top > 0.01) reach(p, 0, wp(p, 0.12, 1.5, -0.2, C1), S.top); else if (hb > 0.05) setHand(p, 0, 0.18, 0.96, -0.1); });
        for (let i = 0; i < N; i++) { lay(i, P9[i]); if (lift > 0) { hang(i, t, C1); C1.y = Math.max(0.056, C1.y); P9[i].lerp(C1, sm(lift * 1.6 - i * 0.05)); } } draw(N, H9.x, H9.y, H9.z);
        // 妹妹：躲到爸爸背后，探头看，知道是柿子了才出来
        const g1 = five ? null : Math.min(GPA.len, T * 2.3), g2 = five ? clamp((T - 4.4) * 1.5, 0, GOUT.len) : 0, [gx, gz, gr] = five ? H.on(GOUT, g2) : H.on(GPA, g1), mvg = five ? g2 > 0 && g2 < GOUT.len : g1 < GPA.len; put(girl, gx, gz, mvg ? gr : five && g2 > 0 ? -1.15 : -0.42, YD); stepAt(girl, dt, t, mvg ? (five ? 1.5 : 2.3) * dt : 0, (p) => { if (five && g2 >= GOUT.len) { laugh(p, t, 0.8, 1); setHand(p, 0, 0.2, 1.26, -0.06); setHand(p, 1, 0.2, 1.22, 0.08); return; } lean(p, five && !mvg ? 0.1 : 0.05); look(p, 0, 0.05); p.mo = five ? 1.5 : 2.4; if (!mvg) { setHand(p, 0, 0.26, 1.16, -0.12); setHand(p, 1, 0.26, 1.16, 0.12); } });
      }
      if (id <= 2) { // 妹妹在跳房子；听见喊声一回头，吓得蹦起来
        const sc = id === 2 ? T - 4.55 : -1, st = Math.floor(t / 0.52), f = (t % 0.52) / 0.52, k = st % 8, u = k < 4 ? k : 7 - k, nx9 = (st + 1) % 8, u2 = nx9 < 4 ? nx9 : 7 - nx9, q9 = sm(clamp((f - 0.35) / 0.55, 0, 1)), dir = k < 3 || k === 7 ? 0 : PI;
        if (sc < 0) { put(girl, HX + (u + (u2 - u) * q9) * 0.47, 10.55, S.gy === undefined ? dir : (S.gy += clamp(Math.atan2(Math.sin(dir - S.gy), Math.cos(dir - S.gy)), -9 * dt, 9 * dt)), YD + Math.sin(q9 * PI) * 0.16); if (S.gy === undefined) S.gy = dir; S.gx = girl.o.position.x; stepAt(girl, dt, t, 0, (p) => { lean(p, 0.06); look(p, 0, -0.2); p.mo = 1.2; p.o.userData.legs[0].rotation.z = -0.9; setHand(p, 0, 0.08, 1.05, -0.42); setHand(p, 1, 0.08, 1.05, 0.42); }); }
        else { const go = clamp((sc - 1.25) * 2.3, 0, 1.6), gx = S.gx + (23.75 - S.gx) * sm(sc / 0.3), hop = sc < 0.55 ? Math.sin((sc / 0.55) * PI) * 0.26 : 0; put(girl, gx + go * 0.9, 10.55 + go * 0.12, go > 0 ? 0 : PI + 0.12, YD + hop); stepAt(girl, dt, t, go > 0 && go < 1.6 ? 2.3 * dt : 0, (p) => { lean(p, go > 0 ? 0.1 : -0.16); look(p, 0, go > 0 ? 0.1 : -0.25); p.mo = 3.4; const s = Math.sin(t * 15) * 0.08; setHand(p, 0, 0.22, 1.5 + s, -0.3); setHand(p, 1, 0.22, 1.5 - s, 0.3); }); }
      }
      // 院子里原来那几个先不露面；人站在哪儿，鸡鸭照样会躲开
      for (const [k, p] of [["boy", boy], ["girl", girl], ["man", dad]]) if (q[k]) { q[k].visible = false; if (p.o.visible) q[k].position.set(p.o.position.x, 0, p.o.position.z); } if (q.woman) q.woman.visible = false; for (const k of BIRD) if (q[k]) { // 鸡鸭看见「蛇」和人过来就让开，别挡在镜头前
        const b = q[k].position, cx = Le.position.x, cz = Le.position.z, tx = Rt.target.x - cx, tz = Rt.target.z - cz, l2 = tx * tx + tz * tz || 1, u = clamp(((b.x - cx) * tx + (b.z - cz) * tz) / l2, 0.2, 1); for (const [x, z, r] of [[boy.o.position.x, boy.o.position.z, 1], [P9[4].x, P9[4].z, 1.1], [cx + tx * u, cz + tz * u, 0.9]]) { const dx = b.x - x, dz = b.z - z, d = hyp(dx, dz) || 0.01; if (d < r) { b.x = clamp(b.x + (dx / d) * dt * 2.2, 5, 25.4); b.z = clamp(b.z + (dz / d) * dt * 2.2, 9, 14.4); } }
      }
      for (const k of BIRD) if (q[k]) q[k].visible = hyp(q[k].position.x - Le.position.x, q[k].position.z - Le.position.z) > (pt ? 2.8 : 2);
      if (S.fol && !hn) { const [a, b, c, d, e, f, sh] = S.fol(T, pt, boy.o.position, dad.o.position, girl.o.position); if (sh !== S.sho) { S.sho = sh; S.cut = true; } const k = S.cut ? 1 : 1 - Math.exp(-dt * 4.5); S.cut = false; Rt.target.lerp(C1.set(a, b, c), k); Le.position.lerp(C1.set(d, e, f), k); Le.lookAt(Rt.target); }
    }
    { const h0 = L.hook; L.hook = (dt, t) => { h0 && h0(dt, t); frame(dt, t); }; }

    async function play() {
      if (Lr || Ur || Hr || Qo || Mai) return;
      Lr = true; Kt && $("bEdit").click(); qt && ws(false); const b = $("bStory"); b.textContent = "播放中…"; const e0 = { season: xt, weather: Xt, h: +bn.value, dio: Ti, md: Rt.minDistance }, ids = ["boy", "girl", "man", "woman"], keep = ids.map((i) => [i, q[i].visible, q[i].position.clone(), q[i].rotation.y]); Ti && Gr(false, true); Rt.minDistance = 0.4;
      for (const i of Lt) if (ids.includes(i.id)) { i.scripted = true; i.target = null; }
      const hour = (h) => { bn.value = h; bi(h); }, say = (s, p, h, dx = 0) => { try { L.sayAt(s, () => ({ x: p.o.position.x + dx, z: p.o.position.z }), h); } catch (e) {} }, pg = (id, fol) => { S.id = id; S.t = 0; S.fol = fol; S.cut = true; hn = null; }, rec = () => PG.mode === "play" && PG.caps;
      try {
        O || (O = make()); O.CG.visible = true; if (xt !== "autumn") hi("autumn"); if (Xt !== "晴") Ms("晴"); hour(14.6); S.gy = undefined; S.end = false; S.top = 0; TR.length = 0;
        pg(1, (T, v) => { const [ta, tb] = T1(); return T < ta ? (v ? [21.66, 0.72, 10.63, 18.6 + T * 0.03, 1.9, 13.2, 0] : [22.0, 0.72, 10.5, 19.9 + T * 0.05, 1.7, 14.3, 0]) : T < tb ? (v ? [20.35, 0.72, 10.9, 22.15, 1.15, 12.75, 1] : [22.3, 0.72, 10.7, 25.5, 1.2, 12.5, 1]) : v ? [A[0] + 0.05, 0.5, A[1] + 0.35, A[0] + 0.5, 1.2, A[1] + 2.35, 2] : [A[0] - 0.05, 0.42, A[1] + 0.38, A[0] + 0.45, 1.0, A[1] + 1.95, 2]; });
        await tellPg("那天，哥哥用线串了一串小柿子……"); await Je(rec() ? 13 : 9.2);
        await tellPg("拖在地上跑，柿子一扭一扭的，像条蛇"); S.d = 0; seed(A[0], A[1], RUN.p[1][0] > A[0] ? -0.7 : 0);
        pg(2, (T, v, p, d, g) => (T < 3.6 ? (v ? [p.x - 0.35, 0.25, p.z, p.x - 1.7, 0.85, p.z + 2.2, 0] : [p.x - 0.3, 0.24, p.z - 0.05, p.x - 1.9, 0.62, p.z + 1.5, 0]) : v ? [(p.x + g.x) / 2, 0.72, 10.7, 25.9, 1.4, 13.9, 1] : [(p.x + g.x) / 2, 0.7, 10.7, 25.6, 1.2, 13.3, 1])); await Je(4.0); say("蛇来追你了！", O.boy, 1.55); await Je(1.6); say("啊！蛇！", O.girl, 1.65); await Je(rec() ? 1.9 : 1.6);
        await tellPg("妹妹吓得直往后躲，喊爸爸"); TR.length = 0; pg(3, (T, v) => (v ? [23.5, 0.6, 11.35, 19.5, 3.3, 15.3, 0] : [23.4, 0.6, 11.3, 20.7 + T * 0.12, 1.95, 14.2, 0])); { const a = -1.35 - 1.95; for (let i = 50; i >= 0; i--) { const c = a - i * 0.03; TR.push([RC[0] + Math.cos(c) * RR, RC[1] + Math.sin(c) * RR]); } } await Je(0.7); say("爸爸——有蛇！", O.girl, 1.65); await Je(rec() ? 3.7 : 4);
        await tellPg("爸爸赶忙拿着铁锹跑过来"); pg(4, (T, v, p, d) => (v ? [d.x + 0.5, 0.9, d.z + 0.3, 25.2, 1.45, 13.4, 0] : [d.x + 0.55, 0.92, d.z + 0.2, 24.9, 1.35, 12.7, 0])); await Je(0.5); say("蛇在哪儿？！", O.dad, 2.05); await Je(rec() ? 1.9 : 2.6);
        await tellPg("哥哥提起那串柿子，笑着说是吓唬他们的"); pg(5, (T, v) => (T < 1.9 ? (v ? [23.0, 0.2, 11.2, 23.5, 0.95, 13.0, 0] : [22.95, 0.22, 11.2, 23.35, 0.72, 12.7, 0]) : T < 4.8 ? (v ? [22.95, 0.9, 11, 23.3, 1.95, 15.9, 1] : [23.0, 0.85, 10.95, 23.3, 1.25, 14.0, 1]) : T < 7 ? (v ? [KID[0] - 0.08, 0.92, KID[1], 22.3, 1.15, 12.75, 2] : [KID[0] - 0.12, 0.95, KID[1] + 0.02, 22.5, 1.1, 12.5, 2]) : v ? [22.85, 0.95, 10.9, 23.0, 2.05, 16.5, 3] : [22.7, 0.88, 11.1, 23.0 + (T - 7) * 0.03, 1.4, 14.5, 3]));
        await Je(2.3); say("是柿子！吓唬你们的！", O.boy, 1.75, Le.aspect < 0.9 ? -0.55 : 0); await Je(2.7); say("哈哈哈哈！", O.boy, 1.62); await Je(rec() ? 5.6 : 4.6); S.end = !rec(); await Je(1.8);
        await tellPg("");
      } finally {
        S.id = 0; S.fol = null; Rt.minDistance = e0.md; if (O) O.CG.visible = false; hn = null;
        for (const k of BIRD) if (q[k]) q[k].visible = true; for (const [i, v, p, r] of keep) { q[i].position.copy(p); q[i].rotation.y = r; q[i].visible = v; } for (const i of Lt) if (ids.includes(i.id)) { i.scripted = false; i.wait = 1 + Math.random() * 2; if (i.cold) { i.cold.path = null; i.cold.wait = 0; } if (i.kind === "routine") { i.path = null; i.wait = 0; } }
        xt !== e0.season && hi(e0.season); Xt !== e0.weather && Ms(e0.weather); bn.value = e0.h; bi(e0.h); e0.dio && Gr(true, true); b.textContent = "柿子蛇"; Lr = false;
      }
    }
    $("bStory").onclick = () => { $("memMenu").style.display = "none"; play(); }; window.__snake = { S, play, P9, get O() { return O; } };
  }
