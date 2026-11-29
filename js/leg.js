/* js/leg.js — Этап 3: Анфас и Профиль */

(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';

  const params = {
    kneeRadius: 0.15, ankleRadius: 0.075,
    leftKneeX: 0.07, leftKneeY: 0.03, leftAnkleX: 0.15, leftAnkleY: -0.10,
    rightKneeX: -0.07, rightKneeY: 0.03, rightAnkleX: -0.15, rightAnkleY: -0.10,
    outerThighAttachAngle: -20, outerThighP1X: -0.40, outerThighP1Y: -0.25, outerThighKneeAngle: 0,
    outerCalfKneeAngle: 0, outerCalfP1X: -0.30, outerCalfP1Y: -0.20, outerCalfAnkleAngle: 0,
    innerThighAttachX: 0.2, innerThighP1X: 0.15, innerThighP1Y: 0, innerThighP2X: 0, innerThighP2Y: 0, innerThighKneeAngle: 180,
    innerCalfKneeAngle: 180, innerCalfP1X: 0, innerCalfP1Y: 0, innerCalfP2X: -0.10, innerCalfP2Y: 0, innerCalfAnkleAngle: 180,
  };
  const DEFAULT_PARAMS = Object.freeze({ ...params });
  let els = null;

  function ensureDom() {
    if (els) return els;
    const legL = document.getElementById('legLeftGroup');
    const legR = document.getElementById('legRightGroup');
    const headsLayer = document.getElementById('headsLayer');
    if (!legL || !legR || !headsLayer) return null;
    let grid = document.getElementById('legGridLayer');
    if (!grid) {
      grid = document.createElementNS(NS, 'g');
      grid.setAttribute('id', 'legGridLayer');
      grid.setAttribute('class', 'no-export');
      headsLayer.appendChild(grid);
    }
    els = { legL, legR, headsLayer, grid };
    return els;
  }

  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  function svgEl(name, attrs) {
    const node = document.createElementNS(NS, name);
    if (attrs) for (const k in attrs) node.setAttribute(k, attrs[k]);
    return node;
  }

  function drawLegsFrontal(geo) {
    const torso = window.Torso && window.Torso.lastGeometry;
    if (!torso) return;
    const { legL, legR, grid } = els;
    clear(legL); clear(legR); clear(grid);

    const headH = torso.headH;
    const pelvis = { x0: torso.pelvisX0, y0: torso.pelvisY0, w: torso.pelvisW, h: torso.pelvisH, cx: torso.cx };

    const leftKneeBaseX = torso.cx - headH * 0.25;
    const leftKneeBaseY = pelvis.y0 + pelvis.h + headH * 0.8;
    const leftKneeX = leftKneeBaseX + params.leftKneeX * headH;
    const leftKneeY = leftKneeBaseY + params.leftKneeY * headH;
    const leftAnkleX = leftKneeBaseX + params.leftAnkleX * headH;
    const leftAnkleY = leftKneeBaseY + headH * 1.2 + params.leftAnkleY * headH;

    const rightKneeX = torso.cx + headH * 0.25 + params.rightKneeX * headH;
    const rightKneeY = leftKneeBaseY + params.rightKneeY * headH;
    const rightAnkleX = torso.cx + headH * 0.25 + params.rightAnkleX * headH;
    const rightAnkleY = leftKneeBaseY + headH * 1.2 + params.rightAnkleY * headH;

    const kneeRadius = params.kneeRadius * headH;
    const ankleRadius = params.ankleRadius * headH;

    legL.appendChild(svgEl('circle', { cx: leftKneeX, cy: leftKneeY, r: kneeRadius, fill: 'none', 'stroke-opacity': 0.3 }));
    legL.appendChild(svgEl('circle', { cx: leftAnkleX, cy: leftAnkleY, r: ankleRadius, fill: 'none', 'stroke-opacity': 0.3 }));
    legR.appendChild(svgEl('circle', { cx: rightKneeX, cy: rightKneeY, r: kneeRadius, fill: 'none', 'stroke-opacity': 0.3 }));
    legR.appendChild(svgEl('circle', { cx: rightAnkleX, cy: rightAnkleY, r: ankleRadius, fill: 'none', 'stroke-opacity': 0.3 }));

    legL.appendChild(svgEl('path', { d: `M ${pelvis.x0} ${pelvis.y0 + pelvis.h} Q ${leftKneeX} ${leftKneeY} ${leftAnkleX} ${leftAnkleY}`, fill: 'none' }));
    legR.appendChild(svgEl('path', { d: `M ${pelvis.x0 + pelvis.w} ${pelvis.y0 + pelvis.h} Q ${rightKneeX} ${rightKneeY} ${rightAnkleX} ${rightAnkleY}`, fill: 'none' }));
  }

  function drawLegsProfile(geo) {
    const torso = window.Torso && window.Torso.lastGeometry;
    if (!torso) return;
    const { legL, legR, grid } = els;
    clear(legL); clear(legR); clear(grid);

    const headH = torso.headH;
    const pelvis = { y0: torso.pelvisY0, h: torso.pelvisH, cx: torso.cx };

    // В профиле нога одна, с легким изгибом вперед (колено) и назад (лодыжка)
    const hipX = torso.cx + torso.pelvisW * 0.3;
    const hipY = pelvis.y0 + pelvis.h;
    const kneeX = hipX + headH * 0.15;
    const kneeY = hipY + headH * 0.9;
    const ankleX = hipX - headH * 0.05;
    const ankleY = hipY + headH * 1.8;

    const r = params.kneeRadius * headH;

    legL.appendChild(svgEl('path', { d: `M ${hipX} ${hipY} Q ${kneeX} ${kneeY} ${ankleX} ${ankleY}`, fill: 'none' }));
    legR.appendChild(svgEl('path', { d: `M ${hipX} ${hipY} Q ${kneeX} ${kneeY} ${ankleX} ${ankleY}`, fill: 'none' }));
    
    legL.appendChild(svgEl('circle', { cx: hipX, cy: hipY, r: r * 0.8, fill: 'none', 'stroke-opacity': 0.5 }));
    legL.appendChild(svgEl('circle', { cx: kneeX, cy: kneeY, r: r, fill: 'none', 'stroke-opacity': 0.5 }));
    legL.appendChild(svgEl('circle', { cx: ankleX, cy: ankleY, r: r * 0.6, fill: 'none', 'stroke-opacity': 0.5 }));
  }

  function update(geo) {
    if (!ensureDom()) return;
    if (geo.viewAngle === 'profile') {
      drawLegsProfile(geo);
    } else {
      drawLegsFrontal(geo);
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

  window.Leg = { update, getParams, setParams, resetParams, DEFAULT_PARAMS };
})();
