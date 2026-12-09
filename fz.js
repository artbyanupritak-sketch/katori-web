/* v6.2 text size: small t / big T, remembered on this phone (localStorage katori.fz) */
(function(){
var STEPS=[0.9,1,1.1,1.2,1.3];
function cur(){var v=1;try{v=parseFloat(localStorage.getItem('katori.fz'))||1}catch(e){}var i=STEPS.indexOf(v);return i<0?1:i}
function apply(i){var v=STEPS[i];document.documentElement.style.setProperty('--fz',v);document.documentElement.classList.toggle('fzon',v!==1);
 document.querySelectorAll('.fz button').forEach(function(b){b.disabled=(+b.dataset.fz<0&&i===0)||(+b.dataset.fz>0&&i===STEPS.length-1)});
 try{if(typeof navH==='function')setTimeout(navH,0)}catch(e){}}
window.fzCtl=function(){return '<span class="fz" role="group" aria-label="Text size"><button type="button" data-fz="-1" aria-label="Smaller text">t</button><button type="button" data-fz="1" aria-label="Bigger text">T</button></span>'};
window.fzSync=function(){apply(cur())};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-fz]');if(!b)return;e.preventDefault();e.stopPropagation();
 var i=Math.max(0,Math.min(STEPS.length-1,cur()+(+b.dataset.fz)));try{localStorage.setItem('katori.fz',STEPS[i])}catch(x){}apply(i);
 if(typeof toast==='function')toast('Text size '+Math.round(STEPS[i]*100)+'%')},true);
var st=document.createElement('style');st.textContent=
'#app,html.pp body>*:not(nav):not(script):not(style):not(.sugg){zoom:var(--fz,1)}'+
'.fz{display:inline-flex;align-items:center;border:1px solid var(--line2,#ccc);border-radius:999px;overflow:hidden;flex:none;background:var(--card,#fff);vertical-align:middle}'+
'.fz button{border:0;background:none;color:var(--ink,#222);width:34px;height:30px;padding:0;font-family:Georgia,serif;line-height:1;cursor:pointer}'+
'.fz button[data-fz="-1"]{font-size:13px;border-right:1px solid var(--line2,#ccc)}.fz button[data-fz="1"]{font-size:20px;font-weight:600}'+
'.fz button:disabled{opacity:.3}'+
'html.pp .fz{background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.35);margin:0 0 10px 6px}html.pp .fz button{color:#fff}html.pp .fz button[data-fz="-1"]{border-color:rgba(255,255,255,.35)}';
document.head.appendChild(st);
/* Older Android WebViews (before Chrome 128) zoom a width:100% box to wider than the screen; detect that and shrink zoomed boxes to fit */
function fzOld(){try{const w=document.createElement('div');w.style.cssText='position:absolute;left:0;top:0;width:200px;visibility:hidden';const t=document.createElement('div');t.style.cssText='width:100%;zoom:2;height:1px';w.appendChild(t);(document.body||document.documentElement).appendChild(w);const r=t.getBoundingClientRect().width;w.remove();return r>300}catch(e){return false}}
var st2=document.createElement('style');st2.textContent='html.fzold #app,html.fzold .sheet>div{width:calc(100% / var(--fz,1))!important;max-width:calc(560px / var(--fz,1))!important}html.fzold.pp body>*:not(nav):not(script):not(style){width:calc(100% / var(--fz,1))}';document.head.appendChild(st2);
function fzCheck(){document.documentElement.classList.toggle('fzold',fzOld())}
if(document.body)fzCheck();else document.addEventListener('DOMContentLoaded',fzCheck);
apply(cur());
document.addEventListener('DOMContentLoaded',function(){apply(cur())});
})();
