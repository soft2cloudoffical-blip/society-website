// Builds api/_kb.json (societies + rates) for the AI assistant. Run: node build-kb.js
const fs = require("fs");
const kb = new Function(fs.readFileSync("data.js", "utf8") + fs.readFileSync("rates.js", "utf8") + fs.readFileSync("data/directory.js", "utf8") + ";return {societies: SOCIETIES, rates: RATES, directory: DIRECTORY.map(d => ({id: d.id, n: d.n, city: d.city, cc: d.cc, auth: d.auth, status: d.status, dev: d.dev, src: d.srcN}))};")();
fs.writeFileSync("api/_kb.json", JSON.stringify(kb));
console.log("kb:", kb.societies.length, "societies,", kb.rates.length, "rate groups");
