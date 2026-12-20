/* ============ Propzoria coded header visuals (canvas, no photos) ============ */
(function () {
  const GOLD = "255,206,110", BLUE = "120,175,255", WHITE = "235,243,255";
  const rgba = (c, a) => `rgba(${c},${a})`;
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ease = x => x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3);

  function glowLine(g, pts, col, a, w, blur) {
    g.save(); g.strokeStyle = rgba(col, a); g.lineWidth = w; g.shadowColor = rgba(col, 1); g.shadowBlur = blur || 8; g.lineJoin = "round"; g.lineCap = "round";
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.restore();
  }
  function bgGrid(g, w, h, t, step = 34) {
    g.save(); g.strokeStyle = rgba(BLUE, .07); g.lineWidth = 1;
    const off = (t * 8) % step;
    for (let x = -off; x < w; x += step) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y < h; y += step) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.restore();
  }
  function dots(g, w, h, t, n = 40, seed = 3) {
    const r = rnd(seed);
    for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, tw = .3 + .7 * Math.abs(Math.sin(t * (.5 + r()) + i)); g.fillStyle = rgba(r() > .8 ? GOLD : WHITE, .5 * tw); g.fillRect(x, y, 1.6, 1.6); }
  }
  // iso helpers
  const iso = (x, y, z, s, ox, oy) => [ox + (x - y) * s * .866, oy + (x + y) * s * .5 - z * s];

  const SCENES = {
    /* houses rising on an isometric plot grid */
    homes(g, w, h, t) {
      bgGrid(g, w, h, t); dots(g, w, h, t, 30, 7);
      const s = Math.min(w, h * 1.3) / 18, ox = w * .62, oy = h * .5;
      for (let i = -6; i <= 6; i++) { glowLine(g, [iso(i, -6, 0, s, ox, oy), iso(i, 6, 0, s, ox, oy)], BLUE, .14, 1, 0); glowLine(g, [iso(-6, i, 0, s, ox, oy), iso(6, i, 0, s, ox, oy)], BLUE, .14, 1, 0); }
      const H = [[-4, -3, 1.6], [-1, -4, 2.2], [2, -3, 1.4], [-4, 1, 1.9], [-1, 0, 2.8], [2, 1, 1.7], [-1, 4, 1.5], [3, 4, 2.1]];
      const cyc = 10, tt = t % cyc;
      H.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1])).forEach(([x, y, hh], i) => {
        const k = ease((tt - i * .45) / 1.2); if (k <= 0) return; const z = hh * k, W = 2.2, D = 2.2;
        const P = (a, b, c) => iso(x + a, y + b, c, s, ox, oy);
        // walls
        g.fillStyle = "rgba(22,52,110,.92)"; g.beginPath(); [P(0, D, 0), P(W, D, 0), P(W, D, z), P(0, D, z)].forEach((p, j) => j ? g.lineTo(...p) : g.moveTo(...p)); g.fill();
        g.fillStyle = "rgba(14,36,82,.95)"; g.beginPath(); [P(W, 0, 0), P(W, D, 0), P(W, D, z), P(W, 0, z)].forEach((p, j) => j ? g.lineTo(...p) : g.moveTo(...p)); g.fill();
        glowLine(g, [P(0, D, 0), P(0, D, z), P(W, D, z), P(W, D, 0)], BLUE, .55, 1.2, 4); glowLine(g, [P(W, D, z), P(W, 0, z), P(W, 0, 0)], BLUE, .45, 1.2, 4);
        // roof
        if (k > .95) { const r = ease((tt - i * .45 - 1.2) / .6), ridge = z + 1.1 * r;
          g.fillStyle = "rgba(212,165,55,.22)"; g.beginPath(); [P(0, D, z), P(W / 2, D, ridge), P(W / 2, 0, ridge), P(0, 0, z)].forEach((p, j) => j ? g.lineTo(...p) : g.moveTo(...p)); g.fill();
          glowLine(g, [P(0, D, z), P(W / 2, D, ridge), P(W, D, z)], GOLD, .95, 1.6, 10); glowLine(g, [P(W / 2, D, ridge), P(W / 2, 0, ridge)], GOLD, .8, 1.4, 8); glowLine(g, [P(W, D, z), P(W, 0, z)], GOLD, .6, 1.2, 6); }
        // windows
        for (let fz = .5; fz < z - .3; fz += .9) for (let fx = .45; fx < W - .3; fx += .8) { const on = Math.sin(t * .8 + x * 3 + fx * 5 + fz * 7) > -.2;
          const a = P(fx, D, fz), b = P(fx + .35, D, fz + .45); g.fillStyle = on ? "rgba(255,206,110,.9)" : "rgba(120,170,255,.25)"; g.shadowColor = "#ffce6e"; g.shadowBlur = on ? 8 : 0;
          g.beginPath(); g.moveTo(...a); g.lineTo(b[0], a[1] - (b[0] - a[0]) * .58); g.lineTo(b[0], b[1] - (b[0] - a[0]) * .58); g.lineTo(a[0], b[1]); g.fill(); g.shadowBlur = 0; }
        // price pin
        if (k > .95 && i % 2 === 0) { const p = P(W / 2, D / 2, z + 2.2 + Math.sin(t * 2 + i) * .15); g.save(); g.fillStyle = "rgba(212,165,55,.95)"; g.shadowColor = "#ffce6e"; g.shadowBlur = 12;
          g.beginPath(); g.arc(p[0], p[1], s * .32, 0, 7); g.fill(); g.fillStyle = "#0b1a33"; g.font = `700 ${Math.round(s * .36)}px Poppins,sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("⌂", p[0], p[1] + 1); g.restore(); }
      });
    },
    /* high-rise towers lighting floor by floor */
    towers(g, w, h, t) {
      dots(g, w, h, t, 50, 11);
      const r = rnd(5), base = h * .97, n = 9, gap = w * .9 / n;
      const sky = g.createLinearGradient(0, h * .4, 0, h); sky.addColorStop(0, "rgba(212,165,55,0)"); sky.addColorStop(1, "rgba(212,165,55,.14)"); g.fillStyle = sky; g.fillRect(0, h * .4, w, h * .6);
      for (let i = 0; i < n; i++) {
        const x = w * .1 + i * gap, tw = gap * (.55 + r() * .25), th = h * (.35 + r() * .55), floors = Math.floor(th / 9), cols = Math.max(2, Math.floor(tw / 9));
        const grad = g.createLinearGradient(0, base - th, 0, base); grad.addColorStop(0, "#1a3a78"); grad.addColorStop(1, "#0b1d44"); g.fillStyle = grad; g.fillRect(x, base - th, tw, th);
        glowLine(g, [[x, base], [x, base - th], [x + tw, base - th], [x + tw, base]], i % 3 ? BLUE : GOLD, .6, 1.2, 6);
        const wave = (t * 9 + i * 7) % (floors + 14);
        for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) { const on = f < wave && ((f * 7 + c * 3 + i) % 5) !== 0; if (!on) continue; const yy = base - 6 - f * 9, xx = x + 3 + c * (tw - 6) / cols;
          g.fillStyle = f > wave - 2 ? "rgba(255,240,200,.95)" : "rgba(255,200,110,.75)"; g.fillRect(xx, yy, (tw - 6) / cols - 2.5, 4.5); }
        const ey = base - 6 - ((Math.sin(t * .7 + i) + 1) / 2) * (th - 14); g.fillStyle = "rgba(160,210,255,.95)"; g.shadowColor = "#9cc2ff"; g.shadowBlur = 10; g.fillRect(x + tw - 4, ey, 2.5, 6); g.shadowBlur = 0;
        if (r() > .55) glowLine(g, [[x + tw / 2, base - th], [x + tw / 2, base - th - 16]], GOLD, .9, 1.4, 8);
      }
      glowLine(g, [[0, base], [w, base]], GOLD, .7, 1.5, 10);
    },
    /* top-down society map: roads, plots, pins */
    plots(g, w, h, t) {
      bgGrid(g, w, h, t * .3, 22);
      const r = rnd(9), cols = 9, rows = 5, cw = w / cols, ch = h / rows;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const k = (t * 1.2 - (i + j) * .25) % 9; if (k < 0) continue; const a = Math.min(1, k), x = i * cw + 6, y = j * ch + 6, pw = cw - 12, ph = ch - 12;
        g.fillStyle = rgba((i + j) % 4 ? BLUE : GOLD, .07 * a); g.fillRect(x, y, pw, ph); g.strokeStyle = rgba((i + j) % 4 ? BLUE : GOLD, .35 * a); g.lineWidth = 1; g.strokeRect(x, y, pw, ph);
        if ((i * 3 + j) % 2) { g.strokeStyle = rgba(BLUE, .18 * a); g.beginPath(); g.moveTo(x + pw / 2, y); g.lineTo(x + pw / 2, y + ph); g.moveTo(x, y + ph / 2); g.lineTo(x + pw, y + ph / 2); g.stroke(); } }
      glowLine(g, [[0, h * .52], [w * .35, h * .48], [w * .7, h * .56], [w, h * .5]], GOLD, .85, 2.4, 12);
      glowLine(g, [[w * .48, 0], [w * .52, h * .5], [w * .46, h]], GOLD, .7, 2, 10);
      for (let p = 0; p < 7; p++) { const x = w * (.12 + r() * .8), y = h * (.15 + r() * .7), ph = ((t * .6 + p * .37) % 3) / 3, drop = ease(ph * 4);
        const py = y - 24 * (1 - drop); g.save(); g.strokeStyle = rgba(GOLD, .6 * (1 - ph)); g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 6 + ph * 26, 0, 7); g.stroke();
        g.fillStyle = "#e3b54c"; g.shadowColor = "#ffce6e"; g.shadowBlur = 12; g.beginPath(); g.moveTo(x, py); g.arc(x, py - 11, 7, Math.PI * .75, Math.PI * .25); g.closePath(); g.fill(); g.fillStyle = "#0b1a33"; g.beginPath(); g.arc(x, py - 11, 2.6, 0, 7); g.fill(); g.restore(); }
    },
    /* price chart */
    chart(g, w, h, t) {
      bgGrid(g, w, h, 0, 40); dots(g, w, h, t, 25, 13);
      const n = 26, r = rnd(21), pts = []; let v = .55;
      for (let i = 0; i < n; i++) { v += (r() - .42) * .12; v = Math.max(.15, Math.min(.85, v)); pts.push([w * .06 + i * (w * .9 / (n - 1)), h * (1 - v) * .85 + h * .05]); }
      const prog = (t % 9) / 7, k = Math.min(n - 1, prog * (n - 1));
      for (let i = 0; i < n; i++) { const bh = h * (.08 + ((i * 37) % 23) / 60), a = i <= k ? 1 : .25; g.fillStyle = rgba(i % 5 ? BLUE : GOLD, .16 * a); g.fillRect(pts[i][0] - 5, h - bh, 10, bh); }
      const vis = pts.slice(0, Math.floor(k) + 1); if (k % 1 && vis.length < n) { const a = pts[Math.floor(k)], b = pts[Math.ceil(k)], f = k % 1; vis.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
      if (vis.length > 1) { const ar = g.createLinearGradient(0, 0, 0, h); ar.addColorStop(0, "rgba(212,165,55,.32)"); ar.addColorStop(1, "rgba(212,165,55,0)"); g.fillStyle = ar; g.beginPath(); g.moveTo(vis[0][0], h); vis.forEach(p => g.lineTo(...p)); g.lineTo(vis[vis.length - 1][0], h); g.fill();
        glowLine(g, vis, GOLD, 1, 2.6, 14); const e = vis[vis.length - 1]; g.save(); g.fillStyle = "#fff3cf"; g.shadowColor = "#ffce6e"; g.shadowBlur = 18; g.beginPath(); g.arc(e[0], e[1], 5, 0, 7); g.fill();
        g.fillStyle = "rgba(11,26,51,.85)"; g.strokeStyle = "rgba(255,206,110,.8)"; g.shadowBlur = 0; const lbl = "+" + (4 + (k * 1.7) % 9).toFixed(1) + "%"; g.font = "700 13px Poppins,sans-serif"; const tw = g.measureText(lbl).width + 16;
        g.beginPath(); g.roundRect(e[0] - tw / 2, e[1] - 36, tw, 22, 8); g.fill(); g.stroke(); g.fillStyle = "#ffd77a"; g.textAlign = "center"; g.fillText(lbl, e[0], e[1] - 20); g.restore(); }
    },
    /* flights into Pakistan */
    arcs(g, w, h, t) {
      dots(g, w, h, t, 60, 17);
      const cx = w * .55, cy = h * 1.6, R = h * 1.45;
      for (let la = 0; la < 14; la++) for (let lo = 0; lo < 60; lo++) { const a = Math.PI * (1.08 + lo / 60 * .84), rr = R - la * 9; const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * .62; if (y > h || y < 0) continue; g.fillStyle = rgba(BLUE, .08 + .1 * ((la + lo) % 3 === 0)); g.fillRect(x, y, 1.6, 1.6); }
      const hub = [w * .68, h * .62], src = [[w * .05, h * .35], [w * .2, h * .18], [w * .38, h * .1], [w * .95, h * .2], [w * .88, h * .45], [w * .12, h * .7]];
      src.forEach((s, i) => { const m = [(s[0] + hub[0]) / 2, Math.min(s[1], hub[1]) - h * .32], q = u => [(1 - u) * (1 - u) * s[0] + 2 * (1 - u) * u * m[0] + u * u * hub[0], (1 - u) * (1 - u) * s[1] + 2 * (1 - u) * u * m[1] + u * u * hub[1]];
        const P = []; for (let u = 0; u <= 1.001; u += .04) P.push(q(u)); glowLine(g, P, i % 2 ? BLUE : GOLD, .55, 1.4, 8);
        const u = ((t * .18 + i * .19) % 1), p = q(u), p2 = q(Math.min(1, u + .01)), ang = Math.atan2(p2[1] - p[1], p2[0] - p[0]);
        g.save(); g.translate(p[0], p[1]); g.rotate(ang); g.fillStyle = "#fff"; g.shadowColor = "#fff"; g.shadowBlur = 10; g.font = "18px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("✈", 0, 0); g.restore();
        g.fillStyle = rgba(WHITE, .9); g.beginPath(); g.arc(s[0], s[1], 2.5, 0, 7); g.fill(); });
      const pr = (t % 2) / 2; g.save(); g.strokeStyle = rgba(GOLD, 1 - pr); g.lineWidth = 2; g.beginPath(); g.arc(hub[0], hub[1], 6 + pr * 30, 0, 7); g.stroke(); g.fillStyle = "#e3b54c"; g.shadowColor = "#ffce6e"; g.shadowBlur = 16; g.beginPath(); g.arc(hub[0], hub[1], 6, 0, 7); g.fill(); g.restore();
      g.fillStyle = "#ffd77a"; g.font = "700 13px Poppins,sans-serif"; g.fillText("PAKISTAN", hub[0] + 12, hub[1] + 4);
    },
    /* blueprint drawing itself */
    blueprint(g, w, h, t) {
      g.fillStyle = "rgba(20,60,130,.22)"; g.fillRect(0, 0, w, h); bgGrid(g, w, h, 0, 18); bgGrid(g, w, h, 0, 90);
      const s = Math.min(w / 16, h / 9), ox = w * .2, oy = h * .12, P = (x, y) => [ox + x * s, oy + y * s];
      const walls = [[[0, 0], [10, 0], [10, 7], [0, 7], [0, 0]], [[4, 0], [4, 4]], [[4, 4], [10, 4]], [[6.5, 4], [6.5, 7]], [[0, 3.5], [4, 3.5]]];
      const total = (t * .35) % 1.4;
      walls.forEach((wl, i) => { const k = Math.max(0, Math.min(1, (total - i * .12) * 2.2)); if (!k) return; const pts = wl.map(p => P(...p)); let L = 0; const seg = []; for (let j = 1; j < pts.length; j++) { const d = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); seg.push(d); L += d; }
        let rem = L * k; const out = [pts[0]]; for (let j = 1; j < pts.length && rem > 0; j++) { const d = seg[j - 1], f = Math.min(1, rem / d); out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * f, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * f]); rem -= d; }
        glowLine(g, out, WHITE, .9, i ? 2 : 3, 6); });
      if (total > .8) { g.save(); g.globalAlpha = Math.min(1, (total - .8) * 3); g.fillStyle = "rgba(255,215,122,.95)"; g.font = `600 ${Math.round(s * .42)}px Poppins,sans-serif`; [["Bed 1", 1.2, 1.8], ["Lounge", 6, 2], ["Kitchen", 7.5, 5.8], ["Bed 2", 1.3, 5.5], ["Bath", 4.6, 5.8]].forEach(([n, x, y]) => g.fillText(n, ...P(x, y)));
        glowLine(g, [P(0, -.7), P(10, -.7)], GOLD, .8, 1, 4); g.fillText("40 ft", ...P(4.4, -1)); glowLine(g, [P(10.7, 0), P(10.7, 7)], GOLD, .8, 1, 4); g.fillText("70 ft", ...P(10.9, 3.7)); g.restore(); }
      const c = P(13.4, 2.2), ang = t * .6; g.save(); g.strokeStyle = rgba(GOLD, .8); g.lineWidth = 1.4; g.beginPath(); g.arc(c[0], c[1], s * 1.3, 0, 7); g.stroke(); g.translate(c[0], c[1]); g.rotate(ang); g.beginPath(); g.moveTo(0, -s * 1.1); g.lineTo(s * .25, 0); g.lineTo(0, s * 1.1); g.lineTo(-s * .25, 0); g.closePath(); g.fillStyle = "rgba(255,206,110,.5)"; g.fill(); g.stroke(); g.restore();
    },
    /* rotating 3D wireframe house */
    wire(g, w, h, t) {
      bgGrid(g, w, h, t * .3); dots(g, w, h, t, 30, 19);
      const V = [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1], [-1, 1.2, -1], [1, 1.2, -1], [1, 1.2, 1], [-1, 1.2, 1], [0, 2, -1], [0, 2, 1], [-.3, 0, 1], [.3, 0, 1], [-.3, .8, 1], [.3, .8, 1]];
      const E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7], [4, 8], [5, 8], [7, 9], [6, 9], [8, 9], [10, 12], [12, 13], [13, 11]];
      const a = t * .5, cs = Math.cos(a), sn = Math.sin(a), S = Math.min(w, h) * .27, cx = w * .58, cy = h * .66;
      const pr = ([x, y, z]) => { const X = x * cs - z * sn, Z = x * sn + z * cs, k = 3 / (3 + Z * .5); return [cx + X * S * k, cy - (y * S * k) + Z * S * .25 * k]; };
      for (let i = -4; i <= 4; i++) { glowLine(g, [pr([i * .5, 0, -2]), pr([i * .5, 0, 2])], BLUE, .18, 1, 0); glowLine(g, [pr([-2, 0, i * .5]), pr([2, 0, i * .5])], BLUE, .18, 1, 0); }
      E.forEach(([p, q], i) => glowLine(g, [pr(V[p]), pr(V[q])], i > 11 && i < 17 ? GOLD : WHITE, .9, 1.8, 10));
      V.slice(0, 10).forEach(v => { const p = pr(v); g.fillStyle = "#ffd77a"; g.beginPath(); g.arc(p[0], p[1], 2.6, 0, 7); g.fill(); });
    },
    /* legal shield + documents */
    shield(g, w, h, t) {
      dots(g, w, h, t, 40, 23); const cx = w * .6, cy = h * .5, s = Math.min(w, h) * .36;
      for (let i = 0; i < 3; i++) { const a = t * .4 + i * 2.1, x = cx + Math.cos(a) * s * 1.6, y = cy + Math.sin(a) * s * .7; g.save(); g.translate(x, y); g.rotate(Math.sin(a) * .2); g.fillStyle = "rgba(22,52,110,.9)"; g.strokeStyle = "rgba(156,194,255,.6)"; g.lineWidth = 1.2; g.beginPath(); g.roundRect(-s * .3, -s * .38, s * .6, s * .76, 6); g.fill(); g.stroke();
        for (let l = 0; l < 4; l++) { g.fillStyle = l ? "rgba(156,194,255,.4)" : "rgba(255,206,110,.8)"; g.fillRect(-s * .2, -s * .24 + l * s * .14, s * (l ? .4 : .26), 3); } g.restore(); }
      const pts = [[0, -1], [.8, -.7], [.75, .2], [0, 1], [-.75, .2], [-.8, -.7], [0, -1]].map(([x, y]) => [cx + x * s, cy + y * s]);
      g.save(); g.fillStyle = "rgba(12,32,76,.92)"; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fill(); g.restore();
      glowLine(g, pts, GOLD, 1, 3, 16);
      const k = ease(((t % 4) - .5) / 1.2), c1 = [cx - s * .35, cy], c2 = [cx - s * .08, cy + s * .3], c3 = [cx + s * .4, cy - s * .3];
      if (k > 0) { const pp = k < .4 ? [c1, [c1[0] + (c2[0] - c1[0]) * k / .4, c1[1] + (c2[1] - c1[1]) * k / .4]] : [c1, c2, [c2[0] + (c3[0] - c2[0]) * (k - .4) / .6, c2[1] + (c3[1] - c2[1]) * (k - .4) / .6]]; glowLine(g, pp, WHITE, 1, 5, 14); }
    },
    /* contact: radiating signal + chat bubbles */
    signal(g, w, h, t) {
      dots(g, w, h, t, 40, 29); const cx = w * .72, cy = h * .5;
      for (let i = 0; i < 5; i++) { const p = ((t * .5 + i / 5) % 1); g.strokeStyle = rgba(i % 2 ? BLUE : GOLD, .6 * (1 - p)); g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 14 + p * Math.min(w, h) * .55, 0, 7); g.stroke(); }
      g.save(); g.fillStyle = "#e3b54c"; g.shadowColor = "#ffce6e"; g.shadowBlur = 20; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill(); g.fillStyle = "#0b1a33"; g.font = "700 16px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("☎", cx, cy + 1); g.restore();
      [["Is it LDA approved?", -.3, -.32, 0], ["Yes — NOC issued ✓", .08, -.12, 1], ["Book a site visit", -.24, .22, 2]].forEach(([s, dx, dy, i]) => { const ph = (t * .4 + i * .33) % 1; if (ph > .85) return; const a = Math.min(1, ph * 5), x = cx + dx * w, y = cy + dy * h - ph * 10;
        g.save(); g.globalAlpha = a; g.font = "600 13px Poppins,sans-serif"; const tw = g.measureText(s).width + 22; g.fillStyle = i === 1 ? "rgba(212,165,55,.95)" : "rgba(22,52,110,.95)"; g.strokeStyle = "rgba(156,194,255,.6)"; g.beginPath(); g.roundRect(x, y, tw, 30, 14); g.fill(); g.stroke();
        g.fillStyle = i === 1 ? "#0b1a33" : "#fff"; g.fillText(s, x + 11, y + 20); g.restore(); });
    },
    /* rotating dotted globe */
    dotglobe(g, w, h, t) {
      dots(g, w, h, t, 50, 31); const R = Math.min(h * .4, w * .3), cx = w * .6, cy = h * .5, rot = t * .25;
      g.save(); const rg = g.createRadialGradient(cx, cy, R * .7, cx, cy, R * 1.2); rg.addColorStop(0, "rgba(90,150,255,0)"); rg.addColorStop(.85, "rgba(90,150,255,.25)"); rg.addColorStop(1, "rgba(90,150,255,0)"); g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, R * 1.2, 0, 7); g.fill(); g.restore();
      for (let la = -80; la <= 80; la += 6) for (let lo = 0; lo < 360; lo += 6) { const L = la * Math.PI / 180, O = lo * Math.PI / 180 + rot; const x = Math.cos(L) * Math.sin(O), y = Math.sin(L), z = Math.cos(L) * Math.cos(O); if (z < 0) continue;
        const land = Math.sin(L * 3 + 1) * Math.cos(O * 2 - L) + Math.sin(O * 3) * .6 > .25; g.fillStyle = land ? rgba(GOLD, .35 + z * .6) : rgba(BLUE, .12 + z * .25); const sz = land ? 2.2 : 1.4; g.fillRect(cx + x * R - sz / 2, cy - y * R - sz / 2, sz, sz); }
      glowLine(g, Array.from({length: 61}, (_, i) => { const a = i / 60 * Math.PI * 2; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; }), BLUE, .6, 1.4, 12);
      for (let k = 0; k < 4; k++) { const a0 = rot + k * 1.6, P = []; for (let u = 0; u <= 1.001; u += .05) { const O = a0 + u * 1.2, L = .3 + Math.sin(u * Math.PI) * .5 + k * .1, z = Math.cos(L) * Math.cos(O); if (z < 0) break; const lift = 1 + Math.sin(u * Math.PI) * .18; P.push([cx + Math.cos(L) * Math.sin(O) * R * lift, cy - Math.sin(L) * R * lift]); } if (P.length > 2) glowLine(g, P, WHITE, .75, 1.3, 10); }
    },
    /* isometric city growing */
    isocity(g, w, h, t) {
      dots(g, w, h, t, 30, 37); const s = Math.min(w, h * 1.7) / 20, ox = w * .58, oy = h * .22, r = rnd(41);
      const cells = []; for (let x = -6; x <= 6; x += 2) for (let y = -6; y <= 6; y += 2) cells.push([x, y, .6 + r() * 5, r()]);
      cells.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
      const tt = t % 12;
      cells.forEach(([x, y, hh, seed], i) => { const k = ease((tt - seed * 4) / 1.5); if (k <= 0) { glowLine(g, [iso(x, y, 0, s, ox, oy), iso(x + 1.6, y, 0, s, ox, oy), iso(x + 1.6, y + 1.6, 0, s, ox, oy), iso(x, y + 1.6, 0, s, ox, oy), iso(x, y, 0, s, ox, oy)], BLUE, .2, 1, 0); return; }
        const z = hh * k, Wd = 1.6, P = (a, b, c) => iso(x + a, y + b, c, s, ox, oy);
        g.fillStyle = "rgba(20,48,104,.95)"; g.beginPath(); [P(0, Wd, 0), P(Wd, Wd, 0), P(Wd, Wd, z), P(0, Wd, z)].forEach((p, j) => j ? g.lineTo(...p) : g.moveTo(...p)); g.fill();
        g.fillStyle = "rgba(12,32,74,.97)"; g.beginPath(); [P(Wd, 0, 0), P(Wd, Wd, 0), P(Wd, Wd, z), P(Wd, 0, z)].forEach((p, j) => j ? g.lineTo(...p) : g.moveTo(...p)); g.fill();
        const top = seed > .7; g.fillStyle = top ? "rgba(212,165,55,.55)" : "rgba(60,110,200,.55)"; g.beginPath(); [P(0, 0, z), P(Wd, 0, z), P(Wd, Wd, z), P(0, Wd, z)].forEach((p, j) => j ? g.lineTo(...p) : g.moveTo(...p)); g.fill();
        glowLine(g, [P(0, Wd, z), P(0, 0, z), P(Wd, 0, z), P(Wd, Wd, z), P(0, Wd, z), P(0, Wd, 0)], top ? GOLD : BLUE, .75, 1.1, top ? 10 : 4);
        for (let fz = .4; fz < z - .2; fz += .55) { const a = P(.3, Wd, fz), b = P(Wd - .3, Wd, fz); if (Math.sin(fz * 9 + x + y + t) > -.3) { g.strokeStyle = "rgba(255,206,110,.55)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); } } });
    },
    /* construction cranes building a tower */
    cranes(g, w, h, t) {
      dots(g, w, h, t, 30, 43); const base = h * .97;
      const floors = Math.floor((t * 1.2) % 18), fx = w * .5, fw = w * .14;
      for (let f = 0; f < floors; f++) { const y = base - (f + 1) * (h * .045); g.fillStyle = f === floors - 1 ? "rgba(212,165,55,.55)" : "rgba(20,48,104,.95)"; g.fillRect(fx, y, fw, h * .04); g.strokeStyle = "rgba(156,194,255,.5)"; g.strokeRect(fx, y, fw, h * .04);
        for (let c = 0; c < 5; c++) if ((f + c) % 3) { g.fillStyle = "rgba(255,206,110,.7)"; g.fillRect(fx + 6 + c * (fw - 12) / 5, y + h * .012, (fw - 12) / 5 - 4, h * .016); } }
      const crane = (mx, mh, jl, ang, col) => { const top = base - mh; glowLine(g, [[mx, base], [mx, top]], col, .9, 3, 8);
        for (let y = base; y > top; y -= 14) glowLine(g, [[mx - 5, y], [mx + 5, y - 14], [mx - 5, y - 14]], col, .4, 1, 0);
        const jx = mx + Math.cos(ang) * jl, back = mx - Math.cos(ang) * jl * .3; glowLine(g, [[back, top], [jx, top]], col, .95, 2.4, 10); glowLine(g, [[mx, top - 26], [jx, top], [mx, top - 26], [back, top]], col, .6, 1.2, 4);
        g.fillStyle = rgba(col, .9); g.fillRect(back - 10, top, 14, 12);
        const tr = mx + Math.cos(ang) * jl * (.55 + .3 * Math.sin(t * .8)), hook = top + h * .25 + Math.sin(t * 1.3) * h * .08; glowLine(g, [[tr, top], [tr, hook]], WHITE, .8, 1, 4); g.fillStyle = "#e3b54c"; g.fillRect(tr - 9, hook, 18, 9); };
      crane(w * .36, h * .82, w * .32, Math.sin(t * .3) * .25, GOLD); crane(w * .82, h * .7, w * .22, Math.PI + Math.sin(t * .35 + 1) * .3, BLUE);
      glowLine(g, [[0, base], [w, base]], GOLD, .7, 1.5, 10);
    },
    /* search radar with pins */
    radar(g, w, h, t) {
      dots(g, w, h, t, 40, 47); const cx = w * .62, cy = h * .55, R = Math.min(w * .32, h * .7);
      for (let i = 1; i <= 4; i++) { g.strokeStyle = rgba(BLUE, .25); g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, R * i / 4, 0, 7); g.stroke(); }
      g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.moveTo(cx, cy - R); g.lineTo(cx, cy + R); g.stroke();
      const a = t * 1.1; g.save(); const sw = g.createConicGradient ? g.createConicGradient(a - .9, cx, cy) : null; if (sw) { sw.addColorStop(0, "rgba(212,165,55,0)"); sw.addColorStop(.14, "rgba(212,165,55,.35)"); sw.addColorStop(.15, "rgba(212,165,55,0)"); g.fillStyle = sw; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); } g.restore();
      glowLine(g, [[cx, cy], [cx + Math.cos(a) * R, cy + Math.sin(a) * R]], GOLD, .95, 2, 12);
      const r = rnd(53); for (let i = 0; i < 10; i++) { const pa = r() * 6.283, pd = (.25 + r() * .7) * R, x = cx + Math.cos(pa) * pd, y = cy + Math.sin(pa) * pd, since = ((a - pa) % 6.283 + 6.283) % 6.283, al = Math.max(0, 1 - since / 4);
        g.save(); g.globalAlpha = .25 + al * .75; g.fillStyle = "#ffd77a"; g.shadowColor = "#ffce6e"; g.shadowBlur = 12 * al; g.beginPath(); g.arc(x, y, 3.5 + al * 2, 0, 7); g.fill(); g.restore(); }
    },
  };

  function heroFx(cv, theme) {
    const scene = SCENES[theme]; if (!scene || !cv) return;
    const g = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, vis = true, last = 0; const t0 = performance.now();
    const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener("resize", size);
    if ("IntersectionObserver" in window) new IntersectionObserver(e => vis = e[0].isIntersecting).observe(cv);
    const draw = now => { g.clearRect(0, 0, W, H); scene(g, W, H, (now - t0) / 1000); };
    if (still) { draw(t0 + 6000); return; }
    (function loop(now) { requestAnimationFrame(loop); if (!vis || document.hidden || now - last < 33) return; last = now; draw(now); })(t0);
  }
  window.heroFx = heroFx;

  /* which visual each page/section uses */
  const page = (location.pathname.split("/").pop() || "index.html").replace(".html", "");
  const cat = new URLSearchParams(location.search).get("c");
  const CATFX = {projects: "cranes", investment: "chart", commercial: "towers", residential: "homes", apartments: "towers", land: "plots", hospitality: "towers", societies: "plots"};
  const CL_FX = {property: "homes", rooms: "towers", home: "wire", services: "cranes"};
  const PAGEFX = {properties: "homes", apartments: "towers", societies: "plots", rates: "chart", overseas: "arcs", tools: "blueprint", design: "wire", guide: "shield", contact: "signal", countries: "dotglobe", country: "dotglobe", developments: "isocity", project: "isocity", search: "radar", classifieds: (CL_FX[cat] || "isocity"), ad: "isocity", "post-ad": "blueprint", pricing: "chart", devprojects: "cranes", devproject: "isocity", compare: "chart", category: CATFX[cat] || "cranes"};
  window.PAGE_FX = PAGEFX[page] || null;
  window.attachHeaderFx = function () {
    if (!window.PAGE_FX) return;
    document.querySelectorAll(".ghero-sub").forEach(hd => { if (hd.querySelector("canvas.hfx")) return; const c = document.createElement("canvas"); c.className = "hfx"; hd.prepend(c); heroFx(c, window.PAGE_FX); });
  };
})();
