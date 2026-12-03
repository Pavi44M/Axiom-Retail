/* Axiom Retail static runtime: renders .dc.html templates with Preact. */
(function () {
  var P = window.preact, h = P.h;
  var xdc = document.querySelector('x-dc'); if (!xdc) return;
  var tpl = xdc.cloneNode(true); xdc.parentNode.removeChild(xdc);
  var helmet = tpl.querySelector('helmet');
  if (helmet) { Array.prototype.slice.call(helmet.childNodes).forEach(function (n) { document.head.appendChild(n); }); helmet.parentNode.removeChild(helmet); }
  var script = document.querySelector('script[data-dc-script]');
  var defaults = {};
  try { var dp = JSON.parse(script.getAttribute('data-props') || '{}'); Object.keys(dp).forEach(function (k) { if (k.charAt(0) !== '$' && dp[k] && 'default' in dp[k]) defaults[k] = dp[k]['default']; }); } catch (e) {}
  function look(ctx, path) { path = path.trim(); if (path === 'true') return true; if (path === 'false') return false; var v = ctx, ks = path.split('.'); for (var i = 0; i < ks.length; i++) { if (v == null) return undefined; v = v[ks[i]]; } return v; }
  var HOLE = /\{\{([^}]+)\}\}/g, WHOLE = /^\s*\{\{([^}]+)\}\}\s*$/;
  function interp(s, ctx) { var m = s.match(WHOLE); if (m) return look(ctx, m[1]); return s.replace(HOLE, function (_, p) { var v = look(ctx, p); return v == null ? '' : String(v); }); }
  function kids(nodes, ctx, out) { for (var i = 0; i < nodes.length; i++) node(nodes[i], ctx, out); return out; }
  function node(n, ctx, out) {
    if (n.nodeType === 3) { var t = interp(n.nodeValue, ctx); if (t != null && t !== '') out.push(typeof t === 'object' ? '' : String(t)); return; }
    if (n.nodeType !== 1) return;
    var tag = n.tagName.toLowerCase();
    if (tag === 'sc-for') { var list = look(ctx, n.getAttribute('list').replace(/[{}]/g, '')) || [], as = n.getAttribute('as');
      for (var i = 0; i < list.length; i++) { var c = Object.create(ctx); c[as] = list[i]; c.$index = i; kids(n.childNodes, c, out); } return; }
    if (tag === 'sc-if') { if (look(ctx, n.getAttribute('value').replace(/[{}]/g, ''))) kids(n.childNodes, ctx, out); return; }
    var props = {};
    for (var j = 0; j < n.attributes.length; j++) {
      var a = n.attributes[j], name = a.name === 'data-dc-src' ? 'src' : a.name, v = interp(a.value, ctx);
      if (name.indexOf('hint-') === 0) continue;
      if (name.slice(0, 2) === 'on') { var ev = name.slice(2).toLowerCase(); if (ev === 'change' && (tag === 'input' || tag === 'textarea')) ev = 'input'; if (typeof v === 'function') props['on' + ev] = v; continue; }
      if (name === 'ref') { if (typeof v === 'function') props.ref = v; continue; }
      if (name === 'disabled' || name === 'required' || name === 'checked') { if (v === true || v === 'true' || v === '' ) props[name] = true; continue; }
      props[name] = v == null ? '' : v;
    }
    out.push(h.apply(null, [tag, props].concat(kids(n.childNodes, ctx, []))));
  }
  window.DCLogic = function DCLogic(props) { P.Component.call(this, props); };
  window.DCLogic.prototype = Object.create(P.Component.prototype);
  window.DCLogic.prototype.constructor = window.DCLogic;
  window.DCLogic.prototype.render = function () { return h('div', { style: 'display:contents' }, kids(tpl.childNodes, this.renderVals(), [])); };
  var Comp = new Function('DCLogic', script.textContent + '\n;return Component;')(window.DCLogic);
  var mount = document.createElement('div'); mount.id = 'app'; document.body.insertBefore(mount, document.body.firstChild);
  P.render(h(Comp, defaults), mount);
})();
