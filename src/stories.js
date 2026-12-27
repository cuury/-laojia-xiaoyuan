  /* ===================== 讲故事（录音）+ 听故事 =====================
   * 家里人在手机上选个地方、按红按钮说话，录好后用微信发给 Ray。
   * Ray 收集后把录音放进 stories/ 文件夹、在 stories/stories.json 里登记，
   * 模型里对应的地方就会出现 🎧，点了就播放（同时显示字幕/标题）。
   */
  {
    const $ = (s) => document.getElementById(s);
    const PLACES = [
      ["all", "整个院子"], ["main", "主屋"], ["kitchen", "厨房"], ["yard", "院坝"], ["pool", "压水井"],
      ["garden", "菜园"], ["persimmon", "柿子树"], ["cowshed", "牛棚"], ["pigpen", "猪圈"], ["gate", "大门"],
      ["cellar", "地窖"], ["road", "门口马路"], ["uncle", "大伯家"], ["mill", "打麦场"], ["other", "别的"],
    ];
    // 能看着画面讲的故事：就是「回忆」里的那几段，一页一页翻
    const KID = "小丸子";
    const SCENES = [
      { id: "snake", ic: "🐍", n: "柿子蛇", kn: "柿子蛇", place: "yard", pages: 5, run: () => window.__snake.play() },
      { id: "potato", ic: "🍠", n: "冬天洗红薯、烤红薯", kn: "洗红薯、烤红薯", place: "pool", pages: 9, run: () => WM() },
      { id: "grain", ic: "🚜", n: "爸爸开拖拉机拉粮食", kn: "爷爷开拖拉机", place: "yard", pages: 4, run: () => $M() },
      { id: "newyear", ic: "🧨", n: "过年", kn: "过年", place: "main", pages: 9, run: () => Vb() },
      { id: "candy", ic: "🍬", n: "买糖", kn: "爸爸买糖", place: "road", pages: 7, run: () => window.__candy.play() },
      { id: "dung", ic: "💥", n: "鞭炮炸牛粪", kn: "鞭炮炸牛粪", place: "road", pages: 6, run: () => window.__dung.play() },
      { id: "mill", ic: "🌾", n: "打麦场", kn: "打麦场", place: "mill", pages: 8, run: () => window.__eraX.play() },
    ];
    const sceneOf = (id) => SCENES.find((x) => x.id === id);
    // 孩子讲的时候换成她的叫法：画面里的哥哥就是小时候的爸爸
    const kidSay = (t) => t.replace(/哥哥妹妹|爸爸妈妈|大伯家|哥哥|妹妹|爸爸|妈妈/g, (m) => ({ 哥哥妹妹: "爸爸和姑姑", 爸爸妈妈: "爷爷奶奶", 大伯家: "爸爸的大伯家", 哥哥: "爸爸", 妹妹: "姑姑", 爸爸: "爷爷", 妈妈: "奶奶" })[m]);
    PG.say = kidSay;
    const esc = (t) => String(t || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
    const recName = (r) => { const x = sceneOf(r.scene); return r.title || (x ? (r.kid ? x.kn : x.n) : r.kid && (!r.place || r.place === "all") ? "新故事" : placeName(r.place)); };
    const SITE = "https://cuury.github.io/-laojia-xiaoyuan/";
    const placeName = (id) => (PLACES.find((p) => p[0] === id) || [id, (Zs[id] && Zs[id].name) || id])[1];
    const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} };

    // ---------- 小数据库：录过的都存在手机里，发送失败可以再发 ----------
    const DB = (() => {
      let dbp = null;
      const open = () => dbp || (dbp = new Promise((ok, no) => {
        if (!window.indexedDB) return no("no idb");
        const r = indexedDB.open("laojia-stories", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("rec", { keyPath: "id" });
        r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
      }));
      const tx = async (mode, fn) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction("rec", mode); const s = t.objectStore("rec"); const r = fn(s); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }); };
      return {
        put: (o) => tx("readwrite", (s) => s.put(o)).catch(() => {}),
        del: (id) => tx("readwrite", (s) => s.delete(id)).catch(() => {}),
        all: () => tx("readonly", (s) => s.getAll()).catch(() => []),
      };
    })();

    // ---------- 界面 ----------
    const css = document.createElement("style");
    css.textContent = `
      #bTell{background:#b8352b;color:#fff;border-color:#b8352b;font-weight:600}
      #tell{position:fixed;inset:0;z-index:40;display:none;background:rgba(30,24,18,.45)}
      #tell .box{position:absolute;right:12px;top:12px;bottom:12px;width:380px;max-width:calc(100% - 24px);background:#fffdf8;border-radius:16px;
        box-shadow:0 8px 30px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden}
      #tell .top{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid rgba(60,45,30,.12)}
      #tell .top .tab{flex:1;border:0;background:#f1ebe0;border-radius:10px;padding:9px 0;font:inherit;font-size:15px;color:#4a4239}
      #tell .top .tab.on{background:#3d342b;color:#fff}
      #tell .top .close{border:0;background:#f1ebe0;border-radius:10px;width:40px;height:38px;font-size:20px;color:#4a4239}
      #tell .body{flex:1;overflow:auto;padding:12px 14px 16px}
      #tell h3{margin:12px 0 6px;font-size:14px;color:#6a5f53;font-weight:600}
      #tell .chips{display:flex;flex-wrap:wrap;gap:6px}
      #tell .chip{border:1px solid rgba(60,45,30,.22);background:#fff;border-radius:16px;padding:7px 12px;font:inherit;font-size:14px;color:#2b2722}
      #tell .chip.on{background:#3d342b;color:#fff;border-color:#3d342b}
      #tell .chip.kid{font-size:15px;padding:8px 15px;font-weight:600}
      #tell .cards{display:grid;grid-template-columns:1fr 1fr;gap:8px}
      #tell .card{border:1.5px solid rgba(60,45,30,.18);background:#fff;border-radius:14px;padding:10px 8px;font:inherit;font-size:15px;color:#2b2722;display:flex;align-items:center;gap:8px;text-align:left;line-height:1.3}
      #tell .card i{font-style:normal;font-size:26px}
      #tell .card.on{background:#fbe9d7;border-color:#c8382c;box-shadow:0 0 0 1px #c8382c inset}
      #tellbar{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:41;display:none;align-items:center;gap:10px;background:#fffdf8;border-radius:30px;padding:8px 10px 8px 16px;box-shadow:0 6px 24px rgba(0,0,0,.3);color:#2b2722;white-space:nowrap;max-width:calc(100% - 20px);box-sizing:border-box}
      #tellbar .dot{width:12px;height:12px;border-radius:50%;background:#c8382c;flex:none}
      #tellbar .tm{font-size:17px;font-variant-numeric:tabular-nums;min-width:38px}
      #tellbar .ti{font-size:15px;overflow:hidden;text-overflow:ellipsis}
      #tellbar button{border:0;border-radius:24px;padding:13px 20px;font:inherit;font-size:17px;font-weight:600;background:#f1ebe0;color:#2b2722}
      #tellbar .nx{background:#2f7a3c;color:#fff}
      #tellbar .nx.rdy{animation:tellp 1s ease-in-out infinite}
      #tellbar .ok.go{background:#c8382c;color:#fff}
      @keyframes tellp{50%{box-shadow:0 0 0 9px rgba(47,122,60,.28)}}
      body.telling #bar,body.telling #help,body.telling #pad,body.telling #panel,body.telling #toast{display:none!important}
      body.telling #caption{bottom:calc(88px + env(safe-area-inset-bottom));font-size:19px;line-height:1.5;padding:10px 18px;width:max-content;text-wrap:balance;box-sizing:border-box}
      #tell input,#tell textarea{color:#2b2722;width:100%;box-sizing:border-box;border:1px solid rgba(60,45,30,.22);border-radius:10px;padding:9px 10px;font:inherit;font-size:15px;background:#fbf8f1}
      #tell .rec{display:flex;flex-direction:column;align-items:center;gap:8px;margin:14px 0 6px}
      #tell .big{width:118px;height:118px;border-radius:50%;border:0;background:#c8382c;color:#fff;font-size:17px;font-weight:600;
        box-shadow:0 0 0 0 rgba(200,56,44,.35);transition:box-shadow .08s}
      #tell .big.stop{background:#3d342b}
      #tell .clock{font-size:22px;font-variant-numeric:tabular-nums;color:#3d342b}
      #tell .say{font-size:13px;color:#7a6f63;text-align:center;line-height:1.6}
      #tell .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
      #tell .act{flex:1;border:0;border-radius:12px;padding:12px 8px;font:inherit;font-size:15px;background:#f1ebe0;color:#2b2722}
      #tell .act.go{background:#2f7a3c;color:#fff;font-weight:600}
      #tell audio{width:100%;margin-top:8px}
      #tell .item{border:1px solid rgba(60,45,30,.14);border-radius:12px;padding:9px 10px;margin:8px 0;font-size:13px;color:#4a4239}
      #tell .item b{color:#2b2722;font-size:14px}
      #tell .item .row .act{padding:8px 6px;font-size:13px}
      #tell .note{font-size:12px;color:#8b8073;line-height:1.6}
      .storypin{font-size:18px;background:#fffdf8;border:2px solid #b8352b;border-radius:50%;width:30px;height:30px;display:flex;align-items:center;justify-content:center;
        box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:pointer;pointer-events:auto;user-select:none}
      .storypin.playing{background:#b8352b}
      @media (max-width:700px){ #tell .box{left:0;right:0;top:auto;bottom:0;width:auto;max-width:none;height:92%;border-radius:18px 18px 0 0} }
    `;
    document.head.appendChild(css);

    const btn = document.createElement("button");
    btn.className = "btn"; btn.id = "bTell"; btn.textContent = "🎙 讲故事";
    $("bar").insertBefore(btn, $("bar").firstChild);

    const wrap = document.createElement("div");
    wrap.id = "tell";
    wrap.innerHTML = `<div class="box">
      <div class="top"><button class="tab on" data-t="rec">🎙 讲故事</button><button class="tab" data-t="listen">🎧 听故事</button><button class="close" title="关上">×</button></div>
      <div class="body" id="tellBody"></div></div>`;
    document.body.appendChild(wrap);
    const body = wrap.querySelector("#tellBody");
    const tb = document.createElement("div");
    tb.id = "tellbar"; document.body.appendChild(tb);
    tb.addEventListener("pointerdown", (e) => e.stopPropagation());
    let tab = "rec";
    wrap.addEventListener("pointerdown", (e) => e.stopPropagation());
    wrap.addEventListener("click", (e) => { if (e.target === wrap) close(); });
    wrap.querySelector(".close").onclick = () => close();
    wrap.querySelectorAll(".tab").forEach((b) => (b.onclick = () => { tab = b.dataset.t; wrap.querySelectorAll(".tab").forEach((x) => x.classList.toggle("on", x === b)); render(); }));
    btn.onclick = () => { stopVoice(); wrap.style.display = "block"; render(); };
    function close() { if (R.state === "rec") stopRec(); wrap.style.display = "none"; }
    const openTell = (t) => { tab = t; wrap.querySelectorAll(".tab").forEach((x) => x.classList.toggle("on", x.dataset.t === t)); wrap.style.display = "block"; return render(); };

    // ---------- 看着画面讲 / 看着画面听 ----------
    let sceneDone = Promise.resolve();
    const sceneBusy = () => Lr || Ur || Hr || Qo || Mai || (window.__play2 && __play2.GAME && __play2.GAME.busy) || (window.__x && __x.show);
    function runScene(sc, o) {
      try { qt && ws(false); Kt && $("bEdit").click(); window.__laoye && __laoye.home(); } catch (e) {} // 人在姥爷家的时候，先回到咱家再放
      Object.assign(PG, { i: 0, q: 0, res: null, cues: [], au: null, kid: false, fast: false, caps: null, cap: "" }, o);
      document.body.classList.add("telling");
      return (sceneDone = Promise.resolve(sc.run()).catch((e) => console.warn("scene", e && e.stack)).then(() => { PG.mode = null; PG.kid = false; PG.fast = false; PG.au = null; PG.caps = null; }));
    }
    // 上一段画面还没收完尾，就等它一下（会快进，一两秒）
    async function sceneFree() {
      if (PG.mode) { PG.mode = "skip"; await sceneDone; }
      if (sceneBusy() && !(window.__x && __x.show)) { PG.mode = "skip"; for (let i = 0; i < 120 && sceneBusy(); i++) await new Promise((r) => setTimeout(r, 100)); PG.mode = null; PG.fast = false; } // 正放着回忆：快进收掉，别在后面演
      if (sceneBusy()) { toastMsg("正在放别的，等放完再来"); return false; } return true; }
    function tellBar(sc) {
      tb.innerHTML = `<span class="dot"></span><span class="tm">0:00</span><button class="nx"></button><button class="ok">讲完了</button>`;
      const nx = tb.querySelector(".nx"), ok = tb.querySelector(".ok");
      const paint = () => { const last = PG.q >= sc.pages - 1; nx.style.display = last ? "none" : ""; nx.textContent = "翻页 " + (PG.q + 1) + "/" + sc.pages; ok.classList.toggle("go", last); };
      nx.onclick = () => { if (PG.mode !== "tell" || PG.q >= sc.pages - 1) return; PG.q++; R.cues.push(+((performance.now() - R.t0) / 1000).toFixed(1)); paint(); };
      ok.onclick = () => stopRec();
      paint(); tb.style.display = "flex";
    }
    const barOff = () => { tb.style.display = "none"; document.body.classList.remove("telling"); };

    // ---------- 录音 ----------
    const R = { state: "idle", place: LS("tell.place") || "all", who: LS("tell.who") || "", note: "", kid: LS("tell.kid") === "1", scene: "", pic: false, title: "", cues: [], blob: null, url: null, t0: 0, dur: 0, timer: 0, rec: null, stream: null, an: null, raf: 0 };
    if (R.who.includes(KID)) { R.who = ""; LS("tell.who", ""); R.kid = true; LS("tell.kid", "1"); }
    const whoName = () => (R.kid ? KID : R.who);
    const sync = () => { if (R.saved && R.state === "done") { Object.assign(R.saved, { place: R.place, who: whoName(), kid: R.kid, title: R.scene ? "" : R.title }); DB.put(R.saved); } };
    // 有的窗口（比如嵌在别的页面里）不让用话筒，提前说清楚
    const micOff = () => { try { const p = document.permissionsPolicy || document.featurePolicy; return !!(p && p.allowsFeature && !p.allowsFeature("microphone")); } catch (e) { return false; } };
    const canRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    const pickType = () => ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
    const extOf = (type) => (/mp4|m4a|aac/.test(type) ? "m4a" : /ogg/.test(type) ? "ogg" : "webm");
    const fmt = (s) => `${(s / 60) | 0}:${String((s | 0) % 60).padStart(2, "0")}`;
    const stamp = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}`;

    async function startRec() {
      const sc = sceneOf(R.scene), pic = sc && R.pic; // 平时讲的时候画面不动；自己点了「看着画面讲」才一页一页放
      if (!(await sceneFree())) return;
      stopVoice();
      try {
        R.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      } catch (e) {
        toastMsg(window.self !== window.top ? "这个窗口里用不了话筒。请用浏览器打开 " + SITE + " 再录。" : "没拿到话筒权限。请在弹出的提示里点「允许」，或者到浏览器设置里打开麦克风。");
        return;
      }
      // 模型里的声音先停一下，免得录进去
      try { Re && Re.ac && Re.ac.suspend(); } catch (e) {}
      const type = pickType();
      const chunks = [];
      R.rec = new MediaRecorder(R.stream, type ? { mimeType: type, audioBitsPerSecond: 48000 } : undefined);
      R.rec.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
      R.rec.onstop = () => {
        R.blob = new Blob(chunks, { type: R.rec.mimeType || type || "audio/webm" });
        R.url && URL.revokeObjectURL(R.url);
        R.url = URL.createObjectURL(R.blob);
        R.state = "done";
        const d = new Date();
        R.saved = { id: "r" + d.getTime(), place: sc ? sc.place : R.place, who: whoName(), kid: R.kid, scene: sc ? sc.id : "", title: sc ? "" : R.title, cues: R.cues.slice(), note: R.note, when: d.toISOString(), dur: R.dur, type: R.blob.type, blob: R.blob, sent: false };
        DB.put(R.saved).then(memList);
        try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {}
        openTell("rec");
      };
      R.rec.start(1000);
      R.state = "rec"; R.t0 = performance.now(); R.dur = 0; R.cues = [];
      if (pic) { wrap.style.display = "none"; runScene(sc, { mode: "tell", kid: R.kid }); tellBar(sc); }
      // 音量圈：说话时红按钮外面的圈会跳
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const src = ac.createMediaStreamSource(R.stream), an = ac.createAnalyser(); an.fftSize = 512; src.connect(an);
        R.an = { ac, an, buf: new Uint8Array(an.fftSize) };
      } catch (e) { R.an = null; }
      render();
      const tick = () => {
        if (R.state !== "rec") return;
        R.dur = (performance.now() - R.t0) / 1000;
        const c = pic ? tb.querySelector(".tm") : body.querySelector(".clock"); c && (c.textContent = fmt(R.dur));
        const b = pic ? tb.querySelector(".dot") : body.querySelector(".big");
        if (pic) { const nx = tb.querySelector(".nx"); nx && nx.classList.toggle("rdy", !!PG.res); }
        if (b && R.an) { R.an.an.getByteTimeDomainData(R.an.buf); let m = 0; for (const v of R.an.buf) m = Math.max(m, Math.abs(v - 128)); b.style.boxShadow = `0 0 0 ${pic ? 2 + Math.min(9, m * 0.2) : 4 + Math.min(30, m * 0.6)}px rgba(200,56,44,.28)`; }
        R.raf = requestAnimationFrame(tick);
      };
      tick();
    }
    function stopRec() {
      if (R.state !== "rec") return;
      R.dur = (performance.now() - R.t0) / 1000;
      try { R.rec.stop(); } catch (e) {}
      R.stream && R.stream.getTracks().forEach((t) => t.stop());
      R.an && R.an.ac.close();
      cancelAnimationFrame(R.raf);
      R.state = "saving";
      if (PG.mode) PG.mode = "skip";
      barOff();
      try { Re && Re.ac && Un && Re.ac.resume(); } catch (e) {}
    }
    const fileOf = (r) => {
      const ext = extOf(r.type || "");
      const name = `老家小院-${recName(r)}-${r.who || "家里人"}-${stamp(new Date(r.when))}${r.cues && r.cues.length ? "-翻页" + r.cues.map((c) => Math.round(c)).join("_") : ""}.${ext}`.replace(/[\\/:*?"<>|\s]+/g, "");
      return new File([r.blob], name, { type: r.blob.type || "audio/webm" });
    };
    // 电脑上不走分享窗口，直接存成文件
    const PC = !/Mobi|Android|iPhone|iPad/.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || ""));
    async function saveFile(r) {
      const f = fileOf(r); let via = null;
      try { via = window.claude && window.claude.use ? await window.claude.use("downloads") : null; } catch (e) {}
      if (via) { try { await via.save({ filename: f.name, data: f }); } catch (e) { return; } }
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
      r.sent = true; DB.put(r);
      toastMsg("录音已经存到「下载」文件夹：" + f.name, 9000);
    }
    async function send(r) {
      if (PC) { await saveFile(r); render(); return; }
      const f = fileOf(r);
      const text = `老家小院的故事：${recName(r)}，${r.who || "家里人"}讲，${fmt(r.dur || 0)}${r.note ? "。" + r.note : ""}`;
      try {
        if (navigator.canShare && navigator.canShare({ files: [f] })) {
          await navigator.share({ files: [f], title: f.name, text });
          r.sent = true; DB.put(r); render();
          return;
        }
      } catch (e) { if (e && e.name === "AbortError") return; }
      // 不能直接分享的浏览器：先存到手机里
      const a = document.createElement("a");
      a.href = URL.createObjectURL(f); a.download = f.name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      r.sent = true; DB.put(r); render();
      toastMsg("录音已经存到手机的「下载」文件夹里了。打开微信，在聊天里点「＋」→「文件」，找到「" + f.name.slice(0, 18) + "…」发过去就行。", 9000);
    }
    function toastMsg(s, ms = 5000) { const t = $("toast"); t.textContent = s; t.style.display = "block"; t.style.zIndex = 60; t.style.maxWidth = "86%"; t.style.textAlign = "center"; clearTimeout(t.__h); t.__h = setTimeout(() => (t.style.display = "none"), ms); }

    async function render() {
      if (tab === "listen") return renderListen();
      if (!canRec || micOff()) {
        body.innerHTML = canRec || window.self !== window.top
          ? `<p class="say" style="text-align:left;font-size:15px">这个窗口里用不了话筒。<br><br>请用浏览器打开下面这个网址，再点「讲故事」：<br><a href="${SITE}" target="_blank" rel="noopener" style="color:#b8352b;word-break:break-all">${SITE}</a></p>`
          : `<p class="say" style="text-align:left">这个浏览器不能录音。<br>请复制网址，用手机自带的浏览器（或夸克、UC）打开再试。<br><br>实在不行，直接在微信里按住说话发语音也可以，记得先说一句讲的是哪里。</p>`;
        return;
      }
      const rec = R.state === "rec", done = R.state === "done" && R.url, lock = done && R.saved && R.saved.scene;
      const cards = `<div class="cards">${R.kid ? `<button class="card${R.scene ? "" : " on"}" data-s=""><i>✨</i>新故事</button>` : ""}${SCENES.map((x) => `<button class="card${x.id === R.scene ? " on" : ""}" data-s="${x.id}"><i>${x.ic}</i>${R.kid ? x.kn : x.n}</button>`).join("")}</div>`;
      const chips = `<div class="chips">${PLACES.map(([id, n]) => `<button class="chip${(!R.scene || R.kid) && id === R.place ? " on" : ""}" data-p="${id}">${n}</button>`).join("")}</div>`;
      const mode = R.scene ? `<h3>讲的时候</h3><div class="chips"><button class="chip${R.pic ? "" : " on"}" data-v="0">画面不动，安心讲</button><button class="chip${R.pic ? " on" : ""}" data-v="1">看着画面讲</button></div>` : "";
      const now9 = R.scene ? (R.kid ? sceneOf(R.scene).kn : sceneOf(R.scene).n) : R.title || (R.kid ? "" : placeName(R.place));
      const pick = done ? "" : rec ? `<h3 style="font-size:19px;color:#2b2722;text-align:center;margin:26px 0 10px">${esc(whoName() || "家里人")}${now9 ? "讲：" + esc(now9) : "在讲故事"}</h3>` : `
        <h3>谁来讲？</h3>
        <div class="chips"><button class="chip kid${R.kid ? " on" : ""}" data-k="1">👧 ${KID}</button><button class="chip kid${R.kid ? "" : " on"}" data-k="0">家里人</button></div>
        ${R.kid ? `<h3>讲哪个故事？</h3>${cards}
          ${R.scene ? `<p class="note" style="margin:8px 0 0">画面里的哥哥就是小时候的爸爸，妹妹是姑姑，还有爷爷奶奶。</p>${mode}`
            : `<h3>故事叫什么名字？</h3><input id="tTitle" placeholder="写个名字，也可以不写" value="${esc(R.title)}"><h3>在哪儿发生的？</h3>${chips}`}`
          : `<h3>你是谁？</h3><input id="tWho" placeholder="比如：妈妈、大伯、姐姐" value="${esc(R.who)}">
          <h3>讲的是哪里？</h3>${chips}<h3>或者讲「回忆」里的一段</h3>${cards}${mode}`}`;
      const tip = rec ? "正在录… 慢慢说，想到哪说到哪，说多久都行" : done ? "录好了，可以先听一遍" : R.scene && R.pic ? "画面一页一页放，讲完一页点一下「翻页」" : R.kid ? "爸爸给你讲过的，你来讲一遍" : "说说那时候这里是什么样，谁在干什么，发生过什么事";
      body.innerHTML = `${pick}
        ${done ? `<h3 style="font-size:17px;color:#2b2722;text-align:center;margin-top:18px">${esc(whoName() || "家里人")}讲：${esc(recName(R.saved))}</h3>` : ""}
        <div class="rec">
          ${done ? "" : `<button class="big${rec ? " stop" : ""}">${rec ? "说完了<br>按这里" : R.kid ? "按一下<br>开始讲" : "按一下<br>开始说"}</button>`}
          <div class="clock">${rec || done ? fmt(R.dur) : "0:00"}</div>
          <div class="say">${tip}</div>
        </div>
        ${done ? `<audio controls src="${R.url}"></audio>${lock ? `<div class="row"><button class="act go" id="tSee">▶ 配上画面听一遍</button></div>` : ""}
          <h3>想加一句说明吗？（可以不写）</h3><input id="tNote" placeholder="比如：烧锅做饭、喂猪" value="${esc(R.note)}">
          <div class="row"><button class="act" id="tAgain">重新录</button><button class="act" id="tMore">再讲一个</button></div>
          <div class="row"><button class="act${lock ? "" : " go"}" id="tSend">${PC ? "存成文件" : "用微信发出去"}</button></div>` : ""}
        <div id="tList"></div>
        <p class="note" style="padding-bottom:40px">录音存在这台${/Mobi|Android|iPhone|iPad/.test(navigator.userAgent) ? "手机" : "电脑"}上，在「听故事」里随时能听。想放进模型让全家都听到，点「${PC ? "存成文件" : "用微信发出去"}」发给做模型的人。</p>`;
      const on = (sel, f) => body.querySelectorAll(sel).forEach((c) => (c.onclick = () => f(c)));
      on("[data-k]", (c) => { R.kid = c.dataset.k === "1"; LS("tell.kid", R.kid ? "1" : "0"); R.scene = ""; R.pic = false; render(); });
      on("[data-v]", (c) => { R.pic = c.dataset.v === "1"; render(); });
      on("[data-s]", (c) => { R.scene = c.dataset.s === R.scene && !R.kid ? "" : c.dataset.s; R.pic = false; render(); });
      on("[data-p]", (c) => { R.place = c.dataset.p; if (!R.kid) R.scene = ""; LS("tell.place", R.place); sync(); render(); });
      const who = body.querySelector("#tWho"), title = body.querySelector("#tTitle");
      who && (who.oninput = () => { R.who = who.value.trim(); LS("tell.who", R.who); sync(); });
      title && (title.oninput = () => { R.title = title.value.trim(); sync(); });
      const big = body.querySelector(".big"); big && (big.onclick = () => (R.state === "rec" ? stopRec() : startRec()));
      const note = body.querySelector("#tNote");
      note && (note.oninput = () => { R.note = note.value.trim(); if (R.saved) { R.saved.note = R.note; DB.put(R.saved); } });
      const fresh = () => { stopVoice(); R.state = "idle"; R.saved = null; R.note = ""; render(); };
      on("#tAgain", () => { if (R.saved && !R.saved.sent) DB.del(R.saved.id).then(memList); fresh(); });
      on("#tMore", () => { R.title = ""; R.scene = ""; R.pic = false; fresh(); });
      on("#tSee", () => R.saved && play(R.saved, true));
      const sendB = body.querySelector("#tSend");
      sendB && (sendB.onclick = () => R.saved && send(R.saved));
      // 录过的
      const list = (await DB.all()).sort((a, b) => (a.when < b.when ? 1 : -1));
      const box = body.querySelector("#tList");
      if (!box || !list.length) return;
      if (R.state === "rec") { box.innerHTML = ""; return; } // 正在讲，别的都收起来
      box.innerHTML = `<h3>录过的（${list.length} 段）</h3>` + list.map((r) => `
        <div class="item" data-id="${r.id}"><b>${esc(recName(r))}</b> · ${esc(r.who || "家里人")} · ${fmt(r.dur || 0)} · ${new Date(r.when).toLocaleDateString()} ${r.sent ? "· <span style='color:#2f7a3c'>已发</span>" : "· <span style='color:#b8352b'>还没发</span>"}
          ${r.note ? `<div>${esc(r.note)}</div>` : ""}
          <div class="row"><button class="act" data-a="play">▶ 听</button><button class="act" data-a="send">${PC ? "存成文件" : "用微信发"}</button><button class="act" data-a="del">删掉</button></div></div>`).join("");
      box.querySelectorAll(".item").forEach((el) => {
        const r = list.find((x) => x.id === el.dataset.id);
        el.querySelectorAll("button").forEach((b) => (b.onclick = () => {
          if (b.dataset.a === "play") play(r);
          if (b.dataset.a === "send") send(r);
          if (b.dataset.a === "del" && confirm("删掉这段录音？")) { DB.del(r.id).then(() => { memList(); render(); }); }
        }));
      });
    }

    // ---------- 听故事：stories/stories.json 里登记过的 ----------
    let STORIES = [];
    const pins = [];
    let playing = null;
    const duck = (v) => { try { Un && Re && Re.master.gain.setTargetAtTime(v, Re.ac.currentTime, 0.3); } catch (e) {} };
    function stopVoice() {
      const p = playing; if (!p) return; playing = null;
      p.a.stopped = true; p.a.pause(); p.pin && p.pin.classList.remove("playing"); duck(0.9);
      if (p.sc) { if (PG.mode) PG.mode = "skip"; } else $("caption").style.display = "none";
      barOff();
    }
    async function play(s, back) {
      const same = playing && playing.s === s; stopVoice(); if (same) return;
      const sc = sceneOf(s.scene), a = new Audio(s.blob ? URL.createObjectURL(s.blob) : s.src || s.file);
      const pin = (pins.find((p) => p.s === s) || {}).el;
      if (sc && !(await sceneFree())) return;
      const me = (playing = { a, s, pin, sc });
      try { await a.play(); } catch (e) { if (playing === me) { playing = null; toastMsg("播放不了这段录音"); } return; }
      if (playing !== me) return;
      a.onerror = () => playing === me && stopVoice();
      a.onended = () => setTimeout(() => { if (playing !== me) return; stopVoice(); back && openTell("rec"); }, sc ? 1400 : 0);
      pin && pin.classList.add("playing"); duck(0.25);
      const name = `${s.who ? s.who + "讲：" : ""}${recName(s)}`;
      if (!sc) { const cap = $("caption"); cap.textContent = "🎧 " + name; cap.style.display = "block"; return; }
      wrap.style.display = "none";
      tb.innerHTML = `<span class="ti">🎧 ${esc(name)}</span><button class="ok">停</button>`; tb.querySelector(".ok").onclick = stopVoice; tb.style.display = "flex";
      runScene(sc, { mode: "play", kid: !!s.kid, cues: s.cues && s.cues.length ? s.cues : s.dur ? Array.from({ length: sc.pages - 1 }, (_, i) => +(((i + 1) * s.dur) / sc.pages).toFixed(1)) : [], caps: s.caps || null, au: a });
    }
    // 「回忆」菜单里，把有人讲过的也列出来
    async function memList() {
      const menu = $("memMenu"); if (!menu) return;
      const mine = (await DB.all()).filter((r) => r.scene).sort((a, b) => (a.when < b.when ? 1 : -1));
      menu.querySelectorAll(".told").forEach((x) => x.remove());
      const seen = new Set();
      [...mine, ...STORIES.filter((x) => sceneOf(x.scene))].forEach((r) => {
        const k = r.scene + "|" + (r.who || ""); if (seen.has(k)) return; seen.add(k);
        const b = document.createElement("button"); b.className = "btn told"; b.textContent = `🎧 ${r.who || "家里人"}讲：${recName(r)}`;
        b.onclick = () => { menu.style.display = "none"; play(r); }; menu.appendChild(b);
      });
    }
    async function renderListen() {
      const mine = (await DB.all()).sort((a, b) => (a.when < b.when ? 1 : -1)), all = [...STORIES, ...mine];
      if (tab !== "listen") return;
      if (!all.length) {
        body.innerHTML = `<p class="say" style="text-align:left;margin-top:14px">还没有故事。<br><br>点上面的「讲故事」录一段，录完在这里就能听。</p>`;
        return;
      }
      const row = (s, i) => `<div class="item"><b>${esc(recName(s))}</b> · ${esc(s.who || "家里人")}${s.dur ? " · " + fmt(s.dur) : ""}${s.text || s.note ? `<div>${esc(s.text || s.note)}</div>` : ""}
        <div class="row"><button class="act go" data-i="${i}">${sceneOf(s.scene) ? "▶ 看着画面听" : "▶ 听"}</button>${!sceneOf(s.scene) && s.place in q ? `<button class="act" data-g="${i}">去那里看看</button>` : ""}${s.blob ? `<button class="act" data-f="${i}">存成文件</button>` : ""}</div></div>`;
      body.innerHTML = (STORIES.length ? `<h3>大家讲的</h3>` + STORIES.map(row).join("") : "") + (mine.length ? `<h3>在这里录的</h3>` + mine.map((s, i) => row(s, i + STORIES.length)).join("") : "");
      body.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => play(all[+b.dataset.i])));
      body.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => saveFile(all[+b.dataset.f])));
      body.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => { const s = all[+b.dataset.g]; close(); try { $r(s.place); } catch (e) {} play(s); }));
    }
    function placePins() {
      const by = {};
      STORIES.forEach((s) => (by[s.place] = by[s.place] || []).push(s));
      for (const [pl, list] of Object.entries(by)) {
        const pos = mM[pl];
        if (!pos) continue;
        list.forEach((s, k) => {
          if (sceneOf(s.scene)) return; // 有画面的在「回忆」「听故事」里放，院子里不挂牌子
          const el = document.createElement("div");
          el.className = "storypin"; el.textContent = "🎧"; el.title = s.title || placeName(pl);
          el.addEventListener("pointerdown", (e) => e.stopPropagation());
          el.addEventListener("click", (e) => { e.stopPropagation(); play(s); });
          const o = new Os(el);
          const host = q[pl] || Ae;
          host.updateMatrixWorld(true);
          o.position.copy(host.worldToLocal(new w(st(pos[0]) + k * 0.9, pos[1] + 1.2, pos[2])));
          host.add(o);
          pins.push({ s, el, o });
        });
      }
    }
    // 放录音、讲故事时，藏起来的界面别在画面收尾时露出旧字幕
    window.__tell = { PG, SCENES, kidSay, openTell, play, stopVoice, startRec, stopRec, DB };
    fetch("stories/stories.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => { STORIES = (Array.isArray(list) ? list : []).filter((s) => s && s.file); placePins(); })
      .catch(() => {}).then(memList);
    window.__stories = { play: (i) => STORIES[i] && play(STORIES[i]), R, pins, get n() { return STORIES.length; } };
  }
