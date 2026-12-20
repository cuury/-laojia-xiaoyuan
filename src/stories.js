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
      ["cellar", "地窖"], ["road", "门口马路"], ["uncle", "大伯家"], ["other", "别的"],
    ];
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
      #tell input,#tell textarea{width:100%;box-sizing:border-box;border:1px solid rgba(60,45,30,.22);border-radius:10px;padding:9px 10px;font:inherit;font-size:15px;background:#fbf8f1}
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
    let tab = "rec";
    wrap.addEventListener("pointerdown", (e) => e.stopPropagation());
    wrap.addEventListener("click", (e) => { if (e.target === wrap) close(); });
    wrap.querySelector(".close").onclick = () => close();
    wrap.querySelectorAll(".tab").forEach((b) => (b.onclick = () => { tab = b.dataset.t; wrap.querySelectorAll(".tab").forEach((x) => x.classList.toggle("on", x === b)); render(); }));
    btn.onclick = () => { wrap.style.display = "block"; render(); };
    function close() { if (R.state === "rec") stopRec(); wrap.style.display = "none"; }

    // ---------- 录音 ----------
    const R = { state: "idle", place: LS("tell.place") || "all", who: LS("tell.who") || "", note: "", blob: null, url: null, t0: 0, dur: 0, timer: 0, rec: null, stream: null, an: null, raf: 0 };
    const canRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
    const pickType = () => ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
    const extOf = (type) => (/mp4|m4a|aac/.test(type) ? "m4a" : /ogg/.test(type) ? "ogg" : "webm");
    const fmt = (s) => `${(s / 60) | 0}:${String((s | 0) % 60).padStart(2, "0")}`;
    const stamp = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}`;

    async function startRec() {
      try {
        R.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      } catch (e) {
        toastMsg("没拿到话筒权限。请在弹出的提示里点「允许」，或者到浏览器设置里打开麦克风。");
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
        R.saved = { id: "r" + d.getTime(), place: R.place, who: R.who, note: R.note, when: d.toISOString(), dur: R.dur, type: R.blob.type, blob: R.blob, sent: false };
        DB.put(R.saved);
        render();
      };
      R.rec.start(1000);
      R.state = "rec"; R.t0 = performance.now(); R.dur = 0;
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
        const c = body.querySelector(".clock"); c && (c.textContent = fmt(R.dur));
        const b = body.querySelector(".big");
        if (b && R.an) { R.an.an.getByteTimeDomainData(R.an.buf); let m = 0; for (const v of R.an.buf) m = Math.max(m, Math.abs(v - 128)); b.style.boxShadow = `0 0 0 ${4 + Math.min(30, m * 0.6)}px rgba(200,56,44,.28)`; }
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
      try { Re && Re.ac && Un && Re.ac.resume(); } catch (e) {}
    }
    const fileOf = (r) => {
      const ext = extOf(r.type || "");
      const name = `老家小院-${placeName(r.place)}-${r.who || "家里人"}-${stamp(new Date(r.when))}.${ext}`.replace(/[\\/:*?"<>|\s]+/g, "");
      return new File([r.blob], name, { type: r.blob.type || "audio/webm" });
    };
    async function send(r) {
      const f = fileOf(r);
      const text = `老家小院的故事：${placeName(r.place)}，${r.who || "家里人"}讲，${fmt(r.dur || 0)}${r.note ? "。" + r.note : ""}`;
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
      if (!canRec) {
        body.innerHTML = `<p class="say" style="text-align:left">这个浏览器不能录音。<br>请复制网址，用手机自带的浏览器（或夸克、UC）打开再试。<br><br>实在不行，直接在微信里按住说话发语音也可以，记得先说一句讲的是哪里。</p>`;
        return;
      }
      const rec = R.state === "rec";
      body.innerHTML = `
        <h3>讲的是哪里？</h3>
        <div class="chips">${PLACES.map(([id, n]) => `<button class="chip${id === R.place ? " on" : ""}" data-p="${id}">${n}</button>`).join("")}</div>
        <h3>谁在讲？</h3>
        <input id="tWho" placeholder="比如：妈妈、大伯、姐姐" value="${(R.who || "").replace(/"/g, "&quot;")}">
        <div class="rec">
          <button class="big${rec ? " stop" : ""}">${rec ? "说完了<br>按这里" : "按一下<br>开始说"}</button>
          <div class="clock">${rec ? fmt(R.dur) : R.state === "done" ? fmt(R.dur) : "0:00"}</div>
          <div class="say">${rec ? "正在录… 慢慢说，想到哪说到哪，说多久都行" : R.state === "done" ? "录好了，可以先听一遍" : "说说那时候这里是什么样，谁在干什么，发生过什么事"}</div>
        </div>
        ${R.state === "done" && R.url ? `<audio controls src="${R.url}"></audio>
          <h3>想加一句说明吗？（可以不写）</h3><input id="tNote" placeholder="比如：烧锅做饭、喂猪" value="${(R.note || "").replace(/"/g, "&quot;")}">
          <div class="row"><button class="act" id="tAgain">重新录</button><button class="act go" id="tSend">发给我（微信）</button></div>` : ""}
        <div id="tList"></div>
        <p class="note">录音先存在这台手机上。点「发给我」会打开分享，选微信发过来就行。</p>`;
      body.querySelectorAll(".chip").forEach((c) => (c.onclick = () => { R.place = c.dataset.p; LS("tell.place", R.place); if (R.saved && R.state === "done") { R.saved.place = R.place; DB.put(R.saved); } render(); }));
      const who = body.querySelector("#tWho");
      who.oninput = () => { R.who = who.value.trim(); LS("tell.who", R.who); if (R.saved && R.state === "done") { R.saved.who = R.who; DB.put(R.saved); } };
      body.querySelector(".big").onclick = () => (R.state === "rec" ? stopRec() : startRec());
      const note = body.querySelector("#tNote");
      note && (note.oninput = () => { R.note = note.value.trim(); if (R.saved) { R.saved.note = R.note; DB.put(R.saved); } });
      const again = body.querySelector("#tAgain");
      again && (again.onclick = () => { if (R.saved && !R.saved.sent) DB.del(R.saved.id); R.state = "idle"; R.saved = null; R.note = ""; render(); });
      const sendB = body.querySelector("#tSend");
      sendB && (sendB.onclick = () => R.saved && send(R.saved));
      // 录过的
      const list = (await DB.all()).sort((a, b) => (a.when < b.when ? 1 : -1));
      const box = body.querySelector("#tList");
      if (!box || !list.length) return;
      box.innerHTML = `<h3>这台手机上录过的（${list.length} 段）</h3>` + list.map((r) => `
        <div class="item" data-id="${r.id}"><b>${placeName(r.place)}</b> · ${r.who || "家里人"} · ${fmt(r.dur || 0)} · ${new Date(r.when).toLocaleDateString()} ${r.sent ? "· <span style='color:#2f7a3c'>已发</span>" : "· <span style='color:#b8352b'>还没发</span>"}
          ${r.note ? `<div>${r.note}</div>` : ""}
          <div class="row"><button class="act" data-a="play">▶ 听</button><button class="act go" data-a="send">发给我</button><button class="act" data-a="del">删掉</button></div></div>`).join("");
      box.querySelectorAll(".item").forEach((el) => {
        const r = list.find((x) => x.id === el.dataset.id);
        el.querySelectorAll("button").forEach((b) => (b.onclick = () => {
          if (b.dataset.a === "play") { const a = new Audio(URL.createObjectURL(r.blob)); a.play(); }
          if (b.dataset.a === "send") send(r);
          if (b.dataset.a === "del" && confirm("删掉这段录音？")) { DB.del(r.id).then(render); }
        }));
      });
    }

    // ---------- 听故事：stories/stories.json 里登记过的 ----------
    let STORIES = [];
    const pins = [];
    let playing = null;
    function play(s) {
      if (playing) { playing.a.pause(); playing.pin && playing.pin.classList.remove("playing"); if (playing.s === s) { playing = null; $("caption").style.display = "none"; return; } }
      const a = new Audio(s.file);
      const pin = (pins.find((p) => p.s === s) || {}).el;
      pin && pin.classList.add("playing");
      a.play().catch(() => toastMsg("播放不了这段录音"));
      const cap = $("caption");
      cap.textContent = `🎧 ${s.title || placeName(s.place)}　${s.who ? "—— " + s.who + "讲" : ""}`;
      cap.style.display = "block";
      a.onended = () => { pin && pin.classList.remove("playing"); cap.style.display = "none"; playing = null; };
      playing = { a, s, pin };
    }
    function renderListen() {
      if (!STORIES.length) {
        body.innerHTML = `<p class="say" style="text-align:left;margin-top:14px">还没有放进来的故事。<br><br>家里人录好发过来以后，会放进模型里：在对应的地方出现一个 🎧，点一下就能听。</p>`;
        return;
      }
      body.innerHTML = STORIES.map((s, i) => `<div class="item"><b>${s.title || placeName(s.place)}</b> · ${placeName(s.place)} · ${s.who || ""}${s.text ? `<div>${s.text}</div>` : ""}
        <div class="row"><button class="act go" data-i="${i}">▶ 听</button><button class="act" data-g="${i}">去那里看看</button></div></div>`).join("");
      body.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => play(STORIES[+b.dataset.i])));
      body.querySelectorAll("[data-g]").forEach((b) => (b.onclick = () => { const s = STORIES[+b.dataset.g]; close(); try { s.place in q && $r(s.place); } catch (e) {} play(s); }));
    }
    function placePins() {
      const by = {};
      STORIES.forEach((s) => (by[s.place] = by[s.place] || []).push(s));
      for (const [pl, list] of Object.entries(by)) {
        const pos = mM[pl];
        if (!pos) continue;
        list.forEach((s, k) => {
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
    fetch("stories/stories.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => { STORIES = (Array.isArray(list) ? list : []).filter((s) => s && s.file); placePins(); })
      .catch(() => {});
    window.__stories = { play: (i) => STORIES[i] && play(STORIES[i]), R, pins, get n() { return STORIES.length; } };
  }
