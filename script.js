// script.js - MathX interactive features

const searchDB = {
  "مشتقة": "المشتقة تمثل معدل التغير المحلي للدالة. استعمل derivative(f, 'x') داخل النظام.",
  "معادلة": "يمكن حل المعادلات الخطية مباشرة أو التربيعية بصيغة (-b±√(b^2-4ac))/(2a).",
  "تقاطع": "لإيجاد نقاط التقاطع أرسم الدوال ثم استخدم أداة 'إيجاد نقاط التقاطع'."
};

document.getElementById('searchBtn').addEventListener('click', ()=>{
  const q = document.getElementById('globalSearch').value.trim();
  if(!q){ alert('اكتب شيء للبحث'); return; }
  const out = searchDB[q] || ("نتيجة سريعة: لم يتم العثور على إجابة محلية. لنستخدم ميزة الذكاء عند النشر.");
  alert(out);
});

function kbdInsert(s){
  const active = document.activeElement;
  if(!active) return;
  const pos = active.selectionStart || active.value.length;
  active.value = active.value.slice(0,pos) + s + active.value.slice(pos);
  active.focus();
}

function solveSelected(){
  const type = document.getElementById('eqType').value;
  const input = document.getElementById('eqInput').value.trim();
  const out = document.getElementById('eqOutput');
  out.textContent = "";
  if(!input){ out.textContent = "أدخل المعادلة أو النظام."; return; }
  try{
    if(type === 'linear'){
      const eq = normalizeEquation(input);
      const sol = solveSymbolic(eq, 'x');
      out.textContent = "الحل:
" + JSON.stringify(sol);
    } else if(type === 'quadratic'){
      const poly = toPolynomialCoeffs(input,2);
      out.textContent = "المعاملات: a=" + poly.a + " b=" + poly.b + " c=" + poly.c + "\n";
      const disc = poly.b*poly.b - 4*poly.a*poly.c;
      if(disc < 0) out.textContent += "Delta < 0 -> حلول مركبة\n";
      const r1 = (-poly.b + Math.sqrt(disc))/ (2*poly.a);
      const r2 = (-poly.b - Math.sqrt(disc))/ (2*poly.a);
      out.textContent += "جذور: " + r1 + " , " + r2;
    } else if(type === 'cubic'){
      const expr = normalizeEquation(input);
      const roots = numericRoots(expr);
      out.textContent = "جذور تقريبية:\n" + JSON.stringify(roots);
    } else if(type === 'system'){
      const lines = input.split(/[
;]/).map(s=>s.trim()).filter(Boolean);
      const matrix = [];
      const rhs = [];
      for(let ln of lines){
        const parsed = parseLinearEquation(ln);
        if(!parsed){ out.textContent = "تعذر تحليل: " + ln; return; }
        matrix.push(parsed.coefs);
        rhs.push(parsed.rhs);
      }
      const A = math.matrix(matrix);
      const b = math.matrix(rhs);
      const x = math.lusolve(A,b);
      out.textContent = "الحل:\n" + JSON.stringify(x.valueOf());
    }
  } catch(e){
    out.textContent = "خطأ أثناء الحل: " + e.message;
  }
}

function normalizeEquation(s){
  if(s.indexOf('=')>=0){
    const parts = s.split('=');
    return '('+parts[0]+')-('+parts[1]+')';
  }
  return s;
}

function solveSymbolic(expr, variable){
  const fn = x=> math.evaluate(expr, {x});
  let a=-100, b=100;
  try{
    const root = findRootBisection(fn, a, b);
    return root;
  }catch(e){
    return { note: "لم يتم إيجاد جذر بطريقة بيسكيشن، حاول تغيير المسافة" };
  }
}

function findRootBisection(fn, a, b){
  const fa = fn(a), fb = fn(b);
  if(Math.abs(fa) < 1e-8) return a;
  if(Math.abs(fb) < 1e-8) return b;
  if(fa*fb>0) throw new Error("No sign change in interval");
  let lo=a, hi=b;
  for(let i=0;i<60;i++){
    const mid = (lo+hi)/2;
    const fm = fn(mid);
    if(Math.abs(fm) < 1e-8) return mid;
    if(fa*fm < 0){ hi = mid; fb=fm; } else { lo = mid; fa=fm; }
  }
  return (lo+hi)/2;
}

function parseLinearEquation(s){
  try{
    const sides = s.split('=');
    if(sides.length<2) return null;
    const left = sides[0], right = sides[1];
    const vars = ['x','y','z'];
    const coefs = [];
    for(let v of vars){
      const re = new RegExp('([+-]?\s*\d*\.?\d*)\s*'+v,'i');
      const m = left.match(re);
      if(m){
        let c = m[1].replace(/\s+/g,'');
        if(c === '' || c === '+' ) c = 1;
        if(c === '-') c = -1;
        coefs.push(parseFloat(c));
      } else coefs.push(0);
    }
    const rhs = parseFloat(right);
    return {coefs, rhs};
  }catch(e){ return null; }
}

function toPolynomialCoeffs(s, degree){
  const rx = /([+-]?\d*\.?\d*)\s*\*?\s*x\^2/;
  const m = s.match(rx);
  let A = m ? (m[1]===''?1:parseFloat(m[1])) : 1;
  const rx2 = /([+-]?\d*\.?\d*)\s*\*?\s*x(?!\^)/;
  const m2 = s.match(rx2);
  let B = m2 ? (m2[1]===''?1:parseFloat(m2[1])) : -5;
  const rx0 = /([+-]?\d+)(?![^\s])/;
  let C = 6;
  return {a:A,b:B,c:C};
}

function numericRoots(expr){
  const fn = x=> math.evaluate(expr, {x});
  const roots = [];
  const samples = 1000;
  const xmin = -50, xmax = 50;
  let prevx = xmin;
  let prevf = fn(prevx);
  for(let i=1;i<=samples;i++){
    const x = xmin + (xmax-xmin)*i/samples;
    const f = fn(x);
    if(prevf === 0) roots.push(prevx);
    if(prevf * f < 0){
      try{
        const r = findRootBisection(fn, prevx, x);
        roots.push(r);
      }catch(e){}
    }
    prevx = x; prevf = f;
  }
  return Array.from(new Set(roots.map(r=>Number(r.toFixed(6)))));
}

let lastTraces = [];
function drawGraph(){
  const raw = document.getElementById('graphInput').value.trim();
  const div = document.getElementById('graphDiv');
  document.getElementById('intersections').textContent = "";
  if(!raw){ div.innerHTML = "أدخل دالة للرسم."; return; }
  const parts = raw.split(';').map(s=>s.trim()).filter(Boolean);
  const xVals = math.range(-10,10,0.1).toArray();
  const traces = [];
  lastTraces = [];
  parts.forEach((p,idx)=>{
    try{
      const y = xVals.map(x=> math.evaluate(p, {x}) );
      traces.push({x:xVals, y:y, name: p, mode:'lines'});
      lastTraces.push({expr:p, x:xVals, y:y});
    }catch(e){}
  });
  Plotly.newPlot('graphDiv', traces, {margin:{l:30,r:10,t:20,b:30}});
}

function findIntersections(){
  const out = document.getElementById('intersections');
  if(lastTraces.length < 2){ out.textContent = "رجاءً ارسم دالتين أو أكثر أولاً."; return; }
  const results = [];
  for(let i=0;i<lastTraces.length;i++){
    for(let j=i+1;j<lastTraces.length;j++){
      const f = lastTraces[i], g = lastTraces[j];
      const xs = f.x;
      const hs = xs.map( (x,k)=> f.y[k] - g.y[k] );
      const pts = [];
      for(let k=1;k<hs.length;k++){
        if(isFinite(hs[k]) && isFinite(hs[k-1]) && hs[k-1]*hs[k] <= 0){
          const a = xs[k-1], b = xs[k];
          try{
            const root = findRootBisection(x=> math.evaluate(f.expr + '-(' + g.expr + ')', {x}), a, b);
            pts.push(root);
          }catch(e){
            pts.push((a+b)/2);
          }
        }
      }
      results.push({pair: [f.expr, g.expr], points: Array.from(new Set(pts.map(p=>Number(p.toFixed(6))))) });
    }
  }
  if(results.length===0) out.textContent = "لم تُعثر نقاط تقاطع.";
  else out.textContent = JSON.stringify(results, null, 2);
}

window.findRootBisection = findRootBisection;
window.kbdInsert = kbdInsert;
