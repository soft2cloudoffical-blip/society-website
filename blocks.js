/* Block / sector level average plot prices (all sizes averaged) from Zameen.com price index "Top areas" tables, researched Dec 2026.
   Key = society id (from data.js). p = average listed plot price in PKR for that block. */
const BLOCK_RATES = {
  118: {g: "Lake City", src: "https://www.zameen.com/index/buy/residential_plots/lahore/lake-city-1103", blocks: [
    ["Sector M-7C", 9655000], ["Sector M-7", 10300000], ["Sector M-7D", 11100000], ["Sector M-8", 13000000], ["Sector M-3 Extension 1", 19400000],
    ["Sector M-6", 21400000], ["Sector M-3 Extension", 23500000], ["Sector M-2A", 25300000], ["Sector M-3A", 30300000], ["Sector M-2", 38800000], ["Golf Estate 2", 42700000], ["Sector M-3", 42900000], ["Golf Estate 1", 107500000]]},
  219: {g: "Central Park Housing Scheme", src: "https://www.zameen.com/index/buy/residential_plots/lahore/central-park-housing-scheme-1013", blocks: [
    ["Block J", 3139000], ["Block E", 5190000], ["Block A1", 6584000], ["Block BB", 6833000], ["Block F", 8561000], ["Block D", 9931000], ["Block G", 12200000], ["Block A", 17400000], ["Block B", 18800000]]},
  33: {g: "Bahria Orchard Phase 1", src: "https://www.zameen.com/index/buy/residential_plots/lahore/bahria-orchard/bahria-orchard-phase-1-8235/", blocks: [
    ["Eastern Extension", 5567000], ["Eastern", 8304000], ["Southern", 10300000], ["Northern", 14200000], ["Central", 14600000]]},
  34: {g: "Bahria Town Lahore (5 Marla plots by sector)", src: "https://www.zameen.com/index/buy/plots/lahore/bahria-town/5-marla-bahria-town-plot-price-index.html", blocks: [
    ["Sector G (5 Marla)", 4785000], ["Lalak Jan Block (5 Marla)", 7400000], ["Sector E (5 Marla)", 10000000], ["Sector D (5 Marla)", 11600000], ["Iqbal Block (10 Marla)", 18100000]]},
  250: {g: "Pak Arab Housing Society", src: "https://www.zameen.com/index/buy/residential_plots/lahore/pak-arab-housing-society/pak-arab-housing-society-phase-1-8246", blocks: [
    ["Phase 2 – Block F1", 4318000], ["Phase 2 – Block F2", 6588000], ["Phase 2 – Block F", 6785000], ["Phase 1 – Block C", 12700000], ["Phase 1 – Block D", 18800000], ["Phase 1 – Block A", 19500000], ["Phase 2 – Block E", 20300000], ["Phase 1 – Block B", 21400000]]},
  285: {g: "Formanites Housing Scheme", src: "https://zameen.com/index/buy/residential_plots/lahore/formanites-housing-scheme-1020", blocks: [
    ["Block BB", 3800000], ["Block AA", 4200000], ["Block LL", 5769000], ["Block N", 8607000], ["Block E", 11500000], ["Block B", 22500000]]},
  275: {g: "Bankers Avenue Cooperative Housing Society", src: "https://www.zameen.com/index/buy/plots/lahore/bankers-avenue-cooperative-housing-society", blocks: [
    ["Block G", 10200000], ["Block E", 13600000], ["Block H", 14200000], ["Block A", 15200000], ["Block C", 15300000], ["Block B", 16400000], ["Block D", 17000000]]}
};
// apply the same block table to sibling schemes of the same project
[[115, 118], [116, 118], [117, 118], [217, 219], [218, 219], [32, 33], [35, 34]].forEach(([a, b]) => { if (!BLOCK_RATES[a]) BLOCK_RATES[a] = BLOCK_RATES[b]; });
