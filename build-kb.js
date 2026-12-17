// Builds api/_kb.json (societies + rates) for the AI assistant. Run: node build-kb.js
const fs = require("fs");
const kb = new Function(fs.readFileSync("data.js", "utf8") + fs.readFileSync("rates.js", "utf8") + ";return {societies: SOCIETIES, rates: RATES};")();
fs.writeFileSync("api/_kb.json", JSON.stringify(kb));
console.log("kb:", kb.societies.length, "societies,", kb.rates.length, "rate groups");
