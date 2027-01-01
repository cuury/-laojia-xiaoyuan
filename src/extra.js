  /* ===================== 老家小院 · 增强包 (extra.js) =====================
   * 这段代码在构建时插进主程序的最后（同一个作用域），所以能直接用主程序里的变量。
   * 主程序是从压缩版恢复的，变量名是短名，对照表：
   *   场景 Ae  相机 Le  渲染器 wn  后期 kr  手机低配 sn  沙盘模式 Ti  走进院子 qt
   *   季节 xt('spring'|'summer'|'autumn'|'winter'|'snow')  天气 Xt('晴'...)  雨量 Bt  下雪 _s
   *   夜色 oa(0..1)  钟点 qh  做饭时段 Wg  晨雾 Ar  风 oi  声音 Re / 开关 Un  放映中 Nt
   *   物体表 q  静态网格 Oi  窗户发光材质 Oh  灯 Vg  树叶 Nd  地面 ss  雾/背景色 Nh  换季 hi
   *   声音工具：Mn(位置,总线)=声像器  Dn=振荡器音  Zr=噪声音  Xo=动物声  Dt=画布贴图  P=材质  $l=合并几何体
   *   three：B Mesh  gt BufferGeometry  Qe Float32BufferAttribute  _r Points  nt Group  mi InstancedMesh
   *          tn Object3D  ti Euler  mn Quaternion  ft Matrix4  w Vector3  Be Color  ji MeshBasicMaterial
   *          Gt MeshStandardMaterial  ni ShaderMaterial  xr LineSegments  Ns LineBasicMaterial
   *          xe Box  ce Cylinder  cn Cone  qe Sphere  jt Plane  Pn Icosahedron  zo Raycaster
   */
  var __extraTick;
  {
    const X = {
      get dio() { return Ti; }, get walk() { return qt; }, get season() { return xt; }, get weather() { return Xt; },
      get rain() { return Bt; }, get snow() { return _s; }, get night() { return oa; }, get hour() { return qh; },
      get cook() { return Wg; }, get mist() { return Ar; }, get wind() { return oi; }, get show() { return Nt; },
    };
    const LOW = sn;
    const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647), (seed - 1) / 2147483646);
    const clamp01 = (v) => Math.max(0, Math.min(1, v));
    const sstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
    const U = { time: { value: 0 }, wind: { value: 0.5 } };
    let T = 0;
    const clear = () => X.weather === "晴" || X.weather === "大风";
    const tmpC = new Be(), tmpC2 = new Be();

    /* ---------- 1. 远景：田野、树林、村子、远山、电线杆 ---------- */
    const FAR = new nt();
    FAR.name = "farScenery";
    Ae.add(FAR);
    const CX = -8, CZ = 37; // 村子中间
    const HX = 3, HZ = 260, RP = 880; // 远山、地平线的圆心，和底板外接圆半径
    const EX = { x0: -46, x1: 57, z0: -16, z1: 69 }; // 已经建模的范围，远景不进来
    const inCore = (x, z, m = 0) => VIL.inside(x, z, -m); // 村子的范围：里面照卫星图另做（village.js）
    const ROADZ0 = -12.5, ROADZ1 = -3.5;
    const R = rnd(20101);

    // 远处地面圆盘（接在原来 240m 地面外面，免得鸟瞰时看到地面的边）
    {
      const g = new Va(1120, 1320, 72);
      g.rotateX(-Math.PI / 2);
      const m = new B(g, P(0x8f8a6e, { roughness: 1 }));
      m.position.set(HX, -0.05, HZ);
      m.userData.farGround = 1;
      FAR.add(m);
    }

    // 田地贴图：垄沟（灰度，乘颜色）、油菜花点点
    const rowsTex = Dt((c, s) => {
      c.fillStyle = "#fff"; c.fillRect(0, 0, s, s);
      const n = 16;
      for (let i = 0; i < n; i++) {
        const y = (i / n) * s;
        const g = c.createLinearGradient(0, y, 0, y + s / n);
        g.addColorStop(0, "rgba(0,0,0,0.30)"); g.addColorStop(0.35, "rgba(0,0,0,0)");
        g.addColorStop(0.7, "rgba(255,255,255,0.10)"); g.addColorStop(1, "rgba(0,0,0,0.25)");
        c.fillStyle = g; c.fillRect(0, y, s, s / n);
      }
      for (let i = 0; i < 2500; i++) {
        c.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,255,255"},${Math.random() * 0.12})`;
        c.fillRect(Math.random() * s, Math.random() * s, 2, 2);
      }
    }, 256);
    const speckTex = Dt((c, s) => {
      c.fillStyle = "#7d9a3c"; c.fillRect(0, 0, s, s);
      for (let i = 0; i < 5000; i++) {
        const y = Math.random();
        c.fillStyle = y < 0.7 ? `rgba(255,${(215 + Math.random() * 30) | 0},40,0.9)` : "rgba(80,110,40,0.6)";
        c.beginPath(); c.arc(Math.random() * s, Math.random() * s, 1 + Math.random() * 2.2, 0, 7); c.fill();
      }
    }, 256);
    // 4 种地块：0 小麦/稻  1 油菜  2 菜地  3 休耕
    const fieldMats = [0, 1, 2, 3].map((k) => P(0xffffff, { map: k === 1 ? speckTex : rowsTex, roughness: 1 }));
    {
      const geos = [[], [], [], []];
      for (let x = 0; x < 0; x += 0) { // 大田都在 laoye.js 里画（两个村子连成一片）
        const w = 60 + R() * 70;
        for (let z = -820; z < 1340; z += 0) {
          const d = 36 + R() * 50;
          const cx = x + w / 2, cz = z + d / 2;
          const far = Math.hypot(cx - HX, cz - HZ);
          if (far < 1040 && !inCore(cx, cz, Math.hypot(w, d) / 2 + 1) && !(cz + d / 2 > ROADZ0 && cz - d / 2 < ROADZ1)) {
            const g = new jt(w - 1.1, d - 1.1);
            g.rotateX(-Math.PI / 2);
            const rot = R() < 0.5;
            if (rot) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setX(i, uv.getY(i)); uv.setY(i, u); } }
            const uv = g.attributes.uv;
            const sx = (rot ? d : w) / 24, sy = (rot ? w : d) / 24;
            for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
            g.translate(cx, 0.015 + R() * 0.01, cz);
            const r = R();
            geos[r < 0.5 ? 0 : r < 0.75 ? 1 : r < 0.9 ? 2 : 3].push(g);
          }
          z += d;
        }
        x += w;
      }
      geos.forEach((gs, k) => {
        if (!gs.length) return;
        const m = new B($l(gs), fieldMats[k]);
        m.receiveShadow = false;
        FAR.add(m);
      });
    }
    function seasonFields(s) {
      // [小麦/稻, 油菜, 菜地, 休耕]
      const C = {
        spring: [[0x93a862, rowsTex], [0xf2ead0, speckTex], [0x7f9558, rowsTex], [0x9c8566, rowsTex]],
        summer: [[0x71894a, rowsTex], [0x7c9150, rowsTex], [0x869858, rowsTex], [0x8d8f5c, rowsTex]],
        autumn: [[0xa08a56, rowsTex], [0x92764f, rowsTex], [0x7d7f4c, rowsTex], [0x8d7350, rowsTex]],
        winter: [[0x7f9a52, rowsTex], [0x8d8f5a, rowsTex], [0x6f8a46, rowsTex], [0x8c7a60, rowsTex]],
        snow: [[0xeef0f2, rowsTex], [0xe8ebee, rowsTex], [0xe2e6ea, rowsTex], [0xeceef0, rowsTex]],
      }[s] || [];
      fieldMats.forEach((m, k) => { if (!C[k]) return; m.color.setHex(C[k][0]); if (m.map !== C[k][1]) { m.map = C[k][1]; m.needsUpdate = true; } });
      farGroundMat().color.setHex(s === "snow" ? 0xe3e6ea : s === "winter" ? 0x8c8a70 : s === "autumn" ? 0x9a8f6a : 0x86905e);
    }
    const farGroundMat = () => FAR.children[0].material;

    // 远处的房子（老式平房 + 两层小楼），合并成几块
    const houseSpots = [];
    const lits = []; // 晚上亮灯的窗
    {
      const clusters = []; // 房子都照卫星图做在 village.js 里
      const gW = [], gB = [], gR = [], gF = [], gWinD = [], gWinL = [];
      const prismZ = (w, d, h) => {
        const s = new Lo([new oe(-d / 2, 0), new oe(d / 2, 0), new oe(0, h)]);
        const g = new Uo(s, { depth: w, bevelEnabled: false });
        g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
        return g.toNonIndexed();
      };
      for (const [cx, cz, n] of clusters) {
        if (LOW && n < 7) continue;
        for (let i = 0; i < n; i++) {
          const x = cx + (R() - 0.5) * 70, z = cz + (R() - 0.5) * 54;
          if (inCore(x, z, 8)) continue;
          const yaw = (R() < 0.8 ? 0 : Math.PI / 2) + (R() - 0.5) * 0.12;
          const two = R() < 0.4;
          const w = two ? 9 + R() * 3 : 11 + R() * 6, d = two ? 8 + R() * 2 : 6 + R() * 1.5, h = two ? 6.4 : 3.2 + R() * 0.4;
          if (Math.abs(z + 7.7) < Math.max(w, d) / 2 + 5) continue; // 别压在公路上
          const M = new ft().makeRotationY(yaw).setPosition(x, 0, z);
          const body = new xe(w, h, d).translate(0, h / 2, 0).toNonIndexed().applyMatrix4(M);
          (two || R() < 0.45 ? gW : gB).push(body);
          if (two) {
            const par = new xe(w + 0.2, 0.5, d + 0.2).translate(0, h + 0.25, 0).toNonIndexed().applyMatrix4(M);
            gF.push(par);
          } else {
            const roof = prismZ(w + 0.6, d + 0.9, 1.7).translate(0, h, 0).applyMatrix4(M);
            gR.push(roof);
          }
          // 正面窗户（朝南 +z）
          const floors = two ? 2 : 1;
          for (let f = 0; f < floors; f++) for (let k = 0; k < 3; k++) {
            const wx = -w / 2 + (w / 4) * (k + 1);
            const wy = f * 3.1 + 1.6;
            const pane = new jt(1.1, 1.2).translate(wx, wy, d / 2 + 0.03).applyMatrix4(M);
            (R() < 0.45 ? gWinL : gWinD).push(pane.toNonIndexed());
          }
          houseSpots.push({ x, z, h: two ? h + 0.5 : h + 1.7, chim: !two && R() < 0.75, yaw, w, d });
        }
      }
      const add = (gs, mat, cast) => { if (!gs.length) return null; const m = new B($l(gs), mat); m.castShadow = false; FAR.add(m); return m; };
      add(gW, P(0xe9e6de));
      add(gB, P(0xa8604a));
      add(gF, P(0xd8d5cd));
      const roofMesh = add(gR, P(0x6d7073, { flatShading: true }));
      if (roofMesh) roofMesh.userData.roof = 1;
      add(gWinD, P(0x2e3236, { roughness: 0.4 }));
      const lm = add(gWinL, new Gt({ color: 0x2e3236, emissive: 0xffc46b, emissiveIntensity: 0, roughness: 0.4 }));
      if (lm) lits.push(lm.material);
      window.__farRoof = roofMesh;
    }

    // 原来半透明的"邻居房子示意框"，改成实心的房子（墙白、顶灰、开几扇窗）
    {
      const wins = [], winsD = [], rr = rnd(31);
      var ghostParts = [], solidParts = [];
      const kids = [...Bd.children];
      for (const c of kids) {
        if (c.isLineSegments) { ghostParts.push(c); continue; }
        if (!c.isMesh) continue;
        const ghost = c.clone(); ghostParts.push(ghost); Bd.add(ghost);
        const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        g.computeVertexNormals();
        const n = g.attributes.normal, col = new Float32Array(n.count * 3);
        for (let i = 0; i < n.count; i++) {
          const roof = n.getY(i) > 0.25 && n.getY(i) < 0.99;
          const top = n.getY(i) >= 0.99;
          const v = roof ? [0.42, 0.44, 0.46] : top ? [0.8, 0.79, 0.76] : [0.93, 0.92, 0.88];
          col.set(v, i * 3);
        }
        g.setAttribute("color", new Qe(col, 3));
        c.geometry = g;
        c.material = P(0xffffff, { vertexColors: true });
        c.castShadow = false; c.receiveShadow = true;
        solidParts.push(c);
        g.computeBoundingBox();
        const b = g.boundingBox, W = b.max.x - b.min.x, D = b.max.z - b.min.z;
        const H = (() => { let hmax = 0; const p = g.attributes.position, ny = g.attributes.normal; for (let i = 0; i < p.count; i++) if (Math.abs(ny.getX(i)) > 0.99 || Math.abs(ny.getZ(i)) > 0.99) hmax = Math.max(hmax, p.getY(i)); return hmax; })();
        const floors = H > 5 ? 2 : 1;
        const longX = W >= D;
        const L = longX ? W : D, cnt = Math.max(2, Math.round(L / 3.5));
        for (const side of [-1, 1]) for (let f = 0; f < floors; f++) for (let k = 0; k < cnt; k++) {
          const t = (k + 0.5) / cnt - 0.5;
          const pane = new jt(1.1, 1.25);
          if (longX) { if (side < 0) pane.rotateY(Math.PI); pane.translate((b.min.x + b.max.x) / 2 + t * (W - 1.5), 1.6 + f * 3, side > 0 ? b.max.z + 0.03 : b.min.z - 0.03); }
          else { pane.rotateY(side * Math.PI / 2); pane.translate(side > 0 ? b.max.x + 0.03 : b.min.x - 0.03, 1.6 + f * 3, (b.min.z + b.max.z) / 2 + t * (D - 1.5)); }
          (rr() < 0.4 ? wins : winsD).push(pane);
        }
      }
      if (winsD.length) { const d = new B($l(winsD), P(0x2e3236, { roughness: 0.4 })); Bd.add(d); solidParts.push(d); }
      if (wins.length) {
        const wm = new B($l(wins), new Gt({ color: 0x2e3236, emissive: 0xffc46b, emissiveIntensity: 0, roughness: 0.4 }));
        Bd.add(wm); lits.push(wm.material); solidParts.push(wm);
      }
      // 鸟瞰时还是半透明框（不挡院子），走进院子时变成实心房子
      window.__bdMode = null;
      var bdSet = (solid) => { if (window.__bdMode === solid) return; window.__bdMode = solid; solidParts.forEach((o) => (o.visible = solid)); ghostParts.forEach((o) => (o.visible = !solid)); };
    }

    // 远处的树：杨树（细高）+ 圆冠树 + 少量柏树（常绿）
    const trees = { trunk: null, crown: null, ever: null, kinds: [] };
    {
      const pts = [];
      // 公路两边的杨树
      for (let x = -1150; x < 1150; x += 9 + R() * 4) {
        if (inCore(x, -7.7, 4)) continue;
        pts.push([x, -3.2 + (R() - 0.5), 0]);
        pts.push([x + 2, -12.6 + (R() - 0.5), 0]);
      }
      // 房前屋后的树
      for (const hs of houseSpots) {
        const n = 2 + ((R() * 4) | 0);
        for (let i = 0; i < n; i++) {
          const a = R() * 6.28, r = 6 + R() * 8;
          pts.push([hs.x + Math.cos(a) * r, hs.z + Math.sin(a) * r, R() < 0.25 ? 2 : 1]);
        }
      }
      // 田埂上零星的树和小树林
      for (let i = 0; i < (LOW ? 90 : 220); i++) {
        const a = R() * 6.28, r = 760 + R() * 1500;
        const x = HX + Math.cos(a) * r, z = HZ - 500 + Math.sin(a) * r;
        if (inCore(x, z, 4)) continue;
        const grove = R() < 0.3 ? 5 : 1;
        for (let k = 0; k < grove; k++) pts.push([x + (R() - 0.5) * 12, z + (R() - 0.5) * 12, R() < 0.2 ? 2 : 1]);
      }
      const onExt = (x, z) => VIL.RE.some((r) => { for (let i = 2; i < r.length; i++) { const a = r[i - 1], b = r[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < r[0] / 2 + 1.6) return true; } return false; }); // 接到远处的路上不长树
      for (const [vx, vz, vr] of VIL3.VS) for (let k = 0; k < (LOW ? 12 : 26); k++) { const a = R() * 6.28, d = Math.sqrt(R()) * vr * 1.1; pts.push([vx + Math.cos(a) * d, vz + Math.sin(a) * d, R() < 0.1 ? 2 : 1]); } // 远处别的庄子
      const keep = pts.filter(([x, z]) => !VIL.inQuad(VIL3.P, x, z, -4) && !onExt(x, z)); // 大底板里面的照卫星图另做
      const n = keep.length;
      const trunkG = new ce(0.12, 0.2, 1, 5);
      trunkG.translate(0, 0.5, 0);
      const crownG = new Pn(1, 0);
      const trunk = new mi(trunkG, P(0x5a4a3a, { roughness: 1 }), n);
      const crown = new mi(crownG, P(0xffffff, { flatShading: true, roughness: 0.95 }), n);
      const mtx = new ft(), q4 = new mn(), e3 = new ti(), p3 = new w(), s3 = new w();
      keep.forEach(([x, z, kind], i) => {
        const poplar = kind === 0, ever = kind === 2;
        const h = poplar ? 9 + R() * 4 : ever ? 5 + R() * 2.5 : 5 + R() * 4;
        p3.set(x, 0, z); s3.set(1 + R() * 0.4, poplar ? h * 0.5 : h * 0.45, 1 + R() * 0.4);
        trunk.setMatrixAt(i, mtx.compose(p3, q4.identity(), s3));
        const cw = poplar ? 1.6 + R() * 0.6 : ever ? 1.4 + R() * 0.5 : 2.4 + R() * 1.6;
        const ch = poplar ? h * 0.42 : ever ? h * 0.55 : cw * 0.85;
        p3.set(x, (poplar ? h * 0.58 : ever ? h * 0.48 : h * 0.62) + 0.2, z);
        e3.set(0, R() * 6, 0); q4.setFromEuler(e3);
        s3.set(cw, ch, cw);
        crown.setMatrixAt(i, mtx.compose(p3, q4, s3));
        trees.kinds.push({ poplar, ever, v: R() });
      });
      trunk.castShadow = crown.castShadow = false;
      trunk.frustumCulled = crown.frustumCulled = false;
      FAR.add(trunk, crown);
      trees.trunk = trunk; trees.crown = crown; trees.n = n;
      trees.base = []; // 保存原始矩阵，冬天把落叶树冠缩到 0
      for (let i = 0; i < n; i++) { const m = new ft(); crown.getMatrixAt(i, m); trees.base.push(m); }
    }
    function seasonTrees(s) {
      const cr = trees.crown, z = new ft().makeScale(0, 0, 0);
      const cols = { spring: [0xa8bf6a, 0x8aa858], summer: [0x7d9a55, 0x66854a], autumn: [0xc99a3a, 0x9a8a3a], winter: [0x6e6a52, 0x6e6a52], snow: [0xe8ecef, 0xe8ecef] }[s];
      trees.kinds.forEach((k, i) => {
        const bare = (s === "winter" || s === "snow") && !k.ever;
        cr.setMatrixAt(i, bare ? z : trees.base[i]);
        if (k.ever) tmpC.setHex(s === "snow" ? 0xc9d3d0 : 0x55705a);
        else tmpC.setHex(cols[0]).lerp(tmpC2.setHex(cols[1]), k.v);
        if (k.poplar && s === "autumn") tmpC.setHex(0xd9b84a).lerp(tmpC2.setHex(0xb8a040), k.v);
        tmpC.multiplyScalar(0.85 + k.v * 0.25);
        cr.setColorAt(i, tmpC);
      });
      cr.instanceMatrix.needsUpdate = true;
      if (cr.instanceColor) cr.instanceColor.needsUpdate = true;
      // 冬天：落叶树只剩树干，树干画高一点像枝桠
      trees.trunk.material.color.setHex(s === "snow" ? 0x6a5e52 : 0x5a4a3a);
    }

    // 远山：两层山影，颜色跟着天色和雾走
    const hills = [];
    {
      const mk = (radius, hMin, hMax, seed, mix) => {
        const r2 = rnd(seed), seg = 420, pos = [], idx = [];
        const amp = []; for (let k = 0; k < 9; k++) amp.push([r2() * 6.28, 2 + ((r2() * 5) | 0) + k * k * 2, r2() / (1 + k * 0.45)]);
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * Math.PI * 2;
          let h = 0; for (const [ph, f, s] of amp) h += Math.sin(a * f + ph) * s;
          h = hMin + (hMax - hMin) * clamp01(0.5 + h / 3.5);
          const x = HX + Math.cos(a) * radius, z = HZ + Math.sin(a) * radius;
          pos.push(x, -2, z, x + Math.cos(a) * 30, h, z + Math.sin(a) * 30);
          if (i < seg) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
        }
        const g = new gt(); g.setAttribute("position", new Qe(pos, 3)); g.setIndex(idx);
        const m = new B(g, new ji({ color: 0x7f9088, fog: false, side: 2 }));
        m.userData.mix = mix; m.frustumCulled = false;
        FAR.add(m); hills.push(m);
      };
      mk(1320, 14, 84, 7, 0.5);
      mk(1130, 5, 40, 13, 0.32);
    }

    // 公路往两头延伸 + 电线杆
    {
      const road = P(Si.road);
      for (const [a, b] of []) {
        const g = new jt(b - a, 4.2); g.rotateX(-Math.PI / 2); g.translate((a + b) / 2, 0.03, -7.7);
        FAR.add(new B(g, road));
      }
      const poles = [], wires = [];
      let prev = null;
      for (let x = -420; x <= 420; x += 38) {
        const z = -11.4;
        if (inCore(x, z, 3)) { prev = null; continue; }
        const g = new ce(0.1, 0.14, 8, 5).translate(x, 4, z).toNonIndexed();
        const arm = new xe(0.12, 0.12, 1.8).translate(x, 7.6, z).toNonIndexed();
        poles.push(g, arm);
        if (prev !== null) for (const dz of [-0.8, 0.8]) {
          for (let k = 0; k < 8; k++) {
            const t0 = k / 8, t1 = (k + 1) / 8;
            const y = (t) => 7.7 - Math.sin(Math.PI * t) * 0.9;
            wires.push(prev + (x - prev) * t0, y(t0), z + dz, prev + (x - prev) * t1, y(t1), z + dz);
          }
        }
        prev = x;
      }
      if (poles.length) FAR.add(new B($l(poles), P(0x4d4136)));
      const wg = new gt(); wg.setAttribute("position", new Qe(wires, 3));
      FAR.add(new xr(wg, new Ns({ color: 0x2a2a2a, transparent: true, opacity: 0.55 })));
    }

    // 炊烟：远处人家做饭的时候冒烟（一个 Points，一次绘制）
    const puffTex = Dt((c, s) => {
      c.clearRect(0, 0, s, s);
      const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, "rgba(255,255,255,0.85)"); g.addColorStop(0.5, "rgba(255,255,255,0.35)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, s, s);
    }, 64);
    const smoke = (() => {
      const src = VIL.H.filter((h) => "gto".includes(h[5])).filter((h, i) => i % 3 === 0).slice(0, LOW ? 7 : 16).map((h) => ({ x: h[0], z: h[1], w: h[2], yaw: h[4], h: h[6] === 2 ? 10 : 5.5 }));
      const per = 9, n = src.length * per;
      const pos = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n);
      const g = new gt();
      g.setAttribute("position", new Ct(pos, 3)); g.setAttribute("size", new Ct(size, 1)); g.setAttribute("alpha", new Ct(alpha, 1));
      const mat = new ni({
        uniforms: { map: { value: puffTex }, col: { value: new Be(0xcfcac2) }, px: { value: 1 } },
        vertexShader: `attribute float size; attribute float alpha; varying float vA; uniform float px;
          void main(){ vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=size*px*300.0/(-mv.z); }`,
        fragmentShader: `uniform sampler2D map; uniform vec3 col; varying float vA;
          void main(){ vec4 t=texture2D(map,gl_PointCoord); gl_FragColor=vec4(col,t.a*vA); }`,
        transparent: true, depthWrite: false,
      });
      const pts = new _r(g, mat); pts.frustumCulled = false; FAR.add(pts);
      const parts = [];
      src.forEach((h, si) => {
        const off = new w(h.w * 0.29, 0, 0).applyAxisAngle(new w(0, 1, 0), h.yaw);
        for (let k = 0; k < per; k++) parts.push({ x: h.x + off.x, z: h.z + off.z, y0: h.h + 0.4, t: k / per, on: R() < 0.8, si });
      });
      return { g, pos, size, alpha, parts, mat };
    })();

    // 远景每帧：可见性、山色、炊烟、亮灯
    let lastFarSeason = "";
    function tickFar(dt) {
      FAR.visible = !X.dio;
      bdSet(!!X.walk);
      if (!FAR.visible) return;
      if (lastFarSeason !== X.season) { lastFarSeason = X.season; seasonFields(X.season); seasonTrees(X.season); }
      const bg = Nh, night = X.night, mist = X.mist;
      for (const h of hills) {
        const base = tmpC.setHex(X.season === "snow" ? 0xb9c2c8 : X.season === "autumn" ? 0x6a7466 : 0x56706a);
        base.multiplyScalar(1 - night * 0.82);
        h.material.color.copy(base).lerp(bg, Math.min(0.95, h.userData.mix + mist * 0.35 + (Bt > 0 ? 0.25 : 0) + (X.weather === "阴" ? 0.12 : 0)));
      }
      for (const m of lits) m.emissiveIntensity = sstep(0.3, 0.7, night) * 1.6;
      // 炊烟：做饭时段 Wg 大于 0.25 才冒
      const S = smoke, cook = sstep(0.25, 0.6, X.cook) * (X.rain > 0.5 ? 0.3 : 1);
      const wx = 0.6 + X.wind * 4, wz = 0.3;
      S.mat.uniforms.px.value = wn.getPixelRatio();
      S.mat.uniforms.col.value.setHex(0xd2cdc5).multiplyScalar(1 - night * 0.75);
      S.parts.forEach((p, i) => {
        p.t += dt / 14;
        if (p.t > 1) { p.t -= 1; p.on = Math.random() < 0.85; }
        const t = p.t;
        S.pos[i * 3] = p.x + t * t * wx * 9;
        S.pos[i * 3 + 1] = p.y0 + t * 9;
        S.pos[i * 3 + 2] = p.z + t * wz * 6;
        S.size[i] = 2 + t * 7;
        S.alpha[i] = p.on ? cook * Math.sin(Math.PI * Math.min(1, t * 1.4)) * 0.65 : 0;
      });
      S.g.attributes.position.needsUpdate = S.g.attributes.size.needsUpdate = S.g.attributes.alpha.needsUpdate = true;
    }

    /* ---------- 2. 树叶：从"小球"换成一簇簇叶片，风吹会抖 ---------- */
    const leafTex = Dt((c, s) => {
      c.clearRect(0, 0, s, s);
      const leaf = (x, y, a, L, W, sh) => {
        c.save(); c.translate(x, y); c.rotate(a);
        c.fillStyle = `rgb(${sh},${sh},${sh})`;
        c.beginPath(); c.moveTo(0, -L / 2);
        c.quadraticCurveTo(W, 0, 0, L / 2); c.quadraticCurveTo(-W, 0, 0, -L / 2); c.fill();
        c.strokeStyle = `rgba(0,0,0,0.18)`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -L / 2); c.lineTo(0, L / 2); c.stroke();
        c.restore();
      };
      const r2 = rnd(77);
      for (let i = 0; i < 16; i++) {
        const a = r2() * 6.28, r = s * 0.06 + r2() * s * 0.3;
        leaf(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r, a + Math.PI / 2 + (r2() - 0.5) * 0.8, s * (0.26 + r2() * 0.12), s * (0.08 + r2() * 0.04), (200 + r2() * 55) | 0);
      }
      leaf(s / 2, s / 2, r2() * 6, s * 0.3, s * 0.1, 235);
    }, 128);
    leafTex.wrapS = leafTex.wrapT = 1001;
    const clumpGeo = (() => {
      const r2 = rnd(99), parts = [];
      const N = LOW ? 9 : 16;
      for (let i = 0; i < N; i++) {
        const g = new jt(1.9, 1.9);
        const e = new ti(r2() * 6.28, r2() * 6.28, r2() * 6.28);
        g.applyQuaternion(new mn().setFromEuler(e));
        const d = new w(r2() - 0.5, (r2() - 0.5) * 0.7, r2() - 0.5).normalize().multiplyScalar(0.5 + r2() * 0.85);
        g.translate(d.x, d.y, d.z);
        // 法线朝外，打光更像一团树冠
        const n = g.attributes.normal, p = g.attributes.position;
        for (let k = 0; k < n.count; k++) { const v = new w(p.getX(k), p.getY(k) * 1.4, p.getZ(k)).normalize(); n.setXYZ(k, v.x, v.y, v.z); }
        parts.push(g);
      }
      return $l(parts);
    })();
    function swayLeaves(mat) {
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = U.time; sh.uniforms.uWind = U.wind;
        sh.vertexShader = "uniform float uTime; uniform float uWind;\n" + sh.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec3 ip = vec3(instanceMatrix[3]);
          #else
            vec3 ip = vec3(0.0);
          #endif
          float ph = ip.x*1.7 + ip.z*1.3 + ip.y*0.9;
          transformed += vec3(sin(uTime*2.3+ph+position.y*3.0), sin(uTime*1.9+ph*1.3)*0.5, cos(uTime*1.7+ph+position.x*3.0)) * 0.10 * uWind;`,
        );
        sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = normalize(vNormal);"); // 叶子背面不发黑
      };
      mat.customProgramCacheKey = () => "leafsway";
    }
    for (const m of Nd) {
      if (!m.isInstancedMesh) continue;
      const old = m.material;
      const nm = new Gt({ color: old.color.clone(), map: leafTex, alphaTest: 0.45, side: 2, roughness: 0.85 });
      swayLeaves(nm);
      m.geometry = clumpGeo;
      m.material = nm;
      m.customDepthMaterial = undefined;
    }

    // 露天的朝上的面：下雪积白、下雨打湿。uCov = 每个地方头顶上屋顶的高度，屋里、廊下不积雪
    const covTex = new ei({ data: new Uint8Array(4).fill(255), width: 1, height: 1 }, undefined, 1001, 1001, 1006, 1006);
    covTex.isDataTexture = true; covTex.generateMipmaps = false; covTex.needsUpdate = true;
    const ENVU = { uSnow: { value: 0 }, uWet: { value: 0 }, uCov: { value: covTex } };
    const ENV_FS = `{
      float roof = texture2D(uCov, (vWP.xz - vec2(${vs.x0.toFixed(1)}, ${vs.z0.toFixed(1)})) / vec2(${(vs.nx * vs.cs).toFixed(2)}, ${(vs.nz * vs.cs).toFixed(2)})).r * 10.0;
      xOpen = smoothstep(0.25, 0.6, vWN.y) * step(vWP.y - 0.15, roof);
      float sn = uSnow * smoothstep(0.36, 0.6, vWN.y + (xn(vWP.xz * 3.1) - 0.5) * 0.3) * step(vWP.y - 0.15, roof);
      diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.3 * uWet * xOpen), vec3(0.86, 0.88, 0.91), sn);
    }`;
    let covY = null;
    function tickEnv(dt) {
      const sn1 = X.season === "snow" ? 1 : 0, w1 = X.rain > 0 && !sn1 ? 1 : 0;
      ENVU.uSnow.value = sn1; ENVU.uWet.value += (w1 - ENVU.uWet.value) * Math.min(1, dt * (w1 ? 0.35 : 0.05));
      if ((sn1 || w1) && !vs.built) Eb();
      if (vs.y && vs.y !== covY) {
        covY = vs.y; const d = new Uint8Array(vs.nx * vs.nz * 4);
        for (let i = 0; i < covY.length; i++) d[i * 4] = covY[i] > 9.9 ? 255 : Math.round(covY[i] * 25.5), d[i * 4 + 3] = 255;
        covTex.image = { data: d, width: vs.nx, height: vs.nz }; covTex.needsUpdate = true; covTex.dispose();
      }
    }

    /* ---------- 3. 墙和地面的岁月感：墙根青苔、泥点、雨水痕；雨后水洼 ---------- */
    {
      const skip = new Set();
      for (const id in q) {
        const o = q[id];
        if (o && (o.userData.legs || /chicken|duck|sow|piglet|dog|cat|goose|udog|uchick|uduck|upig/.test(id)))
          o.traverse((c) => c.material && [].concat(c.material).forEach((m) => skip.add(m)));
      }
      Oh.forEach((m) => skip.add(m));
      Nd.forEach((m) => skip.add(m.material));
      const NOISE = `
        float xh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float xn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
          return mix(mix(xh(i),xh(i+vec2(1,0)),f.x), mix(xh(i+vec2(0,1)),xh(i+vec2(1,1)),f.x), f.y); }`;
      const age = (mat, dirt) => {
        const prev = mat.onBeforeCompile;
        mat.onBeforeCompile = (sh, r) => {
          prev && prev(sh, r);
          sh.vertexShader = "varying vec3 vWP; varying vec3 vWN;\n" + sh.vertexShader.replace(
            "#include <worldpos_vertex>",
            `#include <worldpos_vertex>
            #ifdef USE_INSTANCING
              vWP = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz;
              vWN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
            #else
              vWP = (modelMatrix * vec4(transformed,1.0)).xyz;
              vWN = normalize(mat3(modelMatrix) * objectNormal);
            #endif`,
          );
          Object.assign(sh.uniforms, ENVU);
          sh.fragmentShader = (dirt ? "#define XDIRT\n" : "") + "varying vec3 vWP; varying vec3 vWN;\nuniform float uSnow, uWet; uniform sampler2D uCov; float xOpen = 0.0;\n" + NOISE + "\n" + sh.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.35, uWet * xOpen);").replace(
            "#include <color_fragment>",
            `#include <color_fragment>
            #ifdef XDIRT
            {
              float vert = 1.0 - abs(vWN.y);
              float along = vWP.x + vWP.z;
              // 整体的斑驳
              float mot = xn(vec2(along*0.9, vWP.y*0.9)) * 0.6 + xn(vec2(along*3.1, vWP.y*3.3)) * 0.4;
              diffuseColor.rgb *= 0.9 + 0.18*mot;
              // 墙根：泥点 + 青苔
              float hb = 0.22 + 0.4*xn(vec2(along*0.8, 3.7));
              float base = (1.0 - smoothstep(0.0, hb, vWP.y)) * vert;
              float speck = smoothstep(0.45, 0.75, xn(vec2(along*17.0, vWP.y*17.0)))*0.8 + 0.2;
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42,0.36,0.29), base*0.45*speck);
              float moss = base * smoothstep(0.35, 0.75, xn(vec2(along*1.7, vWP.y*2.0 + 9.0)));
              diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(0.55,0.68,0.45), moss*0.8);
              // 雨水往下淌的痕
              float st = smoothstep(0.58, 0.92, xn(vec2(along*5.0, vWP.y*0.18)));
              st *= vert * smoothstep(0.4, 1.4, vWP.y);
              diffuseColor.rgb *= 1.0 - 0.16*st;
            }
            #endif
            ${ENV_FS}`,
          );
        };
        const key0 = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : () => "";
        mat.customProgramCacheKey = () => key0() + "|aged" + (dirt ? 1 : 0);
        mat.needsUpdate = true;
      };
      const done = new Set();
      for (const m of Oi) {
        if (m.userData && m.userData.id && /road|yard|garden|crops|dryingmat|pool$/.test(m.userData.id)) continue;
        for (const mat of [].concat(m.material)) {
          if (!mat || done.has(mat) || skip.has(mat) || mat.transparent || !mat.isMeshStandardMaterial) continue;
          done.add(mat); age(mat, !/tractor|bike|chair|table|tool|cot|ladder|dinner|laundry|vats|tree|poplar|persimmon|pear|jujube|corn|hay|wood|cart/.test((m.userData && m.userData.id) || ""));
        }
      }
      window.__agedCount = done.size;
    }

    // 雨后的小水洼：映着天色，雨停后慢慢干
    const puddles = (() => {
      const tex = Dt((c, s) => {
        c.clearRect(0, 0, s, s);
        const r2 = rnd(5);
        for (let i = 0; i < 7; i++) {
          const x = s / 2 + (r2() - 0.5) * s * 0.4, y = s / 2 + (r2() - 0.5) * s * 0.3, r = s * (0.12 + r2() * 0.16);
          const g = c.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.7, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,0)");
          c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r * 1.4, r, 0, 0, 7); c.fill();
        }
      }, 128);
      tex.wrapS = tex.wrapT = 1001;
      const mat = new ji({ map: tex, color: 0x9aa8b4, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      const spots = [
        [3.2, 7.4, 1.6], [7.5, 9.8, 1.1], [14.6, 6.6, 1.4], [19.5, 12.6, 1.0], [23.6, 7.2, 1.3], [11, 12.8, 0.9],
        [2.2, -1.2, 1.7], [9.6, -8.4, 2.0], [24.2, -7.2, 1.6], [-6, -7.6, 1.8], [30.4, -2, 1.2],
      ];
      const gs = spots.map(([x, z, r], i) => {
        const g = new jt(r * 2, r * 1.5); g.rotateX(-Math.PI / 2); g.rotateY(i * 1.3); g.translate(x, 0.045, z); return g;
      });
      const m = new B($l(gs), mat); m.renderOrder = 2; Ae.add(m);
      return { m, mat, wet: 0 };
    })();
    function tickPuddles(dt) {
      const p = puddles;
      const target = X.rain > 0 ? (X.rain > 0.5 ? 1 : 0.7) : 0;
      p.wet += (target - p.wet) * Math.min(1, dt * (target > p.wet ? 0.12 : 0.02));
      const frozen = X.season === "snow";
      p.mat.opacity = frozen ? 0 : p.wet * 0.85;
      p.m.visible = p.mat.opacity > 0.01;
      // 水面颜色 = 天色，稍暗一点
      p.mat.color.copy(Nh).multiplyScalar(0.8).lerp(tmpC.setHex(0x5a6672), 0.25);
    }

    /* ---------- 4. 夜晚：星星、月亮、萤火虫、灯泡光晕 ---------- */
    const glowTex2 = Dt((c, s) => {
      c.clearRect(0, 0, s, s);
      const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.15, "rgba(255,240,200,0.7)"); g.addColorStop(0.45, "rgba(255,210,140,0.18)"); g.addColorStop(1, "rgba(255,200,120,0)");
      c.fillStyle = g; c.fillRect(0, 0, s, s);
    }, 64);
    const stars = (() => {
      const N = LOW ? 700 : 1600, r2 = rnd(4242), pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        const u = r2(), v = Math.pow(r2(), 0.7);
        const th = u * Math.PI * 2, el = 0.06 + v * (Math.PI / 2 - 0.06);
        const R0 = 290;
        pos[i * 3] = CX + Math.cos(th) * Math.cos(el) * R0;
        pos[i * 3 + 1] = Math.sin(el) * R0;
        pos[i * 3 + 2] = CZ + Math.sin(th) * Math.cos(el) * R0;
        const b = 0.45 + Math.pow(r2(), 3) * 0.55, warm = r2();
        col[i * 3] = b; col[i * 3 + 1] = b * (0.95 + warm * 0.05); col[i * 3 + 2] = b * (0.9 + (1 - warm) * 0.15);
      }
      const g = new gt(); g.setAttribute("position", new Ct(pos, 3)); g.setAttribute("color", new Ct(col, 3));
      const m = new _r(g, new yr({ size: 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false }));
      m.frustumCulled = false; m.renderOrder = -1; Ae.add(m);
      return m;
    })();
    const moon = (() => {
      const tex = Dt((c, s) => {
        c.clearRect(0, 0, s, s);
        const g = c.createRadialGradient(s / 2, s / 2, s * 0.1, s / 2, s / 2, s / 2);
        g.addColorStop(0, "rgba(230,235,255,0.55)"); g.addColorStop(0.3, "rgba(200,210,240,0.16)"); g.addColorStop(1, "rgba(200,210,240,0)");
        c.fillStyle = g; c.fillRect(0, 0, s, s);
        c.fillStyle = "#f3f0e2"; c.beginPath(); c.arc(s / 2, s / 2, s * 0.1, 0, 7); c.fill();
        c.fillStyle = "rgba(170,165,150,0.35)";
        [[-0.03, -0.02, 0.03], [0.025, 0.02, 0.022], [0.01, -0.04, 0.015], [-0.02, 0.035, 0.018]].forEach(([x, y, r]) => { c.beginPath(); c.arc(s / 2 + x * s, s / 2 + y * s, r * s, 0, 7); c.fill(); });
      }, 256);
      const sp = new $i(new Di({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0 }));
      sp.scale.set(70, 70, 1);
      sp.position.set(CX - 120, 150, CZ + 190);
      sp.renderOrder = -1; Ae.add(sp);
      return sp;
    })();
    const fireflies = (() => {
      const N = LOW ? 40 : 90, r2 = rnd(808);
      const pos = new Float32Array(N * 3), ph = new Float32Array(N), base = [];
      for (let i = 0; i < N; i++) {
        const inGarden = r2() < 0.55;
        const x = inGarden ? 12 + r2() * 19 : -20 + r2() * 70, z = inGarden ? 15 + r2() * 12 : -2 + r2() * 4 + (r2() < 0.5 ? 0 : 66 + r2() * 6);
        base.push([x, 0.4 + r2() * 1.4, z, r2() * 6.28, 0.3 + r2() * 0.6]);
        ph[i] = r2() * 6.28;
      }
      const g = new gt(); g.setAttribute("position", new Ct(pos, 3)); g.setAttribute("ph", new Ct(ph, 1));
      const mat = new ni({
        uniforms: { map: { value: glowTex2 }, t: U.time, amt: { value: 0 }, px: { value: 1 } },
        vertexShader: `attribute float ph; uniform float t; uniform float px; varying float vB;
          void main(){ vB = pow(max(0.0, sin(t*1.3+ph)), 3.0); vec4 mv=modelViewMatrix*vec4(position,1.0);
            gl_Position=projectionMatrix*mv; gl_PointSize=px*(10.0+90.0/max(1.0,-mv.z)); }`,
        fragmentShader: `uniform sampler2D map; uniform float amt; varying float vB;
          void main(){ vec4 c=texture2D(map,gl_PointCoord); gl_FragColor=vec4(vec3(0.75,1.0,0.35)*c.a*vB*amt, 1.0); }`,
        transparent: true, depthWrite: false, blending: 2,
      });
      const m = new _r(g, mat); m.frustumCulled = false; m.visible = false; Ae.add(m);
      return { m, g, pos, base, mat };
    })();
    const halos = Vg.map((h) => {
      const sp = new $i(new Di({ map: glowTex2, color: 0xffd28a, transparent: true, depthWrite: false, blending: 2, opacity: 0 }));
      sp.scale.set(1.6, 1.6, 1);
      const par = h.L.parent || h.b.parent || Ae;
      sp.position.copy(h.L.parent ? h.L.position : h.b.position);
      par.add(sp);
      return { sp, h };
    });
    function tickNight(dt) {
      const n = X.night;
      const starAmt = sstep(0.5, 0.85, n) * (clear() ? 1 : X.weather === "阴" ? 0.15 : 0) * (1 - X.mist);
      stars.material.opacity = starAmt;
      stars.visible = starAmt > 0.01;
      moon.material.opacity = starAmt * 0.95;
      moon.visible = stars.visible;
      // 萤火虫：夏夜、春末夏初的夜，没下雨
      const ffOK = (X.season === "summer" || (X.season === "spring" && X.hour > 20)) && X.rain === 0 && X.weather !== "大风";
      const ff = fireflies, amt = ffOK ? sstep(0.55, 0.85, n) : 0;
      ff.mat.uniforms.amt.value += (amt - ff.mat.uniforms.amt.value) * Math.min(1, dt);
      ff.mat.uniforms.px.value = wn.getPixelRatio();
      ff.m.visible = ff.mat.uniforms.amt.value > 0.01;
      if (ff.m.visible) {
        ff.base.forEach(([x, y, z, a, s], i) => {
          ff.pos[i * 3] = x + Math.sin(T * s + a) * 1.2;
          ff.pos[i * 3 + 1] = y + Math.sin(T * s * 1.7 + a * 2) * 0.35;
          ff.pos[i * 3 + 2] = z + Math.cos(T * s * 0.8 + a) * 1.2;
        });
        ff.g.attributes.position.needsUpdate = true;
      }
      for (const { sp, h } of halos) {
        sp.material.opacity = h.L.visible ? Math.min(1, h.L.intensity / 9) * 0.9 : 0;
        sp.visible = sp.material.opacity > 0.01;
      }
    }

    /* ---------- 5. 人：按季节穿衣，走路摆手 ---------- */
    const people = [];
    {
      const skinHex = 14066812;
      const hashOf = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
      for (const id in q) {
        const o = q[id];
        const ud = o && o.userData;
        if (!ud || !ud.legs || !ud.arms || !ud.upper || !ud.s) continue;
        const s = ud.s, up = ud.upper;
        let torso = null, head = null;
        up.children.forEach((c) => {
          if (!c.isMesh || !c.geometry.parameters) return;
          const p = c.geometry.parameters;
          if (p.radiusTop && Math.abs(p.radiusTop - 0.17 * s) < 1e-3) torso = c;
          if (p.radius && Math.abs(p.radius - 0.12 * s) < 1e-3 && p.phiLength === Math.PI * 2 && p.thetaLength === Math.PI) head = c;
        });
        if (!torso || !head) continue;
        const shirt = torso.material;
        const arms = ud.arms;
        const h = hashOf(id);
        const kid = s < 0.8;
        const female = /girl|woman|ucook|uelder/.test(id) && !/boy/.test(id);
        const thinG = arms[0].geometry, thickG = new ce(0.078 * s, 0.07 * s, 0.58 * s, 8);
        const winterHex = kid
          ? [0xb8302a, 0x2d4f8a, 0x8a3a6a, 0x3f6a3a][h % 4]
          : female ? [0x6a2f3a, 0x2f3f5a, 0x5a4a3a][h % 3] : [0x2f3742, 0x3a3f34, 0x26303d, 0x4a3f36][h % 4];
        const hatHex = kid ? [0xd23a2e, 0xe0b040, 0x3a6ab0][h % 3] : female ? 0x7a2f35 : 0x2a2a2c;
        // 冬天的帽子 / 头巾
        const hat = new B(new qe(0.138 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), P(hatHex, { roughness: 1 }));
        hat.position.copy(head.position).add(new w(-0.005 * s, 0.035 * s, 0));
        hat.scale.set(1, 1.05, 0.98);
        hat.visible = false;
        up.add(hat);
        let pom = null;
        if (kid) { pom = new B(new qe(0.04 * s, 8, 6), P(0xf2f0ea)); pom.position.copy(head.position).add(new w(0, 0.18 * s, 0)); pom.visible = false; up.add(pom); }
        // 小孩冬天围巾
        let scarf = null;
        if (kid) { scarf = new B(new xi(0.075 * s, 0.03 * s, 6, 14), P([0xe04a3a, 0xf0c040][h % 2])); scarf.rotation.x = Math.PI / 2; scarf.position.copy(head.position).add(new w(0, -0.15 * s, 0)); scarf.visible = false; up.add(scarf); }
        // 夏天短袖：手臂换成肤色，加一截袖子
        const skinMat = P(skinHex);
        const sleeves = arms.map((a) => {
          const sl = new B(new ce(0.068 * s, 0.064 * s, 0.2 * s, 8), shirt);
          sl.position.y = 0.19 * s; sl.visible = false; a.add(sl); return sl;
        });
        const p = { id, o, s, torso, head, shirt, arms, hat, pom, scarf, sleeves, skinMat, thinG, thickG, winterHex,
          baseHex: shirt.color.getHex(), baseScale: torso.scale.clone(), last: o.position.clone(), lastStep: 0, kid };
        people.push(p);
      }
    }
    function dressFor(s) {
      if (window.__ppl) return window.__ppl(s); // 新版人物自己换衣服（people.js）
      const cold = s === "winter" || s === "snow", hot = s === "summer";
      for (const p of people) {
        p.torso.scale.set(p.baseScale.x * (cold ? 1.22 : 1), p.baseScale.y * (cold ? 1.03 : 1), p.baseScale.z * (cold ? 1.22 : 1));
        p.shirt.color.setHex(cold ? p.winterHex : p.baseHex);
        p.arms.forEach((a) => { a.geometry = cold ? p.thickG : p.thinG; a.material = hot ? p.skinMat : p.shirt; });
        p.sleeves.forEach((sl) => (sl.visible = hot));
        p.hat.visible = cold && (p.kid || (p.id.length + p.baseHex) % 3 !== 0);
        if (p.pom) p.pom.visible = p.hat.visible;
        if (p.scarf) p.scarf.visible = cold;
      }
    }
    const __hi0 = hi;
    hi = function (n) { __hi0(n); try { dressFor(n); } catch (e) { console.warn(e); } };
    dressFor(X.season);

    // 走路摆手：腿往前，另一边的手往前
    function tickArms() {
      for (const p of people) {
        const ud = p.o.userData, legs = ud.legs, hands = ud.hands;
        if (!hands || !legs || !p.o.visible) continue;
        const lz = legs[0].rotation.z;
        if (Math.abs(lz) > 0.45) continue; // 坐着、躺着之类的姿势不管
        const sw = lz / 0.4; // -1..1
        let ok = true;
        for (let r = 0; r < 2; r++) {
          const h = hands[r], rest = h.userData.rest;
          if (!rest || h.position.distanceTo(rest) > 0.2 * p.s) { ok = false; break; }
        }
        if (!ok) continue;
        if (Math.abs(sw) < 0.02 && !p.swung) continue;
        p.swung = Math.abs(sw) > 0.02;
        for (let r = 0; r < 2; r++) {
          const h = hands[r], rest = h.userData.rest;
          h.position.copy(rest);
          h.position.x += sw * (r ? 1 : -1) * 0.11 * p.s;
          h.position.y += Math.abs(sw) * 0.015 * p.s;
        }
        un(p.o);
      }
    }

    /* ---------- 6–8. 声音：村子背景声、脚步、进屋变闷 ---------- */
    const SND = { ready: false };
    function soundInit() {
      if (SND.ready || !Re) return;
      const ac = Re.ac;
      // 室内闷声：所有"屋外"的声音（Re.master）走一个低通
      const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 20000; lp.Q.value = 0.5;
      const lg = ac.createGain(); lg.gain.value = 1;
      try { Re.master.disconnect(); } catch (e) {}
      Re.master.connect(lp); lp.connect(lg); lg.connect(ac.destination);
      // 远处的声音：再加一层低通（空气吸收）+ 一点回声
      const far = ac.createGain(); far.gain.value = 3.2;
      const flp = ac.createBiquadFilter(); flp.type = "lowpass"; flp.frequency.value = 2200;
      const dl = ac.createDelay(1.5); dl.delayTime.value = 0.42;
      const fb = ac.createGain(); fb.gain.value = 0.28;
      far.connect(flp); flp.connect(Re.master); flp.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(Re.master);
      // 脚步：不经过闷声
      const step = ac.createGain(); step.gain.value = 0.9; step.connect(ac.destination);
      // 屋里听到的雨打瓦片
      const roof = ac.createBufferSource(); roof.buffer = Re.nb; roof.loop = true;
      const rbp = ac.createBiquadFilter(); rbp.type = "bandpass"; rbp.frequency.value = 2800; rbp.Q.value = 0.7;
      const rg2 = ac.createGain(); rg2.gain.value = 0;
      roof.connect(rbp); rbp.connect(rg2); rg2.connect(ac.destination); roof.start();
      Object.assign(SND, { ready: true, ac, lp, lg, far, step, roofGain: rg2, next: {}, moto: null, bcast: null, lastBcast: -1 });
    }
    const due = (k, a, b) => {
      const t = SND.ac.currentTime;
      if (SND.next[k] === undefined) SND.next[k] = t + a * Math.random();
      if (t < SND.next[k]) return false;
      SND.next[k] = t + a + Math.random() * (b - a);
      return true;
    };
    const farPos = (r0, r1, yy = 1.5) => {
      const a = Math.random() * 6.28, r = r0 + Math.random() * (r1 - r0);
      return new w(CX + Math.cos(a) * r, yy, CZ + Math.sin(a) * r);
    };
    // 合成：斑鸠"咕咕—咕"
    function dove(out, t) {
      const notes = [[0, 0.22, 520, 470], [0.32, 0.5, 560, 430], [0.95, 0.26, 500, 450]];
      for (const [d, L, f0, f1] of notes) Dn(out, t + d, L, "sine", f0, f1, 0.22, { att: 0.06, lp: 900 });
    }
    // 布谷鸟"布谷"（春天）
    function cuckoo(out, t) {
      for (let k = 0; k < 2 + ((Math.random() * 2) | 0); k++) {
        const b = t + k * 0.9;
        Dn(out, b, 0.28, "sine", 690, 670, 0.25, { att: 0.03 });
        Dn(out, b + 0.32, 0.4, "sine", 560, 540, 0.25, { att: 0.03 });
      }
    }
    // 青蛙（夏夜）
    function frogs(out, t) {
      const n = 3 + ((Math.random() * 6) | 0), f = 380 + Math.random() * 300;
      for (let i = 0; i < n; i++) Dn(out, t + i * 0.11, 0.07, "sawtooth", f, f * 0.8, 0.12, { bp: f * 1.6, q: 6, vib: 40, vibF: 60, att: 0.005 });
    }
    // 村里大喇叭的音乐（自己编的五声音阶小调，喇叭音色 + 回声）
    function broadcast(out, t) {
      const scale = [392, 440, 523, 587, 659, 784, 880];
      const tune = [2, 3, 4, 3, 2, 1, 2, -1, 4, 5, 6, 5, 4, 3, 4, -1, 2, 3, 2, 1, 0, 1, 2, -1, 3, 2, 1, 0, 1, 0, 0, -1];
      let tt = t;
      for (let rep = 0; rep < 2; rep++) for (const k of tune) {
        const L = 0.42;
        if (k >= 0) Dn(out, tt, L * 0.95, "square", scale[k], scale[k] * 1.002, 0.07, { bp: 1300, q: 1.2, vib: 6, vibF: 5.5, att: 0.03 });
        tt += L;
      }
      return tt - t;
    }
    // 摩托车 / 三轮拖拉机从公路上开过
    function startVehicle() {
      const ac = SND.ac, ag = window.__life && __life.engine(), tractor = ag ? ag.kind === "tractor" : Math.random() < 0.35;
      if (window.__life && !ag) return; // 路上没有车就不响
      const dir = Math.random() < 0.5 ? 1 : -1;
      const pan = Mn(new w(-170 * dir, 1, -7.7), SND.far);
      const o1 = ac.createOscillator(), o2 = ac.createOscillator(), am = ac.createOscillator(), amg = ac.createGain(), g = ac.createGain(), lp = ac.createBiquadFilter();
      o1.type = "sawtooth"; o2.type = "square";
      const f0 = tractor ? 34 : 72;
      o1.frequency.value = f0; o2.frequency.value = f0 * 2.01;
      am.frequency.value = tractor ? 9 : 31; amg.gain.value = 0.5;
      lp.type = "lowpass"; lp.frequency.value = tractor ? 700 : 1400;
      const vca = ac.createGain(); vca.gain.value = 0.5;
      am.connect(amg); amg.connect(vca.gain);
      o1.connect(lp); o2.connect(lp); lp.connect(vca); vca.connect(g); g.connect(pan);
      g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(tractor ? 0.5 : 0.35, ac.currentTime + 1.5);
      [o1, o2, am].forEach((o) => o.start());
      SND.moto = { ag, x: -170 * dir, dir, v: tractor ? 6 : 13, pan, o: [o1, o2, am], g, f0 };
    }
    function tickVehicle(dt) {
      const m = SND.moto; if (!m) return;
      if (!m.ag) m.x += m.dir * m.v * dt;
      const p = m.ag ? new w(m.ag.x, 1, m.ag.z) : new w(m.x, 1, -7.7), vx = m.ag ? m.ag.vx || 0 : m.dir * m.v, vz = m.ag ? m.ag.vz || 0 : 0;
      if (m.pan.positionX) { m.pan.positionX.value = p.x; } else m.pan.setPosition(p.x, p.y, p.z);
      // 多普勒：靠近音调高，走远音调低
      const to = Le.position.clone().sub(p); const vr = (vx * to.x + vz * to.z) / Math.max(1, to.length());
      const k = 343 / (343 - vr);
      m.o[0].frequency.value = m.f0 * k; m.o[1].frequency.value = m.f0 * 2.01 * k;
      if (m.ag ? !m.ag.vis || to.length() > 210 : Math.abs(m.x) > 175) {
        const t = SND.ac.currentTime; m.g.gain.setTargetAtTime(0, t, 0.3);
        m.o.forEach((o) => o.stop(t + 1.5)); SND.moto = null;
      }
    }
    // 脚步
    function footstep(out, t, kind, vol = 1) {
      SND.steps = (SND.steps || 0) + 1; SND.lastKind = kind;
      if (kind === "snow") {
        for (let i = 0; i < 7; i++) Zr(out, t + i * 0.018 + Math.random() * 0.01, 0.035, 0.22 * vol, 2600 + Math.random() * 2600, 3);
        Dn(out, t, 0.12, "sine", 140, 90, 0.2 * vol, { att: 0.01 });
      } else if (kind === "hard") {
        Zr(out, t, 0.05, 0.35 * vol, 1700, 1.5);
        Dn(out, t, 0.07, "sine", 150, 80, 0.35 * vol, { att: 0.003 });
      } else if (kind === "gravel") {
        for (let i = 0; i < 4; i++) Zr(out, t + i * 0.025 + Math.random() * 0.02, 0.04, 0.18 * vol, 3000 + Math.random() * 2500, 2);
        Dn(out, t, 0.08, "sine", 110, 70, 0.25 * vol, { att: 0.006 });
      } else {
        Zr(out, t, 0.09, 0.3 * vol, 500 + Math.random() * 200, 1.1);
        Dn(out, t, 0.09, "sine", 95, 60, 0.3 * vol, { att: 0.008 });
      }
      if (puddles.wet > 0.3 && kind !== "hard") Zr(out, t + 0.02, 0.14, 0.22 * vol * puddles.wet, 1600, 0.8);
    }
    const down = new zo(), DOWN = new w(0, -1, 0);
    function groundKind(x, z) {
      if (window.__room) return "hard";
      if (X.season === "snow") return "snow";
      down.set(new w(x, 1.0, z), DOWN); down.far = 3;
      const hits = down.intersectObjects([...Oi, ss], false);
      const h = hits[0];
      if (!h || h.object === ss || h.object.userData.farGround) return "dirt";
      const id = h.object.userData.id || "";
      if (/road/.test(id)) return "gravel";
      if (/yard|garden|crops|pigpen|cellar|roadside|dryingmat|straw|haystack/.test(id)) return "dirt";
      return "hard";
    }
    const me = { last: new w(), acc: 0, side: 0 };
    function tickSound(dt) {
      if (!Un || !Re) return;
      soundInit();
      if (!SND.ready) return;
      const ac = SND.ac, t = ac.currentTime;
      // 进屋：外面的声音变闷变小，听到雨打瓦
      const inside = !!(X.walk && window.__room);
      SND.lp.frequency.setTargetAtTime(inside ? 650 : 20000, t, 0.25);
      SND.lg.gain.setTargetAtTime(inside ? 0.6 : 1, t, 0.25);
      SND.roofGain.gain.setTargetAtTime(inside ? X.rain * 0.22 : 0, t, 0.5);
      // 自己的脚步
      if (X.walk) {
        const p = Le.position, d = Math.hypot(p.x - me.last.x, p.z - me.last.z);
        if (d < 2) me.acc += d; me.last.copy(p);
        if (me.acc > (window.__kid ? 0.48 : 0.68)) {
          me.acc = 0; me.side ^= 1;
          footstep(SND.step, t + 0.01, groundKind(p.x, p.z), 0.8 + me.side * 0.15);
        }
      } else me.last.copy(Le.position);
      // 附近的人走路（只算 9 米以内的）
      for (const p of people) {
        if (!p.o.visible) continue;
        const wp = p.o.getWorldPosition(tmpV);
        if (wp.distanceToSquared(Le.position) > 81) continue;
        const legs = p.o.userData.legs, z = legs[0].rotation.z;
        const sgn = z > 0.15 ? 1 : z < -0.15 ? -1 : 0;
        if (sgn && sgn !== p.lastStep) footstep(Mn(wp.clone().setY(0.1), Re.master), t + 0.01, groundKind(wp.x, wp.z), p.kid ? 0.35 : 0.5);
        if (sgn) p.lastStep = sgn;
      }
      // 村子背景声
      const h = X.hour, day = h > 5.8 && h < 19.6, storm = X.rain > 0.5 || X.weather === "下雪";
      const fair = !storm && X.rain === 0;
      if (due("fardog", day ? 18 : 10, day ? 55 : 35)) {
        const p = farPos(55, 140);
        Xo.bark(Mn(p, SND.far), t + 0.05);
        if (Math.random() < 0.5) Xo.bark(Mn(farPos(60, 150), SND.far), t + 1.2 + Math.random() * 1.5);
      }
      if (day && !storm && !SND.moto && (window.__life ? __life.engine() : due("vehicle", 45, 150))) startVehicle();
      tickVehicle(dt);
      if (day && fair && X.season !== "snow" && X.season !== "winter" && due("dove", 20, 55)) dove(Mn(farPos(30, 80, 6), SND.far), t + 0.05);
      if (X.season === "spring" && day && fair && due("cuckoo", 30, 80)) cuckoo(Mn(farPos(60, 130, 8), SND.far), t + 0.05);
      if ((X.season === "summer" || (X.season === "spring" && !day)) && !day && X.weather !== "大风" && due("frog", 0.4, 1.4))
        frogs(Mn(farPos(40, 110, 0.2), SND.far), t + 0.02);
      if (day && due("farRooster", 60, 160) && h < 11) Xo.rooster(Mn(farPos(70, 140), SND.far), t + 0.05);
      // 大喇叭：早上 6:30 前后、傍晚 17:30 前后各放一段
      const slot = h > 6.3 && h < 6.9 ? 1 : h > 17.3 && h < 17.9 ? 2 : 0;
      if (slot && SND.lastBcast !== slot && !storm) {
        SND.lastBcast = slot;
        broadcast(Mn(new w(CX + 60, 9, CZ - 95), SND.far), t + 0.1);
      }
      if (!slot) SND.lastBcast = 0;
    }
    const tmpV = new w();

    /* ---------- 10. 自动画质：手机卡就降，顺就升 ---------- */
    const AQ = { level: LOW ? 2 : 4, max: LOW ? 3 : 5, frames: 0, t0: performance.now(), good: 0, bad: 0, warm: performance.now() + (LOW ? 8000 : 5000), applied: -1, last: 0, want: 0 };
    const levels = LOW ? [
      { pr: 0.85, shadow: false, far: false },
      { pr: 1, shadow: false, far: true },
      { pr: 1.25, shadow: true, far: true },
      { pr: 1.6, shadow: true, far: true },
    ] : [
      { pr: 0.8, shadow: false, far: true },
      { pr: 1, shadow: false, far: true },
      { pr: 1, shadow: true, far: true, sh: 4 },
      { pr: 1.25, shadow: true, far: true, sh: 3 },
      { pr: 1.5, shadow: true, far: true, sh: 2 },
      { pr: 2, shadow: true, far: true, sh: 2 },
    ]; // sh：隔几帧算一次影子
    function applyQuality() {
      const L = levels[AQ.level];
      const pr = Math.min(devicePixelRatio, L.pr);
      if (Math.abs(wn.getPixelRatio() - pr) > 0.01) {
        wn.setPixelRatio(pr); wn.setSize(innerWidth, innerHeight);
        try { kr.setPixelRatio(pr); kr.setSize(innerWidth, innerHeight); } catch (e) {}
      }
      if (wn.shadowMap.enabled !== L.shadow) {
        wn.shadowMap.enabled = L.shadow;
        Ae.traverse((o) => o.material && [].concat(o.material).forEach((m) => (m.needsUpdate = true)));
      }
      trees.trunk.visible = trees.crown.visible = L.far;
      AQ.applied = AQ.level; window.__shEvery = L.sh || 2;
      window.__quality = AQ.level;
      AQ.warm = Math.max(AQ.warm, performance.now() + 2500); // 刚换过档会顿一下，不算
    }
    if (!LOW) applyQuality();
    function tickQuality() {
      if (X.show || document.hidden) { AQ.frames = 0; AQ.t0 = performance.now(); return; }
      AQ.frames++;
      const now = performance.now(), el = now - AQ.t0;
      if (el < 3000) return;
      const fps = (AQ.frames * 1000) / el;
      AQ.frames = 0; AQ.t0 = now;
      window.__fps = fps;
      if (now < AQ.warm) return; // 刚打开时要编译着色器，会卡一下，不算
      if (AQ.want) { // 刚升过一档：要是又卡了，退回去，以后不再往上试
        if (fps < AQ.want) { AQ.level--; AQ.max = AQ.level; AQ.good = AQ.bad = 0; AQ.want = 0; applyQuality(); return; } AQ.want = 0;
      }
      if (fps < (LOW ? 24 : 40)) { AQ.good = 0; if (++AQ.bad >= 2 && AQ.level > 0) { AQ.level--; AQ.bad = 0; applyQuality(); } }
      else if (fps > 55) { AQ.bad = 0; if (++AQ.good >= 3 && AQ.level < AQ.max) { AQ.level++; AQ.good = 0; AQ.want = LOW ? 30 : 48; applyQuality(); } }
      else { AQ.good = 0; AQ.bad = 0; }
    }
    window.__env = { ENVU, stars, moon, trees, clumpGeo, leafTex, swayLeaves, hills, lits, houseSpots, FAR, U, X, puddles, get bd() { return [solidParts, ghostParts]; }, noBd() { solidParts.concat(ghostParts).forEach((o) => o.parent && o.parent.remove(o)); solidParts = []; ghostParts = []; } };
    window.__setQuality = (l) => { AQ.level = l; applyQuality(); };

    // 调试用（控制台里可以用）
    window.__x = { q, Zs, r: wn, inside: () => document.getElementById('bInside').click(), cam: Le, ctl: Rt, scene: Ae, setTime: (h) => { bn.value = h; bi(h); }, weather: (w) => Ms(w), season: (s) => hi(s), walk: (on, o) => ws(on, o), dio: (on) => Gr(on), people, FAR, SND, groundKind, gk: (x, z) => { down.set(new w(x, 3, z), DOWN); down.far = 6; return down.intersectObjects([...Oi, ss], false).slice(0, 3).map((h) => (h.object === ss ? "GROUND" : h.object.userData.id) + "@" + h.point.y.toFixed(2)); } };

    /* ---------- 每帧 ---------- */
    __extraTick = (dt) => {
      T += dt;
      U.time.value = T;
      U.wind.value = 0.35 + X.wind * 1.6;
      try {
        tickFar(dt);
        tickEnv(dt);
        tickPuddles(dt);
        tickNight(dt);
        tickArms();
        tickSound(dt);
        tickQuality();
      } catch (e) {
        if (!window.__extraErr) { window.__extraErr = String(e && e.stack || e); console.error(e); }
      }
    };
  }
