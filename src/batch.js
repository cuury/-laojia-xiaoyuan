  /* ===================== 手机上少画几趟（2026-12）=====================
   * 大伯家、水池、桌椅、拖拉机、板车这些，是几百个一个颜色一小块拼起来的，手机一块一块地画很吃力。
   * 把同一个架子底下、不动的、没贴图的小块并成一整块来画。原来的小块还在（不画而已），
   * 每帧看一眼：谁动了、藏了、变色了，就把它拎出来单独画；进「编辑」时全部拆开。
   */
  function buildBatch({ ticks, ids }) {
    const B9 = [], dyn = new Set(), own = (m) => Object.prototype.hasOwnProperty.call(m, "onBeforeCompile"), kOf = (m) => { const k = own(m) ? m.customProgramCacheKey() : ""; return /\|aged[01]$/.test(k) && !/leafsway/.test(k) ? k : own(m) ? null : "-"; }; // 做旧、积雪、打湿那一层是按世界位置算的，并了也一样
    const ok = (o) => { const m = o.material; return o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !Array.isArray(m) && m.type === "MeshStandardMaterial" && m.visible !== false && !m.transparent && !m.map && !m.alphaMap && !m.normalMap && !m.emissiveMap && !m.vertexColors && kOf(m) !== null && !o.children.length && o.layers.mask === 1 && !(m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0) && o.visible && !dyn.has(o) && o.geometry.attributes.normal && o.geometry.attributes.position.count < 4000 && !(o.geometry.drawRange && o.geometry.drawRange.count < 1e9); };
    const snap = (o) => [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z, o.scale.x, o.scale.y, o.scale.z, o.material.color.getHex(), o.material.emissive.getHex()];
    const moved = (e) => { const o = e.o, s = e.s, p = o.position, r = o.rotation, k = o.scale; return !o.visible || o.parent !== e.p || p.x !== s[0] || p.y !== s[1] || p.z !== s[2] || r.x !== s[3] || r.y !== s[4] || r.z !== s[5] || k.x !== s[6] || k.y !== s[7] || k.z !== s[8] || o.material !== e.m || o.material.color.getHex() !== s[9] || o.material.emissive.getHex() !== s[10]; };
    const V = new w(), N3 = new ft();
    const build = (p, list, key) => {
      let nv = 0, ni9 = 0; for (const o of list) { const g = o.geometry; nv += g.attributes.position.count; ni9 += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni9) : new Uint16Array(ni9); let v0 = 0, i0 = 0;
      for (const o of list) { o.updateMatrix(); const g = o.geometry, P0 = g.attributes.position, N0 = g.attributes.normal, n = P0.count, c = o.material.color, flip = o.matrix.determinant() < 0; N3.copy(o.matrix).invert().transpose();
        for (let i = 0; i < n; i++) { V.fromBufferAttribute(P0, i).applyMatrix4(o.matrix); const k = (v0 + i) * 3; pos[k] = V.x; pos[k + 1] = V.y; pos[k + 2] = V.z; V.fromBufferAttribute(N0, i); const e = N3.elements, x = e[0] * V.x + e[4] * V.y + e[8] * V.z, y = e[1] * V.x + e[5] * V.y + e[9] * V.z, z = e[2] * V.x + e[6] * V.y + e[10] * V.z, l = Math.hypot(x, y, z) || 1; nor[k] = x / l; nor[k + 1] = y / l; nor[k + 2] = z / l; col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; }
        const I = g.index, m = I ? I.count : n; for (let i = 0; i < m; i += 3) for (const j of flip ? [0, 2, 1] : [0, 1, 2]) idx[i0++] = v0 + (I ? I.getX(i + j) : i + j); v0 += n; }
      const g = new gt(); g.setAttribute("position", new Ct(pos, 3)); g.setAttribute("normal", new Ct(nor, 3)); g.setAttribute("color", new Ct(col, 3)); g.setIndex(new Ct(idx, 1)); const q9 = list[0].material, m = new B(g, new Gt({ vertexColors: true, side: q9.side, flatShading: q9.flatShading, roughness: q9.roughness, metalness: q9.metalness })); if (own(q9)) { m.material.onBeforeCompile = q9.onBeforeCompile; const k9 = kOf(q9); m.material.customProgramCacheKey = () => k9; } m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.name = "batch"; p.add(m);
      const b = { m, p, key, e: list.map((o) => ({ o, p, m: o.material, s: snap(o) })) }; for (const o of list) o.layers.mask = 0; B9.push(b); };
    const drop = (b) => { for (const e of b.e) e.o.layers.mask = 1; b.p.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); B9.splice(B9.indexOf(b), 1); };
    const groupUp = (p, list) => { const by = new Map(); for (const o of list) { if (!ok(o)) continue; const m = o.material, k = [kOf(m), m.side, m.flatShading ? 1 : 0, m.metalness > 0.35 ? 1 : 0, o.castShadow ? 1 : 0, o.receiveShadow ? 1 : 0].join(); (by.get(k) || by.set(k, []).get(k)).push(o); } for (const [k, l] of by) if (l.length > 1) build(p, l, k); };
    const all = () => { for (const id of ids) { const r = q[id]; if (!r) continue; const ps = []; r.traverse((o) => { if (o.children.length > 1) ps.push(o); }); for (const p of ps) groupUp(p, p.children.slice()); } };
    let ed = false, wait = 1.5;
    ticks.push((dt) => {
      if (Kt) { if (!ed) { ed = true; while (B9.length) drop(B9[0]); } return; }
      if (ed) { ed = false; wait = 1; } if (wait > 0) { wait -= dt || 0.016; if (wait <= 0) all(); return; }
      for (let i = B9.length - 1; i >= 0; i--) { const b = B9[i]; let bad = null; for (const e of b.e) if (moved(e)) (bad = bad || []).push(e.o); if (bad) { const l = b.e.map((e) => e.o).filter((o) => !bad.includes(o) && o.parent === b.p); bad.forEach((o) => dyn.add(o)); drop(b); if (l.length > 1) build(b.p, l, b.key); } }
    });
    return { B9, dyn, all };
  }
