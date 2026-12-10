/**
 * The scene markup for PrintStoryVisual: a simplified Fusion window, a simplified
 * Bambu Studio window, the sketch paper, the WebGL canvas and its SVG overlay.
 * Static and trusted, so it is set as HTML; the timeline drives it by class and id.
 */
export const PRINT_SCENE_HTML = `
<svg width="0" height="0" style="position:absolute"><defs>
<symbol id="i-sk" viewBox="0 0 28 28"><rect x="4" y="9" width="13" height="13" fill="none" stroke="#b8c2d6" stroke-width="1.6" stroke-dasharray="2.6 2"/><path d="M15 19 L23 5 L26 7 L18 21Z" fill="#4f9dff"/><path d="M15 19 L18 21 L14 23Z" fill="#dbe7ff"/></symbol>
<symbol id="i-ex" viewBox="0 0 28 28"><path d="M14 3 L24 8.5 L14 14 L4 8.5Z" fill="#a9cfff"/><path d="M4 8.5 L14 14 V25 L4 19.5Z" fill="#3b82f6"/><path d="M24 8.5 L14 14 V25 L24 19.5Z" fill="#2563c9"/></symbol>
<symbol id="i-rv" viewBox="0 0 28 28"><path d="M9 24 V4 A10 10 0 0 1 9 24Z" fill="#4f9dff"/><path d="M6 3 V25" stroke="#dbe7ff" stroke-width="1.6" stroke-dasharray="2.5 2"/></symbol>
<symbol id="i-sw" viewBox="0 0 28 28"><path d="M4 23 C8 9 16 9 24 5" stroke="#b8c2d6" fill="none" stroke-width="2"/><rect x="3" y="17" width="9" height="9" fill="#4f9dff" transform="rotate(-18 7 21)"/></symbol>
<symbol id="i-lo" viewBox="0 0 28 28"><rect x="3" y="17" width="12" height="7" fill="#4f9dff"/><rect x="13" y="4" width="12" height="7" fill="#2563c9"/><path d="M3 17 L13 4 M15 24 L25 11" stroke="#dbe7ff" stroke-width="1.4"/></symbol>
<symbol id="i-pp" viewBox="0 0 28 28"><path d="M4 13 H20 V25 H4Z" fill="#4f9dff"/><path d="M12 11 V3 M8.5 6.5 L12 3 L15.5 6.5" stroke="#fff" stroke-width="2" fill="none"/></symbol>
<symbol id="i-fi" viewBox="0 0 28 28"><path d="M4 25 V12 A9 9 0 0 1 13 3 H25 V25Z" fill="#4f9dff"/></symbol>
<symbol id="i-ch" viewBox="0 0 28 28"><path d="M4 25 V12 L13 3 H25 V25Z" fill="#4f9dff"/><path d="M4 12 L13 3" stroke="#fff" stroke-width="2"/></symbol>
<symbol id="i-sh" viewBox="0 0 28 28"><rect x="4" y="5" width="20" height="19" fill="#4f9dff"/><rect x="8.5" y="9.5" width="11" height="10" fill="#333844"/></symbol>
<symbol id="i-mv" viewBox="0 0 28 28"><path d="M14 3 V25 M3 14 H25" stroke="#e5ecff" stroke-width="2"/><path d="M14 2 l-3.5 4.5 h7z M14 26 l-3.5-4.5 h7z M2 14 l4.5-3.5 v7z M26 14 l-4.5-3.5 v7z" fill="#e5ecff"/></symbol>
<symbol id="i-pl" viewBox="0 0 28 28"><path d="M3 21 L11 7 H25 L17 21Z" fill="#4f9dff" fill-opacity=".55" stroke="#cfe0ff" stroke-width="1.4"/><path d="M14 3 V12" stroke="#fff" stroke-width="1.6"/></symbol>
<symbol id="i-ms" viewBox="0 0 28 28"><rect x="3" y="10" width="22" height="8" fill="#e9b13c" transform="rotate(-28 14 14)"/><path d="M8 17 l1.5 -3 M12 15 l1.5 -3 M16 13 l1.5 -3 M20 11 l1.5 -3" stroke="#6a4a0e" stroke-width="1.4"/></symbol>
<symbol id="i-cv" viewBox="0 0 28 28"><rect x="3" y="5" width="22" height="18" fill="#2563c9"/><path d="M3 20 L10 12 L15 17 L19 13 L25 20 V23 H3Z" fill="#a9cfff"/><circle cx="19" cy="10" r="2.2" fill="#fff"/></symbol>
<symbol id="i-se" viewBox="0 0 28 28"><rect x="4" y="5" width="18" height="16" fill="none" stroke="#a9cfff" stroke-width="1.6" stroke-dasharray="3 2"/><path d="M14 13 L25 17 L20 19 L18 24Z" fill="#fff" stroke="#222" stroke-width=".8"/></symbol>
<symbol id="i-ln" viewBox="0 0 28 28"><path d="M5 23 L23 5" stroke="#dbe7ff" stroke-width="2"/><circle cx="5" cy="23" r="2.6" fill="#4f9dff"/><circle cx="23" cy="5" r="2.6" fill="#4f9dff"/></symbol>
<symbol id="i-rc" viewBox="0 0 28 28"><rect x="4" y="7" width="20" height="14" fill="none" stroke="#dbe7ff" stroke-width="2"/><circle cx="4" cy="7" r="2.2" fill="#4f9dff"/><circle cx="24" cy="21" r="2.2" fill="#4f9dff"/></symbol>
<symbol id="i-ci" viewBox="0 0 28 28"><circle cx="14" cy="14" r="9" fill="none" stroke="#dbe7ff" stroke-width="2"/><circle cx="14" cy="14" r="2.2" fill="#4f9dff"/></symbol>
<symbol id="i-ar" viewBox="0 0 28 28"><path d="M5 22 A12 12 0 0 1 23 8" fill="none" stroke="#dbe7ff" stroke-width="2"/><circle cx="5" cy="22" r="2.4" fill="#4f9dff"/><circle cx="23" cy="8" r="2.4" fill="#4f9dff"/></symbol>
<symbol id="i-sp" viewBox="0 0 28 28"><path d="M4 21 C9 6 13 24 18 12 S22 8 25 7" fill="none" stroke="#dbe7ff" stroke-width="2"/></symbol>
<symbol id="i-tr" viewBox="0 0 28 28"><path d="M5 5 L23 23 M23 5 L5 23" stroke="#dbe7ff" stroke-width="2"/><circle cx="14" cy="14" r="3" fill="#4f9dff"/></symbol>
<symbol id="i-of" viewBox="0 0 28 28"><rect x="3" y="5" width="22" height="18" fill="none" stroke="#dbe7ff" stroke-width="1.8"/><rect x="8" y="10" width="12" height="8" fill="none" stroke="#4f9dff" stroke-width="1.8"/></symbol>
<symbol id="i-co" viewBox="0 0 28 28"><path d="M9 4 L5 24 M21 4 L17 24" stroke="#dbe7ff" stroke-width="2"/><circle cx="14" cy="14" r="3" fill="#4f9dff"/></symbol>
<symbol id="i-di" viewBox="0 0 28 28"><path d="M4 8 V20 M24 8 V20 M4 14 H24" stroke="#dbe7ff" stroke-width="1.8"/><path d="M4 14 l4 -3 v6z M24 14 l-4 -3 v6z" fill="#4f9dff"/></symbol>
<symbol id="i-fn" viewBox="0 0 28 28"><rect x="3" y="3" width="22" height="22" rx="3" fill="#1f6f43"/><path d="M7 14.5 L12 19.5 L21 8.5" stroke="#6bf0a4" stroke-width="3.2" fill="none"/></symbol>
</defs></svg>

<div class="app fu" id="fu">
  <div class="ttl">Fusion · Menu stand v1</div>
  <div class="tabs"><b class="tab sk">Sketch</b><b class="tab on">Solid</b><b class="tab">Surface</b><b class="tab">Mesh</b><b class="tab">Sheet metal</b><b class="tab">Plastic</b><b class="tab">Utilities</b></div>
  <div class="ribbon">
    <div class="bar solid on">
      <div class="ws">DESIGN ▾</div>
      <div class="grp"><div class="icos"><div class="ic" id="tSketch"><svg><use href="#i-sk"/></svg></div><div class="ic" id="tExtrude"><svg><use href="#i-ex"/></svg></div><div class="ic"><svg><use href="#i-rv"/></svg></div><div class="ic"><svg><use href="#i-sw"/></svg></div><div class="ic"><svg><use href="#i-lo"/></svg></div></div><div class="gn">CREATE ▾</div></div>
      <div class="grp"><div class="icos"><div class="ic"><svg><use href="#i-pp"/></svg></div><div class="ic"><svg><use href="#i-fi"/></svg></div><div class="ic" id="tChamfer"><svg><use href="#i-ch"/></svg></div><div class="ic"><svg><use href="#i-sh"/></svg></div><div class="ic"><svg><use href="#i-mv"/></svg></div></div><div class="gn">MODIFY ▾</div></div>
      <div class="grp"><div class="icos"><div class="ic"><svg><use href="#i-pl"/></svg></div></div><div class="gn">CONSTRUCT ▾</div></div>
      <div class="grp"><div class="icos"><div class="ic"><svg><use href="#i-ms"/></svg></div></div><div class="gn">INSPECT ▾</div></div>
      <div class="grp"><div class="icos"><div class="ic" id="tCanvas"><svg><use href="#i-cv"/></svg></div></div><div class="gn">INSERT ▾</div></div>
      <div class="grp"><div class="icos"><div class="ic"><svg><use href="#i-se"/></svg></div></div><div class="gn">SELECT ▾</div></div>
    </div>
    <div class="bar sketch">
      <div class="ws">DESIGN ▾</div>
      <div class="grp"><div class="icos"><div class="ic" id="tLine"><svg><use href="#i-ln"/></svg></div><div class="ic"><svg><use href="#i-rc"/></svg></div><div class="ic"><svg><use href="#i-ci"/></svg></div><div class="ic"><svg><use href="#i-ar"/></svg></div><div class="ic"><svg><use href="#i-sp"/></svg></div><div class="ic" id="tDim"><svg><use href="#i-di"/></svg></div></div><div class="gn">CREATE ▾</div></div>
      <div class="grp"><div class="icos"><div class="ic"><svg><use href="#i-tr"/></svg></div><div class="ic"><svg><use href="#i-of"/></svg></div></div><div class="gn">MODIFY ▾</div></div>
      <div class="grp"><div class="icos"><div class="ic"><svg><use href="#i-co"/></svg></div></div><div class="gn">CONSTRAINTS ▾</div></div>
      <div class="grp"><div class="icos"><div class="ic"><svg><use href="#i-ms"/></svg></div></div><div class="gn">INSPECT ▾</div></div>
      <div class="grp"><div class="icos"><div class="ic"><svg><use href="#i-se"/></svg></div></div><div class="gn">SELECT ▾</div></div>
      <div class="grp fin"><div class="icos"><div class="ic" id="tFinish"><svg><use href="#i-fn"/></svg></div></div><div class="gn">FINISH SKETCH</div></div>
    </div>
  </div>
  <div class="brw">
    <div class="bh">BROWSER<span>–</span></div>
    <ul class="tree">
      <li class="row" style="--d:0"><i class="eye"></i>Menu stand v1</li>
      <li class="row" style="--d:1"><i class="car">›</i>Document Settings</li>
      <li class="row" style="--d:1"><i class="car">›</i>Named Views</li>
      <li class="row" style="--d:1"><i class="car">›</i>Origin</li>
      <li class="row h" id="rCv" style="--d:1"><i class="car">⌄</i>Canvases</li>
      <li class="row h" id="rCv1" style="--d:2"><i class="eye"></i>Canvas1</li>
      <li class="row" id="rBd" style="--d:1"><i class="car">›</i>Bodies</li>
      <li class="row h" id="rBd1" style="--d:2"><i class="eye"></i>Body1</li>
      <li class="row" id="rSk" style="--d:1"><i class="car">›</i>Sketches</li>
      <li class="row h" id="rSk1" style="--d:2"><i class="eye"></i>Sketch1</li>
    </ul>
  </div>
  <div class="vp">
    <div class="vc"><div class="cube"><b class="f ft">FRONT</b><b class="f bk"></b><b class="f rt">RIGHT</b><b class="f lf">LEFT</b><b class="f tp">TOP</b><b class="f bt"></b></div></div>
    <div class="dlg" id="dEx"><div class="dh">EXTRUDE</div>
      <div class="dr"><span>Profile</span><b>1 selected</b></div>
      <div class="dr"><span>Direction</span><b>One side</b></div>
      <div class="dr"><span>Distance</span><b class="val" id="exD">0 mm</b></div>
      <div class="dr"><span>Operation</span><b>New body</b></div>
      <div class="db"><i class="ok" id="exOk">OK</i><i>Cancel</i></div></div>
    <div class="dlg" id="dCh"><div class="dh">CHAMFER</div>
      <div class="dr"><span>Edges</span><b id="chN">0 selected</b></div>
      <div class="dr"><span>Type</span><b>Equal distance</b></div>
      <div class="dr"><span>Distance</span><b class="val" id="chD">1 mm</b></div>
      <div class="db"><i class="ok" id="chOk">OK</i><i>Cancel</i></div></div>
    <div class="nav"><i></i><i></i><i></i><i></i><i class="w"></i><i></i><i></i></div>
  </div>
  <div class="tl">
    <svg class="tr" width="100" height="14" viewBox="0 0 100 14" fill="#9aa2b4"><path d="M3 2v10M12 2 5 7l7 5zM30 2 23 7l7 5zM50 2l7 5-7 5zM68 2l7 5-7 5zM86 2l7 5-7 5zM94 2v10"/></svg>
    <div class="chips"><i class="chip" id="c1"><svg><use href="#i-cv"/></svg></i><i class="chip" id="c2"><svg><use href="#i-sk"/></svg></i><i class="chip" id="c3"><svg><use href="#i-ex"/></svg></i><i class="chip" id="c4"><svg><use href="#i-ch"/></svg></i><i class="mk"></i></div>
  </div>
</div>

<div class="app bm" id="bm">
  <div class="bt-ttl"><span>☰ File</span><em>menu_stand</em></div>
  <div class="bt-tabs">
    <b class="home"></b><b class="btab on" id="bPrep">Prepare</b><b class="btab" id="bPrev">Preview</b><b class="btab">Device</b><b class="btab">Project</b><b class="btab">Calibration</b>
    <i class="bbtn go" id="bSlice">Slice plate</i><i class="bbtn dis" id="bPrint">Print plate</i>
  </div>
  <div class="bt-left">
    <div class="sec">Printer</div>
    <div class="card"><div class="pr">Bambu Lab A1 mini</div><div class="pf"><s></s>PLA Basic</div></div>
    <div class="kv"><span>Nozzle diameter</span><b>0.4 mm</b></div>
    <div class="sec">Process <u>0.20mm Standard</u></div>
    <div class="subt"><b class="on">Quality</b><b>Strength</b><b>Speed</b><b>Support</b></div>
    <div class="kv"><span>Layer height</span><b>0.2 mm</b></div>
    <div class="kv"><span>Initial layer height</span><b>0.2 mm</b></div>
    <div class="kv"><span>Wall loops</span><b>2</b></div>
    <div class="kv"><span>Top shell layers</span><b>5</b></div>
    <div class="kv"><span>Sparse infill</span><b>15 %</b></div>
    <div class="kv"><span>Infill pattern</span><b>Gyroid</b></div>
    <div class="kv"><span>Supports</span><b>Off</b></div>
  </div>
  <div class="bt-view">
    <div class="bcube"><div class="cube"><b class="f ft">FRONT</b><b class="f bk"></b><b class="f rt">RIGHT</b><b class="f lf">LEFT</b><b class="f tp">TOP</b><b class="f bt"></b></div></div>
    <div class="bres" id="bRes">
      <div class="rh">Slicing result</div>
      <div class="rc">Color scheme <u>Line type</u></div>
      <div class="rr hd"><span>Line type</span><span>Time</span><span>Filament</span></div>
      <div class="rr"><span><s style="background:#ff8c1f"></s>Outer wall</span><span>14m 06s</span><span>7.9 g</span></div>
      <div class="rr"><span><s style="background:#ffdb33"></s>Inner wall</span><span>12m 38s</span><span>7.4 g</span></div>
      <div class="rr"><span><s style="background:#db3830"></s>Sparse infill</span><span>22m 12s</span><span>12.3 g</span></div>
      <div class="rr"><span><s style="background:#a357db"></s>Solid infill</span><span>9m 40s</span><span>8.9 g</span></div>
      <div class="rr"><span><s style="background:#ed4538"></s>Top surface</span><span>4m 20s</span><span>3.6 g</span></div>
      <div class="rr"><span><s style="background:#4a54c9"></s>Travel</span><span>9m 04s</span><span>2.0 g</span></div>
      <div class="rt2"><span>Total</span><b id="bTot">0 m · 0 g</b></div>
    </div>
    <div class="bsl" id="bSl"><i class="tr"></i><i class="hd" id="bHd"></i><div class="lb" id="bLb"><b>590</b><span>118.00</span></div><div class="lb lo"><b>1</b><span>0.20</span></div></div>
    <div class="btoast" id="bToast"><svg width="18" height="18" viewBox="0 0 18 18"><circle cx="9" cy="9" r="8" fill="none" stroke="#00ae42" stroke-width="1.5"/><path d="M5 9.5 8 12.5 13 6" fill="none" stroke="#00ae42" stroke-width="1.7"/></svg>Slice ok.</div>
  </div>
</div>
<div class="glow"></div>

<div class="pwrap"><img class="paper" src="/images/services/print/sketch-paper.webp" alt="" width="720" height="978"></div>
<canvas class="gl"></canvas>
<svg class="ov" viewBox="0 0 1000 688"><defs><clipPath id="psvp"><rect x="196" y="102" width="804" height="546"/></clipPath></defs></svg>
<div class="tip"></div>
<div class="top"></div>
`;
