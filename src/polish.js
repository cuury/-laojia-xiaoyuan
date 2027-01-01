  /* ===================== 全面打磨（2026-12）=====================
   * 远树换成叶片、房子重做、院子外面的庄稼和野草、地面细节、晾的衣服、影子、菜单收拢
   */
  {
    const E = window.__env, X = E.X, LOW = sn;
    const now = () => performance.now() / 1000;
    const rnd = (s) => () => ((s = (s * 16807) % 2147483647), (s - 1) / 2147483646);
    const hx = (h) => { const c = new Be(h); return [c.r, c.g, c.b]; };
    const ticks = [], onSeason = [];

    /* ---------- 彩色盒子拼装（一座房子 = 一堆盒子，全村合成一张网格） ---------- */
    function Kit() {
      const pos = [], nor = [], col = [], idx = [];
      const face = (M, pts, c, nn) => { // nn：指定法线（屋檐底下按朝外算光，不然一团黑）
        const o = pos.length / 3, v = pts.map((p) => new w(...p).applyMatrix4(M));
        const n = nn ? new w(...nn).transformDirection(M) : v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
        v.forEach((p) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(...c); });
        for (let i = 1; i < pts.length - 1; i++) idx.push(o, o + i, o + i + 1);
      };
      return {
        n: () => idx.length / 3, face, pos,
        box(M, x0, x1, y0, y1, z0, z1, c, bottom) {
          face(M, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], c); face(M, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], c);
          face(M, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], c); face(M, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], c);
          face(M, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], c); if (bottom) face(M, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], c);
        },
        mesh(mat) { const g = new gt(); g.setAttribute("position", new Qe(pos, 3)); g.setAttribute("normal", new Qe(nor, 3)); g.setAttribute("color", new Qe(col, 3)); g.setIndex(idx); return new B(g, mat); },
      };
    }
    // 岁月感用的一张无缝花纹：红 = 大块斑驳，绿 = 细颗粒，蓝 = 裂缝。有缩略层，远看不闪
    const AGE = (() => {
      const N = LOW ? 256 : 512, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), im = x.createImageData(N, N), d = im.data, r = rnd(6021);
      const lat = (n) => { const g = new Float32Array(n * n); for (let i = 0; i < n * n; i++) g[i] = r(); return (u, v) => { const a = u * n, b = v * n, i = Math.floor(a), j2 = Math.floor(b); let f = a - i, h = b - j2; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); const G = (p1, q1) => g[((q1 % n) + n) % n * n + ((p1 % n) + n) % n]; return (G(i, j2) * (1 - f) + G(i + 1, j2) * f) * (1 - h) + (G(i, j2 + 1) * (1 - f) + G(i + 1, j2 + 1) * f) * h; }; };
      const A = [lat(5), lat(11), lat(23), lat(47), lat(97)], K = 9, cell = []; for (let i = 0; i < K * K; i++) cell.push([r(), r()]);
      const w1 = lat(14), w2 = lat(14);
      for (let j2 = 0; j2 < N; j2++) for (let i = 0; i < N; i++) {
        const u = i / N, v = j2 / N, o = (j2 * N + i) * 4; const big = A[0](u, v) * 0.42 + A[1](u, v) * 0.28 + A[2](u, v) * 0.18 + A[3](u, v) * 0.12, fine = A[3](u, v) * 0.35 + A[4](u, v) * 0.4 + r() * 0.25;
        const cu = (u + (w1(u, v) - 0.5) * 0.07) * K, cv = (v + (w2(u, v) - 0.5) * 0.07) * K, ci = Math.floor(cu), cj = Math.floor(cv); let f1 = 9, f2 = 9; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const q = cell[(((cj + b) % K) + K) % K * K + (((ci + a) % K) + K) % K], e = Math.hypot(ci + a + q[0] - cu, cj + b + q[1] - cv); if (e < f1) { f2 = f1; f1 = e; } else if (e < f2) f2 = e; }
        const crack = Math.max(0, 1 - (f2 - f1) / 0.035) * Math.max(0, Math.min(1, (A[1](u + 0.3, v + 0.6) - 0.34) * 5));
        d[o] = Math.max(0, Math.min(255, (big - 0.5) * 420 + 128)); d[o + 1] = Math.max(0, Math.min(255, (fine - 0.5) * 380 + 128)); d[o + 2] = crack * 255; d[o + 3] = 255; }
      x.putImageData(im, 0, 0); const t = new zs(c); t.wrapS = t.wrapT = ds; t.anisotropy = 8; t.colorSpace = ""; return { value: t };
    })();
    E.AGE = AGE;
    const kitMat = P(0xffffff, { vertexColors: true, roughness: 0.93 });
    kitMat.onBeforeCompile = (sh) => { // 旧房子的样子：墙皮斑驳、掉皮露砖、墙根返潮、雨水淌痕、补过的瓦、瓦上的苔；下雪屋顶白
      sh.uniforms.uSn = kitMat.userData.uSn = kitMat.userData.uSn || { value: 0 }; sh.uniforms.uWet = E.ENVU.uWet; sh.uniforms.uAge = AGE;
      sh.vertexShader = "varying vec3 kP, kN;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nkP = (modelMatrix * vec4(position,1.0)).xyz + vec3(uOrg.x, 0.0, uOrg.y); kN = normalize(mat3(modelMatrix) * normal);");
      sh.fragmentShader = `varying vec3 kP, kN; uniform float uSn, uWet; uniform sampler2D uAge;
        float kh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        vec3 brick(vec2 q, vec3 c, float fade) { float row = floor(q.y / 0.085); vec2 bq = vec2(q.x / 0.26 + 0.5 * mod(row, 2.0), q.y / 0.085), bf = abs(fract(bq) - 0.5); float fw = fwidth(q.x / 0.26) + fwidth(q.y / 0.085), ln2 = max(smoothstep(0.40, 0.46, bf.y), smoothstep(0.455, 0.48, bf.x)) * (1.0 - smoothstep(0.25, 1.0, fw)); float one = kh(floor(bq)); c *= mix(1.12, 0.84 + 0.5 * one, 1.0 - smoothstep(0.4, 1.4, fw)); c = mix(c, vec3(dot(c, vec3(0.4, 0.4, 0.2))) * vec3(1.05, 0.98, 0.9), 0.18 + 0.25 * step(0.8, one)); return mix(c, vec3(0.40, 0.37, 0.32), ln2 * 0.62 + fade); }\n` + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        { float v = 1.0 - abs(kN.y); vec2 kt2 = vec2(-kN.z, kN.x); float a = length(kt2) > 0.2 ? dot(kP.xz, normalize(kt2)) : kP.x + kP.z; // 顺着墙面量，斜着盖的房子砖也不变形
          vec3 c = diffuseColor.rgb; float lum = dot(c, vec3(0.33)), sat = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))) / max(0.02, max(c.r, max(c.g, c.b)));
          vec2 W = v > 0.8 ? vec2(a, kP.y) : kP.xz; float old = 0.55 + 0.9 * texture2D(uAge, kP.xz * 0.0041 + 0.37).r; // 每一片新旧不一样
          vec3 T1 = texture2D(uAge, W * 0.075 + kN.xz * 0.31).rgb, T2 = texture2D(uAge, W * 0.33 + 0.17).rgb;
          if (v > 0.8 && lum > 0.045) {
            bool isBrick = vColor.r > 0.2 && vColor.g > vColor.r * 0.25 && vColor.r > vColor.b * 2.2;
            float run = texture2D(uAge, vec2(a * 0.62, kP.y * 0.035 + 0.4)).r; // 雨水顺墙淌的道子
            float foot = 1.0 - smoothstep(0.05, 0.45 + 1.1 * T1.r * old, kP.y);  // 墙根返潮，上沿不齐
            if (isBrick) { c = brick(vec2(a, kP.y), c, 0.0); c *= 0.78 + 0.42 * T1.r; c = mix(c, vec3(0.50, 0.45, 0.39), 0.42 * smoothstep(0.56, 0.8, T2.r * 0.6 + T1.r * 0.5) * (1.0 - smoothstep(0.3, 1.9, kP.y)) * old); // 返碱发白
              c = mix(c, vec3(0.44, 0.42, 0.38), smoothstep(0.80, 0.84, T1.r + 0.14 * (T2.r - 0.5)) * 0.75); } // 抹过水泥的一块
            else if (sat < 0.24 && lum > 0.16) { // 抹灰、刷白的墙
              c *= 0.84 + 0.26 * T1.r + 0.08 * (T2.g - 0.5); c *= mix(vec3(1.0), vec3(0.94, 0.89, 0.78), 0.55 * smoothstep(0.35, 0.8, T2.r) * old);
              float peel = T1.r * 0.62 + T2.r * 0.3 + 0.24 * (1.0 - smoothstep(0.2, 1.7, kP.y)) + 0.05 * (T2.g - 0.5), th = 0.86 - 0.1 * old; // 掉皮：越靠墙根越多
              float hole = smoothstep(th, th + 0.012, peel), rim = smoothstep(th - 0.03, th, peel) * (1.0 - hole); c *= 1.0 - 0.22 * rim; c = mix(c, brick(vec2(a, kP.y), vec3(0.30, 0.135, 0.085), 0.1) * (0.8 + 0.4 * T2.r), hole);
              c *= 1.0 - 0.5 * T2.b * (1.0 - hole) * smoothstep(0.4, 0.7, T1.r); }
            else c *= 0.8 + 0.32 * T1.r;
            c *= 1.0 - 0.34 * smoothstep(0.52, 0.86, run) * min(1.2, old); c = mix(c, c * vec3(0.52, 0.52, 0.44), foot * 0.72); }
          else if (kN.y > 0.3) { // 屋顶、墙帽
            if (kN.y < 0.99) { vec2 dn = normalize(kN.xz + 1e-5); float up = dot(kP.xz, dn) / max(0.2, kN.y); vec2 tl = vec2(a / 0.23, up / 0.34); float fw = fwidth(tl.x) + fwidth(tl.y), nr = (1.0 - smoothstep(0.5, 1.6, fw)) * step(lum, 0.6);
              if (uSn < 0.5) { c *= mix(0.97, 0.80 + 0.24 * smoothstep(0.08, 0.5, abs(fract(tl.x) - 0.5) * 1.0 + 0.1), nr); c *= mix(1.0, (0.86 + 0.28 * kh(floor(tl))) * (1.0 - 0.3 * smoothstep(0.86, 0.98, fract(tl.y))), nr); }
              c *= 0.80 + 0.42 * T1.r; c = mix(c, c * vec3(1.16, 1.06, 0.9), smoothstep(0.45, 0.75, T2.r) * 0.6); // 晒旧了发黄
              c = mix(c, vec3(dot(c, vec3(0.36))) * vec3(1.32, 1.24, 1.1), smoothstep(0.74, 0.755, T1.r + 0.1 * (texture2D(uAge, floor(tl * vec2(0.25, 0.5)) * 0.13).r - 0.5)) * 0.55); // 换过瓦的一片，颜色不一样
              c = mix(c, vec3(0.15, 0.165, 0.085), 0.5 * smoothstep(0.6, 0.82, T2.r * 0.7 + T2.g * 0.3) * smoothstep(0.5, 0.2, T1.r) * old); // 苔
              c *= 1.0 - 0.2 * smoothstep(0.55, 0.85, texture2D(uAge, vec2(a * 0.4, up * 0.03)).r); }
            else if (sat < 0.24) { c *= 0.76 + 0.36 * T1.r; c = mix(c, c * vec3(0.6, 0.58, 0.5), 0.75 * smoothstep(0.58, 0.72, T1.r * 0.55 + T2.r * 0.5)); c *= 1.0 - 0.6 * T2.b; float ring = abs(T1.r - 0.42); c *= 0.88 + 0.12 * smoothstep(0.0, 0.035, ring); } // 平顶：水渍、裂缝
            else c *= 0.82 + 0.3 * T1.r; }
          diffuseColor.rgb = c;
          diffuseColor.rgb *= 1.0 - uWet * (0.16 + 0.2 * smoothstep(0.1, 0.5, kN.y) + 0.12 * (1.0 - smoothstep(0.0, 1.2, kP.y)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.88, 0.91), uSn * smoothstep(0.35, 0.6, kN.y)); }`);
    };
    kitMat.userData.uSn = kitMat.userData.uSn || { value: 0 };
    onSeason.push((s) => kitMat.userData.uSn && (kitMat.userData.uSn.value = s === "snow" ? 1 : 0));
    const litGeo = Kit();
    // 一座房子：w 宽 d 深，正面朝 +z；two 两层平顶楼，否则瓦房
    function house(K, M, wd2, d, two, r, near) {
      const x = wd2 / 2, z = d / 2, h = two ? 6.2 : 3.2;
      const wall = two ? hx([0xe2ddd0, 0xd9d4c8, 0xe6d9c4, 0xcfd3d0][(r() * 4) | 0]) : hx([0xa4604a, 0x9c5a44, 0xb0705a, 0xd8d0c0][(r() * 4) | 0]);
      const side = two && r() < 0.6 ? hx(0xa86a52) : wall, trim = hx(0xc9c4b8), dark = hx(0x232a30), blue = hx(0x4d6f86), wood = hx(0x5a3a28), red = hx(0xa8281e), door = r() < 0.5 ? hx(0x7a2f26) : hx(0x5a4030);
      K.box(M, -x, x, 0, h, -z, z, side);
      K.box(M, -x, x, 0, h, z, z + 0.04, wall);                    // 正面抹白灰或贴砖
      K.box(M, -x - 0.03, x + 0.03, 0, 0.45, -z - 0.03, z + 0.07, hx(0x8f8a80)); // 墙裙
      const n = Math.max(3, Math.round(wd2 / 3.4)) | 1, bw = wd2 / n;
      const win = (cx, y, ww, hh, zz, back) => {
        const s = back ? -1 : 1, z1 = zz * s, a = (p, q3) => (s > 0 ? [z1 + p, z1 + q3] : [z1 - q3, z1 - p]);
        const lit = r() < 0.4 && !back;
        K.box(M, cx - ww / 2 - 0.08, cx + ww / 2 + 0.08, y - 0.08, y + hh + 0.08, ...a(-0.02, 0.05), trim, true);
        (lit ? litGeo : K).face(M, (s > 0 ? [[-1, 0], [1, 0], [1, 1], [-1, 1]] : [[1, 0], [-1, 0], [-1, 1], [1, 1]]).map(([i, j]) => [cx + (i * ww) / 2, y + j * hh, z1 + s * 0.06]), two ? blue : dark);
        if (near) { K.box(M, cx - 0.025, cx + 0.025, y, y + hh, ...a(0.05, 0.085), two ? hx(0xdfe2e2) : wood); K.box(M, cx - ww / 2, cx + ww / 2, y + hh * 0.66, y + hh * 0.66 + 0.04, ...a(0.05, 0.085), two ? hx(0xdfe2e2) : wood); }
        K.box(M, cx - ww / 2 - 0.14, cx + ww / 2 + 0.14, y - 0.16, y - 0.08, ...a(-0.02, 0.14), trim, true);
      };
      for (let f = 0; f < (two ? 2 : 1); f++) for (let i = 0; i < n; i++) {
        const cx = -x + bw * (i + 0.5), y = f * 3.1;
        if (f === 0 && i === n >> 1) { // 大门、对联
          K.box(M, cx - 0.72, cx + 0.72, 0.1, 2.45, z + 0.02, z + 0.07, trim); K.box(M, cx - 0.6, cx + 0.6, 0.1, 2.3, z + 0.06, z + 0.09, door);
          for (const s of [-1, 1]) K.box(M, cx + s * 0.88 - 0.1, cx + s * 0.88 + 0.1, 0.75, 2.2, z + 0.04, z + 0.055, red); K.box(M, cx - 0.62, cx + 0.62, 2.5, 2.7, z + 0.04, z + 0.055, red);
          K.box(M, cx - 1.1, cx + 1.1, 0, 0.12, z, z + 0.9, hx(0x9a958a));
        } else win(cx, y + 1.0, Math.min(1.5, bw * 0.5), 1.35, z + 0.04);
        if (near && i % 2 === 0) win(cx, y + 1.5, 0.9, 0.9, z, true);
      }
      if (two) {
        K.box(M, -x - 0.12, x + 0.12, 3.0, 3.16, -z - 0.05, z + 0.2, trim, true);
        K.box(M, -x - 0.25, x + 0.25, h, h + 0.16, -z - 0.25, z + 0.55, trim, true);
        const t = 0.12, p0 = h + 0.16, p1 = h + 0.75;
        K.box(M, -x, x, p0, p1, z - t, z, wall); K.box(M, -x, x, p0, p1, -z, -z + t, side); K.box(M, -x, -x + t, p0, p1, -z, z, side); K.box(M, x - t, x, p0, p1, -z, z, side);
        if (r() < 0.6) { K.box(M, x - 2.6, x - 0.3, p0, p0 + 2.1, -z + 0.2, -z + 2.6, side); K.box(M, x - 2.8, x - 0.1, p0 + 2.1, p0 + 2.22, -z, -z + 2.8, trim, true); }
        if (r() < 0.55) { const bx = -x * 0.4; for (const s of [0, 1]) K.box(M, bx + s * 0.9, bx + 0.05 + s * 0.9, p0, p0 + 0.9, 0, 1, hx(0x888888)); K.face(M, [[bx - 0.1, p0 + 0.35, 1.1], [bx + 1.2, p0 + 0.35, 1.1], [bx + 1.2, p0 + 1.3, 0], [bx - 0.1, p0 + 1.3, 0]], hx(0x2a3348)); }
      } else {
        const e = 0.45, ey = h - 0.06, ry = h + d * 0.27, tile = hx([0x55595c, 0x60605e, 0x8f4a38][(r() * 3) | 0]), th = 0.14;
        for (const s of [1, -1]) {
          const q4 = (a, b, c2, d2) => (s > 0 ? [a, b, c2, d2] : [b, a, d2, c2]), zz = s * (z + e);
          K.face(M, q4([-x - e, ey + th, zz], [x + e, ey + th, zz], [x + e, ry + th, 0], [-x - e, ry + th, 0]), tile);
          K.face(M, q4([x + e, ey, zz], [-x - e, ey, zz], [-x - e, ry, 0], [x + e, ry, 0]), tile.map((v) => v * 0.4));
          K.face(M, q4([-x - e, ey, zz], [x + e, ey, zz], [x + e, ey + th, zz], [-x - e, ey + th, zz]), tile.map((v) => v * 0.7));
          const g = s > 0 ? [[x, h, z], [x, h, -z], [x, ry, 0]] : [[-x, h, -z], [-x, h, z], [-x, ry, 0]]; K.face(M, g, side);
          const ex = s * (x + e), t2 = tile.map((v) => v * 0.7);
          K.face(M, s > 0 ? [[ex, ey, z + e], [ex, ry, 0], [ex, ry + th, 0], [ex, ey + th, z + e]].reverse() : [[ex, ey, z + e], [ex, ry, 0], [ex, ry + th, 0], [ex, ey + th, z + e]], t2);
          K.face(M, s > 0 ? [[ex, ry, 0], [ex, ey, -z - e], [ex, ey + th, -z - e], [ex, ry + th, 0]].reverse() : [[ex, ry, 0], [ex, ey, -z - e], [ex, ey + th, -z - e], [ex, ry + th, 0]], t2);
        }
        K.box(M, -x - e, x + e, ry + th - 0.04, ry + th + 0.14, -0.12, 0.12, tile.map((v) => v * 0.8));
        K.box(M, x * 0.55, x * 0.55 + 0.5, h, ry + 0.9, -0.9, -0.45, hx(0x9c5a44));
      }
    }
    // 村子：照卫星图盖（village.js）
    E.noBd(); [...Bd.children].forEach((c) => Bd.remove(c));
    { const a = st(31.75), old = [[-11, -1.2, -1.5, 8.5], [a + 1.5, a + 11, 0, 9], [a + 1.5, a + 10, 13, 25], [17, 29, 30.5, 38], [-6, 7, -21, -13], [13, 25, -21, -13], [31, 43, -21, -13]]; for (let i = yn.length - 1; i >= 0; i--) if (old.some((o) => o.every((v, k) => Math.abs(v - yn[i][k]) < 0.02))) yn.splice(i, 1); }
    const TG = [], TA = [], ticksG = { push: (f) => { ticks.push(f); TG.push(f); } }; // TG：去了姥爷家也要跑的；TA：天色、灯，站在哪边都跑
    const VG = buildVillage({ E, X, LOW, Kit, kitMat, litGeo, ticks, ticksG, ticksA: TA, onSeason, rnd, hx, VIL });
    const LIFE = buildLife({ E, X, LOW, VG, ticks, onSeason, rnd, hx, VIL });
    buildWeeds({ E, X, LOW, VG, LIFE, ticks, onSeason, rnd, hx, uSn: kitMat.userData.uSn, kitMat, VIL });
    buildEra({ E, X, LOW, VG, LIFE, ticks, onSeason, rnd, hx });
    buildCandy({ X, LOW, LIFE, rnd, H: window.__eraX.H });
    buildSnake({ X, LOW, LIFE, rnd, H: window.__eraX.H, K: window.__candy.K });
    buildDung({ X, LOW, LIFE, rnd, H: window.__eraX.H, K: window.__candy.K });

    /* ---------- 远处的树：换成一簇簇叶片 ---------- */
    {
      const c = E.trees.crown, m = new Gt({ color: 0xffffff, map: E.leafTex, alphaTest: 0.42, side: 2, roughness: 0.9 });
      E.swayLeaves(m);
      const g = E.clumpGeo.clone(); g.scale(0.78, 0.85, 0.78); c.geometry = g; c.material = m;
      // 常绿的画实一点，松柏的样子
      E.hills.forEach((h) => (h.userData.mix *= 0.9));
    }

    /* ---------- 地面：深浅、湿痕、野草底色，近看不再是一格格的鹅卵石 ---------- */
    const GU = { uG: { value: new Be(0x7d9a45) }, uGa: { value: 0.6 }, uSnG: { value: 0 } };
    const YARDS = `float inR(vec2 p, vec4 r, float s){ vec2 a = smoothstep(r.xy - s, r.xy + s, p), b = 1.0 - smoothstep(r.zw - s, r.zw + s, p); return a.x*a.y*b.x*b.y; }`;
    for (const m of er) {
      const prev = m.onBeforeCompile;
      m.onBeforeCompile = (sh, r) => {
        prev && prev(sh, r); Object.assign(sh.uniforms, GU);
        sh.vertexShader = "varying vec3 gP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ngP = (modelMatrix * vec4(position,1.0)).xyz + vec3(uOrg.x, 0.0, uOrg.y);");
        sh.fragmentShader = "varying vec3 gP; uniform vec3 uG; uniform float uGa, uSnG;\n" + YARDS + `
          float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
          float fb(vec2 p){return gn(p)*0.5+gn(p*2.1+3.1)*0.3+gn(p*4.3+7.7)*0.2;}\n` + sh.fragmentShader
          .replace("#include <map_fragment>", `#ifdef USE_MAP
            vec4 t0 = texture2D(map, vMapUv), t1 = texture2D(map, vMapUv, 5.0);
            diffuseColor *= mix(t0, t1, 0.55);
          #endif`)
          .replace("#include <color_fragment>", `#include <color_fragment>
          { vec2 p = gP.xz; float n1 = fb(p * 0.33), n2 = fb(p * 2.7), n3 = gn(p * 38.0);
            { float dd = smoothstep(70.0, 330.0, length(vViewPosition)); n1 = mix(n1, 0.5 + 0.5 * (gn(p * 0.035) - 0.5), dd); n2 = mix(n2, 0.5, dd); }
            float fade = 1.0 - smoothstep(6.0, 22.0, length(vViewPosition));
            diffuseColor.rgb *= mix(1.0, 0.8 + 0.4 * n1, 1.0 - 0.6 * uSnG);
            diffuseColor.rgb *= 0.93 + 0.14 * n2; diffuseColor.rgb *= 1.0 + (n3 - 0.5) * 0.16 * fade;
            float yard = max(inR(p, vec4(-1.0, 0.0, 33.4, 28.4), 0.5), inR(p, vec4(-34.5, 38.0, 3.0, 61.5), 1.2));
            float g = (1.0 - yard) * smoothstep(0.34, 0.6, n1 + 0.12 * n2);
            g += yard * 0.14 * smoothstep(0.55, 0.75, n1);
            diffuseColor.rgb = mix(diffuseColor.rgb, uG * (0.75 + 0.5 * n2), clamp(g, 0.0, 1.0) * uGa); }`);
      };
      const k0 = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => ""; m.customProgramCacheKey = () => k0() + "|gr"; m.needsUpdate = true;
    }
    onSeason.push((s) => { const T = { spring: [0x7f9a4c, 0.72], summer: [0x688546, 0.8], autumn: [0x9a8d52, 0.6], winter: [0x94855a, 0.5], snow: [0xf0f2f4, 0.2] }[s]; GU.uG.value.setHex(T[0]); GU.uGa.value = T[1]; GU.uSnG.value = s === "snow" ? 1 : 0; });

    /* ---------- 院子外面：一块块庄稼地、田埂、野草 ---------- */
    const buildFields = ({ VIL, VG, PL = 0, ROOT = Ae, onSeason }) => {
      const FIELDS = new nt(); FIELDS.name = "fields"; ROOT.add(FIELDS);
      const r = rnd(909);
      // 田按卫星图上的位置：麦田/菜地种 0 号，翻过的地一半种 0 号一半种 1 号，荒地长草
      const plots = [[], []], wild = []; let bk = 0;
      for (const f of VIL.F) { const ps = f.slice(1), o = { ps, x0: Math.min(...ps.map((p) => p[0])), x1: Math.max(...ps.map((p) => p[0])), z0: Math.min(...ps.map((p) => p[1])), z1: Math.max(...ps.map((p) => p[1])) }; f[0] === "g" ? plots[0].push(o) : f[0] === "b" ? plots[bk++ % 2].push(o) : f[0] === "m" && wild.push(o); }
      // 庄稼：两片十字交叉的画片，一垄一垄种
      const tex = {};
      const draw = (f) => { const t = Dt((c, s) => { c.clearRect(0, 0, s, s); f(c, s, rnd(12)); }, 128); t.wrapS = t.wrapT = 1001; return t; };
      const blade = (c, x, y, h, lean, wd3, col) => { c.strokeStyle = col; c.lineWidth = wd3; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * 0.2, y - h * 0.6, x + lean, y - h); c.stroke(); };
      const sh = (r2, a, b) => { const v = a + r2() * (b - a); return `rgb(${v | 0},${v | 0},${v | 0})`; };
      tex.grass = draw((c, s, r2) => { for (let i = 0; i < 34; i++) blade(c, s * (0.25 + r2() * 0.5), s, s * (0.35 + r2() * 0.6), (r2() - 0.5) * s * 0.75, 2 + r2() * 2.5, sh(r2, 150, 255)); });
      tex.wheat = draw((c, s, r2) => { for (let i = 0; i < 26; i++) { const x = s * (0.08 + r2() * 0.84), h = s * (0.6 + r2() * 0.3), l = (r2() - 0.5) * s * 0.2; blade(c, x, s, h, l, 2.2, sh(r2, 150, 235)); c.fillStyle = sh(r2, 215, 255); c.beginPath(); c.ellipse(x + l, s - h, 3, 9, l * 0.02, 0, 7); c.fill(); } });
      tex.stub = draw((c, s, r2) => { for (let i = 0; i < 22; i++) blade(c, s * (0.08 + r2() * 0.84), s, s * (0.3 + r2() * 0.35), (r2() - 0.5) * 10, 2.6, sh(r2, 170, 255)); });
      tex.rape = Dt((c, s) => { const r2 = rnd(5); c.clearRect(0, 0, s, s); for (let i = 0; i < 9; i++) { const x = s * (0.12 + r2() * 0.76), h = s * (0.62 + r2() * 0.22), l = (r2() - 0.5) * 20; blade(c, x, s, h, l, 3, "#6f8f45"); for (let k = 0; k < 3; k++) { c.fillStyle = "#7d9c50"; c.beginPath(); c.ellipse(x + (r2() - 0.5) * 22, s - h * (0.2 + k * 0.2), 9, 4, r2() * 3, 0, 7); c.fill(); } for (let k = 0; k < 16; k++) { c.fillStyle = r2() < 0.5 ? "#f5d21e" : "#ffe34d"; c.beginPath(); c.arc(x + l + (r2() - 0.5) * 24, s - h + (r2() - 0.6) * 24, 3.6, 0, 7); c.fill(); } } }, 128);
      tex.corn = draw((c, s, r2) => { for (let i = 0; i < 3; i++) { const x = s * (0.24 + i * 0.26); blade(c, x, s, s * 0.88, 0, 5, sh(r2, 170, 210)); for (let k = 0; k < 7; k++) { const y = s * (0.9 - k * 0.11), d = k % 2 ? 1 : -1; c.strokeStyle = sh(r2, 165, 255); c.lineWidth = 6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + d * s * 0.12, y - s * 0.16, x + d * s * 0.21, y - s * 0.02); c.stroke(); } c.fillStyle = "#fff"; c.fillRect(x - 2, s * 0.03, 4, s * 0.1); } });
      Object.values(tex).forEach((t) => (t.wrapS = t.wrapT = 1001));
      const cross = (w0, h0) => { const a = new jt(w0, h0).translate(0, h0 / 2, 0), b = a.clone().rotateY(Math.PI / 2); const g = $l([a, b]); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return g; };
      const mkInst = (pts, w0) => {
        const uH = { value: 1 };
        const mat = new Gt({ color: 0xffffff, map: tex.grass, alphaTest: 0.4, side: 2, roughness: 1 });
        mat.onBeforeCompile = (s2) => { s2.fragmentShader = s2.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = normalize(vNormal);"); s2.uniforms.uTime = E.U.time; s2.uniforms.uWind = E.U.wind; s2.uniforms.uH = uH; s2.vertexShader = "uniform float uTime, uWind, uH;\n" + s2.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
          transformed.y *= uH; { vec3 ip = vec3(instanceMatrix[3]); float k = position.y * position.y * 0.16 * uWind * min(uH, 1.2); transformed.x += sin(uTime * 1.8 + ip.x * 0.5 + ip.z * 0.3) * k; transformed.z += cos(uTime * 1.5 + ip.z * 0.6) * k * 0.6; }`); };
        const im = new mi(cross(w0, 1), mat, pts.length), o = new tn(), c = new Be();
        pts.forEach(([x, z, s], i) => { o.position.set(x, 0, z); o.rotation.y = r() * 6.28; o.scale.set(s, s, s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setScalar(0.82 + r() * 0.3)); });
        im.frustumCulled = false; im.receiveShadow = true; im.userData.uH = uH; FIELDS.add(im); return im;
      };
      const step = LOW ? 1.05 : 0.62, row = LOW ? 1.0 : 0.72;
      const crops = plots.map((ps, k) => {
        const pts = [];
        for (const o of ps) { // 顺着最长的边一垄一垄种
          let best = 0, an = 0; o.ps.forEach((a, i) => { const b = o.ps[(i + 1) % o.ps.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > best) { best = L; an = Math.atan2(b[1] - a[1], b[0] - a[0]); } });
          const cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2, D = Math.hypot(o.x1 - o.x0, o.z1 - o.z0) / 2, c = Math.cos(an), s2 = Math.sin(an), q5 = LOW ? 2 : 1.55;
          for (let v = -D; v < D; v += row * q5) for (let u = -D; u < D; u += step * q5) { const a = u + (r() - 0.5) * 0.3, b = v + (r() - 0.5) * 0.16, x = cx + c * a - s2 * b, z = cz + s2 * a + c * b; if (VG.inPoly(x, z, o.ps) && !VG.inHouse(x, z) && !VG.inCore(x, z, 0.5) && VG.roadDist(x, z) > 0.7) pts.push([x, z, (k ? 0.95 : 1) * (0.85 + r() * 0.3) * 1.15]); }
        }
        return mkInst(pts, k ? 0.95 : 1.25);
      });
      // 野草：墙根、路边、田埂
      const gp = [], NG = PL ? 0 : LOW ? 900 : 2600;
      const solid = [[-0.4, -0.4, 33.4, 28.5], [-37, 34.5, 4, 62], [-400, -10.3, 400, -5.1], [-0.5, -5, 6.3, 0.5]];
      for (let i = 0, t = 0; i < NG && t < NG * 14; t++) {
        let x, z; const k = r();
        if (k < 0.18) { const s = r() < 0.5 ? -0.75 - r() * 0.5 : 33.7 + r() * 0.6; x = s; z = r() * 29; } else if (k < 0.28) { x = r() * 33; z = 28.8 + r() * 0.7; } else if (k < 0.45) { x = -120 + r() * 240; z = r() < 0.5 ? -4.9 + r() * 1.1 : -10.5 - r() * 1.2; } else if (k < 0.7) { x = -62 + r() * 130; z = -30 + r() * 110; } else { const o = wild[(r() * wild.length) | 0]; x = o.x0 + r() * (o.x1 - o.x0); z = o.z0 + r() * (o.z1 - o.z0); if (!VG.inPoly(x, z, o.ps)) continue; }
        if (solid.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3]) || VG.inHouse(x, z) || VG.roadDist(x, z) < 0.25 || VG.inYard(x, z) || VG.inPoly(x, z, VIL.GD)) continue;
        if (k >= 0.45 && k < 0.7 && (VIL.Y.some((y) => y[5] !== 2 && Math.hypot(y[0] - x, y[1] - z) < y[2] * 0.6) || plots.some((ps) => ps.some((b) => VG.inPoly(x, z, b.ps))))) continue;
        gp.push([x, z, 0.16 + r() * r() * 0.42]); i++;
      }
      const grass = mkInst(gp, 1.1);
      // 院子里墙根零星几丛
      onSeason.push((s) => {
        const S = {
          spring: [[0x9db56a, tex.wheat, 0.5, 0x8a7a5a], [0xffffff, tex.rape, 0.95, 0x8a7a5a], [0x9db866, 0.8]],
          summer: [[0x86a050, tex.wheat, 0.72, 0x7a7050], [0x86a652, tex.corn, 2.1, 0x7a7050], [0x86a052, 1.15]],
          autumn: [[0xd9b75e, tex.stub, 0.2, 0xb59a66], [0xcdb078, tex.corn, 1.9, 0xa08a60], [0xc0a85e, 0.95]],
          winter: [[0x93aa62, tex.wheat, 0.2, 0x857558], [0x8aa05a, tex.grass, 0.24, 0x857558], [0xb5a26c, 0.75]],
          snow: [[0x93aa72, tex.grass, 0.17, 0xe9ebee], [0xc9b58a, tex.stub, 0.2, 0xe9ebee], [0xcdbf98, 0.6]],
        }[s];
        crops.forEach((c, k) => { c.material.color.setHex(S[k][0]); c.material.map = S[k][1]; c.userData.uH.value = S[k][2]; });
        grass.material.color.setHex(S[2][0]); grass.userData.uH.value = S[2][1];
      });
    };
    buildFields({ VIL, VG, onSeason });

    /* ---------- 绳子上晾的：换成衣服、裤子、床单的样子 ---------- */
    if (q.laundry) {
      const lay = q.laundry; const line = (x) => 2.3 - 0.22 * Math.sin((Math.PI * (x - 11.8)) / 14.8) - 0.02;
      const items = []; // 旧的方布片
      lay.traverse((m) => { if (m.isMesh) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, h = b.max.y - b.min.y, d = b.max.z - b.min.z; if (h > 0.25 && d < 0.2) items.push(m); } });
      items.forEach((m) => (m.visible = false));
      const shape = (pts) => { const s = new Lo(pts.map(([x, y]) => new oe(x, y))); const g = new Uo(s, { depth: 0.018, bevelEnabled: false, steps: 1 }); g.translate(0, 0, -0.009); return g; };
      const shirt = [[-0.17, 0], [-0.07, 0], [0, -0.05], [0.07, 0], [0.17, 0], [0.42, -0.2], [0.36, -0.32], [0.21, -0.22], [0.22, -0.68], [-0.22, -0.68], [-0.21, -0.22], [-0.36, -0.32], [-0.42, -0.2]];
      const pants = [[-0.18, 0], [0.18, 0], [0.21, -0.85], [0.05, -0.85], [0, -0.3], [-0.05, -0.85], [-0.21, -0.85]];
      const sheet = [[-0.55, 0], [0.55, 0], [0.55, -0.95], [0.18, -0.98], [-0.18, -0.95], [-0.55, -0.98]], kidS = shirt.map(([x, y]) => [x * 0.7, y * 0.7]);
      const defs = [[12.75, shirt, 0x4a6488], [13.65, pants, 0x3d4350], [14.5, kidS, 0xb8483c], [20.45, sheet, 0xcfa0a4], [21.65, shirt, 0xe4e0d2], [22.5, kidS, 0x7f9a58]];
      const hung = [];
      for (const [x, s, c] of defs) { let g; if (s === sheet) { g = new jt(1.1, 0.96, 16, 6).translate(0, -0.48, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 11) * 0.03 * Math.min(1, -p.getY(i) * 1.5)); g.computeVertexNormals(); } else g = shape(s); const m = new B(g, P(c, { side: 2, roughness: 1 })); m.castShadow = m.receiveShadow = true; const o = new nt(); o.position.copy(lay.worldToLocal(new w(st(0) * 0 + x, line(x) + 0.01, 8.45))); o.add(m); lay.add(o); hung.push({ o, x }); }
      ticks.push(() => { if (!lay.visible) return; const t = now(), k = 0.03 + X.wind * 0.35; for (const h of hung) h.o.rotation.x = Math.sin(t * 1.6 + h.x * 1.3) * k + Math.sin(t * 3.7 + h.x) * k * 0.3 - X.wind * 0.15; });
    }

    /* ---------- 影子：电脑隔帧画；手机上房子和树有影子（隔几秒才画一次），人和动物脚下一团影 ---------- */
    {
      wn.shadowMap.autoUpdate = false;
      if (LOW) { ri.shadow.mapSize.set(1024, 1024); for (const id in q) { const o = q[id]; if (o && (o.userData.legs || /chick|duck|pig|sow|dog|dahuang/.test(id))) o.traverse((m) => (m.castShadow = false)); } }
      let fr = 0, lt = -9, lh = -1, ls = "";
      ticks.push(() => {
        fr++; const t = now(), k = X.season + X.weather + X.dio + (q.uncle ? q.uncle.visible + q.uncle.position.x : "");
        if (!wn.shadowMap.enabled) return;
        if (!LOW) { if (fr % 2 === 0) wn.shadowMap.needsUpdate = true; }
        else if (Math.abs(X.hour - lh) > 0.12 || k !== ls || t - lt > 12) { wn.shadowMap.needsUpdate = true; lh = X.hour; ls = k; lt = t; }
      });
      const ids = Object.keys(q).filter((id) => q[id] && (q[id].userData.legs || /^u?(chicken|chick|duck|piglet|pig|dog)(#\d+)?$|^sow$|^dahuang$/.test(id)));
      const tx = Dt((c, s) => { c.clearRect(0, 0, s, s); const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, "rgba(0,0,0,.75)"); g.addColorStop(0.45, "rgba(0,0,0,.4)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, s, s); }, 64);
      const bg2 = new jt(1, 1); bg2.rotateX(-Math.PI / 2);
      const im = new mi(bg2, new ji({ map: tx, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), ids.length); im.frustumCulled = false; im.renderOrder = 3; Ae.add(im);
      const o = new tn(), v = new w();
      const visible = (n) => { for (; n; n = n.parent) if (!n.visible) return false; return true; };
      ticks.push(() => {
        im.material.opacity = (LOW ? 0.62 : 0.38) * (1 - X.night * 0.5);
        ids.forEach((id, i) => { const n = q[id]; if (!visible(n)) o.scale.setScalar(0); else { n.getWorldPosition(v); const s = n.userData.legs ? 0.62 * n.userData.s : /pig|sow/.test(id) ? 1.1 * n.scale.x : /dog|dahuang/.test(id) ? 0.85 : 0.42; o.position.set(v.x, 0.036, v.z); o.rotation.y = n.rotation.y; o.scale.set(s * (n.userData.legs ? 1 : 1.3), 1, s * 0.8); } o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
        im.instanceMatrix.needsUpdate = true;
      });
    }

    /* ---------- 菜单收拢：常用的露在外面，其余放进「玩一玩」「更多」 ---------- */
    {
      const $ = (s) => document.getElementById(s), bar = $("bar");
      const css = document.createElement("style");
      css.textContent = `
        #bar{gap:7px} .btn{min-height:34px;box-shadow:0 1px 4px rgba(40,30,20,.10)}
        .mwrap{position:relative;display:inline-block}
        .mpop{display:none;position:absolute;top:calc(100% + 8px);left:0;z-index:30;grid-template-columns:repeat(2,minmax(112px,1fr));gap:7px;background:#fffdf8;padding:10px;border-radius:14px;box-shadow:0 8px 28px rgba(0,0,0,.2);white-space:nowrap}
        .mpop.open{display:grid} .mpop .btn{box-shadow:none;text-align:center} .mpop h4{grid-column:1/-1;margin:2px 2px 0;font-size:12px;font-weight:600;color:#8b8073}
        #memMenu .btn{box-shadow:none}
        @media (max-width:700px){
          #bar{flex-wrap:wrap;overflow:visible;padding:8px 8px 0;gap:6px;box-sizing:border-box;width:100%}
          #bar>.btn,#bar>.mwrap>.btn,#bar>span>.btn{padding:7px 11px;font-size:13px;min-height:36px}
          .mpop,#memMenu{position:fixed!important;left:10px!important;right:10px;top:98px!important}
          .mpop{max-height:62vh;overflow:auto} .mpop .btn{min-height:44px;font-size:15px}
          #memMenu .btn{min-height:44px;font-size:15px}
          .mpop .time{grid-column:1/-1;justify-content:center;border:0;background:#f4eee2;padding:8px 12px} .mpop .time input{width:55%}
          #pad{grid-template-columns:repeat(3,58px);bottom:22px} #pad button{height:56px;opacity:.86}
        }`;
      document.head.appendChild(css);
      const menu = (id, label) => { const s = document.createElement("span"); s.className = "mwrap"; s.innerHTML = `<button class="btn" id="${id}">${label}</button><span class="mpop"></span>`; const p = s.lastChild; s.firstChild.onclick = (e) => { e.stopPropagation(); const op = p.classList.contains("open"); closeAll(); if (!op) p.classList.add("open"); }; return { s, p }; };
      const closeAll = () => document.querySelectorAll(".mpop").forEach((p) => p.classList.remove("open"));
      addEventListener("pointerdown", (e) => { if (!e.target.closest(".mwrap")) closeAll(); });
      const play = menu("bPlay", "🎲 玩一玩"), more = menu("bMore", "⋯ 更多");
      const head = (p, t) => { const h = document.createElement("h4"); h.textContent = t; p.appendChild(h); };
      const mv = (p, id) => { const b = $(id); if (b) { p.appendChild(b); return b; } };
      head(play.p, "小时候的游戏"); document.querySelectorAll("#gameMenu [data-g]").forEach((b) => play.p.appendChild(b));
      head(play.p, "院子里"); mv(play.p, "bHunt"); mv(play.p, "bKid"); const g0 = $("bGame"); g0 && g0.parentNode.remove();
      play.p.addEventListener("click", closeAll);
      head(more.p, "看什么"); ["bDio", "bInside", "bUncle", "bAnim", "bLabel"].forEach((i) => mv(more.p, i));
      head(more.p, "其他"); ["bShow", "bEdit", "bInfo"].forEach((i) => mv(more.p, i));
      more.p.addEventListener("click", (e) => { if (/bShow|bEdit|bInfo/.test(e.target.id)) closeAll(); });
      const mem = $("bMem").parentNode, tell = $("bTell"), time = document.querySelector(".time");
      const small = innerWidth <= 700;
      const order = [$("bWalk"), $("bOrbit"), $("bVil"), $("bEra"), $("bSeason"), $("bWeather"), $("bSnowman"), $("bSound"), mem, play.s, tell, more.s];
      order.forEach((n) => n && bar.appendChild(n));
      if (time) small ? more.p.prepend(time) : bar.insertBefore(time, mem);
      const kb = $("bKid"); if (kb) kb.addEventListener("click", closeAll);
      const h = $("help"); if (h) h.textContent = small ? "" : "拖动旋转 · 滚轮放大（指哪儿放大哪儿）· 右键平移 · 点人、鸡鸭、压水井试试";
    }

    /* ---------- 放回忆、玩游戏时，挡在镜头前的树冠先隐去 ---------- */
    {
      const btns = ["bStory", "bStory2", "bStory3", "bStory4", "bStory5", "bStory6", "bStory7"].map((i) => document.getElementById(i));
      const crowns = [...Nd, ...Od, ...zd].filter((m) => m.isInstancedMesh), hid = new Set(), seg = new w(), v = new w(), c = new w();
      let n = 0;
      ticks.push(() => {
        if (n++ % 6) return;
        const on = !X.walk && (btns.some((b) => /播放中/.test(b.textContent)) || (window.__play2 && __play2.GAME.busy) || X.show);
        const want = new Set();
        if (on || (!X.walk && !X.dio)) {
          seg.subVectors(Rt.target, Le.position); const L = seg.length(); seg.normalize();
          for (const m of crowns) {
            if (!m.userData.sph) { m.updateWorldMatrix(true, false); m.computeBoundingSphere(); m.userData.sph = m.boundingSphere.clone(); }
            c.copy(m.userData.sph.center).applyMatrix4(m.matrixWorld);
            const t = Math.max(0, Math.min(L * 0.93, v.subVectors(c, Le.position).dot(seg)));
            if (v.copy(Le.position).distanceTo(c) < m.userData.sph.radius + 1.6) { want.add(m); continue; } // 镜头钻进树冠里了
            if (on && v.copy(Le.position).addScaledVector(seg, t).distanceTo(c) < m.userData.sph.radius * (t < L * 0.75 ? 1.9 : 0.95)) want.add(m);
          }
        }
        { const ids = new Set([...want].map((m) => m.userData.id)); if (ids.size) crowns.forEach((m) => ids.has(m.userData.id) && want.add(m)); } // 叶子隐去，果子也跟着隐
        for (const m of hid) if (!want.has(m)) { m.visible = true; hid.delete(m); }
        for (const m of want) if (m.visible) { m.visible = false; hid.add(m); }
      });
      onSeason.push(() => hid.clear());
    }
    // 春天的花：一簇簇花瓣，不再是小白球
    for (const m of Od) if (m.isInstancedMesh) { const g = E.clumpGeo.clone(); g.scale(1.25, 1.25, 1.25); const c = m.material.color.clone(); m.geometry = g; m.material = new Gt({ color: c, map: E.leafTex, alphaTest: 0.42, side: 2, roughness: 0.9 }); E.swayLeaves(m.material); m.boundingSphere = null; }
    // 晚上的窗户：暖黄，不要一片死白
    ticks.push(() => { for (const m of Oh) if (m.emissiveIntensity > 0.62) m.emissiveIntensity = 0.62; });

    /* ---------- 开场：晴天上午，两家院子都在画面正中 ---------- */
    const Fd0 = Fd;
    Fd = () => {
      Fd0();
      if (innerWidth >= innerHeight && !(q.uncle && !q.uncle.visible)) {
        const u = q.uncle ? q.uncle.position : { x: 0, z: 0 }, a = innerWidth / innerHeight, k = Math.max(1, 1.62 / a);
        Rt.target.set(-1.5 + u.x * 0.5, 0, 28.5 + u.z * 0.5); Le.position.set(Rt.target.x + 38 * k, 89 * k, Rt.target.z + 88 * k); Le.fov = 30; Le.updateProjectionMatrix();
      }
    };

    /* ---------- 自己走进院子：不穿墙、不穿篱笆、不穿拖拉机 ----------
     * 在膝盖、腰、头三个高度把场景横着切一刀，得到所有墙的平面线条；离线条太近就不让再往前走 */
    const WALL = { H: new Map(), key: "", n: 0 }, OUT = WALL.H, IN = new Map();
    {
      const skip = /^(man|woman|boy|girl|chicken|duck|sow|piglet|dog|ukid|ucard|ucook|usweep|uelder|ucart|udog|uchick|uduck|upig|dahuang|laundry|linecorn|festdecor|crops|seedling|yard|road|inside|walkupper)/;
      const v = [new w(), new w(), new w()], hs = [0.5, 1.0, 1.45], box = new Zt();
      const add = (x0, z0, x1, z1, tg) => {
        const s = [x0, z0, x1, z1, tg]; WALL.n++;
        for (let i = Math.floor(Math.min(x0, x1)); i <= Math.floor(Math.max(x0, x1)); i++) for (let k = Math.floor(Math.min(z0, z1)); k <= Math.floor(Math.max(z0, z1)); k++) { const c = i * 4096 + k, l = WALL.H.get(c); l ? l.push(s) : WALL.H.set(c, [s]); }
      };
      const build = () => {
        const at = (o) => (o ? o.position.x.toFixed(1) + "," + o.position.z.toFixed(1) + o.visible : "");
        const key = [xt, wt.lastEdit, at(q.uncle), at(q.tractor)].join("|");
        if (key === WALL.key) return;
        WALL.key = key; OUT.clear(); IN.clear(); WALL.n = 0; Ae.updateMatrixWorld(true);
        let leafy = false; // 树叶可以拨开走，铁门和菜园的网不行
        const cut = (m) => {
          if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.geometry || (m.material && (m.material.visible === false || (leafy && m.material.alphaTest > 0)))) return;
          for (let o = m; o; o = o.parent) if (!o.visible) return;
          m.geometry.boundingBox || m.geometry.computeBoundingBox(); box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
          if (box.max.y < 0.5 || box.min.y > 1.45 || box.max.x - box.min.x > 200) return;
          const P2 = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : P2.count;
          for (let i = 0; i < n; i += 3) {
            for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P2, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld);
            if (Math.max(v[0].y, v[1].y, v[2].y) < 0.5 || Math.min(v[0].y, v[1].y, v[2].y) > 1.45) continue;
            for (const h of hs) {
              let c = 0, x0 = 0, z0 = 0, x1 = 0, z1 = 0;
              for (let k = 0; k < 3; k++) {
                const a = v[k], b = v[(k + 1) % 3];
                if (a.y < h !== b.y < h) { const t = (h - a.y) / (b.y - a.y), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; if (c++) { x1 = x; z1 = z; } else { x0 = x; z0 = z; } }
              }
              if (c === 2 && Math.hypot(x1 - x0, z1 - z0) > 0.015) add(x0, z0, x1, z1);
            }
          }
        };
        WALL.H = OUT; for (const g of VG.SEGS) add(g[0], g[1], g[2], g[3], g[4]); // 第五个数：1 小时候还没有的，2 只有小时候有的
        for (const id in q) if (q[id] && q[id].visible && !skip.test(id)) { leafy = !/^(gate|garden|uncle)/.test(id); q[id].traverse(cut); }
        // 屋里的床、桌、灶台另放一张表，进了屋才用
        WALL.H = IN; for (const id in q) if (id.startsWith("inside#") && q[id]) { const vis = q[id].visible; q[id].visible = true; q[id].traverse(cut); q[id].visible = vis; }
        WALL.H = OUT;
      };
      const dist = (x, z, H = OUT) => {
        let b = 9; const no = window.__era > 0.5 ? 1 : 2;
        for (let i = Math.floor(x - 0.4); i <= Math.floor(x + 0.4); i++) for (let k = Math.floor(z - 0.4); k <= Math.floor(z + 0.4); k++) {
          const l = H.get(i * 4096 + k); if (!l) continue;
          for (const s of l) { if (s[4] === no) continue; const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); if (d < b) b = d; }
        }
        return b;
      };
      const Sh0 = Sh, RAD = 0.22;
      Sh = (x, z) => {
        build();
        const p = Le.position, H = window.__room ? IN : OUT, R = window.__room ? 0.15 : RAD, d = dist(x, z, H);
        // 已经贴着墙（比如东西刚挪过来）：只许往外走
        if (d < R) { const d0 = Math.hypot(p.x - x, p.z - z) < 0.6 ? dist(p.x, p.z, H) : 9; return !(d0 < R && d > d0 && d > 0.05); }
        return Sh0(x, z);
      };
      WALL.dist = dist; WALL.build = build;
    }

    /* ---------- 点门进屋：先绕到门口，再从门里进去（以前是直着飘过去，会穿墙） ---------- */
    Hb = function (n) {
      if (Zo) return;
      const e = wi === n.room, main = n.room === "main", P0 = Le.position;
      const outP = main ? [n.c.x, n.z + 0.95] : [26.3, 9.35], inP = main ? [n.c.x, n.z - 1.5] : [28.6, 9.4];
      const goal = e ? inP : outP, last = e ? outP : inP;
      // 已经在门的正前方就直接进；否则先走到门口
      const front = main ? Math.abs(P0.x - n.c.x) < 0.35 && Math.abs(P0.z - n.z) < 2 : Math.abs(P0.z - 9.35) < 0.25 && Math.abs(P0.x - 27.2) < 2;
      const pts = front ? [] : wd(P0.x, P0.z, [goal]);
      const line = [[P0.x, P0.z], ...pts, ...(!front && Math.hypot(pts[pts.length - 1][0] - goal[0], pts[pts.length - 1][1] - goal[1]) > 0.1 ? [goal] : []), last];
      const cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
      const L = cum[cum.length - 1];
      Zo = { t: 0, dur: Math.max(1.1, Math.min(4.5, L / 2.8)), line, cum, L, d: n, leaving: e, yaw: main ? (e ? Math.PI : 0) : e ? Math.PI / 2 : -Math.PI / 2 };
    };
    const Nb0 = Nb;
    Nb = function (dt) {
      const z = Zo;
      if (!z || !z.line) return Nb0(dt);
      Zo = null; { const keep = wi; wi = null; Nb0(dt); wi = keep; } // 门扇照旧开合
      z.t += dt;
      const n = z.line.length, k = Math.min(1, z.t / z.dur), s = z.L * (k * k * (3 - 2 * k)), last = z.cum[n - 2];
      let i = 1; while (i < n - 1 && z.cum[i] < s) i++;
      const a = z.line[i - 1], b = z.line[i], u = Math.min(1, (s - z.cum[i - 1]) / Math.max(1e-6, z.cum[i] - z.cum[i - 1]));
      Le.position.set(a[0] + (b[0] - a[0]) * u, 1.6, a[1] + (b[1] - a[1]) * u);
      const yaw = s > last - 0.8 || Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.3 ? z.yaw : Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
      vi = Sc(vi, yaw, Math.min(1, dt * 5));
      if (!z.opened && s > last - 1.6) { // 快到门口，门先打开
        z.opened = true; z.d.target = 1; z.d.auto = 0;
        if (Un && Re) Dn(Mn(z.d.c, Re.master), Re.ac.currentTime + 0.02, 0.5, "triangle", 0, 0, 0.08, { bp: 700, q: 5, curve: new Float32Array([320, 380, 300, 420, 350]) });
      }
      if (!z.leaving && wi !== z.d.room && s > last - 0.4) { wi = z.d.room; window.__room = wi; iu = z.d; sx(true); }
      if (wi) { Es.position.set(Le.position.x, 2.15, Math.min(Le.position.z, wi === "main" ? 5.2 : 11.5)); Es.intensity = 5 + oa * 4; }
      if (k >= 1) { if (z.leaving) { Cd(); if (z.d.mesh) z.d.target = 0; } } else Zo = z;
    };
    /* ---------- 放大缩小：鼠标指着哪儿、两指捏在哪儿，就朝哪儿放大（原来只朝画面正中） ---------- */
    { const el = wn.domElement, ray = new zo(), nd = new oe(), P9 = new w(), tp = new Map(); let ZP = null, HP = null, HT = 0, HX = 0, HY = 0; ray.camera = Le;
      const solid = (o, out) => { if (!o.visible) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && !o.material.transparent && o.geometry.attributes.position && o.geometry.attributes.position.count > 20) out.push(o); if (o.name !== "life" && o.name !== "weeds" && o.name !== "fields") for (const c of o.children) solid(c, out); }; // 房子、院墙这些实在的东西；人、草、树叶不算
      const first = (far) => { const l = []; solid(Ae, l); ray.far = far; const h = ray.intersectObjects(l, false)[0]; ray.far = Infinity; return h ? h.point.clone() : null; };
      const mark = (x, y) => { const b = el.getBoundingClientRect(); ZP = { x: ((x - b.left) / b.width) * 2 - 1, y: 1 - ((y - b.top) / b.height) * 2, t: performance.now() + 260 }; };
      const hit = (r0) => { ray.setFromCamera(nd.set(ZP ? ZP.x : 0, ZP ? ZP.y : 0), Le); const o = ray.ray.origin, d = ray.ray.direction, h = 1.2 - o.y; let t = d.y < -0.02 ? h / d.y : 1e9; const mx = r0 * 2.2; if (!(t > 0) || t > mx) t = mx; P9.copy(o).addScaledVector(d, t); const nw = performance.now(); if (!HP || nw - HT > 400 || Math.abs(ray.ray.direction.x - HX) + Math.abs(ray.ray.direction.z - HY) > 0.06) { const q9 = r0 < 420 ? first(t + 1) : null; HP = q9 || P9.clone(); } HT = nw; HX = ray.ray.direction.x; HY = ray.ray.direction.z; return HP; }; // 指着天边时别一下子飞出去太远
      el.addEventListener("wheel", (e) => mark(e.clientX, e.clientY), { capture: true, passive: true });
      const mv = (e) => { if (e.pointerType !== "touch" || !tp.has(e.pointerId)) return; tp.set(e.pointerId, [e.clientX, e.clientY]); if (tp.size === 2) { const [a, b] = [...tp.values()]; mark((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } };
      el.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") { tp.set(e.pointerId, [e.clientX, e.clientY]); mv(e); } }, { capture: true, passive: true }); el.addEventListener("pointermove", mv, { capture: true, passive: true }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(n, (e) => tp.delete(e.pointerId), { capture: true, passive: true });
      const u0 = Rt.update; Rt.update = function (...a) { const ok = ZP && performance.now() < ZP.t && !X.walk && !hn && !X.show, r0 = ok ? Le.position.distanceTo(Rt.target) : 0; let p = null; if (ok) { Le.updateMatrixWorld(); p = hit(r0); } const res = u0.apply(this, a); if (ok && r0 > 0) { const k = Le.position.distanceTo(Rt.target) / r0; if (Math.abs(k - 1) > 1e-4) { const f = 1 - k, sx = (p.x - Rt.target.x) * f, sz = (p.z - Rt.target.z) * f, y0 = Rt.target.y, sy = (k < 1 ? y0 + (Math.min(8, p.y) - y0) * f : y0 / k) - y0; /* 往近处放大，眼睛也抬到指着的那么高；往回缩再落下来 */ Rt.target.x += sx; Rt.target.z += sz; Rt.target.y += sy; Le.position.x += sx; Le.position.z += sz; Le.position.y += sy; Le.updateMatrixWorld(); } } return res; };
      el.addEventListener("dblclick", (e) => { if (X.walk || hn || X.show || Kt) return; mark(e.clientX, e.clientY); const r0 = Le.position.distanceTo(Rt.target); Le.updateMatrixWorld(); const p = hit(r0).clone(); ZP = null; if (!window.__pl && VG.inCore(p.x, p.z, 0)) return; /* 自家院里点东西是看说明 */ const d = Le.position.clone().sub(Rt.target).multiplyScalar(Math.max(11, r0 * 0.42) / r0); p.y = Math.max(0.8, Math.min(7, p.y)); HP = null; VG.flyTo(p.clone().add(d), p, 1.1); });
      window.__zoomAt = mark; }
    // 双击地面：绕着路走过去（以前是一下子跳过去）
    let GO = null;
    const FM0 = FM;
    FM = function (n, e) {
      if (!qt || e || Zo) return FM0(n, e);
      const g = Bg(n.x, n.z), P0 = Le.position; if (!g) return FM0(n, e);
      const inG = (x, z) => x > wt.x0 + 1 && x < wt.x0 + wt.nx * wt.cs - 1 && z > wt.z0 + 1 && z < wt.z0 + wt.nz * wt.cs - 1;
      let pts;
      if (inG(P0.x, P0.z) && inG(g[0], g[1])) pts = wd(P0.x, P0.z, [g]);
      else { const L = Math.hypot(g[0] - P0.x, g[1] - P0.z), ux = (g[0] - P0.x) / L, uz = (g[1] - P0.z) / L; let d = 0; while (d + 0.2 < L && !Sh(P0.x + ux * (d + 0.2), P0.z + uz * (d + 0.2))) d += 0.2; if (d < 0.5) return true; pts = [[P0.x + ux * d, P0.z + uz * d]]; g[0] = pts[0][0]; g[1] = pts[0][1]; }
      const end = pts[pts.length - 1];
      if (!end || Math.hypot(end[0] - g[0], end[1] - g[1]) > 0.6) return FM0(n, e); // 走不到的地方才直接过去
      const line = [[P0.x, P0.z], ...pts], cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
      GO = { line, cum, L: cum[cum.length - 1], t: 0, dur: Math.max(0.6, Math.min(6, cum[cum.length - 1] / 3.2)) };
      return true;
    };
    ticks.push((dt) => {
      if (!GO) return;
      if (!qt || Zo || Object.values(En).some(Boolean)) { GO = null; return; } // 自己按了走路键就听自己的
      const z = GO, n = z.line.length; z.t += dt;
      const k = Math.min(1, z.t / z.dur), s = z.L * (k * k * (3 - 2 * k)); let i = 1; while (i < n - 1 && z.cum[i] < s) i++;
      const a = z.line[i - 1], b = z.line[i], u = Math.min(1, (s - z.cum[i - 1]) / Math.max(1e-6, z.cum[i] - z.cum[i - 1]));
      Le.position.set(a[0] + (b[0] - a[0]) * u, 1.6, a[1] + (b[1] - a[1]) * u);
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.3) vi = Sc(vi, Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), Math.min(1, dt * 4));
      if (k >= 1) GO = null;
    });

    // 院子里的雪人：谁走到跟前都从旁边绕过去，不从身上穿
    ticks.push(() => { const o = q.snowman; if (!o || !o.visible) return; for (const id of ["man", "woman", "boy", "girl", "dahuang"]) { const g = q[id]; if (!g || !g.visible) continue; const dx = g.position.x - 12.4, dz = g.position.z - 12.3, d = Math.hypot(dx, dz); if (d < 0.74) { const k = 0.74 / Math.max(d, 0.02); g.position.x = 12.4 + (d < 0.02 ? 0.74 : dx * k); g.position.z = 12.3 + dz * k; } } });
    // 家里人进出正屋：走到跟前门就开，过去了再关上
    ticks.push(() => {
      for (const d of tr) {
        if (d.room !== "main" || (wi === "main" && iu === d) || (Zo && Zo.d === d)) continue;
        let near = false;
        for (const id of ["man", "woman", "boy", "girl"]) { const o = q[id]; if (o && o.visible && Math.abs(o.position.x - d.c.x) < 0.5 && o.position.z > 5.9 && o.position.z < 7.7) near = true; }
        if (near && d.target < 1) { d.target = 1; d.auto = 1; } else if (!near && d.auto) { d.auto = 0; d.target = 0; }
      }
    });
    onSeason.push(() => { wt.dirty = true; });
    { const Ms0 = Ms; Ms = function (...a) { const r = Ms0(...a); wt.dirty = true; return r; }; } // 下雪堆了雪人，也要绕着走
    wt.dirty = true;

    /* ---------- 换季、每帧 ---------- */
    const hi2 = hi;
    hi = function (n) { hi2(n); onSeason.forEach((f) => { try { f(n); } catch (e) { console.warn(e); } }); };
    // 天擦黑、天蒙蒙亮：远山不能比天边还亮
    { const lum = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11, mx = new Be(); ticksG.push(() => { if (X.dio) return; const U9 = (window.__pl ? P2.b.V : VG).WU; mx.copy(U9.uSkyH.value).lerp(U9.uSkyZ.value, 0.62); const l = lum(mx); for (const h of E.hills) { const c = h.material.color, k = lum(c); if (k > l * 0.9) { const t = Math.min(1, (k / Math.max(1e-4, l) - 0.9) * 2.5); c.lerp(mx, t).multiplyScalar(1 - t * (0.42 - 0.25 * h.userData.mix)); } } }); }
    ticksG.push(() => { if (X.dio && !X.walk && X.hour > 7.6 && X.hour < 16.8) Ae.background = vh; }); // 沙盘白天用素色背景，像摆在桌上
    // 手机：不动的小块并起来画；透明的双面片只画一遍
    window.__bat = buildBatch({ ticks, ids: Object.keys(q) }); if (LOW) { Ae.traverse((o) => { const m = o.material; if (m && !Array.isArray(m) && m.transparent && m.side === 2) m.forceSinglePass = true; }); }
    ticks.push(() => LfUp());
    // 院里院外的大树：镜头离得远，叶子片少画一半、每片大一点，看着一样
    { const TL = [], far = new Map(), r6 = rnd(606), fg = (g) => { let f = far.get(g); if (!f) { f = g.clone(); f.scale(1.38, 1.38, 1.38); far.set(g, f); } return f; }; let n6 = 0, got = false;
      const find = () => { for (const id of Object.keys(q)) { if (!/^u?(poplar|pear|jujube|persimmon|tree|bigtree)/.test(id)) continue; q[id] && q[id].traverse((m) => { if (!m.isInstancedMesh || m.count < 300 || m.geometry.attributes.position.count > 80) return; const A = m.instanceMatrix.array, C = m.instanceColor && m.instanceColor.array; for (let i = m.count - 1; i > 0; i--) { const j = (r6() * (i + 1)) | 0; for (let k = 0; k < 16; k++) { const t = A[i * 16 + k]; A[i * 16 + k] = A[j * 16 + k]; A[j * 16 + k] = t; } if (C) for (let k = 0; k < 3; k++) { const t = C[i * 3 + k]; C[i * 3 + k] = C[j * 3 + k]; C[j * 3 + k] = t; } } m.instanceMatrix.needsUpdate = true; if (C) m.instanceColor.needsUpdate = true; if (!m.boundingSphere) m.computeBoundingSphere(); TL.push({ m, n: m.count, g: m.geometry, f: false, c: new w() }); }); } };
      ticks.push(() => { if (n6++ % 8) return; if (!got) { if (n6 < 60) return; got = true; find(); } for (const t of TL) { t.c.copy(t.m.boundingSphere.center).applyMatrix4(t.m.matrixWorld); const d = t.c.distanceTo(Le.position), f = d > (t.f ? 50 : 56); if (f === t.f) continue; t.f = f; if (!f) { t.m.geometry = t.g; t.m.count = t.n; } else { t.m.geometry = fg(t.g); t.m.count = Math.ceil(t.n * 0.52); } } }); window.__TL = TL; }
    window.__dbg = { Dr, Rr, IM, free: Wr, hard: (x, z) => isWall(x, z), Sh: (x, z) => Sh(x, z), WALL, VG, grid: wt, wd, yn, tr, door: (i) => Hb(tr[i]), get zo() { return Zo || GO; }, go: (x, z) => FM(new w(x, 0, z), false), get room() { return wi; } };
    let err = 0; const prev = __extraTick;
    const run9 = (l, dt) => { for (const f of l) try { f(dt); } catch (e) { if (!err) { err = 1; window.__pplErr = String((e && e.stack) || e); console.error(e); } } };
    __extraTick = (dt) => { prev && prev(dt); run9(P2.pre, dt); run9(window.__pl ? P2.ticks() : ticks, dt); run9(P2.post, dt); };
    const P2 = buildPlace({ E, X, LOW, Kit, kitMat, litGeo, rnd, hx, VG, LIFE, TG, TA, buildFields });
    bn.value = 9.6; bi(9.6); Ms("晴"); hi("autumn"); Ti && !qt && Fd(); VG.intro();
  }
