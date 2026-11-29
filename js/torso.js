/* js/torso.js — Этап 2: Шея + Грудь + Таз + Трапеции (с drawTraps) + Наклоны */

(function () {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';

  const params = {
    neckWidth: 0.20, chestWidth: 0.7, chestHeightCorr: -0.15, topNarrow: 0.6, bottomWide: 0.8,
    pelvisWidthCorr: 0, pelvisHeightCorr: 0, pelvisRounding: 0.6,
    chestTilt: 0, pelvisTilt: 0,
    trapNeckAttach: 0.5, trapShoulderAttach: 0,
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

  function rotatePoint(x, y, cx, cy, angleDeg) {
    if (angleDeg === 0) return { x, y };
    const rad = (angleDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const dx = x - cx;
    const dy = y - cy;
    return {
      x: cx + dx * cos - dy * sin,
      y: cy + dx * sin + dy * cos
    };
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

  function getChestTopCurvePoints(h) {
    const x0 = h.cx, y0 = h.chestY0, yMid = y0 + h.chestHeightPx * 0.6, rx = h.chestRx;
    return [
      { x: x0, y: y0 }, { x: x0 + h.cpTopX, y: y0 },
      { x: x0 + rx, y: y0 + h.chestHeightPx * 0.3 }, { x: x0 + rx, y: yMid },
    ];
  }

  function bezierX(t, p) { const mt = 1 - t; return mt*mt*mt*p[0].x + 3*mt*mt*t*p[1].x + 3*mt*t*t*p[2].x + t*t*t*p[3].x; }
  function bezierY(t, p) { const mt = 1 - t; return mt*mt*mt*p[0].y + 3*mt*mt*t*p[1].y + 3*mt*t*t*p[2].y + t*t*t*p[3].y; }

  function findChestYByX(x, h) {
    const points = getChestTopCurvePoints(h);
    const dx = Math.abs(x - h.cx);
    if (dx > h.chestRx) return h.chestY0 + h.chestHeightPx;
    let low = 0, high = 1;
    for (let i = 0; i < 40; i++) {
      const mid = (low + high) / 2;
      const midX = bezierX(mid, points) - h.cx;
      if (midX < dx) low = mid; else high = mid;
    }
    return bezierY(high, points);
  }

  function findJawYOnSecondSegment(x, headGeo) {
    if (!headGeo) return headGeo.l4;
    const ptAngle = headGeo.jaw.angleRight;
    const ptChin = headGeo.jaw.chinRight;
    const cx = headGeo.cx;
    const dxAngle = Math.abs(ptAngle.x - cx);
    const dxChin = Math.abs(ptChin.x - cx);
    const targetDx = Math.abs(x - cx);
    const minDx = Math.min(dxAngle, dxChin);
    const maxDx = Math.max(dxAngle, dxChin);
    const clampedDx = Math.max(minDx, Math.min(maxDx, targetDx));
    if (dxAngle === dxChin) return ptAngle.y;
    const t = (clampedDx - dxAngle) / (dxChin - dxAngle);
    return ptAngle.y + (ptChin.y - ptAngle.y) * t;
  }

  function isInsideRoundedRect(px, py, x, y, w, hgt, r) {
    if (px < x || px > x + w || py < y || py > y + hgt) return false;
    if (px < x + r && py < y + r) { const dx = px - (x + r); const dy = py - (y + r); return dx*dx + dy*dy <= r*r; }
    if (px > x + w - r && py < y + r) { const dx = px - (x + w - r); const dy = py - (y + r); return dx*dx + dy*dy <= r*r; }
    if (px < x + r && py > y + hgt - r) { const dx = px - (x + r); const dy = py - (y + hgt - r); return dx*dx + dy*dy <= r*r; }
    if (px > x + w - r && py > y + hgt - r) { const dx = px - (x + w - r); const dy = py - (y + hgt - r); return dx*dx + dy*dy <= r*r; }
    return true;
  }

  function findPointInsidePelvis(p2x, p2y, tx, ty, h) {
    const steps = 100;
    let lastInside = { x: p2x, y: p2y };
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const px = p2x + (tx - p2x) * t;
      const py = p2y + (ty - p2y) * t;
      if (isInsideRoundedRect(px, py, h.pelvisX0, h.pelvisY0, h.pelvisW, h.pelvisH, h.rad)) lastInside = { x: px, y: py };
      else break;
    }
    return lastInside;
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

  function drawTorso(h) {
    const { neckGroup, chestGroup, pelvisGroup } = els;
    clear(neckGroup);
    clear(chestGroup);
    clear(pelvisGroup);

    const headGeo = window.Head && window.Head.lastGeometry;
    const neckHalfW = (h.headH * params.neckWidth) / 2;

    // === ШЕЯ ===
    if (headGeo) {
      const leftX = h.cx - neckHalfW;
      const rightX = h.cx + neckHalfW;
      const neckTopY = findJawYOnSecondSegment(leftX, headGeo);
      const neckBottomY = findChestYByX(leftX, h);
      neckGroup.appendChild(svgEl('line', { x1: leftX, y1: neckTopY, x2: leftX, y2: neckBottomY, fill: 'none' }));
      neckGroup.appendChild(svgEl('line', { x1: rightX, y1: findJawYOnSecondSegment(rightX, headGeo), x2: rightX, y2: findChestYByX(rightX, h), fill: 'none' }));
    }

    // === ГРУДЬ ===
    const chestCenterY = h.chestY0 + h.chestHeightPx / 2;
    if (h.chestTilt !== 0) {
      chestGroup.setAttribute('transform', `rotate(${h.chestTilt}, ${h.cx}, ${chestCenterY})`);
    } else {
      chestGroup.removeAttribute('transform');
    }

    const x0 = h.cx, y0 = h.chestY0, yMid = y0 + h.chestHeightPx * 0.6, yBot = y0 + h.chestHeightPx;
    const rx = h.chestRx, cpTopX = h.cpTopX, cpBottomX = h.cpBottomX;
    const dChest = `M ${x0} ${y0} C ${x0 + cpTopX} ${y0}, ${x0 + rx} ${y0 + h.chestHeightPx * 0.3}, ${x0 + rx} ${yMid} C ${x0 + rx} ${yBot - h.chestHeightPx * 0.1}, ${x0 + cpBottomX} ${yBot}, ${x0} ${yBot} C ${x0 - cpBottomX} ${yBot}, ${x0 - rx} ${yBot - h.chestHeightPx * 0.1}, ${x0 - rx} ${yMid} C ${x0 - rx} ${y0 + h.chestHeightPx * 0.3}, ${x0 - cpTopX} ${y0}, ${x0} ${y0} Z`;
    chestGroup.appendChild(svgEl('path', { d: dChest.replace(/\s+/g, ' ').trim(), fill: 'none' }));

    // === ТАЗ ===
    const pelvisCenterY = h.pelvisY0 + h.pelvisH / 2;
    if (h.pelvisTilt !== 0) {
      pelvisGroup.setAttribute('transform', `rotate(${h.pelvisTilt}, ${h.cx}, ${pelvisCenterY})`);
    } else {
      pelvisGroup.removeAttribute('transform');
    }

    pelvisGroup.appendChild(svgEl('rect', { x: h.pelvisX0, y: h.pelvisY0, width: h.pelvisW, height: h.pelvisH, rx: h.rad, ry: h.rad, fill: 'none' }));

    // === ЛИНИИ ВНУТРИ ТАЗА ===
    const p2x = h.pelvisX0 + h.pelvisW * (2 / 5), p2y = h.pelvisY0 + h.pelvisH;
    const p3x = h.pelvisX0 + h.pelvisW * (3 / 5), p3y = h.pelvisY0 + h.pelvisH;
    const hitLeft = findPointInsidePelvis(p2x, p2y, h.pelvisX0, h.pelvisY0, h);
    pelvisGroup.appendChild(svgEl('line', { x1: p2x, y1: p2y, x2: hitLeft.x, y2: hitLeft.y, fill: 'none' }));
    const hitRight = findPointInsidePelvis(p3x, p3y, h.pelvisX0 + h.pelvisW, h.pelvisY0, h);
    pelvisGroup.appendChild(svgEl('line', { x1: p3x, y1: p3y, x2: hitRight.x, y2: hitRight.y, fill: 'none' }));
    const tan40 = Math.tan(40 * Math.PI / 180);
    const dx2 = p2x - h.pelvisX0; let dy2 = dx2 * tan40;
    if (p2y - dy2 < h.pelvisY0) dy2 = p2y - h.pelvisY0;
    pelvisGroup.appendChild(svgEl('line', { x1: p2x, y1: p2y, x2: p2x - dy2 / tan40, y2: p2y - dy2, fill: 'none' }));
    const dx3 = h.pelvisX0 + h.pelvisW - p3x; let dy3 = dx3 * tan40;
    if (p3y - dy3 < h.pelvisY0) dy3 = p3y - h.pelvisY0;
    pelvisGroup.appendChild(svgEl('line', { x1: p3x, y1: p3y, x2: p3x + dy3 / tan40, y2: p3y - dy3, fill: 'none' }));

    // === ПУПОК ===
    pelvisGroup.appendChild(svgEl('line', { x1: h.cx, y1: h.pelvisY0 + h.pelvisH * 0.1, x2: h.cx, y2: h.pelvisY0 + h.pelvisH * 0.25, fill: 'none' }));
  }

  function drawTraps() {
    if (!els) return;
    const { neckGroup } = els;
    const h = window.Torso.lastGeometry;
    const headGeo = window.Head && window.Head.lastGeometry;
    const armGeo = window.Arm && window.Arm.lastGeometry;
    if (!h || !headGeo || !armGeo) return;

    const neckHalfW = (h.headH * params.neckWidth) / 2;
    const neckLeftX = h.cx - neckHalfW;
    const neckRightX = h.cx + neckHalfW;
    const neckTopY = findJawYOnSecondSegment(neckLeftX, headGeo);
    const neckBottomY = findChestYByX(neckLeftX, h);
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
    drawTorso(h);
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
