/* js/torso.js — Этап 3: Анфас и Профиль */

(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';

  const params = {
    neckWidth: 0.20, chestWidth: 0.7, chestHeightCorr: -0.15, topNarrow: 0.6, bottomWide: 0.8,
    pelvisWidthCorr: 0, pelvisHeightCorr: 0, pelvisRounding: 0.6,
    chestTilt: 0, pelvisTilt: 0, trapNeckAttach: 0.5, trapShoulderAttach: 0,
  };
  const DEFAULT_PARAMS = Object.freeze({ ...params });
  let els = null;

  function ensureDom() {
    if (els) return els;
    const neckGroup = document.getElementById('neckGroup');
    const chestGroup = document.getElementById('chestGroup');
    const pelvisGroup = document.getElementById('pelvisGroup');
    const headsLayer = document.getElementById('headsLayer');
    if (!neckGroup || !chestGroup || !pelvisGroup || !headsLayer) return null;

    let grid = document.getElementById('torsoGridLayer');
    if (!grid) {
      grid = document.createElementNS(NS, 'g');
      grid.setAttribute('id', 'torsoGridLayer');
      grid.setAttribute('class', 'no-export');
      headsLayer.appendChild(grid);
    }
    els = { neckGroup, chestGroup, pelvisGroup, headsLayer, grid };
    return els;
  }

  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  function svgEl(name, attrs) {
    const node = document.createElementNS(NS, name);
    if (attrs) for (const k in attrs) node.setAttribute(k, attrs[k]);
    return node;
  }

  function computeTorso(geo) {
    const headH = geo.headHeight;
    const cx = geo.centerX;
    const chestHeightPx = headH * (1 + params.chestHeightCorr);
    const chestY0 = geo.topY + headH;
    const chestRx = (headH * params.chestWidth) / 2; 
    const cpTopX = chestRx * params.topNarrow;
    const cpBottomX = chestRx * params.bottomWide;
    const pelvisH = (chestRx * 2) * (1 + params.pelvisHeightCorr);
    const pelvisW = chestHeightPx * (1 + params.pelvisWidthCorr);
    const chestYBot = chestY0 + chestHeightPx;
    const pelvisY0 = chestYBot;
    const pelvisX0 = cx - pelvisW / 2;
    const rad = Math.min(pelvisW, pelvisH) / 2 * params.pelvisRounding;

    return { headH, cx, chestY0, chestHeightPx, chestRx, cpTopX, cpBottomX,
             pelvisW, pelvisH, pelvisY0, pelvisX0, rad,
             chestTilt: params.chestTilt, pelvisTilt: params.pelvisTilt };
  }

  function drawGrid(h) {
    const { grid } = els;
    clear(grid);
    const lineX1 = h.cx - h.headH * 0.75;
    const lineX2 = h.cx + h.headH * 0.75;
    const lines = [
      { y: h.chestY0, label: 'T0' }, { y: h.chestY0 + h.chestHeightPx / 2, label: 'T1' },
      { y: h.chestY0 + h.chestHeightPx, label: 'T2' }, { y: h.pelvisY0 + h.pelvisH, label: 'T3' },
    ];
    for (const { y, label } of lines) {
      grid.appendChild(svgEl('line', { x1: lineX1, x2: lineX2, y1: y, y2: y, stroke: '#9aa0a6', 'stroke-width': 2, 'stroke-dasharray': '16 12' }));
      const t = svgEl('text', { x: lineX1 - 12, y: y + 8, 'text-anchor': 'end', 'font-size': 28, 'font-family': 'system-ui, sans-serif', fill: '#9aa0a6' });
      t.textContent = label;
      grid.appendChild(t);
    }
  }

  function drawTorsoFrontal(h) {
    const { neckGroup, chestGroup, pelvisGroup } = els;
    clear(neckGroup); clear(chestGroup); clear(pelvisGroup);

    const headGeo = window.Head && window.Head.lastGeometry;
    const neckHalfW = (h.headH * params.neckWidth) / 2;

    if (headGeo) {
      const leftX = h.cx - neckHalfW;
      const rightX = h.cx + neckHalfW;
      // Упрощенная шея для анфаса
      neckGroup.appendChild(svgEl('line', { x1: leftX, y1: headGeo.l4, x2: leftX, y2: h.chestY0, fill: 'none' }));
      neckGroup.appendChild(svgEl('line', { x1: rightX, y1: headGeo.l4, x2: rightX, y2: h.chestY0, fill: 'none' }));
    }

    const chestCenterY = h.chestY0 + h.chestHeightPx / 2;
    if (h.chestTilt !== 0) chestGroup.setAttribute('transform', `rotate(${h.chestTilt}, ${h.cx}, ${chestCenterY})`);
    else chestGroup.removeAttribute('transform');

    const x0 = h.cx, y0 = h.chestY0, yMid = y0 + h.chestHeightPx * 0.6, yBot = y0 + h.chestHeightPx;
    const rx = h.chestRx, cpTopX = h.cpTopX, cpBottomX = h.cpBottomX;
    const dChest = `M ${x0} ${y0} C ${x0 + cpTopX} ${y0}, ${x0 + rx} ${y0 + h.chestHeightPx * 0.3}, ${x0 + rx} ${yMid} C ${x0 + rx} ${yBot - h.chestHeightPx * 0.1}, ${x0 + cpBottomX} ${yBot}, ${x0} ${yBot} C ${x0 - cpBottomX} ${yBot}, ${x0 - rx} ${yBot - h.chestHeightPx * 0.1}, ${x0 - rx} ${yMid} C ${x0 - rx} ${y0 + h.chestHeightPx * 0.3}, ${x0 - cpTopX} ${y0}, ${x0} ${y0} Z`;
    chestGroup.appendChild(svgEl('path', { d: dChest.replace(/\s+/g, ' ').trim(), fill: 'none' }));

    const pelvisCenterY = h.pelvisY0 + h.pelvisH / 2;
    if (h.pelvisTilt !== 0) pelvisGroup.setAttribute('transform', `rotate(${h.pelvisTilt}, ${h.cx}, ${pelvisCenterY})`);
    else pelvisGroup.removeAttribute('transform');

    pelvisGroup.appendChild(svgEl('rect', { x: h.pelvisX0, y: h.pelvisY0, width: h.pelvisW, height: h.pelvisH, rx: h.rad, ry: h.rad, fill: 'none' }));
    
    // Внутренние линии таза
    const p2x = h.pelvisX0 + h.pelvisW * 0.4, p2y = h.pelvisY0 + h.pelvisH;
    const p3x = h.pelvisX0 + h.pelvisW * 0.6, p3y = h.pelvisY0 + h.pelvisH;
    pelvisGroup.appendChild(svgEl('line', { x1: p2x, y1: p2y, x2: h.pelvisX0, y2: h.pelvisY0, fill: 'none' }));
    pelvisGroup.appendChild(svgEl('line', { x1: p3x, y1: p3y, x2: h.pelvisX0 + h.pelvisW, y2: h.pelvisY0, fill: 'none' }));
    pelvisGroup.appendChild(svgEl('line', { x1: h.cx, y1: h.pelvisY0 + h.pelvisH * 0.1, x2: h.cx, y2: h.pelvisY0 + h.pelvisH * 0.25, fill: 'none' }));
  }

  function drawTorsoProfile(h) {
    const { neckGroup, chestGroup, pelvisGroup } = els;
    clear(neckGroup); clear(chestGroup); clear(pelvisGroup);

    const cx = h.cx;
    const spineX = cx - h.chestRx * 0.2; // Позвоночник
    
    // Шея (сзади)
    neckGroup.appendChild(svgEl('line', { x1: spineX, y1: h.chestY0 - h.headH * 0.2, x2: spineX, y2: h.chestY0, fill: 'none' }));
    // Шея (спереди)
    neckGroup.appendChild(svgEl('line', { x1: spineX + h.headH * params.neckWidth, y1: h.chestY0 - h.headH * 0.2, x2: spineX + h.headH * params.neckWidth, y2: h.chestY0, fill: 'none' }));

    // Грудная клетка (профиль)
    const chestFrontX = cx + h.chestRx * 0.8;
    chestGroup.appendChild(svgEl('path', { 
      d: `M ${spineX} ${h.chestY0} Q ${cx} ${h.chestY0 + h.chestHeightPx * 0.3} ${chestFrontX} ${h.chestY0 + h.chestHeightPx * 0.4} Q ${cx + h.chestRx * 0.4} ${h.chestY0 + h.chestHeightPx * 0.8} ${spineX} ${h.chestY0 + h.chestHeightPx}`, 
      fill: 'none' 
    }));

    // Таз (профиль)
    const pelvisFrontX = cx + h.pelvisW * 0.5;
    pelvisGroup.appendChild(svgEl('path', { 
      d: `M ${spineX} ${h.pelvisY0} Q ${cx} ${h.pelvisY0 + h.pelvisH * 0.3} ${pelvisFrontX} ${h.pelvisY0 + h.pelvisH * 0.4} Q ${cx + h.pelvisW * 0.2} ${h.pelvisY0 + h.pelvisH * 0.8} ${spineX} ${h.pelvisY0 + h.pelvisH}`, 
      fill: 'none' 
    }));
    // Линия паха
    pelvisGroup.appendChild(svgEl('line', { x1: pelvisFrontX, y1: h.pelvisY0 + h.pelvisH * 0.4, x2: cx, y2: h.pelvisY0 + h.pelvisH, fill: 'none' }));
  }

  function drawTraps() {
    if (!els || window.dom.viewAngle === 'profile') return; // В профиле трапеции пока скрыты для простоты
    const { neckGroup } = els;
    const h = window.Torso.lastGeometry;
    const headGeo = window.Head && window.Head.lastGeometry;
    const armGeo = window.Arm && window.Arm.lastGeometry;
    if (!h || !headGeo || !armGeo) return;

    const neckHalfW = (h.headH * params.neckWidth) / 2;
    const neckLeftX = h.cx - neckHalfW;
    const neckRightX = h.cx + neckHalfW;
    const neckTopY = headGeo.l4;
    const neckBottomY = h.chestY0;
    if (neckBottomY <= neckTopY) return;

    const p0LeftY = neckTopY + (neckBottomY - neckTopY) * params.trapNeckAttach;
    const p1Left = { x: armGeo.leftCx, y: armGeo.leftCy - armGeo.shoulderRadius * Math.cos(params.trapShoulderAttach * Math.PI / 180) };
    neckGroup.appendChild(svgEl('line', { x1: neckLeftX, y1: p0LeftY, x2: p1Left.x, y2: p1Left.y, fill: 'none' }));

    const p0RightY = p0LeftY;
    const p1Right = { x: armGeo.rightCx, y: armGeo.rightCy - armGeo.shoulderRadius * Math.cos(params.trapShoulderAttach * Math.PI / 180) };
    neckGroup.appendChild(svgEl('line', { x1: neckRightX, y1: p0RightY, x2: p1Right.x, y2: p1Right.y, fill: 'none' }));
  }

  function update(geo) {
    if (!ensureDom()) return;
    const h = computeTorso(geo);
    window.Torso.lastGeometry = h;
    drawGrid(h);
    
    if (geo.viewAngle === 'profile') {
      drawTorsoProfile(h);
    } else {
      drawTorsoFrontal(h);
    }
  }

  function getParams() { return { ...params }; }
  function setParams(patch) {
    if (!patch) return;
    for (const k in params) {
      if (typeof patch[k] === 'number' && isFinite(patch[k])) params[k] = patch[k];
    }
  }
  function resetParams() { Object.assign(params, DEFAULT_PARAMS); }

  window.Torso = { update, drawTraps, getParams, setParams, resetParams, DEFAULT_PARAMS, lastGeometry: null };
})();
