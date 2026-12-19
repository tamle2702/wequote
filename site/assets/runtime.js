/* WeQuote static runtime: renders the design template with Preact (React-compatible).
   Template format (from export_site.py): text = string with {{ path }} holes;
   element = [tag, attrs, children]; <sc-if value> and <sc-for list as> are control flow. */
(function () {
  'use strict';
  var R = window.preactCompat, h = R.createElement;
  var HOLE = /\{\{\s*([^}]*?)\s*\}\}/g, WHOLE = /^\{\{\s*([^}]*?)\s*\}\}$/;

  function lookup(path, scope) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    var q = /^(['"])(.*)\1$/.exec(path);
    if (q) return q[2];
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) {
      if (v == null) return undefined;
      v = v[parts[i]];
    }
    return v;
  }
  function str(v) { return v == null || v === false ? '' : String(v); }
  function value(raw, scope) {
    if (typeof raw !== 'string') return raw;
    var m = WHOLE.exec(raw);
    if (m) return lookup(m[1], scope);
    if (raw.indexOf('{{') < 0) return raw;
    return raw.replace(HOLE, function (_, p) { return str(lookup(p, scope)); });
  }
  function child(scope, vars) { var c = Object.create(scope); for (var k in vars) c[k] = vars[k]; return c; }

  function renderList(nodes, scope) {
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var r = renderNode(nodes[i], scope);
      if (r == null) continue;
      if (Array.isArray(r)) Array.prototype.push.apply(out, r); else out.push(r);
    }
    return out;
  }
  function renderNode(n, scope) {
    if (typeof n === 'string') {
      if (n.indexOf('{{') < 0) return n;
      var m = WHOLE.exec(n);
      return m ? str(lookup(m[1], scope)) : n.replace(HOLE, function (_, p) { return str(lookup(p, scope)); });
    }
    var tag = n[0], at = n[1], kids = n[2];
    if (tag === 'sc-if') return value(at.value, scope) ? renderList(kids, scope) : null;
    if (tag === 'sc-for') {
      var list = value(at.list, scope) || [], as = at.as || 'item', out = [];
      for (var i = 0; i < list.length; i++) {
        var vars = { $index: i }; vars[as] = list[i];
        out.push(h(R.Fragment, { key: i }, renderList(kids, child(scope, vars))));
      }
      return out;
    }
    var props = {};
    for (var k in at) {
      var v = value(at[k], scope);
      if (/^on[A-Z]/.test(k) && typeof v !== 'function') continue;
      if (k === 'class') k = 'className';
      else if (k === 'for') k = 'htmlFor';
      props[k] = v;
    }
    return h.apply(null, [tag, props].concat(renderList(kids, scope)));
  }

  window.DCLogic = (function (Base) {
    function DCLogic(props) { Base.call(this, props); }
    DCLogic.prototype = Object.create(Base.prototype);
    DCLogic.prototype.constructor = DCLogic;
    DCLogic.prototype.render = function () {
      return h(R.Fragment, null, renderList(window.WQRuntime.tpl, Object.create(this.renderVals() || {})));
    };
    return DCLogic;
  })(R.Component);

  window.WQRuntime = {
    tpl: [],
    mount: function (Comp, tpl, props, el) {
      this.tpl = tpl;
      el.textContent = '';
      R.render(h(Comp, props), el);
    }
  };
})();
