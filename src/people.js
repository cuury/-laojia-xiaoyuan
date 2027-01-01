  /* ===================== 人物和家禽家畜重做（2026-12） =====================
   * 原来的积木小人还在，但变成看不见的"骨架"：故事、活动、游戏照旧去动它的腿、手、上身。
   * 这里给每个人做一张连续的皮（有五官、发型、衣服），每帧按骨架的姿势弯胳膊、弯膝盖、转头、眨眼。
   * 一个人只画一次（原来要画 15～20 次），所以更好看的同时手机更省力。
   * 主程序变量：ei 贴图基类  B 网格  gt 几何  Ct 属性  Gt 材质  Ot 气泡
   */
  {
    const now = () => performance.now() / 1000;
    const hex = (h) => { const c = new Be(h); return [c.r, c.g, c.b]; };
    const ss2 = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const LOWP = sn; // 手机上少用些面
    // 骨头编号
    const BN = { hip: 0, chest: 1, head: 2, ua0: 3, ua1: 4, fa0: 5, fa1: 6, ha0: 7, ha1: 8, th0: 9, th1: 10, sh0: 11, sh1: 12, ft0: 13, ft1: 14, eye: 15, mouth: 16 };
    const NB = 17, TW = 12; // 贴图宽 12 → 每行 3 根骨头，6 行

    /* ---------- 小型建模工具：把几个部件攒进一份几何 ---------- */
    let QF = 1; // 面数打几折（村里走路的人离得远，少用些面）
    function Builder() {
      const pos = [], nor = [], col = [], si = [], sw = [], pat = [], idx = [];
      const api = {
        // verts: [{p, c, b:[[骨,权]...], k 花纹}]，faces: 三角形
        part(verts, faces) {
          // 体积为负说明面朝里，翻过来
          let vol = 0;
          for (const [a, b, c] of faces) {
            const A = verts[a].p, B2 = verts[b].p, C2 = verts[c].p;
            vol += A[0] * (B2[1] * C2[2] - B2[2] * C2[1]) - A[1] * (B2[0] * C2[2] - B2[2] * C2[0]) + A[2] * (B2[0] * C2[1] - B2[1] * C2[0]);
          }
          const flip = vol < 0, o = pos.length / 3, n = verts.map(() => [0, 0, 0]);
          for (let [a, b, c] of faces) {
            if (flip) [b, c] = [c, b];
            const A = verts[a].p, B2 = verts[b].p, C2 = verts[c].p;
            const u = [B2[0] - A[0], B2[1] - A[1], B2[2] - A[2]], v = [C2[0] - A[0], C2[1] - A[1], C2[2] - A[2]];
            const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
            for (const i of [a, b, c]) { n[i][0] += m[0]; n[i][1] += m[1]; n[i][2] += m[2]; }
            idx.push(o + a, o + b, o + c);
          }
          verts.forEach((v, i) => {
            const L = Math.hypot(...n[i]) || 1;
            pos.push(...v.p); nor.push(n[i][0] / L, n[i][1] / L, n[i][2] / L); col.push(...v.c); pat.push(v.k || 0);
            const b = v.b.slice(0, 4); let s = 0; b.forEach((x) => (s += x[1]));
            for (let k = 0; k < 4; k++) { si.push(b[k] ? b[k][0] : 0); sw.push(b[k] ? b[k][1] / s : 0); }
          });
        },
        // 一圈一圈往上（或往下）叠：rings [{y,x,z,rf 前,rb 后,rz 左右,c,b,k,sq 方不方}]
        loft(rings, seg, { cap0 = true, cap1 = true, a0 = 0, a1 = Math.PI * 2 } = {}) {
          if (QF < 1) seg = Math.max(5, Math.round(seg * QF));
          const closed = a1 - a0 > 6.28, V = [], F = [], S = closed ? seg : seg + 1;
          for (const r of rings) for (let i = 0; i < S; i++) {
            const a = a0 + ((a1 - a0) * i) / seg, ca = Math.cos(a), sa = Math.sin(a), q2 = r.sq || 1;
            const cx = Math.sign(ca) * Math.abs(ca) ** q2, sz = Math.sign(sa) * Math.abs(sa) ** q2;
            const p = [(r.x || 0) + cx * (ca > 0 ? r.rf : r.rb === undefined ? r.rf : r.rb), r.y, (r.z || 0) + sz * r.rz];
            if (r.f) r.f(p, a);
            V.push({ p, c: typeof r.c === "function" ? r.c(a, p) : r.c, b: r.b, k: r.k });
          }
          for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) {
            const a = j * S + i, b = j * S + ((i + 1) % S), c = a + S, d = b + S;
            F.push([a, c, b], [b, c, d]);
          }
          const cap = (j, r, up) => { const o = V.length; V.push({ p: [r.x || 0, r.y, r.z || 0], c: typeof r.c === "function" ? r.c(0, [r.x || 0, r.y, r.z || 0]) : r.c, b: r.b, k: r.k }); for (let i = 0; i < seg; i++) { const a = j * S + i, b = j * S + ((i + 1) % S); F.push(up ? [a, o, b] : [b, o, a]); } };
          if (closed && cap0) cap(0, rings[0], false);
          if (closed && cap1) cap(rings.length - 1, rings[rings.length - 1], true);
          api.part(V, F);
        },
        // 椭球，f 可以再捏一捏
        ball(c, r, color, b, { w = 10, h = 7, f, k = 0, rot } = {}) {
          if (QF < 1) { w = Math.max(5, Math.round(w * QF)); h = Math.max(3, Math.round(h * QF)); }
          const V = [], F = [];
          for (let j = 0; j <= h; j++) for (let i = 0; i < w; i++) {
            const t = (j / h) * Math.PI, a = (i / w) * Math.PI * 2;
            let d = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
            let p = [d[0] * r[0], d[1] * r[1], d[2] * r[2]];
            if (f) p = f(p, d);
            if (rot) { const v = new w3(...p).applyEuler(rot); p = [v.x, v.y, v.z]; }
            V.push({ p: [p[0] + c[0], p[1] + c[1], p[2] + c[2]], c: typeof color === "function" ? color(d) : color, b, k });
          }
          for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
            const a = j * w + i, b2 = j * w + ((i + 1) % w), c2 = a + w, d2 = b2 + w;
            if (j > 0) F.push([a, b2, c2]);
            if (j < h - 1) F.push([b2, d2, c2]);
          }
          api.part(V, F);
        },
        geo(skin = true) {
          const g = new gt();
          g.setAttribute("position", new Ct(new Float32Array(pos), 3)); g.setAttribute("normal", new Ct(new Float32Array(nor), 3));
          g.setAttribute("color", new Ct(new Float32Array(col), 3)); g.setAttribute("aPat", new Ct(new Float32Array(pat), 1));
          if (skin) { g.setAttribute("skinIndex", new Ct(new Uint16Array(si), 4)); g.setAttribute("skinWeight", new Ct(new Float32Array(sw), 4)); }
          g.setIndex(idx);
          return g;
        },
      };
      return api;
    }
    const w3 = w;

    /* ---------- 材质：顶点颜色 + 布料花纹（在着色器里按部位画，不用贴图） ---------- */
    // 1 碎花  2 格子  3 毛衣横条  4 棉袄绗线  5 牛仔/粗布  6 头发丝
    const cloth = new Gt({ color: 0xffffff, vertexColors: true, roughness: 0.88 });
    cloth.onBeforeCompile = (sh) => {
      sh.vertexShader = "attribute float aPat; varying float vPat; varying vec3 vRP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvPat = aPat; vRP = position;");
      sh.fragmentShader = "varying float vPat; varying vec3 vRP;\nfloat ph(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}\n" + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        {
          float k = floor(vPat + 0.5);
          if (k > 9.5) { k -= 10.0; if (vRP.x > 0.0) diffuseColor.rgb *= 1.0 - 0.55 * smoothstep(0.0032, 0.0012, abs(vRP.z + 0.011)); }
          vec2 uv = vec2(vRP.z + vRP.x * 0.7, vRP.y);
          float fade = 1.0 - smoothstep(0.004, 0.02, fwidth(uv.y) + fwidth(uv.x));
          if (k == 1.0) {
            vec2 g = uv * 17.0; vec2 c = floor(g); vec2 f = fract(g) - 0.5 - (vec2(ph(c), ph(c + 7.0)) - 0.5) * 0.45;
            float r = length(f), a = atan(f.y, f.x);
            float fl = smoothstep(0.30, 0.24, r / (0.75 + 0.25 * cos(a * 5.0)));
            vec3 pc = mix(vec3(0.95, 0.86, 0.80), vec3(0.95, 0.72, 0.25), step(0.5, ph(c + 3.0)));
            diffuseColor.rgb = mix(diffuseColor.rgb, pc, fl * 0.8 * fade);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.25, 0.1), smoothstep(0.09, 0.06, r) * fade);
          } else if (k == 2.0) {
            vec2 g = fract(uv * 9.0);
            float l = step(g.x, 0.3) * 0.5 + step(g.y, 0.3) * 0.5;
            diffuseColor.rgb *= mix(1.0, 1.25 - l * 0.7, fade);
          } else if (k == 3.0) {
            float b = step(0.5, fract(vRP.y * 11.0));
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.9, 1.85, 1.7) + 0.05, b * 0.55);
            diffuseColor.rgb *= mix(1.0, 0.92 + 0.08 * sin(uv.x * 420.0), fade);
          } else if (k == 4.0) {
            float q = abs(fract(vRP.y * 11.0) - 0.5) * 2.0;
            diffuseColor.rgb *= 0.72 + 0.3 * smoothstep(0.0, 0.45, 1.0 - q);
          } else if (k == 5.0) {
            diffuseColor.rgb *= mix(1.0, 0.9 + 0.2 * ph(floor(uv * 170.0)), fade);
          } else if (k == 6.0) {
            diffuseColor.rgb *= 0.8 + 0.4 * ph(vec2(floor(atan(vRP.z, vRP.x) * 26.0), 1.0));
          }
        }`);
    };

    /* ---------- 每个人长什么样 ---------- */
    const SKIN = 0xd9a47c, SKINF = 0xe3b48e, SKINK = 0xe8bb95, SKINO = 0xc99670;
    const LOOK = {
      man: { sex: "m", hair: "flat", top: 0x34435c, pat: 5, pants: 0x3b3f45, coat: 0x4a5c48, collar: "fold", skin: 0xcb9468, stubble: 1 },
      woman: { sex: "f", hair: "bun", top: 0x8a4448, pat: 1, pants: 0x2e3446, coat: 0x7a2f3a, apron: 0x3f5f7a, skin: SKINF },
      boy: { sex: "m", hair: "bowl", top: 0x5b7a3a, pat: 3, pants: 0x3a4a5e, coat: 0x2f528c, kid: 1, skin: SKINK, scarf: 0xd9a72e },
      girl: { sex: "f", hair: "braids", top: 0xc8322e, pat: 1, pants: 0x4a3f5c, coat: 0xc23a44, kid: 1, skin: SKINK, scarf: 0xf0ead8 },
      ukid: { sex: "m", hair: "crop", top: 0x2f6a80, pat: 3, pants: 0x3a3a3a, coat: 0x37536b, kid: 1, skin: SKINK, scarf: 0xb8402e },
      "ukid#1": { sex: "f", hair: "tails", top: 0xe08a9a, pat: 1, pants: 0x4a5a8a, coat: 0xd2557a, kid: 1, skin: SKINK, scarf: 0xf4efe2 },
      "ukid#2": { sex: "m", hair: "bowl", top: 0x7a4a9a, pat: 2, pants: 0x6a4a3a, coat: 0xa8622a, kid: 1, skin: SKINK, scarf: 0x3f7a5a },
      "ukid#3": { sex: "f", hair: "braids", top: 0x4f8a4a, pat: 1, pants: 0x2e3446, coat: 0xb8405a, kid: 1, skin: SKINK, scarf: 0xe8c040 },
      ucard: { sex: "m", hair: "bald", gray: 1, top: 0x2c3c50, pat: 5, pants: 0x3a3a3e, coat: 0x3a4a5e, collar: "mao", skin: SKINO, old: 1 },
      "ucard#1": { sex: "f", hair: "bob", top: 0x7a2a3a, pat: 1, pants: 0x2e3446, coat: 0x5a2f4a, skin: SKINF },
      "ucard#2": { sex: "m", hair: "flat", top: 0x3e5a7a, pat: 2, pants: 0x2e2e30, coat: 0x3a4430, collar: "fold", skin: SKIN },
      "ucard#3": { sex: "f", hair: "bun", gray: 1, top: 0x6a6a7a, pat: 1, pants: 0x3a3a3a, coat: 0x3f3a4a, skin: SKINO, old: 1 },
      ucook: { sex: "f", hair: "bun", top: 0x9a4a5a, pat: 2, pants: 0x34363c, coat: 0x6a3040, apron: 0xb8433a, skin: SKINF },
      usweep: { sex: "f", hair: "bob", gray: 0.6, top: 0x4a5a7a, pat: 1, pants: 0x2e2e30, coat: 0x4a3a50, skin: SKINO, old: 1 },
      uelder: { sex: "m", hair: "bald", gray: 1, top: 0x434a58, pat: 5, pants: 0x2a2a2c, coat: 0x363d48, collar: "mao", skin: SKINO, old: 1, cap: 1 },
      ucart: { sex: "m", hair: "flat", top: 0x5a4a3a, pat: 5, pants: 0x34363c, coat: 0x3c4034, collar: "fold", skin: 0xcb9468, stubble: 1 },
    };

    /* ---------- 捏人 ---------- */
    const J = { hipY: 0.84, hipZ: 0.082, kneeY: 0.45, ankY: 0.07, shY: 1.4, shZ: 0.178, elY: 1.135, wrY: 0.88, neckY: 1.45 };
    function buildPerson(L, season) {
      const G = Builder(), cold = season === "cold", hot = season === "hot", kid = !!L.kid, fem = L.sex === "f";
      const skin = hex(L.skin || SKIN), lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), mul = (a, k) => a.map((v) => v * k);
      const hairC = L.gray ? lerp(hex(0x1d1815), hex(0xb4b1aa), L.gray) : hex(kid ? 0x1e1713 : 0x17130f);
      const topHex = cold ? L.coat : hot ? (L.sex === "m" && !kid && !L.old && !L.keep ? 0xe9e6db : L.top) : L.top;
      const band = L.band && !hot ? hex(L.band) : null, top = hex(topHex), pants = hex(L.pants), tk = cold ? 4 : hot && L.sex === "m" && !kid && !L.keep ? 0 : L.pat;
      const wd = kid ? 1.17 : 1.05, fat = (cold ? 1.2 : 1) * wd, seg = LOWP ? 12 : 18, b1 = (i) => [[i, 1]], mix2 = (a, b, k) => [[a, 1 - k], [b, k]];
      const CH = BN.chest, HD = BN.head;
      const hw = fem ? 0.148 : 0.142, sw0 = (kid ? 0.158 : fem ? 0.165 : 0.186), belly = L.old || (!fem && !kid) ? 1.08 : 1;

      const plk = !hot || (!kid && !(L.sex === "m" && !L.old)); // 有没有门襟
      /* 躯干：从衣摆到肩膀 */
      const hem = cold ? 0.74 : 0.8;
      const T = (y, rf, rb, rz, k, extra) => ({ y, rf: rf * fat, rb: rb * fat, rz: rz * (1 + (fat - 1) * 0.7) * (kid ? 1.02 : 1), c: top, b: mix2(BN.hip, CH, k), k: tk + (plk ? 10 : 0), sq: 0.86, ...extra });
      const neckC = (r) => ({ c: r });
      G.loft([
        T(hem, 0.108 * belly, 0.112, hw * 1.03, 0.0, { c: mul(top, 0.7) }), T(hem + 0.02, 0.114 * belly, 0.116, hw * 1.06, 0.02),
        T(0.9, 0.112 * belly, 0.105, hw * 1.0, 0.25), ...(band ? [T(0.955, 0.108 * belly, 0.099, hw * 0.97, 0.45), T(0.957, 0.108 * belly, 0.099, hw * 0.97, 0.45, { c: band })] : []), T(1.0, 0.106 * belly, 0.094, hw * (fem ? 0.86 : 0.95), 0.65, band ? { c: band } : {}), T(1.1, 0.108, 0.098, hw * (fem ? 0.9 : 1.02), 0.95, band ? { c: band } : {}), ...(band ? [T(1.18, 0.112, 0.104, sw0 * 0.9, 1, { c: band }), T(1.182, 0.112, 0.104, sw0 * 0.9, 1)] : []),
        T(1.21, fem && !kid ? 0.122 : 0.113, 0.106, sw0 * 0.86, 1), T(1.31, 0.106, 0.106, sw0 * 0.98, 1), T(1.375, 0.09, 0.096, sw0 * 0.98, 1), T(1.415, 0.072, 0.082, sw0 * 0.8, 1),
        T(1.445, 0.056, 0.066, 0.092, 1), T(1.462, 0.05, 0.056, 0.058, 1),
      ], seg, { cap0: true, cap1: true });
      /* 领子、门襟、扣子、口袋 */
      const front = (y) => { const P2 = [[hem, 0.112 * belly], [0.9, 0.112 * belly], [1.0, 0.106 * belly], [1.1, 0.108], [1.21, fem && !kid ? 0.122 : 0.113], [1.31, 0.106], [1.375, 0.09], [1.415, 0.072], [1.462, 0.05]]; for (let i = 1; i < P2.length; i++) if (y <= P2[i][0]) { const a = P2[i - 1], b = P2[i], k = (y - a[0]) / (b[0] - a[0]); return (a[1] + (b[1] - a[1]) * k) * fat; } return 0.05 * fat; };
      const chestW = (y) => mix2(BN.hip, CH, y > 1.1 ? 1 : ss2(0.82, 1.1, y));
      const collarC = mul(top, tk === 1 ? 0.8 : 0.85), hotM = hot && L.sex === "m" && !kid && !L.old;
      if (!hot || L.collar) {
        const hi2 = cold ? 1.5 : 1.485;
        G.loft([1.438, 1.46, hi2].map((y, i) => ({ y, x: 0.002, rf: [0.075, 0.066, 0.064][i] * (cold ? 1.12 : 1), rb: [0.072, 0.064, 0.062][i] * (cold ? 1.12 : 1), rz: [0.094, 0.072, 0.068][i] * (cold ? 1.1 : 1), c: collarC, b: b1(CH), k: cold ? 0 : 5 })), seg, { cap0: false, cap1: true });
      }
      if (!hot || (!kid && !hotM)) {
        const btn = hex(tk === 1 || fem ? 0xe8dcc0 : 0x1c1c1e);
        for (const y of [0.88, 1.0, 1.12, 1.24, 1.36]) G.ball([front(y) * 1.0 + 0.001, y, 0.006], [0.0075, 0.0095, 0.0095], btn, chestW(y), { w: 7, h: 4 });
      }
      if (!fem && !hotM && !kid) for (const z of [-1, 1]) {
        G.ball([front(1.24) * 0.9, 1.235, z * 0.072], [0.012, 0.036, 0.034], mul(top, 0.86), b1(CH), { w: 8, h: 6, k: 5 });
        G.ball([front(1.24) * 0.9 + 0.006, 1.262, z * 0.072], [0.01, 0.011, 0.037], mul(top, 0.7), b1(CH), { w: 8, h: 4, k: 5 });
      }
      /* 围裙 */
      if (L.apron && !hot) {
        const ap = hex(L.apron), A = (y, k, wz) => ({ y, rf: front(Math.max(y, hem + 0.02)) + 0.012, rb: 0.1, rz: wz, c: ap, b: y < 0.8 ? [[BN.hip, 1]] : chestW(y), k: 5 });
        G.loft([A(0.58, 0, 0.17), A(0.7, 0, 0.17), A(0.82, 0, 0.17), A(0.96, 0, 0.16), A(1.0, 0, 0.155), A(1.12, 0, 0.13), A(1.26, 0, 0.12)], 12, { a0: -1.25, a1: 1.25 });
        G.loft([A(0.955, 0, 0.17), A(0.995, 0, 0.168)].map((r) => ({ ...r, rf: r.rf + 0.004, rb: 0.112 * fat, c: mul(ap, 0.7) })), seg, { cap0: false, cap1: false });
      }
      /* 裤子（臀部 + 两条腿）、鞋 */
      const shorts = hot && kid;
      G.loft([[0.72, 0.075, 0.085, 0.12], [0.8, 0.098, 0.112, 0.146], [0.9, 0.1, 0.1, 0.14], [0.97, 0.09, 0.088, 0.13]].map(([y, rf, rb, rz]) => ({ y, rf, rb, rz, c: pants, b: b1(BN.hip), k: 5, sq: 0.9 })), seg);
      const lf = (cold ? 1.18 : 1) * (kid ? 1.16 : 1.06);
      for (const r of [0, 1]) {
        const z = (r ? 1 : -1) * J.hipZ, th = BN.th0 + r, sh = BN.sh0 + r, ft = BN.ft0 + r, sg = LOWP ? 9 : 12;
        const Q = (y, rf, rb, rz, b, c = pants, k = 5) => ({ y, z, rf: rf * lf, rb: rb * lf, rz: rz * lf, c, b, k });
        const shin = shorts ? skin : pants, sk = shorts ? 0 : 5;
        G.loft([
          Q(0.87, 0.07, 0.08, 0.066, mix2(BN.hip, th, 0.4)), Q(0.8, 0.083, 0.09, 0.074, mix2(BN.hip, th, 0.75)), Q(0.72, 0.082, 0.082, 0.073, b1(th)), Q(0.58, 0.07, 0.07, 0.064, b1(th)),
          Q(0.5, 0.066, 0.063, 0.061, mix2(th, sh, 0.15)), ...(shorts ? [Q(0.499, 0.045, 0.045, 0.043, mix2(th, sh, 0.15), skin, 0)] : []),
          Q(0.45, shorts ? 0.046 : 0.063, shorts ? 0.042 : 0.058, shorts ? 0.042 : 0.058, mix2(th, sh, 0.5), shin, sk), Q(0.4, shorts ? 0.041 : 0.058, shorts ? 0.045 : 0.058, shorts ? 0.04 : 0.056, mix2(th, sh, 0.88), shin, sk),
          Q(0.3, shorts ? 0.036 : 0.054, shorts ? 0.047 : 0.058, shorts ? 0.038 : 0.054, b1(sh), shin, sk), Q(0.14, shorts ? 0.027 : 0.053, shorts ? 0.03 : 0.056, shorts ? 0.027 : 0.052, b1(sh), shin, sk),
          Q(0.085, shorts ? 0.027 : 0.056, shorts ? 0.028 : 0.058, shorts ? 0.026 : 0.053, b1(sh), shorts ? skin : mul(pants, 0.75), sk),
        ], sg);
        // 黑布鞋白底；夏天小孩凉鞋；冬天棉鞋
        const shoe = hex(cold ? (kid ? 0x8a3a30 : 0x2a2624) : hot && kid ? 0x3f7a9a : fem && !kid ? 0x5a2028 : 0x1d1c1e), sole = hex(0xddd6c6), b = b1(ft), fw = cold ? 1.15 : 1;
        G.ball([0.045, 0.012, z], [0.122 * fw, 0.013, 0.044 * fw], sole, b, { w: 12, h: 4 });
        G.ball([0.042, 0.036, z], [0.116 * fw, 0.034 * fw, 0.041 * fw], shoe, b, { w: 12, h: 7, f: (p) => { p[1] = Math.max(p[1], -0.016); if (p[0] > 0.02) p[1] *= 1 - (p[0] - 0.02) * 2.5; return p; } });
        G.ball([0.002, 0.066, z], [0.036, 0.034, 0.031], hot && kid ? skin : hex(0xe8e4da), [[sh, 0.4], [ft, 0.6]], { w: 8, h: 5 });
      }
      /* 胳膊和手 */
      const bare = hot, noSl = hotM, sl = hex(cold ? 0 : 0);
      for (const r of [0, 1]) {
        const sgn = r ? 1 : -1, z = sgn * J.shZ, ua = BN.ua0 + r, fa = BN.fa0 + r, ha = BN.ha0 + r, af = (cold ? 1.3 : 1) * (kid ? 1.14 : 1.04), sg = LOWP ? 8 : 10;
        const Q = (y, rf, rz, b, c = top, k = tk, dz = 0) => ({ y, z: z + sgn * dz, rf: rf * (c === skin ? (kid ? 1.12 : 1) : af), rz: rz * (c === skin ? (kid ? 1.12 : 1) : af), c, b, k });
        const up = noSl ? skin : top, uk = noSl ? 0 : tk, lo = bare ? skin : top, lk = bare ? 0 : tk;
        const rings = [Q(1.416, 0.026, 0.022, mix2(CH, ua, 0.35), top, tk, -0.012), Q(1.402, 0.047, 0.038, mix2(CH, ua, 0.5), up, uk, -0.002), Q(1.355, 0.054, 0.046, mix2(CH, ua, 0.8), up, uk), ...(band ? [Q(1.34, 0.0538, 0.0462, mix2(CH, ua, 0.85), up, uk), Q(1.338, 0.0538, 0.0462, mix2(CH, ua, 0.85), band, uk)] : []), Q(1.29, 0.052, 0.047, b1(ua), band || up, uk), ...(band ? [Q(1.215, 0.0478, 0.0436, mix2(ua, fa, 0.05), band, uk), Q(1.213, 0.0478, 0.0436, mix2(ua, fa, 0.05), up, uk)] : [])];
        if (bare) rings.push(Q(1.232, 0.054, 0.05, b1(ua), noSl ? skin : top, uk), Q(1.23, 0.036, 0.034, b1(ua), skin, 0), Q(1.17, 0.034, 0.032, mix2(ua, fa, 0.2), skin, 0), Q(1.135, 0.032, 0.031, mix2(ua, fa, 0.5), skin, 0), Q(1.09, 0.033, 0.031, mix2(ua, fa, 0.85), skin, 0), Q(1.0, 0.03, 0.028, b1(fa), skin, 0), Q(0.885, 0.021, 0.022, b1(fa), skin, 0));
        else rings.push(Q(1.2, 0.047, 0.043, mix2(ua, fa, 0.08), lo, lk), Q(1.135, 0.044, 0.042, mix2(ua, fa, 0.5), lo, lk), Q(1.08, 0.044, 0.041, mix2(ua, fa, 0.9), lo, lk), Q(0.98, 0.04, 0.037, b1(fa), lo, lk), Q(0.905, 0.037, 0.034, b1(fa), lo, lk), Q(0.888, 0.038, 0.035, b1(fa), mul(lo, 0.7), 0), Q(0.884, 0.022, 0.022, b1(fa), mul(lo, 0.5), 0));
        G.loft(rings, sg);
        // 手：手掌 + 并拢微弯的四指 + 拇指；冬天小孩戴手套
        const hc = cold && kid ? hex(L.scarf) : skin, fatH = (cold && kid ? 1.25 : 1) * (kid ? 1.05 : 1), b = b1(ha), zi2 = z;
        G.ball([0.002, 0.852, zi2], [0.028 * fatH, 0.04 * fatH, 0.015 * fatH], hc, [[fa, 0.15], [ha, 0.85]], { w: 9, h: 6 });
        if (cold && kid) G.ball([0.006, 0.812, zi2 - sgn * 0.004], [0.026 * fatH, 0.03 * fatH, 0.015 * fatH], hc, b, { w: 8, h: 5 });
        else for (let i = 0; i < 4; i++) G.ball([0.02 - i * 0.0125, 0.806 + Math.abs(i - 1.3) * 0.0035, zi2 - sgn * 0.007], [0.0068 * fatH, 0.031 * fatH, 0.0075 * fatH], hc, b, { w: 6, h: 5, rot: new ti(sgn * 0.28, 0, 0) });
        G.ball([0.032 * fatH, 0.842, zi2 - sgn * 0.006], [0.0085 * fatH, 0.026 * fatH, 0.009 * fatH], hc, b, { w: 6, h: 5, rot: new ti(0, 0, 0.45) });
      }

      /* 头：脖子 + 脸 + 五官 + 头发 */
      const by = 1.6, hs = kid ? 1.0 : 0.96, bh = b1(HD);
      G.loft([[1.42, 0.05, 0.055], [1.46, 0.043, 0.046], [1.5, 0.041, 0.043], [1.54, 0.043, 0.045]].map(([y, r, z], i) => ({ y, x: -0.008, rf: r, rz: z, c: skin, b: mix2(CH, HD, [0, 0.3, 0.7, 1][i]) })), 10);
      const RX = 0.108 * hs, RY = 0.134 * hs, RZ = (kid ? 0.1 : fem ? 0.092 : 0.095) * hs;
      // 脸型：下巴收、脸颊鼓、后脑勺圆
      const face = (d, off = 0) => {
        let [x, y, z] = d, X2 = x * (RX + off), Y = y * (RY + off), Z = z * (RZ + off);
        if (y < 0) { const t = -y; Z *= 1 - (kid ? 0.26 : fem ? 0.36 : 0.27) * t ** 1.6; X2 *= x > 0 ? 1 - 0.1 * t * t : 1 - 0.34 * t; X2 += 0.02 * t * t * hs; }
        if (x > 0) { const ck = Math.exp(-(((y + 0.28) / 0.28) ** 2)) * Math.exp(-(((Math.abs(z) - 0.55) / 0.3) ** 2)); X2 += ck * (kid ? 0.012 : 0.006); const so = Math.exp(-(((y - 0.06) / 0.13) ** 2)) * Math.exp(-(((Math.abs(z) - 0.4) / 0.22) ** 2)); X2 -= so * 0.006; }
        if (x < -0.2) X2 -= 0.008 * (1 - Math.abs(y));
        return [X2, Y + by, Z];
      };
      const blush = hex(0xd9806a), beard = hex(0x6a5a50);
      const HW = LOWP ? 18 : 26, HH = LOWP ? 14 : 20;
      G.ball([0, 0, 0], [1, 1, 1], (d) => {
        let c = skin;
        const ck = Math.exp(-(((d[1] + 0.27) / 0.2) ** 2) - ((Math.abs(d[2]) - 0.62) / 0.24) ** 2) * (d[0] > 0 ? 1 : 0);
        c = lerp(c, blush, ck * (kid ? 0.5 : fem ? 0.32 : 0.16));
        if (L.stubble && d[0] > 0) c = lerp(c, beard, 0.32 * ss2(-0.45, -0.72, d[1]));
        return c;
      }, bh, { w: HW, h: HH, f: (p, d) => face(d) });
      const at = (y, z, off = 0) => { const x = Math.sqrt(Math.max(0, 1 - y * y - z * z)); return face([x, y, z], off); };
      // 眼睛（可以眨）：眼白、黑眼珠、高光、上眼皮线
      const ez = kid ? 0.4 : 0.39, ey = kid ? -0.02 : 0.04, es = kid ? 1.22 : fem ? 1.05 : 0.95, bE = b1(BN.eye);
      for (const s of [-1, 1]) {
        const p = at(ey, s * ez);
        G.ball([p[0] - 0.0035, p[1], p[2]], [0.0068, 0.0092 * es, 0.0165 * es], hex(0xf2eee6), bE, { w: 10, h: 6, rot: new ti(0, -s * 0.42, 0) });
        G.ball([p[0] - 0.0005, p[1] - 0.0004, p[2] - s * 0.0008], [0.0058, 0.0086 * es, 0.0088 * es], hex(0x1c120c), bE, { w: 9, h: 6, rot: new ti(0, -s * 0.42, 0) });
        G.ball([p[0] + 0.0052, p[1] + 0.003 * es, p[2] + 0.002], [0.0012, 0.0021, 0.0021], [1.6, 1.6, 1.6], bE, { w: 5, h: 4 });
        G.ball([p[0] - 0.001, p[1] + 0.0093 * es, p[2] + s * 0.0008], [0.0068, 0.0021, 0.0185 * es], hex(fem || kid ? 0x15100d : 0x3a2a20), bE, { w: 9, h: 4, rot: new ti(s * 0.1, -s * 0.42, 0) });
        // 眉毛
        const q3 = at(ey + 0.2, s * (ez + 0.01), 0.0012);
        G.ball(q3, [0.0042, L.sex === "m" && !kid ? 0.0046 : 0.0028, 0.0205], L.gray > 0.8 ? hex(0x8f8b84) : hex(0x241a14), bh, { w: 9, h: 4, rot: new ti(s * (L.sex === "m" ? 0.03 : 0.07), -s * 0.42, 0) });
        // 耳朵
        const e = face([-0.05, -0.06, s]);
        G.ball([e[0], e[1], e[2] + s * 0.002], [0.0165, 0.0265, 0.0085], lerp(skin, blush, 0.18), bh, { w: 9, h: 7, rot: new ti(0, s * 0.45, 0.12) });
      }
      // 鼻子、嘴
      const nP = at(-0.17, 0), nb = at(-0.02, 0), nC = lerp(skin, blush, 0.12);
      G.ball([nP[0] + 0.0035, nP[1] - 0.002, 0], [0.0135 * (kid ? 0.8 : 1), 0.0095, 0.0125], nC, bh, { w: 10, h: 6 });
      for (const s of [-1, 1]) G.ball([nP[0] + 0.001, nP[1] - 0.004, s * 0.0098], [0.009, 0.0066, 0.0062], nC, bh, { w: 7, h: 5 });
      if (!kid) G.ball([(nP[0] + nb[0]) / 2 + 0.0002, (nP[1] + nb[1]) / 2, 0], [0.0085, 0.02, 0.0065], skin, bh, { w: 8, h: 6 });
      const mY = -0.46, lip = lerp(skin, hex(fem ? 0xb04038 : kid ? 0xc05a50 : 0x93503f), 0.72), bM = b1(BN.mouth);
      for (let i = -4; i <= 4; i++) { const z = i * 0.039, p = at(mY + i * i * 0.0042, z, -0.0004); G.ball(p, [0.0042, 0.0037 - Math.abs(i) * 0.0005, 0.0095], lip, bM, { w: 7, h: 4 }); }
      { const p = at(mY - 0.005, 0, -0.0022); G.ball(p, [0.004, 0.0024, 0.013], hex(0x4a1c18), bM, { w: 8, h: 4 }); }
      if (L.old) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const p = at(-0.2 - i * 0.085, s * (0.27 + i * 0.035), 0.0003); G.ball(p, [0.0018, 0.0075, 0.0022], mul(skin, 0.68), bh, { w: 5, h: 4, rot: new ti(s * 0.35, 0, 0) }); }

      // 头发：比头大一圈的壳，没头发的地方缩进头里去，发际线自然就出来了
      const style = L.hair, bun = style === "bun" || style === "braids" || style === "tails";
      const hatOn = cold && !L.nohat && (kid || L.cap || (L.old && !fem));
      const shell = (d) => {
        const [x, y, z] = d, az = Math.atan2(Math.abs(z), x); // 0 正前  π 正后
        let line; // 这个方向上，头发从多高开始
        const side = ss2(0.7, 1.25, az), back = ss2(1.7, 2.3, az);
        if (style === "bald") line = 0.86 - 0.62 * ss2(1.0, 1.5, az) - 0.55 * back;
        else if (style === "bowl") line = 0.3 - 0.42 * side - 0.28 * back + 0.02 * Math.sin(az * 26);
        else if (style === "crop") line = 0.5 - 0.3 * side - 0.5 * back;
        else if (style === "flat") line = 0.56 - 0.38 * side - 0.55 * back;
        else if (style === "bob") line = 0.5 - 0.95 * ss2(0.62, 1.05, az) - 0.35 * back;
        else if (bun && kid) line = 0.36 - 0.2 * side - 0.5 * back + 0.025 * Math.sin(az * 22);
        else line = 0.55 - 0.42 * side - 0.4 * back;
        const k = ss2(line - 0.045, line + 0.045, y) * (L.cap || hatOn ? 1 - ss2(0.38, 0.5, y) : 1);
        const th = (style === "bald" ? 0.004 : style === "flat" || style === "crop" ? 0.009 + 0.008 * Math.max(0, y) : bun ? 0.01 : 0.015 + 0.004 * side) * (1 - 0.25 * (hatOn ? 1 : 0));
        return -0.012 + (th + 0.012) * k;
      };
      G.ball([0, 0, 0], [1, 1, 1], hairC, bh, { w: LOWP ? 26 : 40, h: LOWP ? 18 : 28, k: 6, f: (p, d) => {
        const q4 = face(d, shell(d));
        if (style === "flat" && d[1] > 0.75) q4[1] -= (d[1] - 0.75) * 0.03; // 平头，顶上平一点
        return q4;
      } });
      if (style === "bun") { G.ball([-0.13 * hs, by + 0.005, 0], [0.036, 0.042, 0.047], hairC, bh, { w: 12, h: 8, k: 6 }); G.ball([-0.112 * hs, by + 0.005, 0], [0.014, 0.034, 0.038], hex(L.gray ? 0x3a3a48 : 0x8a2a30), bh, { w: 10, h: 6 }); }
      if (style === "bob") for (const s of [-1, 1]) G.ball([-0.022, by - 0.062, s * 0.079], [0.05, 0.05, 0.018], hairC, bh, { w: 10, h: 7, k: 6 });
      if (style === "braids") for (const s of [-1, 1]) {
        G.ball([-0.045, by - 0.03, s * 0.108], [0.017, 0.017, 0.017], hex(0xd8262a), bh, { w: 8, h: 6 });
        for (let i = 0; i < 6; i++) G.ball([-0.043 + (i % 2 ? 0.004 : -0.004) + i * 0.004, by - 0.056 - i * 0.026, s * (0.113 + 0.002 * i)], [0.0165 - i * 0.0011, 0.0185, 0.0165 - i * 0.0011], hairC, i < 3 ? bh : [[HD, 0.6], [CH, 0.4]], { w: 8, h: 5, k: 6 });
        const yb = by - 0.218;
        for (const t of [-1, 1]) G.ball([-0.02 + t * 0.016, yb, s * 0.124], [0.016, 0.0105, 0.007], hex(0xd8262a), [[HD, 0.6], [CH, 0.4]], { w: 7, h: 5, rot: new ti(0, 0, t * 0.5) });
        G.ball([-0.02, yb - 0.022, s * 0.124], [0.0095, 0.017, 0.0095], hairC, [[HD, 0.6], [CH, 0.4]], { w: 7, h: 5, k: 6 });
      }
      if (style === "tails") for (const s of [-1, 1]) { G.ball([-0.03, by + 0.062, s * 0.1], [0.015, 0.015, 0.015], hex(0xf0c030), bh, { w: 8, h: 6 }); G.ball([-0.04, by + 0.03, s * 0.135], [0.026, 0.05, 0.026], hairC, bh, { w: 9, h: 7, k: 6, rot: new ti(s * -0.35, 0, 0) }); }
      // 冬天的帽子、围巾；大伯平时戴的前进帽
      if (cold && kid) {
        const hc = hex(L.scarf), dk = lerp(hc, hex(L.coat), 0.65);
        G.ball([0, 0, 0], [1, 1, 1], (d) => (d[1] < 0.42 ? dk : hc), bh, { w: 22, h: 16, k: 3, f: (p, d) => { const q4 = face(d, d[1] > 0.2 ? 0.024 + (d[1] < 0.42 ? 0.006 : 0) : -0.02); return q4; } });
        G.ball([0, by + RY + 0.045, 0], [0.034, 0.032, 0.034], hex(0xf6f2ea), bh, { w: 9, h: 7 });
        G.loft([[1.425, 0.1, 0.122], [1.45, 0.108, 0.122], [1.485, 0.1, 0.108], [1.505, 0.082, 0.088]].map(([y, r, z]) => ({ y, x: 0.004, rf: r, rz: z, c: hc, k: 3, b: b1(CH) })), 16, { cap0: false });
        G.loft([[1.2, 0.014, 0.034], [1.3, 0.016, 0.034], [1.45, 0.018, 0.03]].map(([y, r, z]) => ({ y, x: front(y) + 0.012, z: 0.05, rf: r, rz: z, c: hc, k: 3, b: b1(CH) })), 8);
      } else if (L.cap || (cold && L.old && !fem)) {
        const cc = hex(L.cap ? 0x2c3646 : 0x3a3630);
        G.ball([0, 0, 0], [1, 1, 1], cc, bh, { w: 22, h: 14, k: 5, f: (p, d) => { const q4 = face(d, d[1] > 0.36 ? 0.018 : -0.02); if (d[1] > 0.7) q4[1] -= (d[1] - 0.7) * 0.015; return q4; } });
        G.ball([0.108, by + 0.052, 0], [0.05, 0.0065, 0.07], mul(cc, 0.8), bh, { w: 14, h: 4, rot: new ti(0, 0, -0.2) });
      } else if (cold && fem && L.old) { // 头巾
        const hc = hex(0x6a3a44);
        G.ball([0, 0, 0], [1, 1, 1], hc, bh, { w: 24, h: 18, k: 2, f: (p, d) => { const az = Math.atan2(Math.abs(d[2]), d[0]); return face(d, d[1] > 0.52 - 1.5 * ss2(0.55, 1.05, az) ? 0.022 : -0.02); } });
      }
      L.extra && L.extra(G, { hex, BN, CH, HD, b1, mix2, cold, hot, kid, by, front });
      const g = G.geo();
      g.boundingSphere = new ms(new w(0, 0.85, 0), 1.5);
      return g;
    }

    /* ---------- 骨架驱动 ---------- */
    const ID16 = new ft();
    class Body extends B {
      constructor(geo, scale) {
        super(geo, cloth);
        this.isSkinnedMesh = true; this.type = "SkinnedMesh"; this.bindMode = "detached"; this.bindMatrix = ID16; this.bindMatrixInverse = ID16;
        const d = new Float32Array(TW * 6 * 4); for (let i = 0; i < NB; i++) d[i * 16] = d[i * 16 + 5] = d[i * 16 + 10] = d[i * 16 + 15] = 1;
        const t = new ei({ data: d, width: TW, height: 6 }, undefined, 1001, 1001, 1003, 1003, 1023, 1015);
        t.isDataTexture = true; t.generateMipmaps = false; t.flipY = false; t.unpackAlignment = 1; t.needsUpdate = true;
        this.skeleton = { boneTexture: t, boneMatrices: d, update() {}, computeBoneTexture() { return this; } };
        this.scale.setScalar(scale); this.castShadow = true; this.receiveShadow = true;
      }
      raycast() {} // 点击还是认原来那副看不见的骨架
    }
    const ghost = new ji({ visible: false });
    const DN = new w(0, -1, 0), v1 = new w(), v2 = new w(), v3 = new w(), q1 = new mn(), q2 = new mn(), m1 = new ft(), m2 = new ft(), m3 = new ft(), U = new ft(), one = new w(1, 1, 1), e1 = new ti();
    const PPL = [], TALK = {};
    const restT = { [BN.chest]: [0, 0.82, 0] };
    function setBone(p, i, M, jx, jy, jz) { // M 是关节现在的位置姿势；减去静止时关节的位置
      m3.copy(M); const e = m3.elements;
      e[12] -= e[0] * jx + e[4] * jy + e[8] * jz; e[13] -= e[1] * jx + e[5] * jy + e[9] * jz; e[14] -= e[2] * jx + e[6] * jy + e[10] * jz;
      p.body.skeleton.boneMatrices.set(e, i * 16);
    }
    // 两节骨头够一个目标点，返回中间关节的位置
    function ik(a, t, l1, l2, pole, outMid) {
      v3.subVectors(t, a); let d = v3.length(); const D = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.0005);
      v3.divideScalar(d || 1);
      const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
      const pl = v2.copy(pole).addScaledVector(v3, -pole.dot(v3)); if (pl.lengthSq() < 1e-6) pl.set(0, 1, 0); pl.normalize();
      outMid.copy(a).addScaledVector(v3, x * (d > l1 + l2 ? d / (l1 + l2) : 1)).addScaledVector(pl, h);
      return Math.max(1, d / (l1 + l2));
    }
    const mid = new w(), S0 = new w(), HT = new w(), pole = new w(), legM = new ft(), HJ = new w(), AN = new w(), dir = new w();
    const limb = (M, from, to, stretch) => { dir.subVectors(to, from).normalize(); q1.setFromUnitVectors(DN, dir); return M.compose(from, q1, v1.set(1, stretch || 1, 1)); };

    function pose(p, dt, t) {
      const o = p.o, ud = o.userData, s = ud.s, up = ud.upper;
      p.t += dt;
      const L = ud.legs, a0 = L[0].rotation.z, a1 = L[1].rotation.z;
      // 走没走：腿在来回摆
      const da = [(a0 - p.pa[0]) / Math.max(dt, 1e-3), (a1 - p.pa[1]) / Math.max(dt, 1e-3)]; p.pa[0] = a0; p.pa[1] = a1;
      const moving = Math.abs(da[0]) > 0.15 && Math.abs(a0) < 0.75 ? 1 : 0;
      p.walk += (moving - p.walk) * Math.min(1, dt * 10);
      const sit = !!ud.feet || Math.abs(a0) > 1.0 || Math.abs(a1) > 1.0;
      let bend = -up.rotation.z; // 上身前倾多少
      // 站着弯腰干活时膝盖也跟着弯一点，不像折尺
      const crouch = !sit && bend > 0.4 ? Math.min(0.5, (bend - 0.4) * 0.9) : 0;
      p.cr += (crouch - p.cr) * Math.min(1, dt * 6);
      const lt = J.hipY - J.kneeY, ls = J.kneeY - J.ankY, foot = [], kn = [], ank = [], thA = [], shA = [], ftA = [];
      for (let r = 0; r < 2; r++) {
        const a = L[r].rotation.z, z = (r ? 1 : -1) * J.hipZ;
        if (sit) {
          const gl = Math.max(0, -o.position.y / s) + J.ankY; // 地面在哪（按这个人的坐标）
          HJ.set(0, J.hipY, z); AN.set(0.36, Math.min(gl, J.hipY - 0.02), z * 1.25);
          if (J.hipY - gl > 0.62) AN.x = 0.3;
          if (ud.feet) AN.set(ud.feet[r][0], ud.feet[r][1], z * 1.15); // 脚踩在踏板上
          pole.set(0.6, 1, 0); ik(HJ, AN, lt, ls, pole, mid);
          thA[r] = Math.atan2(mid.x - HJ.x, HJ.y - mid.y); shA[r] = Math.atan2(AN.x - mid.x, mid.y - AN.y); ftA[r] = 0;
        } else {
          // 往前迈的那条腿膝盖弯起来，落地的那条几乎伸直
          const fw = da[r] > 0 ? 1 : 0, k = Math.max(0, 1 - (a / 0.42) ** 2);
          const hop = a < -0.45 && p.walk < 0.3;
          const flex = hop ? 1.15 : p.walk * (fw * 0.85 * k + 0.1) + p.cr * 1.5;
          thA[r] = (hop ? 0.15 : Math.max(-0.5, Math.min(0.5, a)) * 0.95) + flex * 0.42; shA[r] = thA[r] - flex; ftA[r] = Math.max(-0.45, Math.min(0.3, shA[r] * 0.35)) * (p.walk > 0.1 ? 1 : 0);
        }
        kn[r] = [Math.sin(thA[r]) * lt, J.hipY - Math.cos(thA[r]) * lt]; ank[r] = [kn[r][0] + Math.sin(shA[r]) * ls, kn[r][1] - Math.cos(shA[r]) * ls]; foot[r] = ank[r][1] - J.ankY + Math.max(0, -ftA[r]) * 0.02;
      }
      const drop = sit ? 0 : -Math.min(foot[0], foot[1]); // 踩实地面
      const sway = Math.sin(p.ph = p.walk > 0.05 ? Math.atan2(a0, 0.4) * 1.5 : 0) * p.walk;
      p.body.position.y = drop * s + (sit ? 0 : 0);
      const breath = Math.sin(t * 1.7 + p.seed) * 0.006;
      // 骨盆
      m1.makeRotationY(sway * 0.08); setBone(p, BN.hip, m1, 0, 0, 0);
      for (let r = 0; r < 2; r++) {
        const z = (r ? 1 : -1) * J.hipZ, zz = sit ? z * 1.12 : z;
        m1.makeRotationZ(thA[r]); m1.setPosition(0, J.hipY, z); setBone(p, BN.th0 + r, m1, 0, J.hipY, z);
        m1.makeRotationZ(shA[r]); m1.setPosition(kn[r][0], kn[r][1], zz); setBone(p, BN.sh0 + r, m1, 0, J.kneeY, z);
        m1.makeRotationZ(ftA[r]); m1.setPosition(ank[r][0], ank[r][1], zz); setBone(p, BN.ft0 + r, m1, 0, J.ankY, z);
      }
      // 上身：跟着骨架的 upper；弯腰越深，背越驼一点
      up.updateMatrix(); U.copy(up.matrix); { const e = U.elements; e[12] /= s; e[13] /= s; e[14] /= s; }
      const old = p.look.old ? 0.1 : 0;
      e1.set(0, -sway * 0.1, -old); m2.makeRotationFromEuler(e1); m2.scale(v1.set(1 + breath * 1.6, 1 + breath * 0.3, 1 + breath * 0.8)); m1.multiplyMatrices(U, m2);
      setBone(p, BN.chest, m1, 0, 0.82, 0);
      const chestM = legM.copy(m1); if (p.cm) p.cm.copy(m1);
      // 头：呼吸、东张西望、说话时点头，走近了看你
      p.lookT -= dt; if (p.lookT < 0) { p.lookT = 1.5 + Math.random() * 4; p.ty = (Math.random() - 0.5) * (p.walk > 0.3 ? 0.3 : 1.1); p.tp = (Math.random() - 0.4) * 0.18; }
      let ty = p.ty, tp = p.tp - bend * 0.35 - old * 0.6;
      const talk = TALK[p.id] > t;
      if (qt || talk) {
        o.worldToLocal(v1.copy(Le.position)); const dx = v1.x, dz = v1.z, dist = Math.hypot(dx, dz), ya = Math.atan2(-dz, dx);
        if (dist < 5 && Math.abs(ya) < 1.5 && !sit || (talk && Math.abs(ya) < 1.5)) { ty = Math.max(-1.05, Math.min(1.05, ya)); tp = Math.max(-0.45, Math.min(0.45, Math.atan2(v1.y / 1 - 1.6 * s, dist))) + bend * 0.7; }
      }
      p.hy += (ty - p.hy) * Math.min(1, dt * 4); p.hp += (tp - p.hp) * Math.min(1, dt * 4);
      const nod = talk ? Math.sin(t * 6.3 + p.seed) * 0.035 : 0;
      e1.set(0, p.hy - 0, p.hp + nod + old, "YZX"); m2.makeRotationFromEuler(e1); m2.setPosition(-0.008, J.neckY + 0.02 - 0.82, 0); m2.scale(v1.setScalar(p.hs));
      m1.multiplyMatrices(chestM, m2); setBone(p, BN.head, m1, -0.008, J.neckY + 0.02, 0);
      const headM = U.copy(m1);
      // 眨眼、张嘴
      p.bl -= dt; if (p.bl < -0.13) p.bl = 1.8 + Math.random() * 4.5;
      const eyeS = p.bl < 0 ? 0.12 : p.look.old ? 0.82 : 1, ey = 1.6 + (p.look.kid ? -0.002 : 0.005);
      m2.makeScale(1, eyeS, 1); m2.setPosition(0.008, ey - J.neckY - 0.02, 0); m1.multiplyMatrices(headM, m2); setBone(p, BN.eye, m1, 0, ey, 0);
            const mo = p.mo !== undefined ? p.mo : talk ? 1 + Math.abs(Math.sin(t * 11 + p.seed)) * 2.6 : 1, my = 1.6 - 0.46 * 0.13;
      m2.makeScale(1, mo, talk ? 0.88 : 1); m2.setPosition(0.008, my - J.neckY - 0.02, 0); m1.multiplyMatrices(headM, m2); setBone(p, BN.mouth, m1, 0, my, 0); if (p.hm) { m2.makeTranslation(0.008, my - J.neckY - 0.02, 0); p.hm.multiplyMatrices(headM, m2); }
      // 胳膊：手去哪，胳膊肘自己找位置
      const lu = J.shY - J.elY, lf2 = J.elY - J.wrY + 0.035;
      up.updateMatrix();
      for (let r = 0; r < 2; r++) {
        const sg = r ? 1 : -1, z = sg * J.shZ, h = ud.hands[r];
        S0.set(0, J.shY - 0.82, z).applyMatrix4(chestM);
        const rest = h.userData.rest, atRest = rest && h.position.distanceToSquared(rest) < 0.0004;
        HT.copy(h.position).divideScalar(s); if (atRest) { HT.x += 0.035; HT.z -= sg * 0.022; HT.y += 0.0; } HT.y += 0.012;
        v1.copy(HT); { m2.copy(up.matrix); const e = m2.elements; e[12] /= s; e[13] /= s; e[14] /= s; HT.applyMatrix4(m2); }
        pole.set(-1, -0.25, sg * 0.35); if (HT.y > S0.y + 0.05) pole.set(-0.3, -0.4, sg * 1);
        const st2 = Math.min(1.25, ik(S0, HT, lu, lf2, pole, mid));
        limb(m1, S0, mid, st2); setBone(p, BN.ua0 + r, m1, 0, J.shY, z);
        const el = AN.copy(mid); limb(m1, el, HT, st2); setBone(p, BN.fa0 + r, m1, 0, J.elY, z);
        q2.copy(q1); dir.subVectors(HT, el).normalize();
        v1.copy(el).addScaledVector(dir, (J.elY - J.wrY) * st2); m1.compose(v1, q2, one); setBone(p, BN.ha0 + r, m1, 0, J.wrY, z);
      }
      p.body.skeleton.boneTexture.needsUpdate = true;
    }

    /* ---------- 给每个人穿上 ---------- */
    const seasonKey = (s) => (s === "winter" || s === "snow" ? "cold" : s === "summer" ? "hot" : "mid");
    const nOld = (id) => 10 + (/^(girl|ukid#1|ukid#3)$/.test(id) ? 2 : 0) + (/^(woman|ucard#1|ucard#3|ucook)$/.test(id) ? 1 : 0);
    for (const id in LOOK) {
      const o = q[id]; if (!o || !o.userData.legs) continue;
      const s = o.userData.s, L = LOOK[id];
      o.userData.legs.forEach((l) => l.children.forEach((m) => (m.material = ghost)));
      let k = 0; for (const c of o.userData.upper.children) { if (k >= nOld(id)) break; if (c.isMesh) { c.material = ghost; c.castShadow = false; k++; } }
      const body = new Body(buildPerson(L, seasonKey(xt)), s);
      o.add(body);
      const p = { id, o, look: L, body, geo: {}, key: seasonKey(xt), t: 0, pa: [0, 0], walk: 0, cr: 0, ph: 0, seed: Math.random() * 9, lookT: Math.random() * 3, ty: 0, tp: 0, hy: 0, hp: 0, bl: Math.random() * 4, hs: L.kid ? (s < 0.68 ? 1.44 : 1.36) : 1.09 };
      p.geo[p.key] = body.geometry; PPL.push(p);
    }
    window.__ppl = (s) => { const k = seasonKey(s); for (const p of PPL) { if (!p.geo[k]) p.geo[k] = buildPerson(p.look, k); p.body.geometry = p.geo[k]; p.key = k; } };
    // 旧的帽子、围巾、短袖不要了
    (window.__x.people || []).forEach((p) => { [p.hat, p.pom, p.scarf, ...(p.sleeves || [])].forEach((m) => m && m.parent && m.parent.remove(m)); (p.arms || []).forEach((a) => (a.material = ghost)); });

    // 说话时嘴会动
    const __Ot0 = Ot;
    Ot = function (id, text, sec, ...r) { TALK[id] = now() + (sec || 2); return __Ot0(id, text, sec, ...r); };

    /* ---------- 鸡、鸭、猪、狗：一只一张皮 ---------- */
    const Z0 = [[0, 1]];
    function hen(cHex, cock) {
      const G = Builder(), c = hex(cHex), dk = c.map((v) => v * 0.55), red = hex(0xc4231c), leg = hex(0xd8a24a);
      const tail = cock ? hex(0x1d2a26) : dk;
      G.ball([0, 0.25, 0], [0.165, 0.115, 0.1], (d) => (d[1] < -0.2 ? c.map((v) => Math.min(1, v * 1.12)) : c), Z0, { w: 14, h: 10, f: (p, d) => { if (d[0] < 0) p[1] += d[0] * d[0] * 0.05; if (d[0] > 0) p[1] += d[0] * d[0] * 0.045; return p; } });
      G.loft([[0.27, 0.1, 0.062, 0.055], [0.34, 0.128, 0.05, 0.043], [0.4, 0.145, 0.036, 0.034], [0.445, 0.152, 0.04, 0.036], [0.475, 0.15, 0.028, 0.026]].map(([y, x, r, z], i) => ({ y, x, rf: r, rz: z, c: cock && i > 0 && i < 3 ? hex(0xc87a28) : c, b: Z0 })), 10);
      for (const s of [-1, 1]) {
        G.ball([-0.02, 0.265, s * 0.088], [0.115, 0.068, 0.024], c.map((v) => v * 0.8), Z0, { w: 10, h: 7, rot: new ti(0, 0, 0.12) });
        G.ball([0.175, 0.452, s * 0.03], [0.007, 0.0075, 0.005], hex(0x120c08), Z0, { w: 6, h: 4 });
        G.ball([0.178, 0.405, s * 0.012], [0.01, 0.02, 0.007], red, Z0, { w: 6, h: 5 });
        G.loft([[0, 0.012], [0.09, 0.009], [0.17, 0.016]].map(([y, r]) => ({ y, x: 0.01, z: s * 0.042, rf: r, rz: r, c: leg, b: Z0 })), 6);
        for (const a of [-0.5, 0, 0.5]) G.ball([0.035, 0.007, s * 0.042 + a * 0.05], [0.032, 0.006, 0.007], leg, Z0, { w: 6, h: 3, rot: new ti(0, -a, 0) });
      }
      G.ball([0.202, 0.436, 0], [0.026, 0.0105, 0.011], leg, Z0, { w: 7, h: 5, rot: new ti(0, 0, -0.2) });
      for (let i = 0; i < 4; i++) G.ball([0.172 - i * 0.018, 0.487 + (i === 1 || i === 2 ? 0.01 : 0) * (cock ? 1.6 : 1), 0], [0.012, (cock ? 0.026 : 0.015), 0.006], red, Z0, { w: 6, h: 4 });
      for (let i = -2; i <= 2; i++) G.ball([-0.175 - (cock ? 0.035 : 0), 0.335 + (cock ? 0.05 : 0), i * 0.016], [cock ? 0.05 : 0.035, cock ? 0.125 : 0.085, 0.011], tail, Z0, { w: 8, h: 6, rot: new ti(i * 0.12, 0, cock ? 0.85 : 0.6) });
      return G.geo(false);
    }
    function duck() {
      const G = Builder(), c = hex(0xf0ede2), o = hex(0xe08a2a);
      G.ball([0, 0.2, 0], [0.225, 0.12, 0.118], c, Z0, { w: 14, h: 10, f: (p, d) => { if (d[0] < -0.3) p[1] += (d[0] + 0.3) ** 2 * 0.13; return p; } });
      G.loft([[0.22, 0.13, 0.07, 0.065], [0.31, 0.175, 0.045, 0.043], [0.41, 0.19, 0.036, 0.036], [0.47, 0.195, 0.046, 0.04], [0.51, 0.19, 0.03, 0.028]].map(([y, x, r, z]) => ({ y, x, rf: r, rz: z, c, b: Z0 })), 10);
      G.ball([0.265, 0.455, 0], [0.055, 0.0125, 0.026], o, Z0, { w: 9, h: 5 });
      for (const s of [-1, 1]) {
        G.ball([-0.03, 0.225, s * 0.1], [0.155, 0.07, 0.026], c.map((v) => v * 0.9), Z0, { w: 10, h: 7 });
        G.ball([0.218, 0.482, s * 0.036], [0.007, 0.0075, 0.005], hex(0x14100c), Z0, { w: 6, h: 4 });
        G.loft([[0, 0.012], [0.1, 0.014]].map(([y, r]) => ({ y, x: 0.01, z: s * 0.05, rf: r, rz: r, c: o, b: Z0 })), 6);
        G.ball([0.04, 0.007, s * 0.05], [0.052, 0.007, 0.034], o, Z0, { w: 8, h: 3 });
      }
      return G.geo(false);
    }
    function pig(cHex) {
      const G = Builder(), c = hex(cHex), pk = c.map((v, i) => Math.min(1, v * [1, 0.8, 0.8][i])), dk = c.map((v) => v * 0.55);
      G.ball([0, 0.34, 0], [0.42, 0.235, 0.215], (d) => (d[1] < -0.55 ? pk : c), Z0, { w: 18, h: 12, f: (p, d) => { p[1] += (1 - d[0] * d[0]) * (d[1] < 0 ? -0.02 : 0.012); return p; } });
      G.ball([0.41, 0.375, 0], [0.165, 0.14, 0.13], c, Z0, { w: 14, h: 10 });
      G.loft([[0, 0.078, 0.07], [0.05, 0.07, 0.066], [0.1, 0.062, 0.06], [0.12, 0.052, 0.052]].map(([y, r, z]) => ({ y, rf: r, rz: z, c: pk, b: Z0, f: (p) => { const y0 = p[1], x0 = p[0]; p[0] = 0.5 + y0; p[1] = 0.335 + x0; } })), 12);
      for (const s of [-1, 1]) {
        G.ball([0.622, 0.338, s * 0.022], [0.005, 0.013, 0.009], dk, Z0, { w: 6, h: 4 });
        G.ball([0.515, 0.44, s * 0.083], [0.012, 0.013, 0.01], hex(0x1a1210), Z0, { w: 6, h: 5 });
        G.ball([0.42, 0.47, s * 0.115], [0.075, 0.07, 0.014], pk, Z0, { w: 9, h: 6, rot: new ti(s * 0.75, s * 0.5, -0.5) });
        for (const x of [-0.24, 0.23]) G.loft([[0, 0.043, dk], [0.035, 0.045, dk], [0.036, 0.046, c], [0.12, 0.05, c], [0.26, 0.085, c]].map(([y, r, k]) => ({ y, x, z: s * 0.125, rf: r, rz: r * 0.9, c: k, b: Z0 })), 8);
      }
      for (let i = 0; i < 9; i++) { const a = i * 0.85; G.ball([-0.425 - i * 0.008, 0.4 + Math.sin(a) * 0.028, Math.cos(a) * 0.028], [0.014, 0.014, 0.014], pk, Z0, { w: 6, h: 4 }); }
      return G.geo(false);
    }
    function dog(cHex, bHex) { // 只做身子和头；腿和尾巴由 dahuang 自己动
      const G = Builder(), c = hex(cHex), w0 = hex(bHex), dk = c.map((v) => v * 0.55);
      G.ball([-0.02, 0.43, 0], [0.33, 0.125, 0.105], (d) => (d[1] < -0.5 ? w0 : c), Z0, { w: 16, h: 10, f: (p, d) => { if (d[0] > 0) p[1] -= 0.02 * d[0] * (d[1] < 0 ? 1.6 : 0.2); else p[1] += (d[1] < 0 ? 0.035 : 0) * -d[0]; return p; } });
      G.loft([[0.42, 0.24, 0.085, 0.08], [0.52, 0.3, 0.075, 0.068], [0.6, 0.345, 0.062, 0.06]].map(([y, x, r, z]) => ({ y, x, rf: r, rz: z, c: (a) => (Math.cos(a) > 0.5 ? w0 : c), b: Z0 })), 10);
      return G.geo(false);
    }
    function dogHead(cHex, bHex) {
      const G = Builder(), c = hex(cHex), w0 = hex(bHex), dk = c.map((v) => v * 0.5);
      G.ball([0, 0.02, 0], [0.105, 0.095, 0.09], c, Z0, { w: 14, h: 10 });
      G.ball([0.1, -0.012, 0], [0.09, 0.043, 0.046], (d) => (d[1] < 0.2 ? w0 : c), Z0, { w: 12, h: 8 });
      G.ball([0.184, 0.008, 0], [0.016, 0.0145, 0.019], hex(0x16110f), Z0, { w: 8, h: 6 });
      G.ball([0.115, -0.047, 0], [0.055, 0.01, 0.024], hex(0xc9686a), Z0, { w: 8, h: 4 });
      for (const s of [-1, 1]) {
        G.ball([0.072, 0.047, s * 0.044], [0.012, 0.0145, 0.0115], hex(0x1a100a), Z0, { w: 8, h: 6 });
        G.ball([0.083, 0.052, s * 0.044], [0.003, 0.0035, 0.0035], [1.5, 1.5, 1.5], Z0, { w: 5, h: 4 });
        G.ball([-0.025, 0.118, s * 0.06], [0.026, 0.056, 0.014], dk, Z0, { w: 8, h: 7, rot: new ti(s * 0.32, 0, 0.12), f: (p, d) => { if (d[1] > 0) { p[0] *= 1 - d[1] * 0.75; p[2] *= 1 - d[1] * 0.5; } return p; } });
      }
      return G.geo(false);
    }
    const cache = {}, BIRDS = [];
    const mk = (key, f) => cache[key] || (cache[key] = f());
    const strip = (o) => { for (const c of [...o.children]) if (c.isMesh) { c.material = ghost; c.castShadow = false; } };
    const wear = (o, g) => { strip(o); const m = new B(g, cloth); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; o.add(m); return m; };
    const hens = [0xf1ead2, 0xa0643a, 0x2e2a28, 0xf1ead2, 0xb8794a, 0xc79a5a, 0x8a5a38, 0xf1ead2];
    let ni = 0;
    for (const id in q) {
      const o = q[id]; if (!o) continue;
      if (/^u?chick(en)?(#\d+)?$/.test(id)) { const cock = id === "chicken#4" || id === "uchick#2", c = cock ? 0x9a3f1c : hens[ni++ % hens.length]; BIRDS.push({ id, m: wear(o, mk("h" + c + cock, () => hen(c, cock))), t: Math.random() * 5, k: 0 }); }
      else if (/^u?duck(#\d+)?$/.test(id)) BIRDS.push({ id, m: wear(o, mk("duck", duck)), t: Math.random() * 5, k: 0, duck: 1 });
      else if (/^(sow|u?piglet|u?pig|usow)(#\d+)?$/.test(id) && o.children.length > 8) { const c = id === "sow" ? 0xd9a48e : 0xe9b9a4; wear(o, mk("p" + c, () => pig(c))); }
      else if (id === "udog") { wear(o, mk("ud", () => dog(0x6a4a30, 0xd8c8ae))); const hd = new B(mk("udh", () => dogHead(0x6a4a30, 0xd8c8ae)), cloth); hd.position.set(0.36, 0.66, 0); hd.castShadow = true; o.add(hd);
        const G = Builder(), c = hex(0x6a4a30); for (const [x, z] of [[0.2, -0.07], [0.2, 0.07], [-0.24, -0.07], [-0.24, 0.07]]) G.loft([[0, 0.03], [0.05, 0.026], [0.2, 0.032], [0.4, 0.055]].map(([y, r]) => ({ y, x, z, rf: r, rz: r * 0.85, c: y < 0.06 ? hex(0xd8c8ae) : c, b: Z0 })), 8); for (let i = 0; i < 7; i++) G.ball([-0.34 - Math.sin(i * 0.4) * 0.09, 0.5 + i * 0.03, 0], [0.032 - i * 0.002, 0.036, 0.032 - i * 0.002], c, Z0, { w: 7, h: 5 }); const lm = new B(G.geo(false), cloth); lm.castShadow = true; o.add(lm); }
    }
    // 大黄：换身子和头，腿、尾巴保留原来的动作
    if (window.__play2 && __play2.DOG) {
      const D = __play2.DOG, g = D.g; for (const c of [...g.children]) if (c.isMesh) c.material = ghost;
      strip(D.head);
      const b = new B(dog(0xc98f45, 0xf0dcb4), cloth), h = new B(dogHead(0xc98f45, 0xf0dcb4), cloth); b.castShadow = h.castShadow = true; b.raycast = h.raycast = () => {}; g.add(b); D.head.add(h); D.head.position.set(0.37, 0.63, 0);
      D.legs.forEach((l, i) => { const G = Builder(), c = hex(0xc98f45); G.loft([[-0.34, 0.03], [-0.3, 0.027], [-0.15, 0.03], [0.05, 0.058]].map(([y, r]) => ({ y, rf: r, rz: r * 0.85, c: y < -0.28 ? hex(0xf0dcb4) : c, b: Z0 })), 8); G.ball([0.015, -0.325, 0], [0.04, 0.018, 0.028], hex(0xf0dcb4), Z0, { w: 8, h: 5 }); strip(l); const m = new B(G.geo(false), cloth); m.castShadow = true; m.raycast = () => {}; l.add(m); });
      const G = Builder(), c = hex(0xc98f45); for (let i = 0; i < 8; i++) G.ball([-Math.sin(i * 0.42) * 0.09 + (i > 4 ? (i - 4) * 0.02 : 0), i * 0.03, 0], [0.036 - Math.abs(i - 3) * 0.003, 0.036, 0.034 - Math.abs(i - 3) * 0.003], i > 6 ? hex(0xf0dcb4) : c, Z0, { w: 8, h: 6 }); strip(D.tail); const tm = new B(G.geo(false), cloth); tm.castShadow = true; tm.raycast = () => {}; D.tail.add(tm);
    }

    /* ---------- 每帧 ---------- */
    let last = now(), fr = 0;
    const vis = (o) => { for (let n = o; n; n = n.parent) if (n.visible === false) return false; return true; };
    const fru = new Da(), pm = new ft(), sph = new ms(new w(), 1.2);
    const prev = __extraTick;
    __extraTick = (dtF) => {
      prev && prev(dtF);
      const t = now(), dt = Math.min(0.1, t - last); last = t; fr++;
      if (window.__pl) return;
      try {
        fru.setFromProjectionMatrix(pm.multiplyMatrices(Le.projectionMatrix, Le.matrixWorldInverse));
        PPL.forEach((p, i) => {
          p.acc = (p.acc || 0) + dt;
          if (!vis(p.o)) return;
          p.o.getWorldPosition(sph.center); sph.center.y += 0.9;
          const d = sph.center.distanceTo(Le.position), inV = fru.intersectsSphere(sph);
          if (!inV && fr % 6 !== i % 6 && fr > 3) return;             // 看不见的少算
          if (d > 30 && LOWP && fr % 3 !== i % 3 && fr > 3) return;  // 远处的隔几帧算一次
          pose(p, p.acc, t); p.acc = 0;
        });
        // 鸡鸭停下来时低头啄食
        for (const b of BIRDS) {
          b.t -= dt; if (b.t < 0) { b.t = 1.2 + Math.random() * 5; b.n = 1 + ((Math.random() * 4) | 0); b.p = 0; }
          const o = q[b.id], mv = b.lx !== undefined && Math.hypot(o.position.x - b.lx, o.position.z - b.lz) > 0.002; b.lx = o.position.x; b.lz = o.position.z;
          const ag = b.a || (b.a = Lt.find((a) => a.id === b.id));
          if (b.n && !mv) { b.p += dt * 2.6 * (ag && ag.feed ? 1.6 : 1); b.k = Math.max(0, Math.sin(Math.min(b.p, b.n) * Math.PI * 2 - 0.6)); if (b.p > b.n) b.n = 0; } else b.k *= 0.8;
          b.m.rotation.z = -b.k * (b.duck ? 0.5 : 0.95); b.m.position.y = b.k * 0.03; b.m.rotation.x = mv ? Math.sin(t * 13 + b.t) * 0.07 : 0;
        }
      } catch (e) { if (!window.__pplErr) { window.__pplErr = String((e && e.stack) || e); console.error(e); } }
    };
    window.__people2 = { PPL, buildPerson, LOOK, TALK, Builder, cloth, Body, hex, BN, NB, pose, seasonKey, dog, hen, duck, quality: (k, f) => { const q0 = QF; QF = k; try { return f(); } finally { QF = q0; } } };
  }
