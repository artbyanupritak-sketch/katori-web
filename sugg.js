/* v6.8.2 small in-app suggestions instead of the phone's full-screen datalist popup.
   Any <input data-sugg="listId"> shows up to 5 matches from <datalist id="listId"> just under the field. */
(function(){
var box=null,cur=null;
function opts(inp){var id=inp.getAttribute('data-sugg');var dl=id&&document.getElementById(id);if(!dl)return [];return [].slice.call(dl.querySelectorAll('option')).map(function(o){return o.value||o.textContent}).filter(Boolean)}
function hide(){if(box){box.remove();box=null}cur=null}
function show(inp){var q=(inp.value||'').trim().toLowerCase();if(!q){hide();return}
  var L=opts(inp),st=[],inn=[];L.forEach(function(v){var l=v.toLowerCase();if(l===q)return;if(l.indexOf(q)===0)st.push(v);else if(l.indexOf(q)>0)inn.push(v)});var M=st.concat(inn).slice(0,5);
  if(!M.length){hide();return}
  if(!box){box=document.createElement('div');box.className='sugg';document.body.appendChild(box)}cur=inp;
  var r=inp.getBoundingClientRect();box.style.left=(r.left+window.scrollX)+'px';box.style.top=(r.bottom+window.scrollY+2)+'px';box.style.width=r.width+'px';
  box.innerHTML=M.map(function(v){return '<button type="button" data-v="'+v.replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'">'+v.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</button>'}).join('')}
document.addEventListener('input',function(e){var t=e.target;if(t&&t.getAttribute&&t.getAttribute('data-sugg'))show(t)},true);
document.addEventListener('focusin',function(e){var t=e.target;if(t&&t.getAttribute&&t.getAttribute('data-sugg'))show(t);else if(box&&!(box.contains(t)))hide()},true);
document.addEventListener('mousedown',function(e){if(box&&box.contains(e.target))e.preventDefault()},true);
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.sugg button');if(b&&cur){var i=cur;i.value=b.getAttribute('data-v');hide();i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}));i.focus();return}if(box&&e.target!==cur)hide()},true);
window.addEventListener('scroll',function(){if(cur&&box)show(cur)},true);
var st=document.createElement('style');st.textContent='.sugg{position:absolute;z-index:99;background:var(--card,#fff);border:1px solid var(--line2,#ccc);border-radius:10px;box-shadow:0 6px 18px rgba(0,0,0,.18);overflow:hidden;max-width:96vw}.sugg button{display:block;width:100%;text-align:left;border:0;border-top:1px solid var(--line,#eee);background:none;padding:10px 12px;font:inherit;font-size:15px;color:var(--ink,#222)}.sugg button:first-child{border-top:0}';document.head.appendChild(st);
})();
