  /* ===================== 互动：压水井、喂鸡鸭、跟家里人搭话、小时候的视角 =====================
   * 点一下（手指或鼠标，不拖动）：
   *   压水井 → 压一下，压两三下出水
   *   鸡、鸭 → 撒一把米，附近的鸡鸭跑过来抢着啄
   *   家里人 → 停下来，转过头跟你说一句（按季节、天气、钟点不同）
   * 「👦 小时候」按钮：用小孩的身高走进院子
   * 用到的主程序变量：q 物体表  Lt 活动的人和动物  SM(区域)  Ot(说话气泡)  Ln(转身)  Rh 压水井把手  Jo 出水的水柱
   *   Gg 出水口位置  Xo 动物声  Dn/Zr 合成音  Mn 声像器  Re 声音  Un 声音开关  ws 走进院子  qt 走路中  Kt 编辑中
   */
  {
    const X = window.__x || {};
    const $ = (s) => document.getElementById(s);
    const now = () => performance.now() / 1000;
    const pick = (a) => a[(Math.random() * a.length) | 0];
    const agentOf = (id) => Lt.find((a) => a.id === id);
    const sndOK = () => Un && Re && Re.ac;
    const out = (p) => Mn(p, Re.master);

    // 页面左下角的提示加一句
    try { const h = $("help"); h && (h.textContent += " · 点人、鸡鸭、压水井试试"); } catch (e) {}

    /* ---------- 点击识别（不影响原来的拖动、双击走路、点建筑看说明） ---------- */
    const ray = new zo(), ndc = new oe();
    const EXTRA = [], MISS = [], PERSON = [];
    let down = null;
    wn.domElement.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, t: now() }; });
    function hitTest(cx, cy) {
      ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, Le);
      const cand = [];
      const add = (o, kind, id) => o && o.visible !== false && cand.push({ o, kind, id });
      add(q.pool, "pump", "pool");
      for (const a of Lt) {
        const o = q[a.id];
        if (!o || !o.visible) continue;
        if (a.kind === "chicken" || a.kind === "duck") add(o, "bird", a.id);
      }
      for (const p of (X.people || [])) add(p.o, "person", p.id);
      for (const f of EXTRA) for (const c of f() || []) c.o && c.o.visible !== false && cand.push(c);
      let best = null;
      for (const c of cand) {
        const h = ray.intersectObject(c.o, true).find((h) => { for (let n = h.object; n; n = n.parent) if (n.visible === false) return false; return true; });
        if (h && (!best || h.distance < best.d)) best = { ...c, d: h.distance, point: h.point };
      }
      // 小动物个子小，手指点不准：没点中的话，找离点击射线最近的鸡鸭（0.45 米以内）
      if (!best) {
        let bd = 0.45;
        for (const c of cand) {
          if (c.kind !== "bird" && !c.small) continue;
          const p = c.o.getWorldPosition(new w()).setY(0.2);
          const d = ray.ray.distanceToPoint(p);
          if (d < bd) { bd = d; best = { ...c, d: p.distanceTo(Le.position), point: p }; }
        }
      }
      if (!best) return null;
      // 被墙或房子挡住的不算
      const wall = ray.intersectObjects(Oi, false).find((h) => Vd(h.object));
      if (wall && wall.distance < best.d - 0.4) return null;
      return best;
    }
    addEventListener("pointerup", (e) => {
      const d = down; down = null;
      if (!d || e.target !== wn.domElement || Kt) return;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || now() - d.t > 0.6) return;
      const h = hitTest(e.clientX, e.clientY);
      if (!h) { for (const f of MISS) try { f(e, ray); } catch (er) { console.warn(er); } return; }
      e.stopImmediatePropagation();
      if (h.handle) h.handle(h);
      else if (h.kind === "pump") pumpStroke();
      else if (h.kind === "bird") scatterFeed(h.id, h.point);
      else if (h.kind === "person") { if (!PERSON.some((f) => f(h))) chat(h.id); }
    }, { capture: true });

    // 漂在空中的小提示（不跟着人）
    function floatText(pos, text, sec = 1.8) {
      const el = document.createElement("div");
      el.className = "bubble"; el.textContent = text;
      const o = new Os(el); o.position.copy(pos); Ae.add(o);
      setTimeout(() => { Ae.remove(o); el.remove(); }, sec * 1000);
    }

    /* ---------- 1. 压水井 ---------- */
    const PUMP = { strokes: 0, last: -9, anim: 0, flowUntil: 0, hintAt: 0 };
    function pumpStroke() {
      const t = now();
      if (t - PUMP.last > 4) PUMP.strokes = 0; // 停太久，水又回去了
      PUMP.strokes++; PUMP.last = t; PUMP.anim = 0.55;
      if (sndOK()) {
        const at = Re.ac.currentTime + 0.02;
        Dn(out(Gg), at, 0.22, "sawtooth", 620, 380, 0.05, { bp: 900, q: 4 }); // 吱——
        Dn(out(Gg), at + 0.25, 0.12, "sine", 140, 90, 0.2, { att: 0.005 }); // 咚
      }
      if (PUMP.strokes < 3) {
        if (t - PUMP.hintAt > 1) { floatText(Gg.clone().add(new w(0, 0.9, 0)), PUMP.strokes === 1 ? "再压两下…" : "快出水了…", 1.2); PUMP.hintAt = t; }
      } else {
        if (PUMP.flowUntil < t) floatText(Gg.clone().add(new w(0, 0.9, 0)), "出水了！", 1.4);
        PUMP.flowUntil = t + 1.6;
        if (sndOK()) {
          const at = Re.ac.currentTime + 0.25;
          Zr(out(Gg.clone().setY(0.6)), at, 1.3, 0.35, 1100, 0.6); // 哗——
          Zr(out(Gg.clone().setY(0.6)), at, 1.1, 0.18, 3200, 1.2);
        }
      }
    }
    // 溅起的水花
    const splash = (() => {
      const N = 24, pos = new Float32Array(N * 3), v = [];
      for (let i = 0; i < N; i++) v.push({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
      const g = new gt(); g.setAttribute("position", new Ct(pos, 3));
      const m = new _r(g, new yr({ color: 0xdfeef5, size: 0.035, transparent: true, opacity: 0.85, depthWrite: false }));
      m.frustumCulled = false; m.visible = false; Ae.add(m);
      return { m, g, pos, v };
    })();
    function tickPump(dt) {
      if (PUMP.anim > 0) {
        PUMP.anim = Math.max(0, PUMP.anim - dt);
        const k = Math.sin((1 - PUMP.anim / 0.55) * Math.PI);
        Rh && (Rh.rotation.z = 1.2 - 0.42 * k);
      }
      const flowing = now() < PUMP.flowUntil;
      Jo.visible = flowing || (Jo.visible && boyPumping());
      splash.m.visible = flowing;
      if (flowing) {
        const base = Gg.clone().add(new w(0.04, -0.95, 0));
        splash.v.forEach((p, i) => {
          if (p.life <= 0) { p.x = base.x; p.y = base.y; p.z = base.z; p.vx = (Math.random() - 0.5) * 0.8; p.vz = (Math.random() - 0.5) * 0.8; p.vy = 0.6 + Math.random() * 0.8; p.life = 0.3 + Math.random() * 0.3; }
          p.life -= dt; p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          splash.pos.set([p.x, Math.max(base.y, p.y), p.z], i * 3);
        });
        splash.g.attributes.position.needsUpdate = true;
      }
    }
    const boyPumping = () => !!(dt.boy && dt.boy.pose === "pump"); // dt = 主程序里人物姿势表

    /* ---------- 2. 喂鸡鸭 ---------- */
    const FEED = { until: 0, at: null, agents: [] };
    const grain = (() => {
      const N = 110, pos = new Float32Array(N * 3);
      const g = new gt(); g.setAttribute("position", new Ct(pos, 3));
      const m = new _r(g, new yr({ color: 0xf2d06a, size: 0.05 }));
      m.frustumCulled = false; m.visible = false; Ae.add(m);
      return { m, g, pos, N };
    })();
    function scatterFeed(id, hitPoint) {
      const bird = q[id];
      // 撒的位置：走路时撒在自己脚前，鸟瞰时撒在点的那只鸡旁边
      let c;
      if (qt) { const f = new w(-Math.sin(vi), 0, -Math.cos(vi)); c = Le.position.clone().add(f.multiplyScalar(1.3)).setY(0); }
      else c = bird.getWorldPosition(new w()).setY(0).add(new w(0.6, 0, 0.3));
      // 撒在鸡鸭能去的地方（同一个圈里）；不在的话就撒在点的那只脚下
      const a0 = agentOf(id), r0 = SM(a0);
      if (!(c.x > r0.x0 && c.x < r0.x1 && c.z > r0.z0 && c.z < r0.z1)) c = bird.getWorldPosition(new w()).setY(0);
      FEED.at = c; FEED.until = now() + 10;
      for (let i = 0; i < grain.N; i++) {
        const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 0.7;
        grain.pos.set([c.x + Math.cos(a) * r, 0.035, c.z + Math.sin(a) * r], i * 3);
      }
      grain.g.attributes.position.needsUpdate = true;
      grain.m.visible = true;
      FEED.agents = Lt.filter((a) => {
        if (a.kind !== "chicken" && a.kind !== "duck") return false;
        const o = q[a.id]; if (!o || !o.visible) return false;
        const r = SM(a);
        return c.x > r.x0 - 1.5 && c.x < r.x1 + 1.5 && c.z > r.z0 - 1.5 && c.z < r.z1 + 1.5 && o.position.distanceTo(c) < 16;
      });
      if (!FEED.agents.length) FEED.agents = [a0];
      FEED.agents.forEach((a) => { a.feed = true; a.target = jitter(c); a.wait = Math.random() * 0.4; });
      if (sndOK()) {
        const t = Re.ac.currentTime;
        Zr(out(c.clone().setY(0.5)), t + 0.02, 0.35, 0.25, 4200, 0.7); // 沙——（撒米）
        FEED.agents.slice(0, 4).forEach((a, i) => {
          const p = q[a.id].getWorldPosition(new w());
          (a.kind === "duck" ? Xo.quack : Xo.cluck)(out(p), t + 0.3 + i * 0.35 + Math.random() * 0.2);
        });
      }
      floatText(c.clone().setY(0.9), "咯咯咯——来吃食咯！", 1.8);
    }
    const jitter = (c) => [c.x + (Math.random() - 0.5) * 0.9, c.z + (Math.random() - 0.5) * 0.9];
    function tickFeed() {
      if (!FEED.at) return;
      const t = now();
      if (t > FEED.until) {
        FEED.agents.forEach((a) => (a.feed = false));
        FEED.agents = []; FEED.at = null; grain.m.visible = false;
        return;
      }
      // 抢食：到了就低头啄几下，然后在米堆里挪个位置接着啄
      for (const a of FEED.agents) {
        const o = q[a.id];
        const d = Math.hypot(o.position.x - FEED.at.x, o.position.z - FEED.at.z);
        if (!a.target || Math.hypot(a.target[0] - FEED.at.x, a.target[1] - FEED.at.z) > 0.8) {
          if (d < 0.7) { a.target = null; a.wait = Math.max(a.wait, 0.6 + Math.random()); }
          else a.target = jitter(FEED.at);
        }
        if (a.wait > 2) a.wait = 0.8 + Math.random();
      }
      // 米越吃越少
      const left = (FEED.until - t) / 10;
      grain.g.setDrawRange(0, Math.ceil(grain.N * Math.min(1, left * 1.2)));
      if (sndOK() && Math.random() < 0.012) {
        const a = pick(FEED.agents), p = q[a.id].getWorldPosition(new w());
        (a.kind === "duck" ? Xo.quack : Xo.cluck)(out(p), Re.ac.currentTime + 0.05);
      }
    }

    /* ---------- 6. 跟家里人搭话 ---------- */
    const LINES = {
      woman: {
        morning: ["早饭快好了，先去洗把脸", "起来了？锅里有热稀饭", "去鸡窝看看下蛋没有"],
        noon: ["吃饭了！去喊你爸回来", "饭在锅里热着，快去吃"],
        afternoon: ["去把鸡赶回笼子里", "帮我把衣服收一下", "莫跑远了，天黑前回来"],
        evening: ["洗脚睡觉，明天还要上学", "灯别开那么久，费电"],
        winter: ["外面冷，快进屋烤烤火", "手冻红了吧？来，揣兜里捂一捂"],
        summer: ["中午太阳毒，别在外头晒", "井水冰的西瓜，吃一块"],
        autumn: ["柿子还没软，再放两天", "今年苞谷收得好"],
        spring: ["油菜花开了，蜜蜂多，莫去捅", "菜园里刚撒的种，别踩"],
        rain: ["下雨了，快把衣服收进来！", "鞋都湿了，换一双去"],
        any: ["饿不饿？锅里还有红薯", "过来，让我看看又长高了没"],
      },
      man: {
        any: ["今年收成还行", "别往猪圈那边跑，脏", "把那把锄头给我拿过来"],
        autumn: ["过两天要收苞谷了，都来帮忙", "等晒干了拉去打"],
        winter: ["过年给你们买鞭炮", "等雪化了再去地里看看"],
        spring: ["拖拉机要摇起来，得使劲", "该给麦子追肥了"],
        summer: ["这天热得，晚上在院子里睡凉床", "下午去河里摸鱼？"],
        rain: ["这雨下得好，地里正缺水"],
        evening: ["把大门闩上，睡了"],
      },
      boy: {
        any: ["走，去打弹珠！", "作业写完了没？", "我刚滚铁环滚了一大圈"],
        winter: ["压水压得手都冻红了", "雪厚了咱们堆雪人"],
        summer: ["晚上去捉知了猴", "我知道哪有蚂蚱"],
        autumn: ["我上树摘柿子你接着", "红薯烤好了分你一半"],
        spring: ["放风筝去？", "后头沟里有蝌蚪"],
      },
      girl: {
        any: ["跳房子来不来？", "我在数蚂蚁", "等会儿一起踢毽子"],
        summer: ["我抓到一只蚂蚱！", "井水好凉啊"],
        autumn: ["柿子熟了没？", "我捡了好多树叶"],
        winter: ["我的手套呢？", "过年要穿新衣服了"],
        spring: ["我摘了一朵油菜花"],
      },
      _uncle: {
        any: ["吃了没？", "进来坐，喝口水", "你爸在家没？", "来玩啊"],
        winter: ["屋里烤着火呢，进来暖和暖和"],
        autumn: ["我家柿子也熟了，去摘几个"],
        rain: ["下雨了还跑，快回去"],
      },
    };
    function lineFor(id) {
      const L = LINES[id] || (/^u/.test(id) ? LINES._uncle : LINES._uncle);
      const h = qh, s = xt === "snow" ? "winter" : xt;
      const pools = [];
      if (Bt > 0) pools.push(L.rain);
      if (h < 9.5) pools.push(L.morning); else if (h < 13.5) pools.push(L.noon); else if (h < 18) pools.push(L.afternoon); else pools.push(L.evening);
      pools.push(L[s], L[s], L.any, L.any);
      const ok = pools.filter((p) => p && p.length);
      return pick(pick(ok));
    }
    const CHAT = {};
    function chat(id) {
      const a = agentOf(id), o = q[id];
      if (!o) return;
      if (CHAT[id] && now() < CHAT[id].until) return; // 正在说
      // 正在演回忆故事的人不打断
      if (a && a.scripted && !(CHAT[id] && CHAT[id].mine)) { Ot(id, pick(["忙着呢，等会儿", "嗯？"]), 1.6, 1.8 * (o.userData.s || 1)); return; }
      const text = lineFor(id);
      const dur = Math.min(4.2, 1.6 + text.length * 0.16);
      const prevRot = o.rotation.y;
      if (a) { a.scripted = true; (o.userData.legs || []).forEach((l) => (l.rotation.z = 0)); o.position.y = 0; }
      CHAT[id] = { until: now() + dur + 0.4, mine: true, prevRot, turn: 0 };
      Ot(id, text, dur, 1.95 * (o.userData.s || 1));
      // 小声的"说话"声（像隔着点距离听人说话）
      if (sndOK()) {
        const p = o.getWorldPosition(new w()).setY(1.5), t0 = Re.ac.currentTime + 0.05;
        const kid = (o.userData.s || 1) < 0.8, base = kid ? 300 : /woman|cook/.test(id) ? 230 : 130;
        const n = Math.min(12, Math.ceil(text.length * 0.7));
        for (let i = 0; i < n; i++) Dn(out(p), t0 + i * 0.15, 0.12, "triangle", base * (0.9 + Math.random() * 0.3), base * (0.8 + Math.random() * 0.2), 0.06, { bp: base * 3, q: 1.5, att: 0.02 });
      }
    }
    const tv = new w();
    function tickChat(dt) {
      const t = now();
      for (const id in CHAT) {
        const c = CHAT[id], o = q[id], a = agentOf(id);
        if (!o) { delete CHAT[id]; continue; }
        if (t < c.until) {
          // 慢慢转过来对着你
          o.getWorldPosition(tv);
          const want = Math.atan2(-(Le.position.z - tv.z), Le.position.x - tv.x) - (o.parent && o.parent !== Ae ? o.parent.rotation.y : 0);
          o.rotation.y = Sc(o.rotation.y, want, Math.min(1, dt * 5));
          _n(id);
        } else {
          if (a && c.mine) a.scripted = false;
          delete CHAT[id];
        }
      }
    }

    /* ---------- 8. 小时候的视角 ---------- */
    const kidBtn = document.createElement("button");
    kidBtn.className = "btn"; kidBtn.id = "bKid"; kidBtn.textContent = "👦 小时候";
    $("bWalk").after(kidBtn);
    let KID = false;
    kidBtn.onclick = () => {
      KID = !KID;
      kidBtn.classList.toggle("on", KID);
      window.__kid = KID;
      if (KID && !qt) ws(true);
      if (qt) { Le.fov = KID ? 74 : 65; Le.updateProjectionMatrix(); }
      if (KID) { const t = $("toast"); t.textContent = "现在是小孩的个子，看看灶台、水缸、大门有多高"; t.style.display = "block"; clearTimeout(t.__h); t.__h = setTimeout(() => (t.style.display = "none"), 3500); }
    };
    function tickKid() {
      if (!qt) return;
      if (KID) {
        Le.position.y = 1.02;
        if (Le.fov !== 74) { Le.fov = 74; Le.updateProjectionMatrix(); }
      }
    }

    /* ---------- 每帧 ---------- */
    let last = now();
    const prev = __extraTick;
    __extraTick = (dtFrame) => {
      prev && prev(dtFrame);
      const t = now(), dt = Math.min(0.1, t - last); last = t;
      if (window.__pl) return;
      try { tickPump(dt); tickFeed(); tickChat(dt); tickKid(); }
      catch (e) { if (!window.__playErr) { window.__playErr = String((e && e.stack) || e); console.error(e); } }
    };
    window.__play = { addTarget: (f) => EXTRA.push(f), onMiss: (f) => MISS.push(f), onPerson: (f) => PERSON.push(f), floatText, agentOf, pumpStroke, scatterFeed, chat, LINES, FEED, PUMP, hitTest, birds: () => Lt.filter((a) => a.kind === "chicken" || a.kind === "duck").map((a) => a.id) };
  }
