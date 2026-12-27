  /* ===================== 互动（二）：烧锅、摇柿子、堆雪人打雪仗、大黄狗、小时候的游戏、找东西 =====================
   * 点击识别借用 play.js 里的 window.__play.addTarget / onMiss / onPerson。
   * 主程序变量：q 物体表  Lt 活动的人和动物  Ki(登记活动)  wd(寻路)  nd(能不能站)  It(走路)  Je(等)  Ot(气泡)  vt(字幕)
   *   vn(镜头)  dt(姿势表)  Wg(做饭时段→烟囱冒烟)  bi(设钟点)  hi(换季)  nc(灶台上的红薯)  zd(果子)  Sc(转角度)  _n(更新)
   */
  {
    const PL = window.__play, X = window.__x || {};
    const $ = (s) => document.getElementById(s);
    const now = () => performance.now() / 1000;
    const pick = (a) => a[(Math.random() * a.length) | 0];
    const sndOK = () => Un && Re && Re.ac;
    const out = (p) => Mn(p, Re.master);
    const toast = (s, ms = 3500) => { const t = $("toast"); t.textContent = s; t.style.display = "block"; t.style.zIndex = 60; clearTimeout(t.__h); t.__h = setTimeout(() => (t.style.display = "none"), ms); };
    const V3 = (x, y, z) => new w(x, y, z);
    const fwd = () => V3(-Math.sin(vi), 0, -Math.cos(vi));
    const ticks = [];

    /* ---------- 3. 烧锅：往灶膛里添柴，火旺了烟囱冒烟、锅里冒热气、灶台上烤红薯 ---------- */
    const FIRE = { level: 0, warm: 0, roast: 0, potatoes: false, base: Wg };
    {
      const __bi0 = bi;
      bi = function (n) { __bi0(n); FIRE.base = Wg; if (FIRE.level > 0) Wg = Math.max(Wg, FIRE.level); };
      // 灶口两团火（一开始就建好，免得中途加灯让画面卡一下）
      const flameTex = Dt((c, s) => {
        c.clearRect(0, 0, s, s);
        const g = c.createRadialGradient(s / 2, s * 0.65, 0, s / 2, s * 0.6, s / 2);
        g.addColorStop(0, "rgba(255,240,160,1)"); g.addColorStop(0.35, "rgba(255,150,40,0.85)"); g.addColorStop(1, "rgba(200,40,0,0)");
        c.fillStyle = g; c.fillRect(0, 0, s, s);
      }, 64);
      FIRE.flames = [10.55, 11.55].map((z) => {
        const sp = new $i(new Di({ map: flameTex, transparent: true, depthWrite: false, blending: 2, opacity: 0 }));
        sp.position.set(30.7, 0.28, z); sp.scale.set(0.34, 0.34, 1); Ae.add(sp); return sp;
      });
      // 地上映的火光（不用真的灯：手机上多一盏灯会拖慢整个画面）
      FIRE.glow = new $i(new Di({ map: flameTex, transparent: true, depthWrite: false, blending: 2, opacity: 0, color: 0xff9a4a }));
      FIRE.glow.position.set(30.2, 0.2, 11.05); FIRE.glow.scale.set(1.6, 1.0, 1); Ae.add(FIRE.glow);
      FIRE.steam = [];
      for (let i = 0; i < 12; i++) {
        const sp = new $i(new Di({ map: Ng, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff }));
        Ae.add(sp); FIRE.steam.push({ sp, age: Math.random() * 2.5, z: i % 2 ? 10.55 : 11.55 });
      }
    }
    function stoke() {
      FIRE.level = Math.min(1, FIRE.level + 0.34);
      Wg = Math.max(Wg, FIRE.level);
      if (sndOK()) {
        const t = Re.ac.currentTime, p = V3(30.6, 0.4, 11);
        Dn(out(p), t, 0.12, "sine", 110, 70, 0.3, { att: 0.005 }); // 柴塞进去：咚
        for (let i = 0; i < 6; i++) Zr(out(p), t + 0.15 + Math.random() * 0.6, 0.03, 0.25, 2500 + Math.random() * 2000, 2);
      }
      const msg = FIRE.level < 0.4 ? "塞了一把柴" : FIRE.level < 0.8 ? "火起来了" : "火烧得正旺！";
      PL.floatText(V3(30.6, 1.3, 11), msg, 1.4);
    }
    ticks.push((dt) => {
      const F = FIRE;
      if (F.level > 0) {
        F.level = Math.max(0, F.level - dt / 45);
        Wg = Math.max(F.base, F.level);
        if (F.level === 0) Wg = F.base;
      }
      const L = F.level, fl = 0.75 + Math.sin(now() * 17) * 0.12 + Math.sin(now() * 7.3) * 0.13;
      F.flames.forEach((sp, i) => { sp.material.opacity = Math.min(1, L * 1.4) * fl; sp.scale.set(0.3 + L * 0.18, (0.3 + L * 0.25) * (0.9 + 0.2 * Math.sin(now() * 11 + i)), 1); sp.visible = L > 0.01; });
      F.glow.material.opacity = L * 0.35 * fl; F.glow.visible = L > 0.01;
      // 借用主程序里"烤红薯"回忆用的灶火灯 Xr 和火光 qr
      if (L > 0.05 && !Xr.visible) { Xr.visible = qr.visible = true; F.mine = true; }
      if (L <= 0.05 && F.mine) { Xr.visible = qr.visible = false; F.mine = false; }
      // 噼啪声
      if (L > 0.05 && sndOK() && Math.random() < dt * 6 * L) Zr(out(V3(30.6, 0.4, 11)), Re.ac.currentTime + 0.01, 0.02, 0.12 * L, 2000 + Math.random() * 3000, 2);
      // 火旺一会儿，锅里冒热气
      F.warm = L > 0.45 ? Math.min(1, F.warm + dt / 6) : Math.max(0, F.warm - dt / 15);
      for (const s of F.steam) {
        s.age += dt; if (s.age > 2.5) s.age -= 2.5;
        const r = s.age / 2.5;
        s.sp.visible = F.warm > 0.02;
        s.sp.position.set(31.33 + Math.sin(s.age * 2 + s.z) * 0.08, 0.95 + r * 1.1, s.z + (r - 0.5) * 0.1);
        const k = 0.25 + r * 0.6; s.sp.scale.set(k, k, 1);
        s.sp.material.opacity = F.warm * 0.45 * Math.sin(Math.PI * r);
      }
      // 灶台上烤红薯：火旺着烤够 20 秒就好了
      if (F.warm > 0.8 && !F.potatoes) { F.potatoes = true; F.roast = 0; nc.forEach((o) => { o.visible = true; o.material.color.setHex(9059134); }); PL.floatText(V3(30.6, 1.4, 11), "顺手放几个红薯烤上", 2); }
      if (F.potatoes && F.roast < 1) {
        F.roast = Math.min(1, F.roast + (L > 0.2 ? dt / 20 : 0));
        const c = new Be(9059134).lerp(new Be(5907480), F.roast);
        nc.forEach((o) => o.material.color.copy(c));
        if (F.roast >= 1) PL.floatText(V3(30.6, 1.4, 11), "红薯烤好了，又软又甜！", 3);
      }
    });
    PL.addTarget(() => [
      q.stove && { o: q.stove, kind: "stove", id: "stove", handle: stoke },
      q.kwood && { o: q.kwood, kind: "stove", id: "kwood", handle: stoke },
      q.firewood && { o: q.firewood, kind: "stove", id: "firewood", handle: () => { toast("这是院子里的柴垛。走进厨房，点灶台就能往灶膛里添柴"); } },
    ].filter(Boolean));

    /* ---------- 4. 摇果树：柿子、梨、枣掉下来，捡进篮子 ---------- */
    const TREES = ["persimmon", "persimmon#2", "persimmon#3", "persimmon#4", "pear", "jujube", "upersimmon"];
    const fruitName = (id) => (/pear/.test(id) ? "梨" : /jujube/.test(id) ? "枣" : "柿子");
    const FR = { saved: new Map(), falling: [], ground: [], basket: {}, shake: {} };
    const tmpM = new ft(), tmpP = new w(), tmpQ = new mn(), tmpS = new w(), zero = new ft().makeScale(0, 0, 0);
    const fruitsOf = (id) => zd.filter((m) => m.userData.id === id && m.isInstancedMesh);
    function shakeTree(h) {
      const id = h.id, g = q[id];
      FR.shake[id] = { t: 0, base: g.position.clone() };
      if (sndOK()) { const t = Re.ac.currentTime; Zr(out(h.point), t, 0.7, 0.3, 1800, 0.5); }
      const fm = fruitsOf(id).filter((m) => m.visible && Vd(m));
      if (!fm.length) { PL.floatText(h.point.clone().setY(2.6), pick(["还没结果呢", "叶子哗哗响"]), 1.6); return; }
      let dropped = 0;
      for (const m of fm) {
        if (!FR.saved.has(m)) { const a = []; for (let i = 0; i < m.count; i++) { const mm = new ft(); m.getMatrixAt(i, mm); a.push(mm); } FR.saved.set(m, { mats: a, gone: new Set() }); }
        const S = FR.saved.get(m);
        const left = [...Array(m.count).keys()].filter((i) => !S.gone.has(i));
        const n = Math.min(left.length, 2 + ((Math.random() * 4) | 0));
        for (let k = 0; k < n; k++) {
          const i = left.splice((Math.random() * left.length) | 0, 1)[0];
          S.gone.add(i);
          S.mats[i].decompose(tmpP, tmpQ, tmpS);
          const wp = m.localToWorld(tmpP.clone());
          m.setMatrixAt(i, zero);
          const r = m.geometry.parameters.radius || 0.12;
          const f = new B(m.geometry, m.material.clone());
          f.castShadow = true; f.position.copy(wp); f.scale.set(1, 1.1, 1);
          Ae.add(f);
          FR.falling.push({ f, vy: 0, vx: (Math.random() - 0.5) * 0.6, vz: (Math.random() - 0.5) * 0.6, r, delay: Math.random() * 0.5, id, bounced: false });
          dropped++;
        }
        m.instanceMatrix.needsUpdate = true;
      }
      if (!dropped) PL.floatText(h.point.clone().setY(2.6), "树上摇不下来了", 1.6);
    }
    ticks.push((dt) => {
      for (const id in FR.shake) {
        const s = FR.shake[id], g = q[id];
        s.t += dt;
        const a = Math.max(0, 1 - s.t / 1.2) * 0.06;
        g.position.set(s.base.x + Math.sin(s.t * 38) * a, s.base.y, s.base.z + Math.cos(s.t * 31) * a);
        if (s.t > 1.2) { g.position.copy(s.base); delete FR.shake[id]; }
      }
      for (let i = FR.falling.length - 1; i >= 0; i--) {
        const p = FR.falling[i];
        if (p.delay > 0) { p.delay -= dt; continue; }
        p.vy -= 9.8 * dt;
        p.f.position.x += p.vx * dt; p.f.position.z += p.vz * dt; p.f.position.y += p.vy * dt;
        if (p.f.position.y <= p.r) {
          p.f.position.y = p.r;
          if (sndOK()) Dn(out(p.f.position), Re.ac.currentTime, 0.08, "sine", 160, 90, 0.25, { att: 0.003 });
          const splat = /persimmon/.test(p.id) && Math.random() < 0.4;
          if (splat) {
            p.f.scale.set(1.7, 0.28, 1.7); p.f.position.y = 0.025; p.f.material.color.multiplyScalar(0.75);
            FR.ground.push({ f: p.f, splat: true, t: 0, id: p.id });
          } else if (!p.bounced && Math.abs(p.vy) > 1.5) { p.bounced = true; p.vy = -p.vy * 0.3; continue; }
          else FR.ground.push({ f: p.f, splat: false, t: 0, id: p.id });
          FR.falling.splice(i, 1);
        }
      }
      for (let i = FR.ground.length - 1; i >= 0; i--) {
        const g = FR.ground[i]; g.t += dt;
        if (g.fly) {
          g.fly += dt * 2.5; const k = Math.min(1, g.fly);
          g.f.position.lerpVectors(g.from, Le.position.clone().add(V3(0, -0.4, 0)), k);
          g.f.scale.setScalar(1 - k * 0.7);
          if (k >= 1) { Ae.remove(g.f); FR.ground.splice(i, 1); }
        } else if (g.splat && g.t > 25) { Ae.remove(g.f); FR.ground.splice(i, 1); }
      }
    });
    function pickFruit(h) {
      const g = FR.ground.find((x) => x.f === h.o);
      if (!g) return;
      if (g.splat) { PL.floatText(g.f.position.clone().setY(0.6), "摔烂了，可惜", 1.4); return; }
      g.fly = 0.001; g.from = g.f.position.clone();
      const n = fruitName(g.id);
      FR.basket[n] = (FR.basket[n] || 0) + 1;
      if (sndOK()) Dn(out(g.from), Re.ac.currentTime, 0.1, "triangle", 700, 900, 0.12, { att: 0.005 });
      toast("篮子里：" + Object.entries(FR.basket).map(([k, v]) => `${k} ${v} 个`).join("，"), 2500);
    }
    PL.addTarget(() => [
      ...TREES.filter((id) => qt && q[id] && q[id].visible).map((id) => ({ o: q[id], kind: "tree", id, handle: shakeTree })),
      ...FR.ground.filter((g) => !g.fly).map((g) => ({ o: g.f, kind: "fruit", id: g.id, small: true, handle: pickFruit })),
    ]);
    function restoreFruit() {
      for (const [m, S] of FR.saved) { S.mats.forEach((mm, i) => m.setMatrixAt(i, mm)); m.instanceMatrix.needsUpdate = true; }
      FR.saved.clear();
      [...FR.falling, ...FR.ground].forEach((p) => Ae.remove(p.f)); FR.falling = []; FR.ground = [];
    }

    /* ---------- 5. 下雪：堆雪人、打雪仗 ---------- */
    const SNOW = { men: [], balls: [], splats: [] };
    const snowMat = P(0xf4f6f8, { roughness: 1 }), coal = P(0x1e1e1e), carrot = P(0xe8742a), stick = P(0x5a4030);
    const snowBtn = document.createElement("button");
    snowBtn.className = "btn"; snowBtn.id = "bSnowman"; snowBtn.textContent = "⛄ 堆雪人"; snowBtn.style.display = "none";
    $("bWeather").after(snowBtn);
    snowBtn.onclick = () => buildSnowman();
    function buildSnowman() {
      let c;
      if (qt) c = Le.position.clone().add(fwd().multiplyScalar(2.2)).setY(0);
      else c = V3(2.5 + Math.random() * 7, 0, 9.7 + Math.random() * 1.8);
      if (SNOW.men.length >= 4) { const old = SNOW.men.shift(); Ae.remove(old.g); }
      const g = new nt(); g.position.copy(c); g.rotation.y = qt ? vi : Math.random() * 6;
      const parts = [];
      const ball = (r, y) => { const m = new B(new qe(r, 18, 14), snowMat); m.position.y = y; m.castShadow = true; m.scale.setScalar(0.01); g.add(m); parts.push({ m, s: 1 }); return m; };
      ball(0.38, 0.33); ball(0.27, 0.86); const head = ball(0.19, 1.26);
      const deco = [];
      const add = (geo, mat, x, y, z, rx = 0, rz = 0) => { const m = new B(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.visible = false; g.add(m); deco.push(m); return m; };
      add(new qe(0.025, 6, 4), coal, 0.07, 1.31, 0.17); add(new qe(0.025, 6, 4), coal, -0.07, 1.31, 0.17);
      add(new cn(0.035, 0.2, 8), carrot, 0, 1.25, 0.27, Math.PI / 2);
      [0.95, 0.85, 0.75].forEach((y) => add(new qe(0.03, 6, 4), coal, 0, y, 0.265));
      add(new ce(0.015, 0.02, 0.6, 4), stick, 0.42, 0.98, 0, 0, -1.1); add(new ce(0.015, 0.02, 0.6, 4), stick, -0.42, 0.98, 0, 0, 1.1);
      add(new xi(0.2, 0.05, 6, 16), P(0xc8322a), 0, 1.08, 0, Math.PI / 2);
      Ae.add(g);
      SNOW.men.push({ g, parts, deco, t: 0 });
      if (sndOK()) for (let i = 0; i < 10; i++) Zr(out(c.clone().setY(0.4)), Re.ac.currentTime + i * 0.12, 0.1, 0.15, 1200 + Math.random() * 1500, 1);
      // 小孩跑过来看
      ["boy", "girl"].forEach((id, k) => setTimeout(() => q[id] && Ot(id, k ? "我来按鼻子！" : "雪人！雪人！", 2.2, 1.5), 800 + k * 900));
    }
    ticks.push((dt) => {
      const snowy = xt === "snow";
      snowBtn.style.display = snowy ? "" : "none";
      if (!snowy && SNOW.men.length) { SNOW.men.forEach((m) => Ae.remove(m.g)); SNOW.men = []; }
      for (const m of SNOW.men) {
        if (m.t > 4) continue;
        m.t += dt;
        m.parts.forEach((p, i) => { const k = Math.min(1, Math.max(0, (m.t - i * 0.9) / 0.9)); p.m.scale.setScalar(0.01 + k * 0.99); });
        if (m.t > 2.8) m.deco.forEach((d) => (d.visible = true));
      }
    });
    // 雪球
    const ballGeo = new qe(0.07, 10, 8);
    const splatTex = Dt((c, s) => { c.clearRect(0, 0, s, s); c.fillStyle = "#fff"; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(s / 2 + (Math.random() - 0.5) * s * 0.5, s / 2 + (Math.random() - 0.5) * s * 0.5, s * (0.06 + Math.random() * 0.14), 0, 7); c.fill(); } }, 64);
    function throwBall(from, to, onHit) {
      const m = new B(ballGeo, snowMat); m.position.copy(from); Ae.add(m);
      const d = from.distanceTo(to);
      SNOW.balls.push({ m, from: from.clone(), to: to.clone(), t: 0, dur: 0.35 + d * 0.045, arc: Math.min(1.5, d * 0.12), onHit });
      if (sndOK()) Zr(out(from), Re.ac.currentTime, 0.12, 0.12, 900, 0.7);
    }
    ticks.push((dt) => {
      for (let i = SNOW.balls.length - 1; i >= 0; i--) {
        const b = SNOW.balls[i]; b.t += dt / b.dur;
        const k = Math.min(1, b.t);
        b.m.position.lerpVectors(b.from, b.to, k); b.m.position.y += Math.sin(Math.PI * k) * b.arc;
        if (k >= 1) {
          Ae.remove(b.m); SNOW.balls.splice(i, 1);
          const sp = new $i(new Di({ map: splatTex, transparent: true, depthWrite: false })); sp.position.copy(b.to); sp.scale.set(0.45, 0.45, 1); Ae.add(sp);
          SNOW.splats.push({ sp, t: 0 });
          if (sndOK()) Zr(out(b.to), Re.ac.currentTime, 0.15, 0.4, 700, 0.6);
          b.onHit && b.onHit();
        }
      }
      for (let i = SNOW.splats.length - 1; i >= 0; i--) {
        const s = SNOW.splats[i]; s.t += dt; s.sp.material.opacity = Math.max(0, 1 - s.t / 3);
        if (s.t > 3) { Ae.remove(s.sp); SNOW.splats.splice(i, 1); }
      }
    });
    const hand = () => Le.position.clone().add(fwd().multiplyScalar(0.4)).add(V3(Math.cos(vi) * 0.25, -0.35, -Math.sin(vi) * 0.25));
    function screenSplat() {
      const d = document.createElement("div");
      d.style.cssText = "position:fixed;inset:0;z-index:20;pointer-events:none;background:radial-gradient(circle at 45% 50%, rgba(255,255,255,.95) 0, rgba(255,255,255,.85) 18%, rgba(255,255,255,0) 45%);transition:opacity 1.4s";
      document.body.appendChild(d); requestAnimationFrame(() => setTimeout(() => (d.style.opacity = 0), 250)); setTimeout(() => d.remove(), 1800);
    }
    // 下雪天走在院子里：点人就是扔雪球；小孩会还手
    PL.onPerson((h) => {
      if (xt !== "snow" || !qt) return false;
      const o = q[h.id]; const target = o.getWorldPosition(new w()).setY(1.0 * (o.userData.s || 1));
      throwBall(hand(), target, () => {
        Ot(h.id, pick(["哎呀！", "打着我了！", "看我的！"]), 1.6, 1.8 * (o.userData.s || 1));
        if ((o.userData.s || 1) < 0.8) setTimeout(() => {
          const from = o.getWorldPosition(new w()).setY(1.1 * (o.userData.s || 1));
          throwBall(from, Le.position.clone().add(V3(0, -0.05, 0)), () => { screenSplat(); Ot(h.id, "哈哈，打中了！", 1.8, 1.8 * (o.userData.s || 1)); });
        }, 1100);
      });
      return true;
    });
    PL.onMiss((e, ray) => {
      if (xt !== "snow" || !qt) return;
      const hit = ray.intersectObjects(Oi, false).find((h) => Vd(h.object) && h.distance < 30);
      let to = hit ? hit.point : null;
      if (!to) { const t = -ray.ray.origin.y / ray.ray.direction.y; if (t > 0 && t < 30) to = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t); }
      if (to) throwBall(hand(), to);
    });

    /* ---------- 7. 大黄狗：跟着你走 ---------- */
    const DOG = (() => {
      const g = new nt(); g.name = "dahuang";
      const fur = P(0xc99a55, { roughness: 0.95 }), dark = P(0x7a5a32, { roughness: 0.95 }), nose = P(0x222222);
      const mk = (geo, mat, x, y, z, parent = g) => { const m = new B(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
      const body = mk(new gs(0.14, 0.42, 4, 10), fur, 0, 0.42, 0); body.rotation.z = Math.PI / 2;
      const head = new nt(); head.position.set(0.36, 0.58, 0); g.add(head);
      mk(new qe(0.12, 12, 10), fur, 0, 0, 0, head);
      mk(new xe(0.14, 0.09, 0.1), fur, 0.12, -0.03, 0, head);
      mk(new qe(0.025, 6, 4), nose, 0.19, -0.01, 0, head);
      [-1, 1].forEach((s) => { const e = mk(new cn(0.045, 0.1, 4), dark, -0.02, 0.11, s * 0.07, head); e.rotation.x = s * 0.35; });
      [-1, 1].forEach((s) => mk(new qe(0.016, 6, 4), nose, 0.09, 0.04, s * 0.05, head));
      const legs = [];
      for (const [x, z] of [[0.2, -0.08], [0.2, 0.08], [-0.2, -0.08], [-0.2, 0.08]]) {
        const p = new nt(); p.position.set(x, 0.34, z); g.add(p);
        mk(new ce(0.035, 0.03, 0.34, 6), fur, 0, -0.17, 0, p); legs.push(p);
      }
      const tail = new nt(); tail.position.set(-0.32, 0.5, 0); g.add(tail);
      const tm = mk(new ce(0.02, 0.035, 0.26, 6), fur, 0, 0.12, 0, tail); tm.rotation.z = 0.3;
      g.position.set(8, 0, 11.2);
      g.userData.home = g.position.clone(); g.userData.id = "dahuang";
      Ae.add(g);
      q.dahuang = g;
      Zs.dahuang = { name: "大黄（家里的狗）", note: "看家的土狗。走进院子时它会跟着你。" };
      Ki("dahuang", "dog", { x0: 1.5, x1: 23, z0: 9.3, z1: 14.4 });
      return { g, legs, tail, head, follow: false, path: null, pathT: 0, wag: 0, jump: 0, last: g.position.clone(), phase: 0 };
    })();
    const dogAgent = () => Lt.find((a) => a.id === "dahuang");
    function petDog() {
      DOG.wag = 2.5; DOG.jump = 0.45;
      if (sndOK()) Xo.bark(out(DOG.g.position.clone().setY(0.6)), Re.ac.currentTime + 0.05);
      Ot("dahuang", pick(["汪！汪！", "汪～", "呜…（摇尾巴）"]), 1.6, 1.0);
    }
    PL.addTarget(() => [{ o: DOG.g, kind: "dog", id: "dahuang", small: true, handle: petDog }]);
    const inYard = (p) => p.x > 0.6 && p.x < 32.5 && p.z > 0.6 && p.z < 27.5;
    ticks.push((dt) => {
      const a = dogAgent(), g = DOG.g;
      if (!a) return;
      const want = qt && !window.__room && Le.position.distanceTo(g.position) < 40;
      if (want && !DOG.follow) { DOG.follow = true; a.scripted = true; }
      if (!want && DOG.follow && !qt) {
        DOG.follow = false; a.scripted = false; a.target = null;
        if (!inYard(g.position) || !(g.position.z > 9.3 && g.position.z < 14.4 && g.position.x > 1.5 && g.position.x < 23)) g.position.set(8, 0, 11.2);
      }
      let moving = false;
      if (DOG.follow && !window.__room) {
        const f = fwd(), side = V3(Math.cos(vi), 0, -Math.sin(vi));
        const tgt = Le.position.clone().setY(0).addScaledVector(f, -0.6).addScaledVector(side, -0.9);
        tgt.x = Math.max(-42, Math.min(54, tgt.x)); tgt.z = Math.max(-16, Math.min(wt.z0 + wt.nz * wt.cs - 2, tgt.z)); // 狗只跟到两家院子附近
        const d = Math.hypot(tgt.x - g.position.x, tgt.z - g.position.z);
        if (d > 0.7) {
          DOG.pathT -= dt;
          if (!DOG.path || DOG.pathT <= 0) { DOG.path = wd(g.position.x, g.position.z, [[tgt.x, tgt.z]]) || [[tgt.x, tgt.z]]; DOG.pathT = 0.5; }
          const p = DOG.path[0];
          if (p) {
            const dx = p[0] - g.position.x, dz = p[1] - g.position.z, L = Math.hypot(dx, dz);
            const sp = Math.min(4, 1.3 + d * 0.7) * dt;
            if (L < sp) DOG.path.shift();
            else { g.position.x += (dx / L) * sp; g.position.z += (dz / L) * sp; g.rotation.y = Sc(g.rotation.y, Math.atan2(-dz, dx), Math.min(1, dt * 8)); }
            moving = true;
          }
        } else {
          // 停下来看着你
          const dx = Le.position.x - g.position.x, dz = Le.position.z - g.position.z;
          g.rotation.y = Sc(g.rotation.y, Math.atan2(-dz, dx), Math.min(1, dt * 4));
        }
      } else {
        moving = g.position.distanceToSquared(DOG.last) > 1e-5;
      }
      DOG.last.copy(g.position);
      DOG.phase += dt * (moving ? 14 : 0);
      DOG.legs.forEach((l, i) => (l.rotation.z = moving ? Math.sin(DOG.phase + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.5 : 0));
      if (DOG.jump > 0) { DOG.jump -= dt; g.position.y = Math.max(0, Math.sin((1 - DOG.jump / 0.45) * Math.PI) * 0.25); } else if (DOG.follow) g.position.y = moving ? Math.abs(Math.sin(DOG.phase)) * 0.03 : 0;
      DOG.wag = Math.max(0, DOG.wag - dt);
      DOG.tail.rotation.x = Math.sin(now() * (DOG.wag > 0 ? 22 : DOG.follow ? 9 : 4)) * (DOG.wag > 0 ? 0.7 : 0.35);
      DOG.head.rotation.z = moving ? 0 : Math.sin(now() * 0.7) * 0.08;
    });

    /* ---------- 9. 小时候的游戏 ---------- */
    const GAME = { busy: false };
    const gameWrap = document.createElement("span");
    gameWrap.style.cssText = "position:relative;display:inline-block";
    gameWrap.innerHTML = `<button class="btn" id="bGame">🎲 游戏</button>
      <span id="gameMenu" style="display:none;position:absolute;top:110%;left:0;z-index:30;flex-direction:column;gap:6px;background:#fffdf8;padding:8px;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.18);white-space:nowrap">
      <button class="btn" data-g="hop">跳房子</button><button class="btn" data-g="hoop">滚铁环</button><button class="btn" data-g="top">抽陀螺</button><button class="btn" data-g="marble">打弹珠</button></span>`;
    $("bMem").parentNode.after(gameWrap);
    const gm = gameWrap.querySelector("#gameMenu");
    gameWrap.querySelector("#bGame").onclick = (e) => { e.stopPropagation(); gm.style.display = gm.style.display === "flex" ? "none" : "flex"; };
    addEventListener("pointerdown", (e) => { if (!e.target.closest("#gameMenu") && e.target.id !== "bGame") gm.style.display = "none"; });
    gm.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => { gm.style.display = "none"; playGame(b.dataset.g); }));
    const kidsAgents = () => ["boy", "girl"].map((id) => Lt.find((a) => a.id === id)).filter(Boolean);
    const props = [];
    const prop = (m) => (Ae.add(m), props.push(m), m);
    function resetHands(id) { const o = q[id]; (o && o.userData.hands || []).forEach((h) => h.userData.rest && h.position.copy(h.userData.rest)); o && un(o); }
    async function playGame(kind) {
      if (GAME.busy) return;
      const ag = kidsAgents();
      if (ag.some((a) => a.scripted)) { toast("等回忆放完再玩"); return; }
      if (!q.boy || !q.boy.visible) { toast("现在院子里没有小孩"); return; }
      GAME.busy = true;
      ag.forEach((a) => {
        a.scripted = true;
        const o = q[a.id];
        // 把孩子原来在做的姿势（坐着、蹲着、躺着）都放下
        if (a.onPose) try { a.onPose("none", false); } catch (e) {}
        dt[a.id] = null;
        o.userData.legs.forEach((l) => (l.rotation.z = 0));
        o.position.y = 0; o.rotation.x = 0; o.rotation.z = 0;
        o.userData.upper && (o.userData.upper.rotation.z = 0);
        resetHands(a.id);
      });
      if (!qt) vn(V3(5.2, 0.4, 10.7), V3(8.6, 3.4, 16.4), 1.6);
      try { await GAMES[kind](); } catch (e) { console.warn(e); }
      props.forEach((m) => Ae.remove(m)); props.length = 0;
      ["boy", "girl"].forEach((id) => { dt[id] = null; resetHands(id); });
      vt("");
      ag.forEach((a) => { a.scripted = false; a.target = null; a.wait = 1; });
      GAME.busy = false;
    }
    const face = (id, x, z) => Ln(id, x, z);
    const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    async function animate(sec, fn) { const t0 = now(); for (;;) { const k = Math.min(1, (now() - t0) / sec); fn(k, now() - t0); if (k >= 1) return; await frame(); } }
    const chalkTex = (draw, W = 512, H = 256) => { const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d"); draw(x, W, H); const t = new zs(c); t.colorSpace = "srgb"; return t; };
    const GAMES = {
      // 跳房子：地上画格子，单脚跳过去再跳回来
      async hop() {
        const x0 = 2.4, z0 = 10.7, cw = 0.5;
        const cells = [[0, 0], [1, 0], [2, -1], [2, 1], [3, 0], [4, -1], [4, 1], [5, 0]];
        const tex = chalkTex((c, W, H) => {
          c.clearRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 5; c.fillStyle = "rgba(255,255,255,.9)"; c.font = "bold 34px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
          const u = W / 6;
          cells.forEach(([i, s], k) => { const x = i * u, y = s === 0 ? H / 4 : s < 0 ? 0 : H / 2; const h = s === 0 ? H / 2 : H / 2; c.strokeRect(x + 3, y + 3, u - 6, h - 6); c.fillText(String(k + 1), x + u / 2, y + h / 2); });
        });
        const g = new jt(cw * 6, cw * 2); g.rotateX(-Math.PI / 2);
        const grid = prop(new B(g, new ji({ map: tex, transparent: true, depthWrite: false })));
        grid.position.set(x0 + cw * 3 - cw / 2, 0.04, z0);
        vt("跳房子：地上用粉笔画好格子，扔一块瓦片，单脚跳过去，再跳回来");
        const C = (k) => { const [i, s] = cells[k]; return [x0 + i * cw, z0 + s * cw * 0.5]; };
        await Promise.all([It("girl", [[x0 - 0.7, z0]], 1.4), It("boy", [[x0 + 1.4, z0 + 1.3]], 1.4)]);
        face("boy", x0 + 1.4, z0); face("girl", x0 + 2, z0);
        const tile = prop(new B(new xe(0.12, 0.02, 0.08), P(0x8a8f96)));
        await animate(0.7, (k) => { const [tx, tz] = C(2); tile.position.set(x0 - 0.6 + (tx - x0 + 0.6) * k, 0.03 + Math.sin(Math.PI * k) * 0.8, z0 + (tz - z0) * k); });
        Ot("boy", "加油！", 1.4, 1.5);
        const seq = [0, 1, [2, 3], 4, [5, 6], 7];
        const hopTo = async (p, one) => {
          const o = q.girl, from = o.position.clone();
          await animate(0.42, (k) => { o.position.x = from.x + (p[0] - from.x) * k; o.position.z = from.z + (p[1] - from.z) * k; o.position.y = Math.sin(Math.PI * k) * 0.22; const L = o.userData.legs; L[0].rotation.z = one ? -0.6 : 0; L[1].rotation.z = 0; _n("girl"); });
          o.position.y = 0;
          if (sndOK()) Dn(out(o.position), Re.ac.currentTime, 0.06, "sine", 120, 80, 0.2, { att: 0.003 });
        };
        for (const k of seq) { const p = Array.isArray(k) ? [(C(k[0])[0] + C(k[1])[0]) / 2, z0] : C(k); await hopTo(p, !Array.isArray(k)); }
        face("girl", x0 - 2, z0); await Je(0.3);
        for (const k of [...seq].reverse().slice(1)) { const p = Array.isArray(k) ? [(C(k[0])[0] + C(k[1])[0]) / 2, z0] : C(k); await hopTo(p, !Array.isArray(k)); }
        await hopTo([x0 - 0.7, z0], true);
        q.girl.userData.legs[0].rotation.z = 0;
        dt.boy = { pose: "cheer" }; Ot("girl", "我赢了！", 1.8, 1.4);
        await Je(2.2);
      },
      // 滚铁环：铁钩推着铁环，在院坝里跑两圈
      async hoop() {
        vt("滚铁环：一根铁钩推着铁环跑，铁环不能倒");
        const ring = prop(new B(new xi(0.28, 0.015, 6, 28), P(0x6b6b6b, { metalness: 0.6, roughness: 0.4 })));
        const hook = prop(new B(new ce(0.008, 0.008, 1, 4), P(0x444444, { metalness: 0.5 })));
        const loop = [[9.4, 9.7], [9.4, 11.8], [2.2, 11.8], [2.2, 9.7]];
        await It("boy", [[2.2, 9.7]], 1.4);
        let run = true;
        const follow = (async () => {
          let roll = 0;
          while (run) {
            const o = q.boy, f = V3(Math.cos(o.rotation.y), 0, -Math.sin(o.rotation.y));
            const rp = o.position.clone().addScaledVector(f, 0.55).setY(0.29);
            roll += 0.25; ring.position.copy(rp); ring.rotation.set(0, o.rotation.y, 0); ring.rotateZ(-roll);
            const hp = q.boy.userData.hands ? q.boy.userData.hands[0].getWorldPosition(new w()) : o.position.clone().setY(0.8);
            const mid = hp.clone().add(rp).multiplyScalar(0.5); hook.position.copy(mid);
            hook.scale.y = hp.distanceTo(rp); hook.quaternion.setFromUnitVectors(V3(0, 1, 0), rp.clone().sub(hp).normalize());
            await frame();
          }
        })();
        if (sndOK()) { for (let i = 0; i < 40; i++) Zr(out(V3(6, 0.3, 10.7)), Re.ac.currentTime + i * 0.35, 0.08, 0.08, 1500, 3); }
        Ot("girl", "等等我！", 1.5, 1.4);
        It("girl", [[2.6, 11.5], [8.8, 11.5]], 1.1);
        for (let lap = 0; lap < 2; lap++) await It("boy", loop, 2.2);
        run = false; await follow;
        await animate(0.6, (k) => { ring.rotation.x = k * 1.4; ring.position.y = 0.29 - k * 0.26; });
        Ot("boy", "两圈没倒！", 1.8, 1.5);
        await Je(1.8);
      },
      // 抽陀螺：鞭子一抽，陀螺转得更欢
      async top() {
        vt("抽陀螺：木头陀螺，用布条鞭子一抽一抽，越抽转得越快");
        const tp = V3(5.2, 0, 10.8);
        const top = new nt();
        const body = new B(new cn(0.09, 0.16, 12), P(0xd23a2e)); body.rotation.x = Math.PI; body.position.y = 0.08; top.add(body);
        const cap = new B(new ce(0.09, 0.09, 0.05, 12), P(0xf0c040)); cap.position.y = 0.185; top.add(cap);
        top.position.copy(tp); prop(top);
        await It("boy", [[tp.x + 0.75, tp.z + 0.1]], 1.3);
        face("boy", tp.x, tp.z);
        const whip = prop(new xr(new gt().setFromPoints([V3(), V3(), V3()]), new Ns({ color: 0x5a3a20 })));
        let spin = 18, ang = 0;
        const t0 = now();
        let nextWhip = 0.3;
        await animate(10, (k, el) => {
          spin = Math.max(0, spin - 0.03 * spin * 0.5 - 0.02);
          if (el > nextWhip && el < 8) {
            nextWhip = el + 1.1; spin = Math.min(30, spin + 9);
            if (sndOK()) { Zr(out(tp.clone().setY(0.3)), Re.ac.currentTime, 0.03, 0.5, 4000, 1); }
          }
          ang += spin * 0.016;
          const wob = Math.max(0, 1 - spin / 12) * 0.35;
          top.rotation.set(Math.sin(ang * 0.3) * wob, ang, Math.cos(ang * 0.3) * wob);
          const hp = q.boy.userData.hands[0].getWorldPosition(new w());
          const ph = ((el - nextWhip + 1.1) / 1.1);
          const tip = tp.clone().add(V3(Math.cos(ph * 6) * 0.25, 0.08 + Math.max(0, 0.5 - ph) * 0.6, Math.sin(ph * 6) * 0.25));
          const midp = hp.clone().lerp(tip, 0.5).add(V3(0, 0.15, 0));
          whip.geometry.setFromPoints([hp, midp, tip]);
          if (el > 8.2) top.rotation.x = Math.min(1.4, (el - 8.2) * 0.9);
        });
        Ot("boy", "转了好久！", 1.8, 1.5);
        await Je(1.5);
      },
      // 打弹珠：地上挖个小坑，谁先弹进去谁赢
      async marble() {
        vt("打弹珠：地上抠个小坑，蹲下来用大拇指弹，谁先弹进坑谁赢");
        const hole = V3(5.6, 0, 10.8);
        const hm = prop(new B(new Va(0, 0.06, 16).rotateX(-Math.PI / 2), new ji({ color: 0x3a2e22 })));
        hm.position.copy(hole).setY(0.035);
        const glass = (c) => new Gt({ color: c, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 });
        const mA = prop(new B(new qe(0.03, 10, 8), glass(0x6fc3e0))), mB = prop(new B(new qe(0.03, 10, 8), glass(0x9be07a)));
        const sA = V3(3.9, 0.03, 10.75), sB = V3(7.3, 0.03, 10.9);
        mA.position.copy(sA); mB.position.copy(sB);
        await Promise.all([It("girl", [[sA.x - 0.35, sA.z]], 1.2), It("boy", [[sB.x + 0.35, sB.z]], 1.2)]);
        face("girl", hole.x, hole.z); face("boy", hole.x, hole.z);
        dt.girl = { pose: "feed" }; dt.boy = { pose: "feed" };
        const roll = async (m, to, sec) => { const from = m.position.clone(); if (sndOK()) Dn(out(from), Re.ac.currentTime, 0.04, "sine", 2400, 2200, 0.15); await animate(sec, (k) => { const e = 1 - Math.pow(1 - k, 2.4); m.position.lerpVectors(from, to, e); m.rotation.z -= 0.3; }); };
        await Je(0.6); Ot("girl", "我先来！", 1.3, 1.2);
        await roll(mA, V3(5.3, 0.03, 10.86), 1.2);
        await Je(0.5); Ot("boy", "看我把你的打开！", 1.6, 1.3);
        await roll(mB, V3(5.4, 0.03, 10.84), 0.8);
        if (sndOK()) Dn(out(mA.position), Re.ac.currentTime, 0.05, "sine", 3200, 3000, 0.25);
        await roll(mA, V3(4.7, 0.03, 10.95), 0.7);
        await Je(0.6); Ot("girl", "哼，再来！", 1.3, 1.2);
        await roll(mA, hole.clone().setY(0.03), 1.3);
        await animate(0.3, (k) => (mA.position.y = 0.03 - k * 0.05));
        Ot("girl", "进了！", 1.6, 1.2); dt.girl = { pose: "cheer" };
        await Je(2);
      },
    };

    /* ---------- 10. 院子里找东西 ---------- */
    const HUNT = { on: false, found: new Set(), items: [] };
    const ITEMS = [
      { id: "egg", name: "鸡蛋", p: [9.1, 0.04, 13.72], make: () => { const m = new B(new qe(0.035, 10, 8), P(0xf1e6d0)); m.scale.set(1, 1.3, 1); return m; },
        text: "石槽边上捡到一个鸡蛋，还热乎着。那时候鸡蛋舍不得吃，攒起来换钱，来了客人才炒一盘。" },
      { id: "marble", name: "玻璃弹珠", p: [2.9, 0.03, 9.35], make: () => new B(new qe(0.03, 10, 8), new Gt({ color: 0x5fb8e0, roughness: 0.05, transparent: true, opacity: 0.85 })),
        text: "墙根底下躺着一颗玻璃弹珠，里面有一道彩色的花。小时候兜里总能装一把。" },
      { id: "book", name: "小人书", p: [15.85, 0.47, 7.8], make: () => { const g = new nt(); const b = new B(new xe(0.13, 0.015, 0.1), P(0xd9c8a0)); const c = new B(new xe(0.131, 0.004, 0.101), P(0xb8402e)); c.position.y = 0.009; g.add(b, c); g.rotation.y = 0.4; return g; },
        text: "竹椅上搁着一本卷了边的小人书，封面都翻烂了，借来借去看了好多遍。" },
      { id: "coin", name: "五分钱硬币", p: [21.6, 0.07, 13.85], make: () => new B(new ce(0.012, 0.012, 0.002, 14), P(0xc8c8c8, { metalness: 0.8, roughness: 0.3 })),
        text: "晒席边上有一枚五分钱硬币。那时候能买两颗水果糖。" },
      { id: "sling", name: "弹弓", p: [26.8, 0.74, 7.45], make: () => { const g = new nt(); const wd2 = P(0x8a6a40); const a = new B(new ce(0.012, 0.012, 0.12, 5), wd2); a.position.y = 0.06; const l = new B(new ce(0.01, 0.01, 0.1, 5), wd2); l.position.set(-0.03, 0.15, 0); l.rotation.z = 0.5; const r = l.clone(); r.position.x = 0.03; r.rotation.z = -0.5; g.add(a, l, r); g.rotation.z = Math.PI / 2; g.position.y = 0.01; return g; },
        text: "水缸盖上放着一把弹弓，是哥哥自己找树杈削的，皮筋是旧自行车内胎剪的。" },
      { id: "homework", name: "作业本", p: [13.3, 0.62, 12.1], make: () => { const g = new nt(); const b = new B(new xe(0.2, 0.01, 0.15), P(0xf2f0e6)); const c = new B(new xe(0.201, 0.002, 0.151), P(0x4a7ab8)); c.position.y = 0.006; g.add(b, c); g.rotation.y = -0.3; return g; },
        text: "小饭桌上摊着作业本，写到一半，人跑出去玩了。" },
    ];
    const sparkTex = Dt((c, s) => { c.clearRect(0, 0, s, s); const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, "rgba(255,255,220,1)"); g.addColorStop(0.2, "rgba(255,240,160,0.6)"); g.addColorStop(1, "rgba(255,240,160,0)"); c.fillStyle = g; c.fillRect(0, 0, s, s); }, 64);
    ITEMS.forEach((it) => {
      const m = it.make(); m.position.set(...it.p); m.visible = false; m.traverse((c) => (c.castShadow = true)); Ae.add(m);
      const sp = new $i(new Di({ map: sparkTex, transparent: true, depthWrite: false, blending: 2, opacity: 0 })); sp.scale.set(0.25, 0.25, 1); sp.position.set(it.p[0], it.p[1] + 0.06, it.p[2]); sp.visible = false; Ae.add(sp);
      HUNT.items.push({ ...it, m, sp, hint: 0, lift: 0 });
    });
    const huntBtn = document.createElement("button");
    huntBtn.className = "btn"; huntBtn.id = "bHunt"; huntBtn.textContent = "🔍 找东西";
    gameWrap.after(huntBtn);
    const chip = document.createElement("div");
    chip.style.cssText = "position:fixed;left:50%;top:104px;transform:translateX(-50%);z-index:8;display:none;gap:6px;align-items:center;background:#fffdf8;border:1px solid rgba(60,45,30,.2);border-radius:18px;padding:5px 8px 5px 14px;font-size:14px;box-shadow:0 2px 10px rgba(0,0,0,.12)";
    chip.innerHTML = `<span id="huntTxt"></span><button class="btn sm" id="huntHint">提示</button><button class="btn sm" id="huntX">×</button>`;
    document.body.appendChild(chip);
    const huntTxt = () => ($("huntTxt").textContent = `🔍 院子里藏了 ${ITEMS.length} 样东西，找到 ${HUNT.found.size} 样`);
    function huntSet(on) {
      HUNT.on = on; huntBtn.classList.toggle("on", on); chip.style.display = on ? "flex" : "none";
      HUNT.items.forEach((it) => { it.m.visible = on && !HUNT.found.has(it.id); it.sp.visible = false; });
      if (on) { huntTxt(); toast("小东西藏在院子里，走近了会闪一下。找到了就点它", 4000); if (!qt) toast("点「走进村子」到处走走找，或者在鸟瞰里放大了找。东西不大，走近了会闪一下", 4500); }
    }
    huntBtn.onclick = () => huntSet(!HUNT.on);
    $("huntX").onclick = () => huntSet(false);
    $("huntHint").onclick = () => {
      const left = HUNT.items.filter((it) => !HUNT.found.has(it.id));
      if (!left.length) return;
      const near = left.sort((a, b) => Le.position.distanceTo(a.m.position) - Le.position.distanceTo(b.m.position))[0];
      near.hint = 4;
      const where = { egg: "石槽附近", marble: "大门里边的墙根", book: "前廊的竹椅上", coin: "晒席旁边", sling: "水缸那边", homework: "小饭桌上" }[near.id];
      toast("提示：去" + where + "看看", 3000);
    };
    function found(it) {
      if (HUNT.found.has(it.id)) return;
      HUNT.found.add(it.id); it.lift = 0.001;
      vt(`找到了：${it.name}。${it.text}`);
      setTimeout(() => vt(""), 6500);
      if (sndOK()) [0, 0.12, 0.24].forEach((d, i) => Dn(out(it.m.position), Re.ac.currentTime + d, 0.25, "sine", [880, 1108, 1320][i], [880, 1108, 1320][i], 0.18, { att: 0.01 }));
      huntTxt();
      if (HUNT.found.size === ITEMS.length) setTimeout(() => { toast("全找到了！小时候的宝贝都在这儿了", 4000); ["boy", "girl"].forEach((id) => q[id] && Ot(id, "真厉害！", 2, 1.5)); }, 1500);
    }
    PL.addTarget(() => (HUNT.on ? HUNT.items.filter((it) => !HUNT.found.has(it.id)).map((it) => ({ o: it.m, kind: "hunt", id: it.id, small: true, handle: () => found(it) })) : []));
    ticks.push((dt) => {
      if (!HUNT.on) return;
      for (const it of HUNT.items) {
        if (it.lift) {
          it.lift += dt; it.m.position.y = it.p[1] + Math.min(0.6, it.lift * 0.6); it.m.rotation.y += dt * 4;
          if (it.lift > 2) { it.m.visible = false; it.sp.visible = false; it.lift = 0; }
          continue;
        }
        if (HUNT.found.has(it.id)) continue;
        const d = Le.position.distanceTo(it.m.position);
        it.hint = Math.max(0, it.hint - dt);
        const tw = Math.max(0, Math.sin(now() * 3 + it.p[0])) ** 6;
        const a = (d < 4 ? 0.9 * tw : 0) + (it.hint > 0 ? 0.7 + 0.3 * Math.sin(now() * 10) : 0);
        it.sp.visible = a > 0.02; it.sp.material.opacity = Math.min(1, a);
        const k = 0.2 + (it.hint > 0 ? 0.35 : 0); it.sp.scale.set(k, k, 1);
      }
    });

    /* ---------- 换季时收拾 ---------- */
    const __hi1 = hi;
    hi = function (n) { __hi1(n); try { restoreFruit(); FIRE.potatoes = false; } catch (e) {} };

    /* ---------- 每帧 ---------- */
    let last = now();
    const prev = __extraTick;
    __extraTick = (dtF) => {
      prev && prev(dtF);
      const t = now(), dt = Math.min(0.1, t - last); last = t;
      if (window.__pl) return;
      for (const f of ticks) { try { f(dt); } catch (e) { if (!window.__play2Err) { window.__play2Err = String((e && e.stack) || e); console.error(e); } } }
    };
    window.__play2 = { FIRE, stoke, FR, shakeTree, SNOW, buildSnowman, throwBall, DOG, petDog, playGame, GAME, HUNT, huntSet, found };
  }
