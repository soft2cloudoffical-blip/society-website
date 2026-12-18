/* PrimeSociety interactive globe → Lahore map (MapLibre GL + OpenFreeMap tiles, free, no API key) */
const LAHORE = [74.3, 31.45];
function socFeatures() {
  return {type: "FeatureCollection", features: SOCIETIES.filter(s => s.g).map(s => {
    const rg = typeof rateGroup === "function" ? rateGroup(s) : null;
    return {type: "Feature", geometry: {type: "Point", coordinates: [s.g[1], s.g[0]]},
      properties: {id: s.id, n: s.n, a: s.a, s: s.s, prec: s.g[2], rate: rg ? 1 : 0, blocks: (typeof BLOCK_RATES !== "undefined" && BLOCK_RATES[s.id]) ? 1 : 0,
        fin: /Finally/.test(s.s) ? 1 : /Technically/.test(s.s) ? 2 : 0}};
  })};
}
function socPopup(s) {
  const rg = rateGroup(s), br = typeof BLOCK_RATES !== "undefined" ? BLOCK_RATES[s.id] : null;
  return `<div class="mp-pop"><b>${esc(s.n)}</b><div class="mp-sub">${statusTag(s.s)} <span>${esc(s.a)}</span></div>
    ${rg ? `<div class="rate-line">💰 ${esc(rateSummary(rg))}</div>` : ""}${br ? `<div class="mp-sub">🧱 ${br.blocks.length} block rates available</div>` : ""}
    ${s.g[2] > 1 ? `<div class="mp-note">${s.g[2] === 2 ? "📍 Approximate (mouza / area) location" : "📍 Approximate — exact location not on the free map yet"}</div>` : ""}
    <div class="mp-btns"><a class="btn btn-primary btn-sm" href="society.html?id=${s.id}">Details</a><button class="btn btn-outline btn-sm" onclick="window.primeMapOpen && primeMapOpen(${s.id})">Rates & blocks</button>
    <a class="btn btn-outline btn-sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${s.g[0]},${s.g[1]}">Directions</a></div></div>`;
}
function primeMap(el, {intro = true, onExpand, start = null, padLeft = 0, night = false, world = false} = {}) {
  const map = new maplibregl.Map({container: el, style: "https://tiles.openfreemap.org/styles/" + (night ? "fiord" : "liberty"), center: start ? LAHORE : [40, 22], zoom: start ? 10 : 1.4, attributionControl: {compact: true}});
  map.addControl(new maplibregl.NavigationControl({visualizePitch: true}), "top-right");
  map.addControl(new maplibregl.GeolocateControl({positionOptions: {enableHighAccuracy: true}}), "top-right");
  let spinning = intro && !start, shown = false;
  map.on("style.load", () => {
    try { map.setProjection({type: "globe"}); } catch (e) {}
    try { map.setSky({"sky-color": "#0b2a3f", "horizon-color": "#2f5ea8", "fog-color": "#0b2a3f", "sky-horizon-blend": 0.6, "horizon-fog-blend": 0.6, "fog-ground-blend": 0.4, "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 1, 5, 1, 7, 0]}); } catch (e) {}
  });
  if (padLeft && !start && innerWidth > 900) map.setPadding({left: padLeft, top: 0, right: 0, bottom: 0});
  if (!start) map.jumpTo({center: [60, 26], zoom: innerWidth > 900 ? 1.75 : 1.2});
  const pulse = document.createElement("div"); pulse.className = "lhr-pulse"; pulse.innerHTML = "<i></i><span>Lahore</span>";
  new maplibregl.Marker({element: pulse, anchor: "center"}).setLngLat(LAHORE).addTo(map);
  map.on("load", () => {
    map.addSource("sat", {type: "raster", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"], tileSize: 256, attribution: "Imagery © Esri"});
    map.addLayer({id: "sat", type: "raster", source: "sat", layout: {visibility: "none"}}, map.getStyle().layers.find(l => l.type === "symbol")?.id);
    map.addSource("socs", {type: "geojson", data: socFeatures(), cluster: true, clusterRadius: 42, clusterMaxZoom: 12});
    map.addLayer({id: "clusters", type: "circle", source: "socs", filter: ["has", "point_count"], layout: {visibility: "none"},
      paint: {"circle-color": ["step", ["get", "point_count"], "#16407a", 15, "#d4a537", 40, "#0b2447"], "circle-radius": ["step", ["get", "point_count"], 16, 15, 22, 40, 28], "circle-stroke-width": 3, "circle-stroke-color": "#fff"}});
    map.addLayer({id: "cluster-n", type: "symbol", source: "socs", filter: ["has", "point_count"], layout: {visibility: "none", "text-field": ["get", "point_count_abbreviated"], "text-size": 13, "text-font": ["Noto Sans Bold"]}, paint: {"text-color": "#fff"}});
    map.addLayer({id: "pins", type: "circle", source: "socs", filter: ["!", ["has", "point_count"]], layout: {visibility: "none"},
      paint: {"circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 5, 14, 10], "circle-color": ["match", ["get", "fin"], 1, "#16407a", 2, "#2563eb", "#16a34a"],
        "circle-opacity": ["match", ["get", "prec"], 1, 1, 0.55], "circle-stroke-width": ["case", ["==", ["get", "rate"], 1], 3, 1.5], "circle-stroke-color": ["case", ["==", ["get", "rate"], 1], "#ffd77a", "#ffffff"]}});
    map.addLayer({id: "pin-label", type: "symbol", source: "socs", filter: ["!", ["has", "point_count"]], minzoom: 12.5, layout: {visibility: "none", "text-field": ["get", "n"], "text-size": 11.5, "text-offset": [0, 1.3], "text-anchor": "top", "text-font": ["Noto Sans Regular"], "text-max-width": 10},
      paint: {"text-color": night ? "#fff" : "#0f1b2d", "text-halo-color": night ? "#0b1a33" : "#fff", "text-halo-width": 1.6}});
    map.on("click", "clusters", e => { const f = e.features[0]; map.getSource("socs").getClusterExpansionZoom(f.properties.cluster_id).then(z => map.easeTo({center: f.geometry.coordinates, zoom: z + 0.3})); });
    map.on("click", "pins", e => { const s = socById(e.features[0].properties.id); new maplibregl.Popup({offset: 10, maxWidth: "300px"}).setLngLat(e.features[0].geometry.coordinates).setHTML(socPopup(s)).addTo(map); });
    ["clusters", "pins"].forEach(l => { map.on("mouseenter", l, () => map.getCanvas().style.cursor = "pointer"); map.on("mouseleave", l, () => map.getCanvas().style.cursor = ""); });
    if (world && typeof allProjects === "function") {
      const fs = allProjects().filter(p => p.g && p.g[0]).map(p => ({type: "Feature", properties: {pk: p.cc === "PK" ? 1 : 0}, geometry: {type: "Point", coordinates: [p.g[1], p.g[0]]}}));
      map.addSource("world", {type: "geojson", data: {type: "FeatureCollection", features: fs}});
      map.addLayer({id: "world-glow", type: "circle", source: "world", maxzoom: 7, paint: {"circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 5, 6, 10], "circle-color": ["case", ["==", ["get", "pk"], 1], "#ffd77a", "#7fb2ff"], "circle-opacity": 0.22, "circle-blur": 1}});
      map.addLayer({id: "world-dot", type: "circle", source: "world", maxzoom: 7, paint: {"circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 1.8, 6, 4], "circle-color": ["case", ["==", ["get", "pk"], 1], "#ffd77a", "#a9cbff"]}});
    }
    if (night) map.getStyle().layers.filter(l => l.type === "symbol" && /place|country/.test(l.id)).forEach(l => { try { map.setPaintProperty(l.id, "text-color", "#dfe8f7"); map.setPaintProperty(l.id, "text-halo-color", "#0b1a33"); } catch (e) {} });
    if (start) reveal(false);
  });
  function spin() { if (!spinning) return; const c = map.getCenter(); c.lng += 0.22; c.lat = 26; map.easeTo({center: c, duration: 60, easing: t => t}); }
  map.on("moveend", () => spinning && spin());
  map.on("load", () => spinning && spin());
  ["mousedown", "touchstart", "wheel"].forEach(ev => map.on(ev, () => { if (!shown) spinning = false; }));
  function setPins(v) { ["clusters", "cluster-n", "pins", "pin-label"].forEach(l => map.getLayer(l) && map.setLayoutProperty(l, "visibility", v ? "visible" : "none")); }
  function reveal(fly = true) {
    spinning = false; shown = true;
    if (onExpand) onExpand();
    [350, 800, 1300].forEach(t => setTimeout(() => map.resize(), t));
    el = typeof el === 'string' ? document.getElementById(el) : el; const box = el.closest('.home-globe'); if (box) box.addEventListener('transitionend', () => map.resize(), {once: true});
    if (fly) map.flyTo({center: LAHORE, zoom: 10.3, speed: 0.55, curve: 1.6, essential: true, padding: {left: 0, top: 0, right: 0, bottom: 0}});
    setTimeout(() => pulse.classList.add("small"), 1500);
    map.once("moveend", () => setPins(true)); if (!fly) setPins(true);
    ["world-glow", "world-dot"].forEach(l => map.getLayer(l) && map.setLayoutProperty(l, "visibility", "none"));
  }
  return {map, reveal, setPins,
    satellite(on) { map.setLayoutProperty("sat", "visibility", on ? "visible" : "none"); },
    filter(fn) { const fc = socFeatures(); fc.features = fc.features.filter(f => fn(socById(f.properties.id))); map.getSource("socs") && map.getSource("socs").setData(fc); return fc.features.length; },
    flyToSoc(s, z = 14.5) { if (!s.g) return; if (!shown) reveal(false); map.flyTo({center: [s.g[1], s.g[0]], zoom: z, speed: 1.1, essential: true});
      map.once("moveend", () => new maplibregl.Popup({offset: 10, maxWidth: "300px"}).setLngLat([s.g[1], s.g[0]]).setHTML(socPopup(s)).addTo(map)); }};
}
