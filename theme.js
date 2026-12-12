/* =====================================================================
   Color customizer — Divine Marie D. Paredes
   Lets the visitor pick colors for: UI, Highlights, Butterflies, Text.
   The choice is saved in the browser and shared by every page on the
   same site (portfolio + project pages on the same github.io account).
   ===================================================================== */
(function(){
"use strict";
const KEY="dmp-theme";
const GROUPS=[
 {id:"ui",label:"UI",base:"#38bdf8",sw:["#38bdf8","#a78bfa","#34d399","#f472b6","#fb923c","#f87171","#facc15"]},
 {id:"hl",label:"Highlights",base:"#ff9ec7",sw:["#ff9ec7","#c4b5fd","#7dd3fc","#86efac","#fdba74","#fca5a5","#fde68a"]},
 {id:"bf",label:"Butterflies",base:"#ff9ec7",sw:["#ff9ec7","#a78bfa","#7dd3fc","#34d399","#fbbf24","#f87171","#ffffff"]},
 {id:"tx",label:"Text",base:"#ffffff",sw:["#ffffff","#fde7f0","#e0f2fe","#fef3c7","#d9f99d","#ddd6fe","#fecdd3"]}
];
let SAVED={};try{SAVED=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){SAVED={}}
let T={...SAVED},dirty=false; // T = colours on screen (preview), SAVED = colours kept in the browser

/* ---------- color math ---------- */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function parse(str){str=str.trim();let m;
 if(str[0]==="#"){let h=str.slice(1);if(h.length===3||h.length===4)h=h.split("").map(c=>c+c).join("");
  return{r:parseInt(h.slice(0,2),16),g:parseInt(h.slice(2,4),16),b:parseInt(h.slice(4,6),16),a:h.length===8?parseInt(h.slice(6,8),16)/255:1}}
 if((m=str.match(/rgba?\(([^)]+)\)/i))){const p=m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);return{r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1}}
 return null}
function toHsl({r,g,b}){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let h=0,s=0;
 if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}
 return{h,s:s*100,l:l*100}}
function fromHsl(h,s,l){s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));
 return{r:Math.round(f(0)*255),g:Math.round(f(8)*255),b:Math.round(f(4)*255)}}
const hex=c=>"#"+[c.r,c.g,c.b].map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,"0")).join("");
const out=(c,a)=>a<1?`rgba(${c.r},${c.g},${c.b},${+a.toFixed(3)})`:hex(c);
const mix=(a,b,k)=>({r:a.r+(b.r-a.r)*k,g:a.g+(b.g-a.g)*k,b:a.b+(b.b-a.b)*k});
const BG={r:3,g:10,b:28};
const SKY=toHsl(parse("#38bdf8")),PINK=toHsl(parse("#ff9ec7"));

/* shift a color from its family (base) onto the chosen target, keeping its relative shade */
function shift(o,base,target){const dl=clamp(target.l-base.l,-28,18);
 const nl=clamp(o.l+dl*(o.l/base.l),4,97),ns=target.s<4?0:clamp(target.s*(o.s/base.s),0,100);
 return fromHsl(target.h,ns,nl)}
const fam=o=>(o.s>=35&&o.h>=180&&o.h<=232&&o.l>=16)?"sky":(o.s>=35&&(o.h>=295||o.h<=10)&&o.l>=30)?"pink":null;

/* map one color. ctx: "auto" | "bf" | "text" (text = a text colour property) */
function mapColor(c,ctx){const o=toHsl(c),f=fam(o);
 if(ctx==="bf"){if(!T.bf||!f)return null;const t=toHsl(parse(T.bf));
  return f==="pink"?shift(o,PINK,t):shift(o,SKY,{h:t.h,s:t.s,l:clamp(t.l+12,0,92)})}
 if(f==="sky"&&T.ui)return shift(o,SKY,toHsl(parse(T.ui)));
 if(f==="pink"&&T.hl)return shift(o,PINK,toHsl(parse(T.hl)));
 if(ctx==="text"&&T.tx&&o.s<=50&&o.l>=60){const t=parse(T.tx);return o.l>=93?t:mix(t,BG,clamp((100-o.l)/100*1.25,0,.6))}
 return null}
const RX=/#[0-9a-f]{3,8}\b|rgba?\([^)]+\)/gi;
function mapValue(v,ctx){return v.replace(RX,s=>{const c=parse(s);if(!c||isNaN(c.r))return s;const m=mapColor(c,ctx);return m?out(m,c.a):s})}

/* ---------- apply to stylesheets ---------- */
const ORIG=new Map(); // CSSStyleDeclaration -> {prop: original}
const BF_SEL=/\.cb\b|#bfc|\.bf\b|\.perch/;
const TEXT_PROPS=/^(color|-webkit-text-fill-color|--mut|--tx|caret-color)$/;
function walk(rules,fn){for(const r of rules){if(r.style)fn(r);if(r.cssRules)walk(r.cssRules,fn)}}
function applyCSS(){for(const sh of document.styleSheets){let rules;
  if(sh.ownerNode&&sh.ownerNode.id==="theme-ui-css")continue;
  try{rules=sh.cssRules}catch(e){continue}
  walk(rules,r=>{const st=r.style;let o=ORIG.get(st);
   if(!o){o={};for(let i=0;i<st.length;i++){const p=st[i],v=st.getPropertyValue(p);if(RX.test(v))o[p]=v;RX.lastIndex=0}ORIG.set(st,o)}
   const sel=r.selectorText||"",bf=BF_SEL.test(sel),clip=/text/.test(st.getPropertyValue("-webkit-background-clip")+st.getPropertyValue("background-clip"));
   for(const p in o){const ctx=bf?"bf":(TEXT_PROPS.test(p)||(clip&&/^background/.test(p)))?"text":"auto";
    const nv=mapValue(o[p],ctx);if(nv!==st.getPropertyValue(p))st.setProperty(p,nv,st.getPropertyPriority(p))}})}}

/* ---------- inline SVG attributes and inline custom properties ---------- */
let ATTR=null;
function applyAttrs(){
 if(!ATTR){ATTR=[];
  document.querySelectorAll("stop[stop-color],[fill^='#'],[stroke^='#']").forEach(el=>{["stop-color","fill","stroke"].forEach(a=>{const v=el.getAttribute(a);if(v&&RX.test(v))ATTR.push({el,a,v,bf:!!el.closest("linearGradient[id^='cbg'],.cb,.bf,.perch")});RX.lastIndex=0})});
  document.querySelectorAll("[style*='--c']").forEach(el=>{["--c1","--c2"].forEach(p=>{const v=el.style.getPropertyValue(p);if(v)ATTR.push({el,p,v})})})}
 ATTR.forEach(x=>{if(x.a)x.el.setAttribute(x.a,mapValue(x.v,x.bf?"bf":"auto"));else x.el.style.setProperty(x.p,mapValue(x.v,"auto"))})}

function apply(){applyCSS();applyAttrs();paint();window.dispatchEvent(new CustomEvent("themechange"))}

/* ---------- public helpers for canvas / 3D code ---------- */
window.THEME={
 c(str,ctx){const c=parse(str);if(!c)return str;const m=mapColor(c,ctx||"auto");return m?out(m,c.a):str},
 hex(n,ctx){const s=typeof n==="number"?"#"+n.toString(16).padStart(6,"0"):n,c=parse(s),m=mapColor(c,ctx||"auto");return m?hex(m):hex(c)},
 get:()=>({...T}),saved:()=>({...SAVED})
};

/* ---------- panel ---------- */
const css=`
#thBtn{position:fixed;left:calc(18px + env(safe-area-inset-left,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:120;width:52px;height:52px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:conic-gradient(from 0deg,#f87171,#facc15,#34d399,#38bdf8,#a78bfa,#f472b6,#f87171);box-shadow:0 8px 24px rgba(0,0,0,.45),inset 0 0 0 4px rgba(3,10,28,.55);cursor:pointer;display:grid;place-items:center;transition:transform .25s}
#thBtn:hover{transform:rotate(30deg) scale(1.06)}
#thBtn svg{width:24px;height:24px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}
#thPanel{position:fixed;left:calc(18px + env(safe-area-inset-left,0px));bottom:calc(82px + env(safe-area-inset-bottom,0px));z-index:120;width:min(356px,calc(100vw - 36px));max-height:calc(100dvh - 120px);overflow:auto;padding:18px 18px 14px;border-radius:22px;background:rgba(6,18,42,.92);border:1px solid rgba(255,255,255,.14);box-shadow:0 24px 60px rgba(0,0,0,.6);color:#eaf3ff;font:14px/1.4 "Segoe UI",Roboto,system-ui,sans-serif;transform-origin:left bottom;transition:transform .3s cubic-bezier(.2,.8,.2,1),opacity .25s}
#thPanel[hidden]{display:block;opacity:0;transform:scale(.85) translateY(10px);pointer-events:none;visibility:hidden}
#thPanel h4{margin:0 0 12px;font-size:15px;font-weight:700;letter-spacing:.02em}
.th-row{margin-bottom:14px}.th-row b{display:block;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#9fb3d1;margin-bottom:7px;font-weight:600}
.th-sw{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.th-sw button,.th-sw label{width:30px;height:30px;border-radius:50%;border:2px solid rgba(255,255,255,.18);padding:0;cursor:pointer;position:relative;transition:transform .15s,border-color .15s;flex:none}
.th-sw button:hover,.th-sw label:hover{transform:scale(1.12)}
.th-sw .on{border-color:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.25)}
.th-sw label{background:conic-gradient(#f87171,#facc15,#34d399,#38bdf8,#a78bfa,#f472b6,#f87171);overflow:hidden}
.th-sw label input{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer;border:0;padding:0}
.th-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;padding-top:4px;border-top:1px solid rgba(255,255,255,.1);margin-top:4px}
.th-foot small{color:#8aa0c2;font-size:12px}
.th-foot small{flex:1}.th-foot small.dirty{color:#fcd34d}.th-foot small.ok{color:#6ee7b7}
.th-foot button{border:1px solid rgba(255,255,255,.25);background:transparent;color:#eaf3ff;border-radius:50px;padding:7px 14px;cursor:pointer;font:inherit;font-size:13px;margin-top:10px}
.th-foot button:hover{background:rgba(255,255,255,.08)}
.th-foot #thSave{background:linear-gradient(135deg,#34d399,#38bdf8);color:#03122b;border:0;font-weight:700;padding:8px 18px;box-shadow:0 4px 0 #0e7490;transition:transform .1s,box-shadow .1s,opacity .2s}
.th-foot #thSave:active{transform:translateY(3px);box-shadow:0 1px 0 #0e7490}
.th-foot #thSave:disabled{opacity:.4;cursor:default;box-shadow:none}
`;
function build(){
 const s=document.createElement("style");s.id="theme-ui-css";s.textContent=css;document.head.appendChild(s);
 const b=document.createElement("button");b.id="thBtn";b.type="button";b.title="Customize colors";b.setAttribute("aria-label","Customize colors");b.setAttribute("aria-expanded","false");
 b.innerHTML='<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.8-.5-1.2-.3-.3-.5-.7-.5-1.1 0-.9.8-1.7 1.7-1.7h2A4.5 4.5 0 0 0 21 10.8C21 6.5 17 3 12 3zM6.5 12a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>';
 const p=document.createElement("div");p.id="thPanel";p.hidden=true;p.setAttribute("role","dialog");p.setAttribute("aria-label","Customize colors");
 p.innerHTML="<h4>Customize colors</h4>"+GROUPS.map(g=>`<div class="th-row" data-g="${g.id}"><b>${g.label}</b><div class="th-sw">${
   g.sw.map((c,i)=>`<button type="button" data-c="${i?c:""}" style="background:${c}" title="${i?c:"Default"}" aria-label="${g.label} ${i?c:"default"}"></button>`).join("")
  }<label title="Pick any color" aria-label="${g.label} custom color"><input type="color" value="${g.base}"></label></div></div>`).join("")+
  '<div class="th-foot"><small id="thMsg">Saved on this device</small><button type="button" id="thReset">Reset</button><button type="button" id="thSave" disabled>Save</button></div>';
 document.body.append(b,p);
 const close=()=>{p.hidden=true;b.setAttribute("aria-expanded","false");if(dirty){T={...SAVED};dirty=false;apply()}}; // closing without saving = undo the preview
 b.onclick=e=>{e.stopPropagation();if(p.hidden){p.hidden=false;b.setAttribute("aria-expanded","true")}else close()};
 document.addEventListener("pointerdown",e=>{if(!p.hidden&&!p.contains(e.target)&&e.target!==b&&!b.contains(e.target))close()});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!p.hidden){close();b.focus()}});
 p.querySelectorAll(".th-row").forEach(row=>{const g=row.dataset.g;
  row.querySelectorAll("button").forEach(btn=>btn.onclick=()=>set(g,btn.dataset.c||null));
  const inp=row.querySelector("input");inp.addEventListener("input",()=>set(g,inp.value))});
 p.querySelector("#thReset").onclick=()=>{T={};mark();paint();apply()};
 p.querySelector("#thSave").onclick=()=>{SAVED={...T};save();dirty=false;paint();const m=p.querySelector("#thMsg");m.textContent="Saved ✓";m.className="ok";setTimeout(()=>{if(!dirty){m.textContent="Saved on this device";m.className=""}},1600)};
}
function paint(){const p=document.getElementById("thPanel");if(!p)return;
 p.querySelectorAll(".th-row").forEach(row=>{const g=row.dataset.g,v=(T[g]||"").toLowerCase();let hit=false;
  row.querySelectorAll("button").forEach(btn=>{const on=(btn.dataset.c||"")===v;btn.classList.toggle("on",on);hit=hit||on});
  const lab=row.querySelector("label");lab.classList.toggle("on",!hit&&!!v);if(v){lab.querySelector("input").value=v;if(!hit)lab.style.background=v}else lab.style.background=""});
 const sv=p.querySelector("#thSave"),m=p.querySelector("#thMsg");sv.disabled=!dirty;if(dirty){m.textContent="Unsaved changes";m.className="dirty"}else if(m.className!=="ok"){m.textContent="Saved on this device";m.className=""}}
const same=(a,b)=>["ui","hl","bf","tx"].every(k=>(a[k]||"")===(b[k]||""));
function mark(){dirty=!same(T,SAVED)}
let raf=0;
function set(g,v){if(v)T[g]=v;else delete T[g];mark();paint();cancelAnimationFrame(raf);raf=requestAnimationFrame(apply)}
function save(){try{localStorage.setItem(KEY,JSON.stringify(T))}catch(e){}}
addEventListener("storage",e=>{if(e.key!==KEY)return;try{SAVED=JSON.parse(e.newValue)||{}}catch(_){SAVED={}}if(!dirty){T={...SAVED};apply()}});

function start(){build();apply()}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
