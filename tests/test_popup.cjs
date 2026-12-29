const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path"), assert = require("node:assert/strict");
const source=fs.readFileSync(path.join(__dirname,"../dist/myhs-popup-card.js"),"utf8");
const defs = new Map(), events = [];
let theme = "0", nextFrame = 0, back = 0, themeVars={};
const frames = new Map();
class Element {
  constructor(tag = "element") {
    this.localName = tag; this.nodeType = 1; this.children = []; this.attributes = {}; this.listeners = {}; this.hidden = false; this.isConnected = false; this.offsetHeight = 48; this.clientWidth = 0;
    this.classList = { set: new Set(), add: (...k)=>k.forEach(x=>this.classList.set.add(x)), contains:k=>this.classList.set.has(k), remove:(...k)=>k.forEach(x=>this.classList.set.delete(x)), toggle:(k,b)=>{if(b===undefined)b=!this.classList.contains(k);b?this.classList.set.add(k):this.classList.set.delete(k);return b;} };
    this.style = { setProperty(k,v){this[k]=v}, getPropertyValue(k){return this[k]||""}, removeProperty(k){delete this[k]} };
  }
  set className(v) { this.classList.set = new Set(v.split(/\s+/).filter(Boolean)); }
  get className() { return [...this.classList.set].join(" "); }
  append(...els) { els.forEach(e=>{e.parentNode = this;this.children.push(e)}); }
  replaceChildren(...els) {this.children=[];this.append(...els)}
  get firstChild(){return this.children[0]}
  remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null}
  removeAttribute(n){delete this.attributes[n]}
  getBoundingClientRect(){return {width:this.localName==="div"&&this.classList.contains("tab")?68:280,height:66,left:20,top:0}}
  animate(){return {cancel(){}}}
  setAttribute(n,v){this.attributes[n]=String(v)}
  addEventListener(n,f){(this.listeners[n] ||= []).push(f)}
  dispatchEvent(e){ events.push(e); (this.listeners[e.type]||[]).forEach(f=>f(e)); return true; }
  click(){this.dispatchEvent({type:"click"})}
  getRootNode(){return {}}
  attachShadow(){const s=this.shadowRoot=new Element("shadow");s.host=this;return s}
  querySelector(sel){
    const matches = el=>sel.startsWith(".") ? sel.slice(1).split(".").every(c=>el.classList.contains(c)):false;
    for(const c of this.children){if(matches(c))return c;const x=c.querySelector(sel);if(x)return x}
    return null;
  }
  set textContent(v){this.text=String(v);this.children=[]}
  get textContent(){return this.text||""}
  set innerHTML(v){
    this.html=v;this.children=[];
    if(this.localName==="shadow" && v.includes('<nav class="huelle"')){
      const el=(klass)=>{let item=new Element("div");item.className=klass;return item};
      const h=el("huelle"), back=el("nav-back"), l=el("leiste"), capsule=el("kapsel");
      back.hidden=true;this.append(h);h.append(el("auslauf"),back,l);l.append(capsule);return;
    }
    if(this.localName==="shadow" && v.includes('class="leiste"')){
      const el=(klass)=>{let item=new Element("div");item.className=klass;return item};
      const l=el("leiste"), title=el("titel"), refs=v.includes('class="titelblock"');
      this.append(l); l.append(el("grund"),el("ton"),el("links"));
      if(refs){const block=el("titelblock"), extra=el("zusatz");extra.hidden=true;block.append(title,extra);l.append(block)}else l.append(title);
      l.append(el("rechts"));
    }
  }
  get innerHTML(){return this.html||""}
}
const w=new Element("window"); w.removeEventListener=()=>{}; w.matchMedia=()=>({matches:false,addEventListener(){}});
const document={head:new Element("head"),body:new Element("body"),documentElement:new Element("html"),createElement:(t)=>new Element(t),createElementNS:(_,t)=>new Element(t),getElementById:(id)=>document.head.children.find(e=>e.id===id),fonts:{ready:Promise.resolve()}};
const box={HTMLElement:Element, window:w, document, customElements:{get:n=>defs.get(n),define:(n,v)=>defs.set(n,v)},
  console:{info(){}},navigator:{userAgent:"",platform:"",maxTouchPoints:0}, location:{pathname:"/dashboard/zentral",hash:""},matchMedia:w.matchMedia,
  Event:class{constructor(type,opts){this.type=type;Object.assign(this,opts)}},
  performance:{now:()=>1000},history:{length:2,back(){back++},replaceState(state,title,target){box.location.pathname=target;}},sessionStorage:{getItem(){return null}},
  MutationObserver:class{observe(){}disconnect(){}}, ResizeObserver:class{observe(){}disconnect(){}},
  getComputedStyle:()=>({getPropertyValue:n=>n==="--myhs-loxone-reference"?theme:(themeVars[n]||""),fontSize:"25px"}),
  requestAnimationFrame:f=>{frames.set(++nextFrame,f);return nextFrame},cancelAnimationFrame:i=>frames.delete(i),
  setTimeout:()=>0,clearTimeout(){},innerWidth:430,innerHeight:900,Math};
vm.createContext(box);vm.runInContext(source,box);
assert.deepEqual([...defs.keys()].sort(),["myhs-popup-card","myhs-popup-editor"]);
const Popup=defs.get("myhs-popup-card"), p=new Popup();
p._blatt=new Element("div");p._flaeche=new Element("myhs-popup-flaeche");p.isConnected=true;
const toolbar={type:"custom:myhs-popup-toolbar-card",chips:[{native_control:"climate_value",entity:"climate.test"}]};
p._hass={states:{"climate.test":{state:"heat"}}};p._c={hash:"#heizungtest",cards:[toolbar]};theme="1";p._syncPopupReference();
assert(p._blatt.classList.contains("lx-temperature-detail"));assert.equal(p._flaeche.attributes["data-myhs-popup-kind"],"heating");assert.equal(p._blatt.attributes["data-myhs-popup-tint"],"orange");
p._c={hash:"#klimatest",cards:[toolbar]};p._syncPopupReference();assert.equal(p._flaeche.attributes["data-myhs-popup-kind"],"climate");assert.equal(p._blatt.attributes["data-myhs-popup-tint"],"blue");p._hass.states["climate.test"].state="off";p._syncPopupReference();assert.equal(p._blatt.attributes["data-myhs-popup-tint"],"none");
p._c={hash:"#lichttest",cards:[{type:"custom:myhs-popup-toolbar-card",light_color_entity:"light.test"}]};p._hass={states:{"light.test":{state:"off"}}};p._syncPopupReference();assert.equal(p._blatt.attributes["data-myhs-popup-tint"],"none");
p._hass.states["light.test"].state="on";p._syncPopupReference();assert.equal(p._blatt.attributes["data-myhs-popup-tint"],"yellow");
const parts={};p._temperatureHero={querySelector:s=>parts[s]||=(new Element("span")),toggleAttribute:(k,v)=>parts[k]=v};p._c={hash:"#heizungtest",cards:[toolbar]};p._hass={states:{"climate.test":{state:"heat",attributes:{current_temperature:21.8,hvac_action:"idle"}}}};p._updateTemperatureHero();assert.equal(parts[".temp-whole"].textContent,"21");assert.equal(parts[".temp-fraction"].textContent,".8");assert.equal(parts[".temp-status"].textContent,"Heizung wartet");delete p._hass.states["climate.test"];p._updateTemperatureHero();assert.equal(parts[".temp-whole"].textContent,"–");assert.equal(parts[".temp-status"].textContent,"Nicht verfügbar");
console.log("PASS standalone registration, climate/heating detail state, light state gradients, actual temperature and missing data.");
