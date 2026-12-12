/* v7.9.1 text size: Small / Medium / Large (was t/T in 5 steps), remembered on this phone (localStorage katori.fz) */
(function(){
var STEPS=[0.9,1,1.15],NM=['Small','Medium','Large'];
function cur(){var v=1;try{v=parseFloat(localStorage.getItem('katori.fz'))||1}catch(e){}return v<0.95?0:v<1.08?1:2}
function apply(i){var v=STEPS[i];document.documentElement.style.setProperty('--fz',v);document.documentElement.classList.toggle('fzon',v!==1);document.documentElement.classList.toggle('fzL',i===2);
 document.querySelectorAll('.fz button').forEach(function(b){var on=+b.dataset.fs===i;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 try{if(typeof navH==='function')setTimeout(navH,0)}catch(e){}}
window.fzCtl=function(){var i=cur();return '<span class="fz" role="group" aria-label="Text size">'+NM.map(function(n,k){return '<button type="button" data-fs="'+k+'" class="'+(k===i?'on':'')+'" aria-label="'+n+' text" aria-pressed="'+(k===i)+'">'+n[0]+'</button>'}).join('')+'</span>'};
window.fzSync=function(){apply(cur())};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-fs]');if(!b)return;e.preventDefault();e.stopPropagation();
 var i=+b.dataset.fs;try{localStorage.setItem('katori.fz',STEPS[i])}catch(x){}apply(i);
 if(typeof toast==='function')toast('Text size: '+NM[i])},true);
var st=document.createElement('style');st.textContent=
'#app,html.pp body>*:not(nav):not(script):not(style):not(.sugg){zoom:var(--fz,1)}'+
'.fz{display:inline-flex;align-items:center;border:1px solid var(--line2,#ccc);border-radius:999px;overflow:hidden;flex:none;background:var(--card,#fff);vertical-align:middle}'+
'.fz button{border:0;background:none;color:var(--ink,#222);width:36px;height:40px;padding:0;font-family:inherit;font-weight:700;line-height:1;cursor:pointer}'+
'.fz button+button{border-left:1px solid var(--line2,#ccc)}.fz button[data-fs="0"]{font-size:12px}.fz button[data-fs="1"]{font-size:15px}.fz button[data-fs="2"]{font-size:19px}'+
'.fz button.on{background:var(--g,#2f6b3a);color:#fff}'+
'html.pp .fz{background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.35);margin:0 0 10px 6px}html.pp .fz button{color:#fff}html.pp .fz button+button{border-color:rgba(255,255,255,.35)}html.pp .fz button.on{background:rgba(255,255,255,.3)}';
document.head.appendChild(st);
/* Older Android WebViews (before Chrome 128) zoom a width:100% box to wider than the screen; detect that and shrink zoomed boxes to fit */
function fzOld(){try{const w=document.createElement('div');w.style.cssText='position:absolute;left:0;top:0;width:200px;visibility:hidden';const t=document.createElement('div');t.style.cssText='width:100%;zoom:2;height:1px';w.appendChild(t);(document.body||document.documentElement).appendChild(w);const r=t.getBoundingClientRect().width;w.remove();return r>300}catch(e){return false}}
var st2=document.createElement('style');st2.textContent='html.fzold #app,html.fzold .sheet>div{width:calc(100% / var(--fz,1))!important;max-width:calc(560px / var(--fz,1))!important}html.fzold.pp body>*:not(nav):not(script):not(style){width:calc(100% / var(--fz,1))}';document.head.appendChild(st2);
function fzCheck(){document.documentElement.classList.toggle('fzold',fzOld())}
if(document.body)fzCheck();else document.addEventListener('DOMContentLoaded',fzCheck);
apply(cur());
document.addEventListener('DOMContentLoaded',function(){apply(cur())});
})();
