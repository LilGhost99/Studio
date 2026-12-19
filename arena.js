// ---- Arena en movimiento (modo oscuro) ----
// 1) Polvo: granitos blancos que flotan despacio sobre el papel, detrás del contenido.
// 2) Dunas: al final de la página, tres capas de arena granulada que avanzan lentamente.
// Se pausa cuando no se ve, y con "reducir movimiento" se dibuja quieta.
(function () {
  var raiz = document.documentElement;
  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  function oscuro() { return raiz.dataset.theme === 'dark'; }

  // Textura de grano (se hace una vez): puntitos blancos de distinto brillo.
  function hacerGrano(tam) {
    // Ruido suave (manchas) por ruido fino (granos) = arena con grumos, no estática de tele.
    var bajo = document.createElement('canvas'); bajo.width = bajo.height = 24;
    var bg = bajo.getContext('2d'), bi = bg.createImageData(24, 24);
    for (var j = 0; j < bi.data.length; j += 4) { var q = Math.random() * 255; bi.data[j] = bi.data[j + 1] = bi.data[j + 2] = q; bi.data[j + 3] = 255; }
    bg.putImageData(bi, 0, 0);
    var suave = document.createElement('canvas'); suave.width = suave.height = tam;
    var sg = suave.getContext('2d'); sg.imageSmoothingEnabled = true;
    // Tres copias para que se repita sin costura.
    for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) sg.drawImage(bajo, ox * tam, oy * tam, tam, tam);
    var sd = sg.getImageData(0, 0, tam, tam).data;
    var c = document.createElement('canvas'); c.width = c.height = tam;
    var g = c.getContext('2d'), img = g.createImageData(tam, tam), d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var m = sd[i] / 255;                       // 0..1 mancha
      var dens = .18 + m * .55;                  // más granos en las manchas claras
      if (Math.random() < dens) {
        var v = 180 + Math.random() * 75;
        d[i] = v; d[i + 1] = v; d[i + 2] = v - 8;
        d[i + 3] = (90 + Math.random() * 165) * (.55 + m * .45);
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  // ---------- Polvo flotante ----------
  var polvo = document.createElement('canvas');
  polvo.className = 'arena-polvo'; polvo.setAttribute('aria-hidden', 'true');
  document.body.appendChild(polvo);
  var pg = polvo.getContext('2d'), granos = [], PW = 0, PH = 0;
  function medirPolvo() {
    // Un poco más alto que la pantalla, por si el navegador esconde su barra al bajar.
    PW = innerWidth; PH = innerHeight + 140; polvo.style.height = PH + 'px';
    polvo.width = PW * DPR; polvo.height = PH * DPR;
    pg.setTransform(DPR, 0, 0, DPR, 0, 0);
    var n = Math.round(Math.min(140, PW * PH / 9000));
    granos = [];
    for (var i = 0; i < n; i++) granos.push({
      x: Math.random() * PW, y: Math.random() * PH,
      r: Math.random() < .85 ? .5 + Math.random() * .8 : 1.2 + Math.random() * .9,
      vx: .04 + Math.random() * .12, vy: -.02 - Math.random() * .07,
      a: .12 + Math.random() * .35, f: Math.random() * 6.28
    });
  }

  // ---------- Dunas ----------
  var dunas = document.createElement('canvas');
  dunas.className = 'arena-dunas'; dunas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(dunas);
  var dg = dunas.getContext('2d'), DW = 0, DH = 0, patron = null;
  var CAPAS = [
    { alto: .78, amp: .10, k: [1.1, 2.6], vel: .010, brillo: .4, desliza: 5 },
    { alto: .58, amp: .13, k: [0.8, 2.1], vel: .015, brillo: .7, desliza: 9 },
    { alto: .38, amp: .12, k: [1.5, 3.2], vel: .022, brillo: 1, desliza: 15 }
  ];
  function medirDunas() {
    DW = document.documentElement.clientWidth;
    DH = DW < 700 ? 230 : Math.max(150, Math.min(280, DW * .19));
    dunas.width = DW * DPR; dunas.height = DH * DPR;
    dunas.style.height = DH + 'px';
    dg.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!patron) patron = dg.createPattern(hacerGrano(256), 'repeat');
  }
  function cresta(capa, x, t) {
    var u = x / DW * Math.PI * 2;
    return DH * (1 - capa.alto) +
      DH * capa.amp * (Math.sin(u * capa.k[0] + t * capa.vel * 6) * .6 +
                       Math.sin(u * capa.k[1] - t * capa.vel * 9 + 1.7) * .4);
  }
  function dibujarDunas(t) {
    dg.clearRect(0, 0, DW, DH);
    for (var i = 0; i < CAPAS.length; i++) {
      var c = CAPAS[i];
      dg.save();
      dg.beginPath(); dg.moveTo(0, DH);
      for (var x = 0; x <= DW + 8; x += 8) dg.lineTo(x, cresta(c, x, t));
      dg.lineTo(DW, DH); dg.closePath(); dg.clip();
      // Grano que se desliza: la arena "camina" hacia la derecha.
      var off = (t * c.desliza) % 256;
      dg.translate(off, i * 37);
      dg.globalAlpha = c.brillo; dg.fillStyle = patron;
      dg.fillRect(-off - 256, -i * 37, DW + 512, DH + 256);
      dg.setTransform(DPR, 0, 0, DPR, 0, 0);
      // Más brillante en la cresta y se apaga hacia abajo, como la foto.
      var top = DH * (1 - c.alto - c.amp);
      var grad = dg.createLinearGradient(0, top, 0, DH);
      grad.addColorStop(0, 'rgba(21,21,21,0)');
      grad.addColorStop(.35, 'rgba(21,21,21,.15)');
      grad.addColorStop(1, 'rgba(21,21,21,.55)');
      dg.globalAlpha = 1; dg.fillStyle = grad; dg.fillRect(0, 0, DW, DH);
      dg.restore();
    }
  }

  // ---------- Animación ----------
  var vivo = true, duneVisible = false, t0 = performance.now(), ultimo = 0;
  function cuadro(now) {
    if (!vivo) return;
    requestAnimationFrame(cuadro);
    if (now - ultimo < 33) return;            // ~30 cuadros por segundo basta
    ultimo = now;
    var on = oscuro();
    polvo.style.display = dunas.style.display = on ? '' : 'none';
    if (!on) return;
    var t = (now - t0) / 1000;
    pg.clearRect(0, 0, PW, PH);
    for (var i = 0; i < granos.length; i++) {
      var p = granos[i];
      p.x += p.vx; p.y += p.vy + Math.sin(t * .6 + p.f) * .03;
      if (p.x > PW + 4) p.x = -4; if (p.y < -4) p.y = PH + 4;
      pg.globalAlpha = p.a * (.7 + .3 * Math.sin(t * 1.3 + p.f));
      pg.fillStyle = '#F2F0E8';
      pg.beginPath(); pg.arc(p.x, p.y, p.r, 0, 6.283); pg.fill();
    }
    if (duneVisible) dibujarDunas(t);
  }

  medirPolvo(); medirDunas();
  raiz.classList.add('arena-on');
  if (quieto) {
    // Una sola foto quieta.
    vivo = false;
    var pintarQuieto = function () {
      var on = oscuro();
      polvo.style.display = dunas.style.display = on ? '' : 'none';
      if (!on) return;
      for (var i = 0; i < granos.length; i++) { var p = granos[i]; pg.globalAlpha = p.a; pg.fillStyle = '#F2F0E8'; pg.beginPath(); pg.arc(p.x, p.y, p.r, 0, 6.283); pg.fill(); }
      dibujarDunas(0);
    };
    pintarQuieto();
    new MutationObserver(pintarQuieto).observe(raiz, { attributes: true, attributeFilter: ['data-theme'] });
  } else {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { duneVisible = e[0].isIntersecting; }).observe(dunas);
    } else duneVisible = true;
    document.addEventListener('visibilitychange', function () {
      var antes = vivo; vivo = !document.hidden;
      if (vivo && !antes) requestAnimationFrame(cuadro);
    });
    requestAnimationFrame(cuadro);
  }
  var espera, anchoAntes = innerWidth;
  addEventListener('resize', function () {
    // En celular, esconder la barra del navegador cambia el alto: no reiniciar por eso.
    if (innerWidth === anchoAntes) return;
    anchoAntes = innerWidth;
    clearTimeout(espera);
    espera = setTimeout(function () { medirPolvo(); medirDunas(); if (quieto) dibujarDunas(0); }, 150);
  });
})();
