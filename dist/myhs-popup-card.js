/* MYHS Popup Card v1.0.7 – standalone popup runtime, shared registry, reference layouts */
/*
 * Vibration für die Buttons im Kopf der Bubble-Pop-ups (Mushroom-Chips): Mushroom vibriert beim
 * Schließen, Navigieren und bei Links nicht. Schalten und Aktionen meldet Home Assistant schon selbst.
 */
(() => {
  if (window.myhsChipHaptik) return;
  window.myhsChipHaptik = true;
  const SELBST = ["none", "toggle", "perform-action", "call-service"];
  window.addEventListener("action", (e) => {
    const art = e.detail?.action, weg = e.composedPath();
    if (!["tap", "hold", "double_tap"].includes(art) || !weg.some((n) => n.localName === "mushroom-chip")) return;   // Absender ist oft das Symbol im Chip
    if (!weg.some((n) => n.classList?.contains("bubble-pop-up"))) return;
    const chip = weg.find((n) => /^mushroom-.+-chip$/.test(n.localName || ""));
    const aktion = chip?.localName === "mushroom-back-chip" ? "back" : chip?._config?.[`${art}_action`]?.action;
    if (!aktion || SELBST.includes(aktion)) return;
    const h = new Event("haptic", { bubbles: true, composed: true });
    h.detail = art === "hold" ? "medium" : "light";
    window.dispatchEvent(h);
  }, true);
})();

/*
 * MYHS Pop-up – öffnet sich über die Adresse (#name) wie eine Unterseite, die Karten bleiben in derselben Ansicht.
 * Versteht die Angaben eines Pop-ups der Bubble Card (hash, cards, styles). Aufgebaut wird es erst beim Öffnen.
 */
(() => {
  if (customElements.get("myhs-popup-card")) return;
  const STIL = `
:host { position: fixed; inset: 0; z-index: 5; display: block; }
:host([hidden]) { display: none; }
.hinten { display: none; }
.bubble-pop-up {
  --ha-card-background: var(--myhs-menu-card, var(--card-background-color)); --kt-rand: var(--myhs-menu-padding, 18px);
  position: absolute; top: 0; right: 0; bottom: 0; left: 0; overflow: hidden; color: var(--primary-text-color);
  font-family: var(--ha-font-family-body, inherit); font-size: var(--ha-font-size-m, 14px); -webkit-font-smoothing: antialiased;
}
.bubble-pop-up-background {
  position: absolute; inset: 0; overflow: hidden; pointer-events: none;
  background: var(--myhs-menu-background, var(--bubble-pop-up-main-background-color, var(--primary-background-color)));
}
.bubble-pop-up-container {
  position: absolute; inset: 0; box-sizing: border-box; overflow-x: hidden; overflow-y: auto; overscroll-behavior: contain;
  padding: 18px var(--myhs-menu-padding, 18px) calc(40px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)));
  scrollbar-width: none; -webkit-overflow-scrolling: touch;
}
.bubble-pop-up-container::-webkit-scrollbar { display: none; }
/* Eigene Ebenen von Anfang an: beim Überblenden muss nichts neu gezeichnet werden */
.bubble-pop-up, .bubble-pop-up-background, .bubble-pop-up-container { will-change: opacity; }
/* 1 px höher als der Bildschirm: so scrollt nie die Seite dahinter mit */
.bubble-cards-container {
  display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 8px; align-content: start; box-sizing: border-box;
  min-height: calc(100% + 23px + var(--safe-area-inset-bottom, 0px));
}
.card { position: relative; min-width: 0; grid-column: span var(--spalten, 12); }
.card > hui-card { display:block; min-width:0; width:100%; max-width:100%; box-sizing:border-box; }
.card:has(> [hidden]) { display: none; }
.card.hoehe > *, .card.hoehe > * > *, .card.hoehe > * > * > * { height: 100%; }
/* All existing nested cards receive the same detail palette as the reference light/climate pop-ups. */
.bubble-pop-up.lx-popup-reference {
  --myhs-loxone-reference: 1;
  --myhs-popup-reference-base:linear-gradient(180deg,#0e0e0e 0%,#111 55%,#131313 100%);
  --myhs-popup-reference-tint:linear-gradient(transparent,transparent);
  --myhs-lx-popup-background:var(--myhs-popup-background,var(--myhs-popup-reference-tint),var(--myhs-popup-reference-base));
  --myhs-popup-header-background:var(--myhs-lx-popup-background);
  --myhs-popup-toolbar-surface:var(--myhs-lx-popup-card-surface);
  --myhs-lx-popup-card-surface:var(--myhs-popup-card-surface,var(--myhs-menu-card,rgba(255,255,255,.05)));
  --myhs-menu-background:var(--myhs-lx-popup-background);
  --card-background-color:var(--myhs-lx-popup-card-surface);
  --ha-card-background:var(--myhs-lx-popup-card-surface);
  --myhs-card-flat:var(--myhs-lx-popup-card-surface);
  --ha-card-border-width:0px;--ha-card-border-radius:14px;--ha-card-box-shadow:none;
  /* Detail sizes use the same scale as the reference phone, with a desktop cap. */
  --myhs-popup-row-height:65px;--myhs-popup-row-radius:14px;--myhs-popup-action-size:var(--myhs-card-control-size,44px);--myhs-popup-two-line-height:72px;
  --myhs-popup-scene-height:128px;--myhs-popup-scene-radius:20px;
  --myhs-popup-button-fill:rgba(0,0,0,.26);--myhs-popup-add-fill:rgba(255,255,255,.08);
  --myhs-popup-selected-neutral:rgba(255,255,255,.16);--myhs-popup-header-button:rgba(255,255,255,.05);
  --myhs-popup-section-text:var(--myhs-popup-reference-heading-dark,#888);
  --myhs-lx-section-title-size:var(--myhs-popup-section-title-size,14px);
  --myhs-lx-section-title-weight:var(--myhs-popup-section-title-weight,600);--myhs-lx-section-title-line-height:var(--myhs-popup-section-title-line-height,20px);
  --myhs-menu-bar:56px;--myhs-menu-bar-radius:12px;--myhs-font-weight-strong:600;
  --myhs-popup-toolbar-height:56px;--myhs-popup-toolbar-edge-width:67px;--myhs-popup-toolbar-width:67px;--myhs-popup-toolbar-gap:8px;--myhs-popup-toolbar-font-size:18px;
  --myhs-popup-toolbar-icon-size:22px;--myhs-popup-toolbar-color-size:24px;
  --myhs-popup-slider-fill:var(--primary-text-color);--myhs-popup-slider-track:rgba(255,255,255,.12);
  --ha-card-backdrop-filter:none;
  --myhs-active-card-surface:var(--myhs-menu-card-active,var(--myhs-lx-popup-card-surface));
  --myhs-active-card-glow:0;--myhs-menu-glow:0;
  --myhs-menu-padding:var(--myhs-popup-padding,16px);
  --kt-rand:var(--myhs-menu-padding);
  --ha-font-family-body:"MYHS Loxone Reference","LOXONE Sans",var(--primary-font-family,sans-serif),sans-serif;
  --ha-font-family-heading:var(--ha-font-family-body);
  --ha-font-weight-normal:400;--ha-font-weight-medium:600;--ha-font-weight-bold:600;--ha-font-weight-heading:600;
  --grid-card-gap:12px;--ha-section-grid-row-gap:12px;--ha-section-grid-column-gap:12px;
  font-family:var(--ha-font-family-body);font-size:14px;font-synthesis:none;
}
.bubble-pop-up.lx-popup-reference.lx-popup-light {
  --myhs-popup-reference-base:linear-gradient(180deg,#fff 0%,#f3f3f2 54%,#e7e7e7 100%);
  --myhs-lx-popup-card-surface:var(--myhs-popup-card-surface,rgba(0,0,0,.05));
  --myhs-popup-toolbar-surface:rgba(0,0,0,.05);
  --myhs-popup-button-fill:#f2f2f2;--myhs-popup-add-fill:#f2f2f2;
  --myhs-popup-selected-neutral:rgba(0,0,0,.06);--myhs-popup-header-button:rgba(0,0,0,.05);
  --myhs-popup-section-text:var(--myhs-popup-reference-heading-light,#888);--myhs-popup-slider-track:rgba(0,0,0,.13);
}
/* Samples from the Italian light/heating screenshots: matched base and tint directions. */
.lx-popup-reference[data-myhs-popup-tint="yellow"] {--myhs-popup-reference-tint:radial-gradient(ellipse 120% 380px at 0 0,rgba(255,226,65,.14),rgba(255,226,65,.055) 55%,transparent 100%);}
.lx-popup-reference.lx-popup-light[data-myhs-popup-tint="yellow"] {--myhs-popup-reference-tint:radial-gradient(ellipse 120% 420px at 0 0,rgba(255,226,65,.18),rgba(255,226,65,.055) 65%,transparent 100%);}
.lx-popup-reference[data-myhs-popup-tint="orange"] {--myhs-popup-reference-tint:radial-gradient(ellipse 58% 760px at 0 30%,rgba(255,125,48,.15),transparent 100%),radial-gradient(ellipse 50% 700px at 100% 32%,rgba(116,164,92,.07),transparent 100%);}
.lx-popup-reference.lx-popup-light[data-myhs-popup-tint="orange"] {--myhs-popup-reference-tint:radial-gradient(ellipse 75% 730px at 0 31%,rgba(255,125,48,.16),transparent 100%),radial-gradient(ellipse 68% 700px at 100% 30%,rgba(116,164,92,.095),transparent 100%);}
.lx-popup-reference[data-myhs-popup-tint="blue"] {--myhs-popup-reference-tint:radial-gradient(ellipse 125% 400px at 0 0,rgba(0,169,244,.14),rgba(0,169,244,.045) 58%,transparent 100%);}
.lx-popup-reference.lx-popup-light[data-myhs-popup-tint="blue"] {--myhs-popup-reference-tint:radial-gradient(ellipse 135% 490px at 0 0,rgba(0,130,220,.17),rgba(0,130,220,.045) 65%,transparent 100%);}
.lx-popup-reference[data-myhs-popup-tint="blue"] {--myhs-heating-accent:#00a9f4;}
.lx-popup-reference .bubble-pop-up-background {background:var(--myhs-lx-popup-background);background-size:100% 100dvh;background-repeat:no-repeat;}
.lx-popup-reference.lx-popup-light .card.lx-epg {--myhs-popup-toolbar-surface:rgba(0,0,0,.05);}

 .lx-popup-reference.lx-popup-light:is(.lx-light-detail,.lx-temperature-detail) {--myhs-lx-popup-card-surface:var(--myhs-popup-card-surface,#fff);--myhs-popup-toolbar-surface:rgba(255,255,255,.55);}
.lx-popup-reference .bubble-pop-up-container {
  padding:18px var(--myhs-menu-padding) calc(32px + var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));
}
/* Shared dimensions inherited by entity, control and toolbar shadow roots. */
.lx-popup-reference .bubble-cards-container { gap:10px 12px; --grid-card-gap:12px; }
.lx-popup-reference .card.lx-header {margin-bottom:12px;}
.lx-popup-reference.lx-audio-screen .card.lx-header,
.lx-popup-reference.lx-temperature-detail .card.lx-header {margin-bottom:0;}
.lx-popup-reference .card.lx-row + .card.lx-row {margin-top:-2px;}
.lx-popup-reference {--myhs-popup-heading-inset:8px;--myhs-popup-row-text-inset:8px;--myhs-popup-narrow-control-height:84px;}
 .lx-popup-reference.lx-light-detail {--myhs-popup-selected-surface:linear-gradient(180deg,#55523f,#605b43 48%,#4a493d);--myhs-popup-selected-ink:#fff;}
.lx-popup-reference.lx-popup-light.lx-light-detail {--myhs-popup-selected-surface:linear-gradient(180deg,#29261a,#36331e 48%,#242319);--myhs-popup-selected-ink:#fff;}
/* Keep the top of the original thermal detail; compact only the extra user-defined mode section. */
.lx-popup-reference.lx-temperature-detail {--myhs-popup-toolbar-font-size:20px;--myhs-thermal-mode-height:68px;--myhs-thermal-log-height:60px;--myhs-thermal-log-gap:7px;--myhs-thermal-dot:#91ff6c;}
.lx-popup-reference.lx-popup-light.lx-temperature-detail{--myhs-thermal-dot:#22cc00;}
.lx-popup-reference.lx-temperature-detail[data-thermal-fit="1"]{--myhs-thermal-mode-height:60px;--myhs-thermal-log-height:48px;--myhs-popup-row-height:58px;--myhs-thermal-log-gap:4px;--myhs-thermal-stack-gap:8px;}
.lx-popup-reference.lx-temperature-detail[data-thermal-fit="2"]{--myhs-thermal-mode-height:55px;--myhs-thermal-log-height:44px;--myhs-popup-row-height:54px;--myhs-thermal-log-gap:4px;--myhs-thermal-stack-gap:6px;--myhs-thermal-panel-height:126px;--myhs-thermal-step-height:52px;--myhs-thermal-panel-inset:9px;--myhs-thermal-panel-bottom:10px;--myhs-thermal-top-height:38px;--myhs-thermal-status-height:44px;}
.lx-popup-reference.lx-temperature-detail[data-thermal-fit="2"] .temp-reading{--temp-size:96px;margin-bottom:6px;}
.lx-popup-reference.lx-temperature-detail[data-thermal-fit="2"] .bubble-cards-container{row-gap:5px;}
.lx-popup-reference.lx-temperature-detail[data-thermal-fit="3"]{--myhs-thermal-mode-height:50px;--myhs-thermal-log-height:44px;--myhs-popup-row-height:50px;--myhs-thermal-log-gap:3px;--myhs-thermal-stack-gap:6px;--myhs-thermal-panel-height:115px;--myhs-thermal-step-height:46px;--myhs-thermal-panel-inset:8px;--myhs-thermal-panel-bottom:8px;--myhs-thermal-top-height:36px;--myhs-thermal-status-height:40px;}
.lx-popup-reference.lx-temperature-detail[data-thermal-fit="3"] .temp-reading{--temp-size:78px;margin-bottom:4px;}
.lx-popup-reference.lx-temperature-detail[data-thermal-fit="3"] .temp-degree:not(:empty)::before{width:23px;height:23px;border-width:4px;}
.lx-popup-reference.lx-temperature-detail[data-thermal-fit="3"] .temp-fraction{font-size:32px;line-height:32px;margin-bottom:5px;}
.lx-popup-reference.lx-temperature-detail[data-thermal-fit="3"] .bubble-cards-container{row-gap:4px;}
.lx-popup-reference.lx-temperature-detail[data-thermal-fit="2"] .card.lx-mode-controls,.lx-popup-reference.lx-temperature-detail[data-thermal-fit="3"] .card.lx-mode-controls{--myhs-popup-mode-icon-size:22px;--myhs-popup-mode-font-size:13px;--myhs-popup-mode-gap:3px;}
.lx-popup-reference.lx-temperature-detail .bubble-pop-up-container{padding-bottom:max(12px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)));}
.lx-popup-reference.lx-temperature-detail .bubble-cards-container{min-height:0;gap:8px 12px;}
.lx-popup-reference.lx-temperature-detail .card.lx-mode-controls{--myhs-popup-mode-columns:3;--myhs-popup-mode-height:var(--myhs-thermal-mode-height,68px);--myhs-popup-mode-icon-size:28px;--myhs-popup-mode-padding:4px 5px;--myhs-popup-mode-gap:5px;}
.lx-popup-reference.lx-temperature-detail .card.lx-heading{margin-top:0;}
.lx-popup-reference.lx-climate-detail {--myhs-heating-accent:#0ba5f5;}
.lx-popup-reference.lx-climate-detail[data-myhs-popup-tint="light_green"]{--myhs-heating-accent:var(--custom_light_green,#B9F542);--myhs-popup-reference-tint:radial-gradient(ellipse 58% 760px at 0 30%,rgba(var(--custom_rgb_light_green,185,245,66),.15),transparent 100%),radial-gradient(ellipse 50% 700px at 100% 32%,rgba(var(--custom_rgb_light_green,185,245,66),.07),transparent 100%);}
.lx-popup-reference.lx-popup-light.lx-climate-detail[data-myhs-popup-tint="light_green"]{--myhs-popup-reference-tint:radial-gradient(ellipse 75% 730px at 0 31%,rgba(var(--custom_rgb_light_green,185,245,66),.16),transparent 100%),radial-gradient(ellipse 68% 700px at 100% 30%,rgba(var(--custom_rgb_light_green,185,245,66),.095),transparent 100%);}
.lx-popup-reference.lx-climate-detail[data-myhs-popup-tint="blue"]{--myhs-popup-reference-tint:radial-gradient(ellipse 58% 760px at 0 30%,rgba(0,169,244,.15),transparent 100%),radial-gradient(ellipse 50% 700px at 100% 32%,rgba(116,164,92,.07),transparent 100%);}
.lx-popup-reference.lx-popup-light.lx-climate-detail[data-myhs-popup-tint="blue"]{--myhs-popup-reference-tint:radial-gradient(ellipse 75% 730px at 0 31%,rgba(0,130,220,.16),transparent 100%),radial-gradient(ellipse 68% 700px at 100% 30%,rgba(116,164,92,.095),transparent 100%);}
.lx-popup-reference.lx-temperature-detail .myhs-temperature-hero[data-reference-toolbar] .temp-status{display:none;}
.lx-popup-reference.lx-temperature-detail .myhs-thermal-log{grid-column:1/-1;display:grid;gap:var(--myhs-thermal-log-gap,7px);margin-top:3px;}
.myhs-thermal-log{display:none;}
.myhs-thermal-log-label{font-size:14px;color:var(--primary-text-color);}
.myhs-thermal-log button{display:flex;align-items:center;justify-content:space-between;width:100%;height:var(--myhs-thermal-log-height,60px);padding:0 16px;border:0;border-radius:14px;background:var(--myhs-lx-popup-card-surface,var(--ha-card-background));color:var(--primary-text-color);font:inherit;font-size:16px;text-align:left;cursor:pointer;}

.lx-popup-reference.lx-light-detail[data-myhs-popup-device-off="true"] .card.lx-light-scenes {--myhs-popup-selected-surface:var(--myhs-lx-popup-card-surface);--myhs-popup-selected-ink:var(--primary-text-color);--myhs-popup-selected-icon:var(--primary-text-color);}
.lx-popup-reference.lx-light-detail[data-myhs-popup-device-off="true"] {--myhs-popup-power-ink:color-mix(in srgb,var(--primary-text-color) 45%,transparent);}
.myhs-temperature-hero {display:none;}
.lx-popup-reference.lx-temperature-detail .myhs-temperature-hero {display:block;grid-column:1/-1;min-width:0;margin-top:1px;}
.myhs-temperature-hero .temp-room {text-align:center;font-size:15px;line-height:20px;color:var(--secondary-text-color);}
/* Fixed grid tracks prevent the degree and decimal from enlarging the row. The decimal shares the digit baseline. */
.myhs-temperature-hero .temp-reading {--temp-size:120px;display:grid;grid-template-columns:max-content max-content;grid-template-rows:calc(var(--temp-size)/2) calc(var(--temp-size)/2);align-items:start;color:var(--myhs-heating-accent,#ff7d30);font-variant-numeric:proportional-nums;line-height:1;font-size:var(--temp-size);font-weight:400;margin:2px 0 10px;height:var(--temp-size);}
.myhs-temperature-hero .temp-whole {grid-row:1/3;grid-column:1;line-height:var(--temp-size);letter-spacing:-.045em;transform:translateX(-4px);}
.myhs-temperature-hero .temp-fraction {grid-column:2;grid-row:2;font-size:calc(var(--temp-size) * .4);line-height:calc(var(--temp-size) * .4);align-self:end;margin-bottom:calc(var(--temp-size) * .1);opacity:.65;letter-spacing:-.04em;}
.myhs-temperature-hero .temp-degree {grid-column:2;grid-row:1;align-self:start;margin:calc(var(--temp-size) * .183) 0 0 0;font-size:0;}
.myhs-temperature-hero .temp-degree:not(:empty)::before{content:"";display:block;width:calc(var(--temp-size) * .267);height:calc(var(--temp-size) * .267);box-sizing:border-box;border:calc(var(--temp-size) * .05) solid currentColor;border-radius:50%;}
.myhs-temperature-hero .temp-status {border-radius:8px;padding:0 12px;display:inline-flex;gap:8px;align-items:center;min-height:41px;font-size:14px;font-weight:600;background:color-mix(in srgb,var(--myhs-heating-accent,#ff7d30) 16%,transparent);color:var(--myhs-heating-accent,#ff7d30);}
.myhs-temperature-hero[data-inactive] .temp-reading,.myhs-temperature-hero[data-inactive] .temp-status {color:var(--secondary-text-color);}
.myhs-temperature-hero[data-inactive] .temp-status {background:var(--myhs-popup-toolbar-surface,var(--myhs-popup-button-fill));}
@media (max-height:780px),(max-width:350px){.myhs-temperature-hero .temp-reading{--temp-size:96px;margin-bottom:8px;}}
/* Central pages use the same detail palette and controls, with a more spacious list rhythm. */
.bubble-pop-up.lx-popup-reference.myhs-central-popup {
  --myhs-popup-scene-height:128px;
  --myhs-popup-scene-narrow-height:104px;
}
.lx-popup-reference.myhs-central-popup .bubble-cards-container {
  gap:var(--myhs-central-row-gap,12px);--grid-card-gap:var(--myhs-central-row-gap,12px);
}
.lx-popup-reference.myhs-central-popup .card.lx-heading {margin-top:4px;}

/* Audio screens do not scroll the surrounding popup. The player supplies its own middle pane. */
.bubble-pop-up.lx-audio-screen .bubble-pop-up-container{overflow:hidden;padding-bottom:max(6px,var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))}
.bubble-pop-up.lx-audio-screen .bubble-cards-container{display:flex;flex-direction:column;gap:8px;height:100%;min-height:0;min-width:0;align-content:stretch;overflow:hidden}
.bubble-pop-up.lx-audio-screen .bubble-cards-container>.card{flex:0 0 auto;min-width:0}
.bubble-pop-up.lx-audio-screen .bubble-cards-container>.card.lx-audio-body{flex:1 1 0;min-height:0;height:auto!important;overflow:hidden}
.bubble-pop-up.lx-audio-screen .card.lx-audio-body>hui-card{display:block;height:100%;min-height:0}
.bubble-pop-up.lx-audio-screen .card.lx-audio-body>hui-card>*{height:100%;min-height:0}

.lx-popup-reference .card.lx-heading {
  --primary-text-color:var(--myhs-popup-section-text);
  --secondary-text-color:var(--myhs-popup-section-text);
  --text-color:var(--myhs-popup-section-text);
  font-size:var(--myhs-popup-section-title-size,14px);font-weight:var(--myhs-popup-section-title-weight,600);line-height:var(--myhs-popup-section-title-line-height,20px);text-transform:uppercase;
  margin-top:8px;
}
.lx-popup-reference .card.lx-heading.lx-custom-heading {margin-top:0;text-transform:none;}
@media (min-width: 768px) {
  .hinten { display: block; position: absolute; inset: 0; background: rgba(0, 0, 0, .55); }
  .bubble-pop-up { left: calc(50% - 280px); right: auto; width: 560px; top: 5vh; bottom: 5vh; border-radius: 24px; transform: translate(0); }
}
`;
  const KARTEN = globalThis.MYHS_POPUPS ||= new Set(), stapel = [];   // stapel: offene Pop-ups, das letzte ist zu sehen
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)");
  /* Beim Bearbeiten ist höchstens ein Pop-up aufgeklappt, dazu die Pop-ups, in denen es liegt (Untermenü).
     Beide Listen von außen nach innen. Bleibt nach dem Speichern offen */
  const MERKER = { offen: [], karten: [] };
  try { MERKER.offen = JSON.parse(sessionStorage.getItem("myhs-popup-offen") || "[]"); } catch (e) { /* ohne Speicher */ }
  if (!Array.isArray(MERKER.offen)) MERKER.offen = [];
  const hashVon = (h) => { let x = String(h || ""); try { x = decodeURIComponent(x); } catch (e) { /* so lassen */ } return x && x[0] !== "#" ? `#${x}` : x; };
  const huiRoot = (el) => { for (let n = el; n; n = n.assignedSlot || n.parentNode || n.host) if (n.localName === "hui-root") return n.shadowRoot; return null; };

  /* „visibility“ wie bei jeder Karte. Home Assistant prüft sie hier nicht, weil die Karte selbst immer versteckt ist */
  const erfuellt = (b, h) => {
    const liste = (x) => (x == null ? [] : [].concat(x)).map((v) => h?.states?.[v]?.state ?? String(v)), st = h?.states?.[b.entity || b.entity_id]?.state;
    switch (b.condition || (b.entity ? "state" : "")) {
      case "state": return b.state != null ? liste(b.state).includes(st) : b.state_not != null ? !liste(b.state_not).includes(st) : true;
      case "numeric_state": { const n = Number(st); return Number.isFinite(n) && (b.above == null || n > Number(liste(b.above)[0])) && (b.below == null || n < Number(liste(b.below)[0])); }
      case "and": return (b.conditions || []).every((x) => erfuellt(x, h));
      case "or": return (b.conditions || []).some((x) => erfuellt(x, h));
      case "not": return !(b.conditions || []).some((x) => erfuellt(x, h));
      case "user": return (b.users || []).includes(h?.user?.id);
      case "screen": return !b.media_query || matchMedia(b.media_query).matches;
      default: return true;
    }
  };

  /* Zwei Bilder abwarten: dann ist gezeichnet, was bis hier gebaut wurde */
  const gezeichnet = () => new Promise((fertig) => { requestAnimationFrame(() => requestAnimationFrame(fertig)); setTimeout(fertig, 250); });

  /*
   * Pop-ups aus anderen Ansichten und Dashboards: Jedes Pop-up muss nur einmal angelegt sein.
   * Reihenfolge: eigene Ansicht, übrige Ansichten dieses Dashboards, andere Dashboards.
   * Gesucht wird in der Konfiguration, die Home Assistant ohnehin geladen hat.
   */
  const istPopup = (c) => c?.type === "custom:myhs-popup-card";
  const detailKind = c => {
    const cards=c.cards||[], hash=String(c.hash||"");
    // A configured native detail card is the source of the popup palette, not the old toolbar.
    const native=cards.find(x=>x.type==="custom:myhs-thermal-detail-card"&&/^climate\./.test(x.entity||""));
    if(native)return {kind:native.kind==="heating"||(!native.kind&&/^#heizung/i.test(hash))?"heating":"climate",entity:native.entity,native};
    const toolbar=cards.find(x=>x.type==="custom:myhs-popup-toolbar-card");
    const climate=toolbar?.chips?.find(x=>x.native_control==="climate_value" && /^climate\./.test(x.entity||""))?.entity;
    if (/^#heizung(?!zentral)/i.test(hash) && climate) return {kind:"heating",entity:climate};
    if (/^#klima(?!zentral)/i.test(hash) && climate) return {kind:"climate",entity:climate};
    if (toolbar?.light_color_picker || toolbar?.light_color_entity || /^#licht(?!zentral)/i.test(hash)) return {kind:"light",entity:toolbar?.light_color_entity||toolbar?.chips?.find(x=>/^light\./.test(x.entity||""))?.entity};
    if (/fernseh|medien|media|receiver/i.test(hash)) {
      const header=cards.find(x=>/header-card|topbar/.test(x.type||""));
      const entity=header?.items?.find(x=>/^media_player\./.test(x.entity||""))?.entity||toolbar?.chips?.find(x=>/^media_player\./.test(x.entity||""))?.entity;
      return {kind:"media",entity};
    }
    return {kind:"standard"};
  };

  const VERZEICHNIS = new WeakMap(), GAESTE = new WeakMap(), bretter = new Map();
  const verzeichnis = (config) => {
    let v = VERZEICHNIS.get(config);
    if (v) return v;
    v = new Map();
    const lesen = (o, ansicht, eltern) => {
      if (!o || typeof o !== "object") return;
      if (Array.isArray(o)) { for (const x of o) lesen(x, ansicht, eltern); return; }
      let innen = eltern;
      if (typeof o.hash === "string" && typeof o.type === "string") {
        const h = hashVon(o.hash);
        if (!v.has(h)) v.set(h, []);
        v.get(h).push({ c: o, ansicht, eltern, eigen: istPopup(o) });
        if (istPopup(o)) innen = o;
      }
      for (const k in o) if (o[k] && typeof o[k] === "object") lesen(o[k], ansicht, innen);
    };
    (config.views || []).forEach((a, i) => lesen(a, i, null));
    VERZEICHNIS.set(config, v);
    return v;
  };

  const haupt = () => document.querySelector("home-assistant");
  const huiRootJetzt = () => {
    let n = haupt();
    for (const s of ["home-assistant-main", "ha-panel-lovelace", "hui-root"]) n = n?.shadowRoot?.querySelector(s);
    return n || null;
  };

  /* Bekommt jede Änderung von Home Assistant und reicht sie an die offenen Pop-ups aus anderen Ansichten weiter */
  const BOTE = { set hass(h) {
    if (!h) return;
    for (const k of stapel) if (k._gast) k.hass = h;
  } };
  let gemeldet = false, warten = 0, versuche = 0;
  const anmelden = () => {
    const ha = haupt();
    if (gemeldet || !ha?.provideHass) return;
    gemeldet = true;
    ha.provideHass(BOTE);
  };
  /* Dashboard noch nicht geladen, z. B. direkt nach dem Start: gleich noch einmal, höchstens 15 Sekunden */
  const spaeter = () => {
    clearTimeout(warten);
    if (versuche++ < 100) warten = setTimeout(() => abgleich(true), 150);
    return undefined;
  };

  /* Andere Dashboards werden erst geladen, wenn die Adresse im eigenen nicht vorkommt */
  let geaendert = null;
  const fremde = (h, eigenes) => {
    geaendert ||= h.connection?.subscribeEvents?.(() => bretter.clear(), "lovelace_updated")?.catch?.(() => {}) || true;
    return Object.values(h.panels || {}).filter((p) => p.component_name === "lovelace" && p.url_path !== eigenes && (!p.require_admin || h.user?.is_admin)).map((p) => {
      let b = bretter.get(p.url_path);
      if (!b) {
        b = { fertig: false, config: null };
        bretter.set(p.url_path, b);
        h.callWS({ type: "lovelace/config", url_path: p.url_path === "lovelace" ? null : p.url_path, force: false })
          .then((c) => { b.config = c; }, () => { /* kein eigenes Dashboard angelegt */ })
          .then(() => { b.fertig = true; abgleich(); });
      }
      return b;
    });
  };

  /* Pop-up aus einer anderen Ansicht. null = gibt es nicht, undefined = wird noch geladen */
  const gast = (hash) => {
    anmelden();
    const root = huiRootJetzt(), h = haupt()?.hass, config = root?.lovelace?.config;
    if (!location.pathname || !h) return spaeter();
    if (!root) return h.panels?.[location.pathname.split("/")[1]]?.component_name === "lovelace" ? spaeter() : null;
    if (!config) return spaeter();
    const [, brett, pfad] = location.pathname.split("/");
    if (root.panel?.url_path && root.panel.url_path !== brett) return spaeter();
    versuche = 0;
    if (root.lovelace.editMode) return null;
    const ansichten = config.views || [], name = (() => { try { return decodeURIComponent(pfad || ""); } catch (e) { return pfad; } })();
    let da = ansichten.findIndex((a) => a.path && a.path === name);
    if (da < 0) da = Number(name) || 0;
    const treffer = verzeichnis(config).get(hash) || [];
    // Liegt es in der sichtbaren Ansicht, öffnet es sich selbst, auch ein Pop-up der Bubble Card
    if (treffer.some((x) => x.ansicht === da && !x.eltern)) return null;
    const passend = (liste) => liste.filter((x) => x.eigen && (x.c.visibility || []).every((b) => erfuellt(b, h)));
    const offen = stapel.map((k) => k._c), hier = passend(treffer);
    let t = hier.find((x) => offen.includes(x.eltern)) || hier.find((x) => x.ansicht === da) || hier[0];
    if (!t && !treffer.some((x) => x.eigen)) {
      const andere = fremde(h, brett);
      for (const b of andere) if (!t && b.config) t = passend(verzeichnis(b.config).get(hash) || [])[0];
      if (!t && andere.some((b) => !b.fertig)) return undefined;
    }
    if (!t) return null;
    let k = GAESTE.get(t.c);
    if (!k) {
      k = document.createElement("myhs-popup-card");
      k._gast = true;
      k.setConfig(t.c);
      GAESTE.set(t.c, k);
    }
    if (k._root !== root.shadowRoot) { k._abbauen(); k._root = root.shadowRoot; }
    k.hass = h;
    return k;
  };

  /* Adresse und sichtbares Pop-up abgleichen */
  const abgleich = (sofort) => {
    const h = hashVon(location.hash), oben = stapel[stapel.length - 1];
    clearTimeout(warten);
    if (oben?._gast && oben._hash === h && oben._flaeche?.isConnected && !oben._flaeche.hidden) return;   // schon zu sehen
    const ziel = h.length > 1 ? [...KARTEN].reverse().find((k) => k.passt()) || gast(h) : null;
    if (ziel === undefined) return;
    if (ziel === oben || (!ziel && !oben)) return;
    if (!ziel) {
      for (const k of stapel.splice(0)) k === oben ? k._schliessen(sofort) : k._weg();
      return;
    }
    const i = stapel.indexOf(ziel);
    if (i >= 0) {                      // zurück zum Pop-up davor
      for (const k of stapel.splice(i + 1)) k === oben ? k._schliessen(sofort) : k._weg();
      ziel._zeigen();
      return;
    }
    stapel.push(ziel);
    ziel._oeffnen(sofort, oben);
  };
  // Zurückwischen am iPhone: iOS hat den Übergang dann schon selbst gezeigt, ein zweiter würde aufblitzen.
  // Nicht jede iOS-Version meldet das. Dort gilt: Was keine Schaltfläche ausgelöst hat, war die Geste.
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent + navigator.platform) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
  let getippt = -1e9, gewischt = -1e9;
  for (const n of ["back", "forward", "go"]) {
    const echt = history[n];
    history[n] = function (...a) { getippt = performance.now(); return echt.apply(history, a); };
  }
  const wischen = () => performance.now() - gewischt < 400;
  // Zuerst merken (capture), damit auch die Meldungen von Home Assistant direkt danach Bescheid wissen
  window.addEventListener("popstate", (e) => {
    if (e.hasUAVisualTransition === true || (IOS && e.isTrusted && performance.now() - getippt > 1000)) gewischt = performance.now();
    getippt = -1e9;
  }, true);
  for (const t of ["popstate", "location-changed", "hashchange"]) window.addEventListener(t, () => { versuche = 0; abgleich(wischen()); });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && stapel.length && !e.defaultPrevented && !e.composedPath().some((n) => /dialog/.test(n.localName || ""))) history.back();
  });

  class MyhsPopup extends HTMLElement {
    connectedWhileHidden = true;       // Home Assistant soll die Karte trotz „hidden“ eingehängt lassen

    setConfig(c) {
      if (!c.hash) throw new Error("Bitte „hash“ angeben, z. B. #licht");
      if (c.cards && !Array.isArray(c.cards)) throw new Error("„cards“ muss eine Liste sein.");
      this._c = c;
      this._hash = hashVon(c.hash);
      if (this._flaeche) { const offen = stapel.includes(this); this._abbauen(); if (offen) this._zeigen(); }
      this._platzhalter();
    }

    set hass(h) {
      const erstes = !this._hass;
      this._hass = h;
      if (erstes && this.isConnected) abgleich(true);
      if (this._sektion) { this._sektionAktuell(); this._sektion.hass = h; }
      if (this._flaeche && !this._flaeche.hidden && stapel.includes(this)) {
        this._syncPopupReference();
        this._teile?.forEach((t) => { t.hass = h; });
      }
    }
    get hass() { return this._hass; }
    passt() { return this._hash === hashVon(location.hash) && !!this._hass && !this._preview && this._sichtbar(); }
    _sichtbar() { return (this._c.visibility || []).every((b) => erfuellt(b, this._hass)); }
    set preview(p) { this._preview = !!p; this._platzhalter(); if (p && stapel.includes(this)) { stapel.splice(stapel.indexOf(this), 1); this._weg(); } }
    get preview() { return this._preview; }

    connectedCallback() {
      clearTimeout(this._uhr);
      this._root = huiRoot(this);
      KARTEN.delete(this);
      if (!this._imPopup()) KARTEN.add(this);      // Untermenüs öffnet „gast“, unabhängig vom Pop-up darüber
      this._platzhalter();
      abgleich(true);
    }

    disconnectedCallback() {
      KARTEN.delete(this);
      // Kurz warten: Home Assistant hängt Karten beim Aufbau manchmal nur um
      this._uhr = setTimeout(() => {
        const i = stapel.indexOf(this);
        if (i >= 0) stapel.splice(i, 1);
        this._abbauen();
      }, 50);
    }

    _imPopup() { for (let n = this.parentNode; n; n = n.parentNode || n.host) if (n.localName === "myhs-popup-flaeche") return true; return false; }

    /* Pop-ups, in denen dieses beim Bearbeiten liegt, von außen nach innen */
    _darueber() { const l = []; for (let n = this.parentNode; n; n = n.assignedSlot || n.parentNode || n.host) if (n instanceof MyhsPopup) l.unshift(n); return l; }

    /* Beim Bearbeiten: Inhalt wie ein Abschnitt, sonst belegt die Karte keinen Platz */
    _platzhalter() {
      const zeigen = !!this._preview, vorher = this.hidden;
      this.hidden = !zeigen;
      this.style.display = zeigen ? "block" : "none";
      if (!zeigen || !this._c) { this._abschnittWeg(); this.replaceChildren(); }
      else if (this.isConnected) this._abschnitt();
      if (vorher !== this.hidden && this.isConnected) this.dispatchEvent(new Event("card-visibility-changed", { bubbles: true, cancelable: true }));
    }

    _rahmen() { for (let n = this.parentNode; n; n = n.assignedSlot || n.parentNode || n.host) { if (n.localName === "hui-card-edit-mode") return n; if (n.localName === "hui-view") return null; } return null; }

    _abschnittWeg() {
      this._sektion = this._rahmenEl = this._inhalt = null;
      const i = MERKER.karten.indexOf(this);
      if (i >= 0) MERKER.karten.length = i;
    }

    _abschnitt() {
      const c = this._c, karten = c.cards || [], kopf = karten.find((x) => /header-card|topbar/.test(x?.type || ""));
      const q = this._rahmenEl = this._rahmen(), neu = (art, stil, text) => { const e = document.createElement(art); e.style.cssText = stil; if (text) e.textContent = text; return e; };
      const box = neu("div", "border-radius:var(--ha-card-border-radius,16px);box-sizing:border-box;border:1px dashed var(--divider-color,#555);background:var(--bubble-pop-up-main-background-color,var(--primary-background-color));--ha-card-background:var(--myhs-menu-card,var(--card-background-color));color:var(--primary-text-color)");
      const titel = neu("div", "display:flex;align-items:center;gap:8px;height:44px;box-sizing:border-box;padding:0 48px 0 14px;font-size:14px;cursor:pointer;user-select:none;-webkit-user-select:none");
      this._pfeil = neu("span", "flex:none;width:7px;height:7px;margin:0 6px 0 2px;border:solid currentColor;border-width:0 1.5px 1.5px 0;opacity:.7;transition:transform .2s ease");
      titel.append(this._pfeil, neu("span", "font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis", kopf?.title || c.name || this._hash),
        neu("span", "opacity:.6;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis", `${this._darueber().length ? "Untermenü " : ""}${this._hash} · ${karten.length} Karten`));
      this._inhalt = neu("div", "display:none;padding:0 12px 12px;box-sizing:border-box");
      box.append(titel, this._inhalt);
      this._sektion = null;
      this.replaceChildren(box);
      this._drehen(false);
      if (!q || !customElements.get("hui-section")) { this._pfeil.style.display = "none"; titel.style.cursor = "default"; return; }     // z. B. Vorschau im Karten-Dialog
      this._freigeben(q);
      titel.setAttribute("role", "button");
      titel.tabIndex = 0;
      const umschalten = () => {
        const oben = this.getBoundingClientRect().top, auf = !this._sektion;
        const bleiben = this._darueber();
        if (auf) MERKER.karten.find((k, i) => k !== bleiben[i] && k !== this)?._zuklappen();
        auf ? this._aufklappen() : this._zuklappen();
        try { sessionStorage.setItem("myhs-popup-offen", JSON.stringify(MERKER.offen)); } catch (e) { /* egal */ }
        window.scrollBy(0, this.getBoundingClientRect().top - oben);      // die angetippte Zeile bleibt unter dem Finger
      };
      titel.addEventListener("click", umschalten);
      titel.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); umschalten(); } });
      for (const t of ["pointerdown", "touchstart", "dragstart"]) this._inhalt.addEventListener(t, () => this._sektionAktuell(), { capture: true, passive: true });
      const tiefe = this._darueber().length, schon = MERKER.karten[tiefe];
      if (MERKER.offen[tiefe] === this._hash && !(schon?.isConnected && schon !== this)) this._aufklappen();     // nach dem Speichern sofort, damit nichts springt
    }

    _drehen(auf) { this._pfeil.style.transform = auf ? "translateY(-2px) rotate(45deg)" : "rotate(-45deg)"; }

    _aufklappen() {
      const h = this._sektion = document.createElement("hui-section"), q = this._rahmenEl;
      h.style.display = "block";
      h.hass = this._hass;
      h.preview = true;
      this._sektionAktuell();
      h.config = { type: "grid", cards: this._c.cards || [] };
      this._inhalt.replaceChildren(h);
      this._inhalt.style.display = "block";
      this._drehen(true);
      const oben = this._darueber(), tiefer = MERKER.offen[oben.length] === this._hash ? MERKER.offen.slice(oben.length + 1) : [];
      MERKER.karten = [...oben, this];
      MERKER.offen = [...oben.map((k) => k._hash), this._hash, ...tiefer];     // tiefer: nach dem Speichern klappt auch das Untermenü wieder auf
      if (!this._neuePfade(q)) this._nurHier(h);
    }

    _zuklappen() {
      this._sektion = null;
      this._inhalt?.replaceChildren();
      if (this._inhalt) { this._inhalt.style.display = "none"; this._drehen(false); }
      const i = MERKER.karten.indexOf(this);
      if (i >= 0) { MERKER.karten.length = i; MERKER.offen.length = Math.min(i, MERKER.offen.length); }
    }

    /* Seit Home Assistant 2026.11 sind Pfade Listen wie ["views", 0, "sections", 1, "cards", 2] und beliebig tief */
    _neuePfade(q) { return typeof q.path?.[0] === "string"; }

    /* Immer den aktuellen Stand des Dashboards nutzen, nie einen alten überschreiben */
    _sektionAktuell() {
      const h = this._sektion, q = this._rahmenEl;
      if (!h || !q) return;
      const neu = this._neuePfade(q);
      if (neu) {
        if (JSON.stringify(h.path) !== JSON.stringify(q.path)) h.path = [...q.path];
      } else { h.index = 0; h.viewIndex = 0; }
      if (this._echt === q.lovelace && h.lovelace) return;
      this._echt = q.lovelace;
      if (neu) { h.lovelace = q.lovelace; return; }
      // Ältere Versionen kennen nur Ansicht/Abschnitt/Karte: kleines Dashboard nur mit diesen Karten vorspiegeln
      const l = q.lovelace;
      h.lovelace = { ...l, editMode: true, config: { views: [{ title: "Pop-up", sections: [{ type: "grid", cards: this._c.cards || [] }] }] },
        saveConfig: async (n) => {
          const karten = n.views[0].sections[0].cards || [], [v, a, k] = q.path, c = q.lovelace.config, ansicht = { ...c.views[v] };
          const setzen = (liste, i) => liste.map((x, m) => (m === i ? { ...x, cards: karten } : x));
          if (k === undefined) ansicht.cards = setzen(ansicht.cards, a);
          else ansicht.sections = ansicht.sections.map((x, m) => (m === a ? { ...x, cards: setzen(x.cards, k) } : x));
          await q.lovelace.saveConfig({ ...c, views: c.views.map((x, m) => (m === v ? ansicht : x)) });
        } };
    }

    /* Ältere Versionen: Ziehen nur innerhalb des Pop-ups, sonst würden Kartenplätze verwechselt */
    async _nurHier(h) {
      for (let n = 0; n < 40; n++) {
        const s = h.querySelector("hui-grid-section")?.shadowRoot?.querySelector("ha-sortable");
        if (s) { s.options = { ...s.options, group: `myhs${this._hash}` }; s.group = `myhs${this._hash}`; return; }
        await new Promise((f) => setTimeout(f, 50));
      }
    }

    /* Home Assistant sperrt den Inhalt einer Karte beim Bearbeiten. Hier bleibt nur das Menü ⋮ oben rechts für das Pop-up selbst */
    async _freigeben(q) {
      await q.updateComplete;
      const s = q.shadowRoot;
      if (!s || !this.isConnected) return;
      s.querySelector(".card-wrapper")?.removeAttribute("inert");
      if (!s.querySelector("style.myhs")) {
        const st = document.createElement("style");
        st.className = "myhs";
st.textContent = ".card-overlay { inset: 0 0 auto auto !important; width: 44px !important; height: 44px !important; opacity: 1 !important; pointer-events: auto !important; } .card-overlay .control { display: none !important; } .card-overlay .more ha-icon-button { top: 6px !important; right: 6px !important; inset-inline-end: 6px !important; background: none !important; }";
        s.append(st);
      }
    }

    _syncPopupReference() {
      if (!this._blatt || !this._flaeche) return;
      const theme = getComputedStyle(this.isConnected ? this : this._flaeche);
      const ref = !!(this._c.reference_style ?? (theme.getPropertyValue("--myhs-loxone-reference").trim() === "1"));
      const light = theme.getPropertyValue("--myhs-loxone-light").trim() === "1";
      const central = ref && (this._c.popup_layout === "central" || (this._c.popup_layout !== "standard" && /zentral$/i.test(String(this._c.hash||""))));
      this._blatt.classList.toggle("myhs-central-popup", central);
      this._flaeche.setAttribute("data-myhs-popup-layout",central ? "central" : "standard");
      this._blatt.classList.toggle("lx-popup-reference", ref);
      this._blatt.classList.toggle("lx-popup-light", ref && light);
      const kind=detailKind(this._c);
      this._blatt.classList.toggle("lx-light-detail",ref && kind.kind==="light");
      this._blatt.classList.toggle("lx-heating-detail",ref && kind.kind==="heating");
      this._blatt.classList.toggle("lx-climate-detail",ref && kind.kind==="climate");
      this._blatt.classList.toggle("lx-temperature-detail",ref && ["heating","climate"].includes(kind.kind));
      this._flaeche.setAttribute("data-myhs-popup-kind",ref?kind.kind:"standard");
      const st=this._hass?.states?.[kind.entity];
      const inactive=st && ["off","standby","unknown","unavailable"].includes(st.state);
      const fan=kind.kind==="climate"&&!inactive&&(st?.state==="fan_only"||!!(kind.native&&customElements.get("myhs-thermal-detail-card")?.isFanMode?.(kind.native,this._hass)));
      const tint=kind.kind==="standard"?"legacy":!st||inactive?"none":kind.kind==="light"?"yellow":kind.kind==="heating"?"orange":fan?"light_green":"blue";
      this._blatt.setAttribute("data-myhs-popup-tint",ref?tint:"legacy");
      this._blatt.setAttribute("data-myhs-popup-device-off",String(!!(ref&&st?.state==="off")));
      this._updateTemperatureHero();
      if (this._blatt.style.getPropertyValue("--myhs-loxone-reference") !== (ref ? "1" : "0")) this._blatt.style.setProperty("--myhs-loxone-reference", ref ? "1" : "0");
      // A guest or view-local theme may not be inherited by the overlay sibling. Transfer the reference flag.
      const wert = ref ? (light ? "1" : "0") : "";
      if (this._blatt.style.getPropertyValue("--myhs-loxone-light") !== wert) {
        if (wert) this._blatt.style.setProperty("--myhs-loxone-light", wert);
        else this._blatt.style.removeProperty("--myhs-loxone-light");
      }
    }

    _aufbauen() {
      const f = this._flaeche = document.createElement("myhs-popup-flaeche"), s = f.attachShadow({ mode: "open" });
      s.innerHTML = `<style>${STIL}</style><div class="hinten"></div><div id="root" class="bubble-pop-up no-header"><div class="bubble-pop-up-background"></div><div class="bubble-pop-up-container"><div class="bubble-cards-container bubble-cards-grid-container"></div></div></div>`;
      if (typeof this._c.styles === "string" && !/\$\{/.test(this._c.styles)) { const st = document.createElement("style"); st.textContent = this._c.styles; s.append(st); }
      s.querySelector(".hinten").addEventListener("click", () => history.back());
      this._blatt = s.querySelector("#root");
      if(this._c.neutral_icons===true){
        for(const key of ["--card-mod-icon-color","--icon-color","--state-icon-color","--tile-color","--bubble-icon-color"])this._blatt.style.setProperty(key,"var(--text-color)","important");
      }
      this._blatt.classList.toggle("lx-audio-screen", (this._c.cards||[]).some(c=>c.type==="custom:myhs-audio-player-card"));
      this._rolle = s.querySelector(".bubble-pop-up-container");
      (this._root || document.body).append(f);
      this._syncPopupReference();
    }

    _updateTemperatureHero() {
      const hero=this._temperatureHero;
      if (!hero) return;
      const detail=detailKind(this._c), entity=detail.entity, st=this._hass?.states?.[entity];
      const temp=st?.attributes?.current_temperature;
      const available=typeof temp==="number" && Number.isFinite(temp) && !["unavailable","unknown"].includes(st?.state);
      const parts=available?temp.toFixed(1).split("."): ["–", ""];
      hero.querySelector(".temp-whole").textContent=parts[0];
      hero.querySelector(".temp-degree").textContent=available?"°":"";
      hero.querySelector(".temp-fraction").textContent=available?"."+parts[1]:"";
      const action=st?.attributes?.hvac_action;
      const name=detail.kind==="climate"?"Klima":"Heizung";
      hero.querySelector(".temp-status").textContent=!st||["unavailable","unknown"].includes(st.state)?"Nicht verfügbar":st.state==="off"?name+" aus":action==="heating"?"Heizung aktiv":action==="cooling"?"Kühlung aktiv":action==="idle"?name+" wartet":name;
      hero.toggleAttribute("data-inactive",!available||st.state==="off");
    }

    _addTemperatureHero(g,c,referenceToolbar) {
      if (!["heating","climate"].includes(detailKind(this._c).kind)) return;
      const hero=this._temperatureHero=document.createElement("div");
      hero.className="myhs-temperature-hero";
      if(referenceToolbar)hero.setAttribute("data-reference-toolbar","");
      hero.innerHTML='<div class="temp-room"></div><div class="temp-reading" aria-label="Aktuelle Temperatur"><span class="temp-whole"></span><span class="temp-degree"></span><span class="temp-fraction"></span></div><div class="temp-status"></div>';
      hero.querySelector(".temp-room").textContent=String(c.title||"").replace(/^(Heizung|Klima)\s*/i,"");
      g.append(hero);this._updateTemperatureHero();
    }

    _fuellen() {
      if (!this._flaeche || this._teile) return;
      const g = this._flaeche.shadowRoot.querySelector(".bubble-cards-container");
      let section="";
      const detail=detailKind(this._c),thermal=["heating","climate"].includes(detail.kind);
      const cards=this._c.cards||[],directThermal=cards.some(c=>c.type==="custom:myhs-thermal-detail-card"),toolbar=thermal&&!directThermal&&cards.find(c=>c.type==="custom:myhs-popup-toolbar-card"&&!c.toolbar_style);
      const slots=toolbar?toolbar.chips.map(c=>(c.type==="conditional"?c.chip:c)?.slot):[];
      const refToolbar=!!(thermal&&slots.length>=5&&["start","decrease","value","increase"].every((slot,i)=>slots[i]===slot)&&slots.slice(4).every(slot=>slot==="end"));
      const modeIndex=cards.findIndex((c,i)=>i>0&&/^custom:myhs-(?:custom|climate)-control-card$/.test(c.type||"")&&/^(modus|mode|modo)$/i.test(String(cards[i-1]?.heading||cards[i-1]?.title||"").trim())&&Array.isArray(c.tiles)&&c.tiles.length>0);
      const modeTiles=refToolbar&&modeIndex>=0?cards[modeIndex].tiles:[];
      const nativeThermal=!!(refToolbar&&modeTiles.length&&customElements.get("myhs-thermal-detail-card")&&customElements.get("myhs-thermal-log-link-card")&&this._blatt?.classList.contains("lx-temperature-detail"));
      const headerCard=cards.find(c=>/header-card|topbar/.test(c.type||""));
      const nativeRoom=String(headerCard?.title||"").replace(/^(Heizung|Klima)\s*/i,"");
      const logPath=refToolbar&&cards.find(c=>/header-card|topbar/.test(c.type||""))?.items?.find(i=>i.tap_action?.action==="navigate"&&/^#[\w-]+log$/i.test(i.tap_action.navigation_path||""))?.tap_action?.navigation_path;
      let displayCards=cards.filter((c,i)=>!istPopup(c)&&(!nativeThermal||(i!==modeIndex&&i!==modeIndex-1)));
      if(nativeThermal){
        displayCards=displayCards.map(c=>c===toolbar?{type:"custom:myhs-thermal-detail-card",entity:detail.entity,kind:detail.kind,room:nativeRoom,modes:modeTiles,grid_options:{columns:12,rows:"auto"}}:c);
        if(logPath)displayCards.push({type:"custom:myhs-thermal-log-link-card",navigation_path:logPath,grid_options:{columns:12,rows:"auto"}});
      }
      this._teile = displayCards.map((c) => {
        const w = document.createElement("div"), k = document.createElement("hui-card");
        w.className = "card";
        const heading=c.type==="heading"||c.type==="custom:myhs-heading-card";
        const header=/header-card|topbar/.test(c.type||"");
        if(heading)section=String(c.heading||c.title||"").trim().toLowerCase();
        const controls=/^custom:myhs-(?:custom|light|climate)-control-card$/.test(c.type||"");
        w.classList.toggle("lx-mode-controls",controls&&/^(modus|mode|modo)$/.test(section));
        w.classList.toggle("lx-light-scenes",controls&&/^(stimmungen|atmosfere|szenen|scenes)$/.test(section));
        w.classList.toggle("lx-heading", heading);
        w.classList.toggle("lx-custom-heading",c.type==="custom:myhs-heading-card");
        w.classList.toggle("lx-header",header);
        w.classList.toggle("lx-row",!header&&!heading&&["horizontal","wide"].includes(c.layout||c.size));
        w.classList.toggle("lx-audio-body", c.type === "custom:myhs-audio-player-card");
        const masse = () => {
          let o = {};
          try { o = k.getGridOptions?.() || {}; } catch (e) { /* Karte noch nicht geladen */ }
          o = { ...o, ...c.grid_options };
          const n = c.type === "custom:myhs-header-card" || o.columns === "full" ? 12 : Math.min(12, Math.max(1, Number(o.columns) || 12)), z = Number(o.rows);
          w.style.setProperty("--spalten", n);
          w.classList.toggle("hoehe", z > 0);
          w.style.height = z > 0 ? `${z * 64 - 8}px` : "";
        };
        k.hass = this._hass;
        k.layout = "grid";
        k.preview = false;
        k.config = refToolbar&&c===toolbar?{...c,thermal_detail:{kind:detail.kind,modes:modeTiles.map(t=>({name:t.name,entity:t.entity,active_when:t.active_when}))}}:c;
        k.addEventListener("card-updated", masse);
        k.load?.();
        masse();
        w.append(k);
        g.append(w);
        if(header&&!nativeThermal&&!directThermal)this._addTemperatureHero(g,c,refToolbar);
        if(!nativeThermal&&refToolbar&&c===toolbar&&logPath){
        const row=document.createElement("div"),label=document.createElement("div"),button=document.createElement("button"),arrow=document.createElement("ha-icon");
        row.className="myhs-thermal-log";label.className="myhs-thermal-log-label";label.textContent="Raumverlauf";
        button.type="button";button.textContent="Aktivitätsprotokoll";arrow.setAttribute("icon","mdi:chevron-right");button.append(arrow);
        button.addEventListener("click",()=>{window.location.hash=logPath;});row.append(label,button);g.append(row);
      }
        requestAnimationFrame(masse);
        return k;
      });
      if(refToolbar&&!nativeThermal)this._watchThermalFit(g);
    }

    _watchThermalFit(grid){
      this._thermalResize?.disconnect();
      const container=this._flaeche.shadowRoot.querySelector(".bubble-pop-up-container"),blatt=this._blatt;
      if(!container||!blatt)return;
      let height=0,width=0,level=0,scheduled=false;
      const fit=()=>{
        scheduled=false;
        if(!this._flaeche||this._flaeche.hidden||!container.clientHeight||!blatt.classList.contains("lx-temperature-detail"))return;
        if(container.clientHeight!==height||container.clientWidth!==width){
          height=container.clientHeight;width=container.clientWidth;level=0;blatt.removeAttribute("data-thermal-fit");
        }
        // Padding is part of scrollHeight. Do not mask overflow or make content inaccessible.
        while(container.scrollHeight>height+1&&level<3){blatt.setAttribute("data-thermal-fit",String(++level));}
      };
      const schedule=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(fit);}};
      this._thermalResize=typeof ResizeObserver==="function"?new ResizeObserver(schedule):null;
      this._thermalResize?.observe(container);this._thermalResize?.observe(grid);
      schedule();
    }

    _abbauen() {
      this._thermalResize?.disconnect();this._thermalResize=null;
      this._nr = (this._nr || 0) + 1;
      this._laeufe?.forEach((l) => l.cancel());
      this._flaeche?.remove();
      this._flaeche = this._teile = this._temperatureHero = null;
    }

    _zeigen(nurHuelle) {
      clearTimeout(this._muell);
      if (!this._flaeche) this._aufbauen();
      else {
        this._syncPopupReference();
        this._nr = (this._nr || 0) + 1;
        this._laeufe?.forEach((l) => l.cancel());
        this._laeufe = [];
        this._blatt.style.opacity = this._flaeche.shadowRoot.querySelector(".hinten").style.opacity = nurHuelle ? "0.001" : "";
        this._flaeche.style.pointerEvents = "";
        this._flaeche.hidden = false;
        this._teile?.forEach((t) => { t.hass = this._hass; });
      }
      if (!nurHuelle) this._fuellen();
    }

    _weg() {
      if (!this._flaeche) return;
      this._flaeche.hidden = true;                             // erst verstecken, dann zurücksetzen
      this._laeufe?.forEach((l) => l.cancel());
      this._laeufe = [];
      clearTimeout(this._muell);
      this._muell = setTimeout(() => this._abbauen(), 120000);   // zwei Minuten bereithalten, danach Speicher freigeben
    }

    /* Alle Bewegungen laufen auf dem Grafikprozessor (nur Deckkraft und Verschiebung) */
    _lauf(el, bilder, dauer, kurve) {
      const l = el.animate(bilder, { duration: dauer, easing: kurve, fill: "both" });
      this._laeufe.push(l);
      return new Promise((fertig) => { l.onfinish = fertig; });
    }

    async _oeffnen(sofort, davor) {
      const art = this._c.effect || "fade", ohne = sofort || art === "none" || !this.animate;
      this._zeigen(!ohne);
      const nr = this._nr = (this._nr || 0) + 1, gilt = () => nr === this._nr && !!this._flaeche;
      this._laeufe?.forEach((l) => l.cancel());
      this._laeufe = [];
      this._flaeche.parentNode.append(this._flaeche);     // zuletzt geöffnet = oben
      this._rolle.scrollTop = 0;
      // Aus einem anderen Pop-up geöffnet: Der Knopf oben links führt dorthin zurück und zeigt deshalb einen Pfeil
      this._blatt.style.setProperty("--myhs-popup-zu", davor ? "none" : "block");
      this._blatt.style.setProperty("--myhs-popup-zurueck", davor ? "block" : "none");
      const fertig = () => { if (davor && stapel[stapel.length - 1] !== davor) davor._weg(); };
      if (ohne) { fertig(); return; }
      // Erst unsichtbar fertig bauen, dann das ganze Pop-up in einem Zug über die Seite blenden. Nichts bewegt oder verschiebt sich dabei
      const hinten = this._flaeche.shadowRoot.querySelector(".hinten"), breit = innerWidth >= 768;
      this._blatt.style.opacity = hinten.style.opacity = "0.001";
      this._fuellen();
      await this._bereit();
      if (!gilt()) return;
      const weg = art === "page" && !ruhig.matches ? "translateX(56px)" : null, kurve = "cubic-bezier(.4,0,.2,1)";
      const alle = weg ? [this._lauf(this._blatt, [{ opacity: 0, transform: weg }, { opacity: 1, transform: "translate(0)" }], 340, kurve)]
        // Der Grund deckt die Seite zügig ab, der Inhalt kommt langsamer und weicher nach
        : [this._lauf(this._blatt.querySelector(".bubble-pop-up-background"), [{ opacity: 0 }, { opacity: 1 }], 280, "cubic-bezier(.3,0,.3,1)"),
          this._lauf(this._rolle, [{ opacity: 0 }, { opacity: 1 }], 520, kurve)];
      if (breit) this._lauf(hinten, [{ opacity: 0 }, { opacity: 1 }], 340, kurve);
      this._blatt.style.opacity = hinten.style.opacity = "";
      await Promise.all(alle);
      if (gilt()) { this._laeufe.forEach((l) => l.cancel()); this._laeufe = []; fertig(); }
    }

    /* Warten, bis die Karten gezeichnet sind und ihre Höhe steht, höchstens 200 ms */
    async _bereit() {
      const g = this._flaeche.shadowRoot.querySelector(".bubble-cards-container"), ende = performance.now() + 200;
      const lage = () => [...g.children].map((k) => Math.round(k.offsetTop)).join();
      await gezeichnet();
      let vor = "";
      while (this._flaeche && performance.now() < ende) {
        const jetzt = lage();
        if (jetzt === vor) return;
        vor = jetzt;
        await new Promise((f) => { requestAnimationFrame(f); setTimeout(f, 60); });
      }
    }

    async _schliessen(sofort) {
      if (!this._flaeche) return;
      const art = this._c.effect || "fade", nr = this._nr = (this._nr || 0) + 1, gilt = () => nr === this._nr && !!this._flaeche;
      const hinten = this._flaeche.shadowRoot.querySelector(".hinten");
      this._flaeche.style.pointerEvents = "none";              // die Seite darunter ist sofort wieder bedienbar
      if (sofort || art === "none" || !this.animate) { this._weg(); return; }
      this._laeufe = this._laeufe || [];
      const weg = art === "page" && !ruhig.matches ? "translateX(56px)" : null, kurve = "cubic-bezier(.45,.05,.35,1)", dauer = 380;
      // Von der gerade sichtbaren Deckkraft aus, falls das Einblenden noch läuft
      const da = Number(getComputedStyle(this._blatt).opacity);
      if (innerWidth >= 768) this._lauf(hinten, [{ opacity: 1 }, { opacity: 0 }], dauer, kurve);
      const lauf = this._lauf(this._blatt, weg ? [{ opacity: da, transform: "translate(0)" }, { opacity: 0, transform: weg }] : [{ opacity: da }, { opacity: 0 }], dauer, kurve);
      // Der Endzustand steht schon jetzt fest: auch wenn die Bewegung endet, kann nichts mehr aufblitzen
      this._blatt.style.opacity = hinten.style.opacity = "0";
      await lauf;
      await gezeichnet();
      if (gilt() && stapel[stapel.length - 1] !== this) this._weg();
    }

    getCardSize() { return 0; }
    getGridOptions() { return { columns: 12, rows: "auto" }; }
    static getStubConfig() { return { hash: "#neu", cards: [{ type: "custom:myhs-header-card", title: "Neu", button: "close" }] }; }
    static getConfigElement() { return document.createElement("myhs-popup-editor"); }
  }

  /* Visual editor: load HA forms on demand; never replace the nested card list. */
  let popupFormReady;
  const loadPopupForm=()=>popupFormReady??=(async()=>{
    if(customElements.get("ha-form"))return;
    const helper=await window.loadCardHelpers();
    const card=await helper.createCardElement({type:"button",entity:"sun.sun"});
    await card.constructor.getConfigElement?.();
    await customElements.whenDefined("ha-form");
  })().catch(e=>{popupFormReady=undefined;throw e;});
  class MyhsPopupEditor extends HTMLElement {
    setConfig(c){this._c=c;this._bauen();}
    set hass(h){this._hass=h;this._bauen();}
    connectedCallback(){this._bauen();}
    _melden(c){this._c=c;this.dispatchEvent(new CustomEvent("config-changed",{bubbles:true,composed:true,detail:{config:c}}));}
    _schema(){
      const group=(title,icon,schema)=>({type:"expandable",name:"",flatten:true,title,icon,schema});
      return [{name:"hash",required:true,selector:{text:{}}},
        group("Layout & Animation","mdi:view-dashboard-outline",[
          {name:"neutral_icons",selector:{boolean:{}}},
          {name:"popup_layout",selector:{select:{mode:"dropdown",options:[{value:"auto",label:"Automatisch"},{value:"standard",label:"Standard"},{value:"central",label:"Zentral-Liste"}]}}},
          {name:"effect",selector:{select:{mode:"dropdown",options:[{value:"fade",label:"Einblenden"},{value:"page",label:"Wie eine Unterseite"},{value:"none",label:"Ohne"}]}}}
        ])
      ];
    }
    _data(){return {hash:this._c.hash,effect:this._c.effect||"fade",popup_layout:this._c.popup_layout||"auto",neutral_icons:this._c.neutral_icons===true};}
    _changed(input){
      const v={...this._c},shown=this._data();
      for(const k of Object.keys(shown)){
        if(JSON.stringify(input[k])===JSON.stringify(shown[k]))continue;
        if(input[k]===undefined||input[k]===""||input[k]===null)delete v[k];else v[k]=input[k];
      }
      if(v.effect==="fade")delete v.effect;if(v.popup_layout==="auto")delete v.popup_layout;if(v.neutral_icons===false)delete v.neutral_icons;
      if(JSON.stringify(v)!==JSON.stringify(this._c)){this._melden(v);this._bauen();}
    }
    async _bauen(){
      if(!this._c||!this._hass||!this.isConnected)return;
      if(!this._form){
        try{await loadPopupForm();}catch(e){if(!this._notice){this._notice=document.createElement("p");this._notice.textContent="Der Home-Assistant-Editor konnte nicht geladen werden. Bitte erneut öffnen.";this.append(this._notice);}return;}
        if(!this.isConnected)return;
        this._notice?.remove();this._notice=undefined;
        if(!this._form){
          this._form=document.createElement("ha-form");
          this._form.computeLabel=s=>({hash:"Popup-Adresse (#name)",effect:"Öffnungsanimation",popup_layout:"Layout",neutral_icons:"Symbole in Textfarbe"})[s.name]||s.title||s.name;
          this._form.addEventListener("value-changed",e=>{e.stopPropagation();this._changed(e.detail.value);});
          this.append(this._form);
          this._note=document.createElement("p");
          this._note.style.cssText="margin:16px 0 0;font-size:14px;color:var(--secondary-text-color)";
          this.append(this._note);
        }
      }
      const schema=this._schema(),sig=JSON.stringify(schema);
      if(sig!==this._sig){this._sig=sig;this._form.schema=schema;}
      this._form.hass=this._hass;this._form.data=this._data();
      this._note.textContent=(this._c.cards?.length||0)+" Karten. Zum visuellen Bearbeiten des Inhalts das Pop-up im Dashboard-Bearbeitungsmodus öffnen.";
    }
  }

  customElements.define("myhs-popup-editor", MyhsPopupEditor);
  customElements.define("myhs-popup-card", MyhsPopup);
  abgleich(true);      // auch in Ansichten ohne eigenes Pop-up, z. B. nach dem Start mit #name in der Adresse
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "myhs-popup-card", name: "MYHS Pop-up", description: "Pop-up über die Adresse (#name), öffnet sich wie eine Unterseite" });
})();
