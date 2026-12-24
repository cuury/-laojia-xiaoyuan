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
      const face = (M, pts, c) => {
        const o = pos.length / 3, v = pts.map((p) => new w(...p).applyMatrix4(M));
        const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
        v.forEach((p) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(...c); });
        for (let i = 1; i < pts.length - 1; i++) idx.push(o, o + i, o + i + 1);
      };
      return {
        n: () => idx.length / 3, face,
        box(M, x0, x1, y0, y1, z0, z1, c, bottom) {
          face(M, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], c); face(M, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], c);
          face(M, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], c); face(M, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], c);
          face(M, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], c); if (bottom) face(M, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], c);
        },
        mesh(mat) { const g = new gt(); g.setAttribute("position", new Qe(pos, 3)); g.setAttribute("normal", new Qe(nor, 3)); g.setAttribute("color", new Qe(col, 3)); g.setIndex(idx); return new B(g, mat); },
      };
    }
    const kitMat = P(0xffffff, { vertexColors: true, roughness: 0.93 });
    kitMat.onBeforeCompile = (sh) => { // 墙面有点深浅，雨水往下淌的痕迹；下雪屋顶白
      sh.uniforms.uSn = kitMat.userData.uSn = { value: 0 };
      sh.vertexShader = "varying vec3 kP, kN;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nkP = (modelMatrix * vec4(position,1.0)).xyz; kN = normalize(mat3(modelMatrix) * normal);");
      sh.fragmentShader = `varying vec3 kP, kN; uniform float uSn;
        float kh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float kn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kh(i),kh(i+vec2(1,0)),f.x),mix(kh(i+vec2(0,1)),kh(i+vec2(1,1)),f.x),f.y);}\n` + sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        { float a = kP.x + kP.z, v = 1.0 - abs(kN.y);
          diffuseColor.rgb *= 0.86 + 0.22 * kn(vec2(a * 0.7, kP.y * 0.8));
          diffuseColor.rgb *= 1.0 - v * 0.26 * smoothstep(0.55, 0.95, kn(vec2(a * 4.0, kP.y * 0.22)));
          diffuseColor.rgb *= 1.0 - v * 0.3 * (1.0 - smoothstep(0.0, 0.9, kP.y));
          if (kN.y > 0.3 && kN.y < 0.99 && uSn < 0.5) diffuseColor.rgb *= 0.86 + 0.2 * step(0.5, fract(a * 2.2 + kP.y * 0.0));
          if (diffuseColor.r > diffuseColor.b * 2.2 && v > 0.8) { // 砖墙：砖缝
            float row = floor(kP.y / 0.085); vec2 bq = vec2(a / 0.26 + 0.5 * mod(row, 2.0), kP.y / 0.085); vec2 bf = abs(fract(bq) - 0.5);
            float fw = fwidth(bq.y) + fwidth(bq.x); float ln2 = max(smoothstep(0.40, 0.46, bf.y), smoothstep(0.455, 0.48, bf.x)) * (1.0 - smoothstep(0.25, 1.0, fw));
            diffuseColor.rgb *= 1.02 + 0.26 * kh(floor(bq)) * (1.0 - smoothstep(0.4, 1.4, fw)) + 0.0; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.38, 0.33), ln2 * 0.6); }
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.88, 0.91), uSn * smoothstep(0.35, 0.6, kN.y)); }`);
    };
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
    // 远处的村子：按原来的位置重新盖
    {
      const K = Kit(), r = rnd(777);
      const old = E.FAR.children.filter((c) => c.isMesh && !c.isInstancedMesh && (c.userData.roof || [0xe9e6de, 0xa8604a, 0xd8d5cd, 0x2e3236].includes(c.material.color && c.material.color.getHex())));
      old.forEach((c) => E.FAR.remove(c));
      for (const s of E.houseSpots) house(K, new ft().makeRotationY(s.yaw).setPosition(s.x, 0, s.z), s.w, s.d, s.h > 6, r, false);
      E.FAR.add(K.mesh(kitMat));
    }
    // 紧挨着的几户邻居：一户一张网格，挡住视线时变半透明
    const NEAR = [];
    {
      const S = 31.75 + 0; const at = [[-11, -1.2, -1.5, 8.5, 1, 1], [st(31.75) + 1.5, st(31.75) + 11, 0, 9, 1, -1], [st(31.75) + 1.5, st(31.75) + 10, 13, 25, 0, -1], [17, 29, 30.5, 38, 1, 0], [-6, 7, -21, -13, 0, 0], [13, 25, -21, -13, 1, 0]];
      E.noBd(); [...Bd.children].forEach((c) => Bd.remove(c));
      const r = rnd(4321);
      for (const [x0, x1, z0, z1, two, ns] of at) {
        const K = Kit(), W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        // ns: 0 门朝南（马路北边那两户朝南就是朝马路）；东西两边的邻居也都朝南
        house(K, new ft().setPosition(cx, 0, cz), W, D, !!two, r, true);
        const m = K.mesh(kitMat); m.castShadow = m.receiveShadow = true; Bd.add(m);
        const gm = new B(m.geometry, new Gt({ vertexColors: true, transparent: true, opacity: 0.22, depthWrite: false })); gm.visible = false; Bd.add(gm);
        yn.push(Object.assign([x0, x1, z0, z1], { id: undefined })); // 邻居的房子不能走穿
        NEAR.push({ m, gm, box: new Zt(new w(x0 - 0.5, 0, z0 - 0.5), new w(x1 + 0.5, two ? 7.2 : 5.2, z1 + 0.5)) });
      }
      const lm = litGeo.mesh(new Gt({ color: 0x55626c, emissive: 0xffc46b, emissiveIntensity: 0, roughness: 0.4 }));
      lm.userData.lit = 1; Bd.parent.add(lm); E.lits.push(lm.material);
      const ray = new zo(), hit = new w();
      ticks.push(() => {
        lm.visible = !X.dio;
        if (X.dio) return;
        for (const n of NEAR) {
          let g = false;
          if (!X.walk && !X.show) { ray.ray.origin.copy(Le.position); ray.ray.direction.copy(Rt.target).sub(Le.position); const L = ray.ray.direction.length(); ray.ray.direction.normalize(); const p = ray.ray.intersectBox(n.box, hit); g = n.box.containsPoint(Le.position) || (!!p && p.distanceTo(Le.position) < L - 1); }
          n.m.visible = !g; n.gm.visible = g;
        }
      });
    }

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
        sh.vertexShader = "varying vec3 gP;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ngP = (modelMatrix * vec4(position,1.0)).xyz;");
        sh.fragmentShader = "varying vec3 gP; uniform vec3 uG; uniform float uGa, uSnG;\n" + YARDS + `
          float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
          float fb(vec2 p){return gn(p)*0.5+gn(p*2.1+3.1)*0.3+gn(p*4.3+7.7)*0.2;}\n` + sh.fragmentShader
          .replace("#include <map_fragment>", `#ifdef USE_MAP
            vec4 t0 = texture2D(map, vMapUv), t1 = texture2D(map, vMapUv, 5.0);
            diffuseColor *= mix(t0, t1, 0.55);
          #endif`)
          .replace("#include <color_fragment>", `#include <color_fragment>
          { vec2 p = gP.xz; float n1 = fb(p * 0.33), n2 = fb(p * 2.7), n3 = gn(p * 38.0);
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
    const FIELDS = new nt(); Ae.add(FIELDS);
    {
      const r = rnd(909);
      const BLOCK = [[-3, -3.2, 36, 30.5], [-13, -4, 0.2, 10.5], [st(31.75), -2.5, st(31.75) + 13, 27], [15, 29, 31, 40], [-8, -23, 28, -11], [-41, 30, 6.5, 64], [-69, 11, -47, 28], [-400, -11.6, 400, -4.2], [-2.5, -6, 7, 1], [-2.2, 28, 3, 40]];
      const free = (x0, z0, x1, z1) => !BLOCK.some((b) => x1 > b[0] && x0 < b[2] && z1 > b[1] && z0 < b[3]) && !E.houseSpots.some((h) => Math.abs(h.x - (x0 + x1) / 2) < h.w / 2 + (x1 - x0) / 2 + 2 && Math.abs(h.z - (z0 + z1) / 2) < h.d / 2 + (z1 - z0) / 2 + 2);
      const plots = [[], []];
      const tryAdd = (x0, z0, x1, z1) => { if (free(x0, z0, x1, z1)) plots[r() < 0.62 ? 0 : 1].push([x0, z0, x1, z1]); else if (x1 - x0 > 5 || z1 - z0 > 5) { const X2 = (x0 + x1) / 2, Z2 = (z0 + z1) / 2; if (x1 - x0 > z1 - z0) { tryAdd(x0, z0, X2 - 0.3, z1); tryAdd(X2 + 0.3, z0, x1, z1); } else { tryAdd(x0, z0, x1, Z2 - 0.3); tryAdd(x0, Z2 + 0.3, x1, z1); } } };
      for (let x = -46; x < 57; ) { const W = 10 + r() * 9; for (let z = -17; z < 72; ) { const D = 8 + r() * 8; tryAdd(x, z, Math.min(57, x + W - 1), Math.min(72, z + D - 1)); z += D; } x += W; }
      const soil = plots.map((ps, k) => {
        const gs = ps.map(([a, b, c, d]) => { const g = new jt(c - a, d - b); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * (c - a) / 8, uv.getY(i) * (d - b) / 8); g.translate((a + c) / 2, 0.012, (b + d) / 2); return g; });
        const m = new B($l(gs), P(0xffffff, { map: E.FAR.children[1].material.map, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 })); m.receiveShadow = true; FIELDS.add(m); return m;
      });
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
      const crops = plots.map((ps, k) => { const pts = []; for (const [a, b, c, d] of ps) { const far = Math.hypot((a + c) / 2 - 5, (b + d) / 2 - 25); const q5 = far > 45 ? 1.5 : 1; for (let z = b + 0.4; z < d - 0.2; z += row * q5) for (let x = a + 0.4; x < c - 0.2; x += step * q5) pts.push([x + (r() - 0.5) * 0.25, z + (r() - 0.5) * 0.12, 0.85 + r() * 0.35]); } return mkInst(pts, k ? 0.95 : 0.8); });
      // 野草：墙根、路边、田埂
      const gp = [], NG = LOW ? 900 : 2600;
      const solid = [[-0.4, -0.4, 33.4, 28.5], [-12, -2.5, -0.8, 9], [st(31.75) + 1, -0.5, st(31.75) + 11.5, 26], [16.5, 30, 29.5, 38.5], [-37, 34.5, 4, 62], [-400, -10.3, 400, -5.1], [-0.5, -5, 6.3, 0.5], [-7, -22, 8, -12.5], [12, -22, 26, -12.5]];
      for (let i = 0, t = 0; i < NG && t < NG * 12; t++) {
        let x, z; const k = r();
        if (k < 0.3) { const s = r() < 0.5 ? -0.75 - r() * 0.5 : 33.7 + r() * 0.6; x = s; z = r() * 29; } else if (k < 0.45) { x = r() * 33; z = 28.8 + r() * 0.7; } else if (k < 0.7) { x = -60 + r() * 130; z = r() < 0.5 ? -4.9 + r() * 1.1 : -10.5 - r() * 1.2; } else { x = -50 + r() * 108; z = -16 + r() * 88; }
        if (solid.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3])) continue;
        if (k >= 0.7 && plots.some((ps) => ps.some((b) => x > b[0] && x < b[2] && z > b[1] && z < b[3]))) continue;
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
        crops.forEach((c, k) => { c.material.color.setHex(S[k][0]); c.material.map = S[k][1]; c.userData.uH.value = S[k][2]; soil[k].material.color.setHex(S[k][3]); });
        grass.material.color.setHex(S[2][0]); grass.userData.uH.value = S[2][1];
      });
      ticks.push(() => { FIELDS.visible = !X.dio; });
    }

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
      const order = [$("bWalk"), $("bOrbit"), $("bSeason"), $("bWeather"), $("bSnowman"), $("bSound"), mem, play.s, tell, more.s];
      order.forEach((n) => n && bar.appendChild(n));
      if (time) small ? more.p.prepend(time) : bar.insertBefore(time, mem);
      const kb = $("bKid"); if (kb) kb.addEventListener("click", closeAll);
      const h = $("help"); if (h) h.textContent = small ? "" : "拖动旋转 · 滚轮缩放 · 右键平移 · 点人、鸡鸭、压水井试试";
    }

    /* ---------- 放回忆、玩游戏时，挡在镜头前的树冠先隐去 ---------- */
    {
      const btns = ["bStory", "bStory2", "bStory3", "bStory4"].map((i) => document.getElementById(i));
      const crowns = [...Nd, ...Od, ...zd].filter((m) => m.isInstancedMesh), hid = new Set(), seg = new w(), v = new w(), c = new w();
      let n = 0;
      ticks.push(() => {
        if (n++ % 6) return;
        const on = !X.walk && !X.dio && (btns.some((b) => /播放中/.test(b.textContent)) || (window.__play2 && __play2.GAME.busy) || X.show);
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
      const add = (x0, z0, x1, z1) => {
        const s = [x0, z0, x1, z1]; WALL.n++;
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
        WALL.H = OUT; for (const id in q) if (q[id] && q[id].visible && !skip.test(id)) { leafy = !/^(gate|garden|uncle)/.test(id); q[id].traverse(cut); }
        // 屋里的床、桌、灶台另放一张表，进了屋才用
        WALL.H = IN; for (const id in q) if (id.startsWith("inside#") && q[id]) { const vis = q[id].visible; q[id].visible = true; q[id].traverse(cut); q[id].visible = vis; }
        WALL.H = OUT;
      };
      const dist = (x, z, H = OUT) => {
        let b = 9;
        for (let i = Math.floor(x - 0.4); i <= Math.floor(x + 0.4); i++) for (let k = Math.floor(z - 0.4); k <= Math.floor(z + 0.4); k++) {
          const l = H.get(i * 4096 + k); if (!l) continue;
          for (const s of l) { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); if (d < b) b = d; }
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
    // 双击地面：绕着路走过去（以前是一下子跳过去）
    let GO = null;
    const FM0 = FM;
    FM = function (n, e) {
      if (!qt || e || Zo) return FM0(n, e);
      const g = Bg(n.x, n.z), P0 = Le.position; if (!g) return FM0(n, e);
      const pts = wd(P0.x, P0.z, [g]), end = pts[pts.length - 1];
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
    ticks.push(() => { if (X.dio && !X.walk && X.hour > 7.6 && X.hour < 16.8) Ae.background = vh; }); // 沙盘白天用素色背景，像摆在桌上
    window.__dbg = { Dr, Rr, IM, free: Wr, hard: (x, z) => isWall(x, z), Sh: (x, z) => Sh(x, z), WALL, grid: wt, wd, yn, tr, door: (i) => Hb(tr[i]), get zo() { return Zo || GO; }, go: (x, z) => FM(new w(x, 0, z), false), get room() { return wi; } };
    let err = 0; const prev = __extraTick;
    __extraTick = (dt) => { prev && prev(dt); for (const f of ticks) try { f(dt); } catch (e) { if (!err) { err = 1; window.__pplErr = String((e && e.stack) || e); console.error(e); } } };
    bn.value = 9.6; bi(9.6); Ms("晴"); hi("autumn"); Ti && !qt && Fd();
  }
