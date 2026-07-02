// Teams still alive in the 2026 World Cup (as of July 1, 2026).
// flag: local SVG (flagcdn). code: FIFA 3-letter. color: team bar color —
// reds/yellows OKLCH-matched to the Mexico green (L=0.64, C=0.085).
export const TEAMS_DB = {
  // Round-of-32 winners, already in the round of 16
  CAN: { name: "Canada", flag: "flags/ca.svg", color: "#262626" },
  BRA: { name: "Brazil", flag: "flags/br.svg", color: "#e5da5f" },
  PAR: { name: "Paraguay", flag: "flags/py.svg", color: "#345971" },
  MAR: { name: "Morocco", flag: "flags/ma.svg", color: "#ffffff" },
  NOR: { name: "Norway", flag: "flags/no.svg", color: "#262626" },
  FRA: { name: "France", flag: "flags/fr.svg", color: "#243576" },
  BEL: { name: "Belgium", flag: "flags/be.svg", color: "#bfd6eb" },
  ENG: { name: "England", flag: "flags/gb-eng.svg", color: "#ffffff" },
  MEX: { name: "Mexico", flag: "flags/mx.svg", color: "#519d85" },

  // Round-of-32 matches still to play (July 1-3)
  USA: { name: "United States", flag: "flags/us.svg", color: "#ffffff" },
  BIH: { name: "Bosnia and Herzegovina", flag: "flags/ba.svg", color: "#243576", eliminated: true },
  ESP: { name: "Spain", flag: "flags/es.svg", color: "#ffffff" },
  AUT: { name: "Austria", flag: "flags/at.svg", color: "#cf6963" },
  POR: { name: "Portugal", flag: "flags/pt.svg", color: "#94312d" },
  CRO: { name: "Croatia", flag: "flags/hr.svg", color: "#cf6963" },
  SUI: { name: "Switzerland", flag: "flags/ch.svg", color: "#cf6963" },
  ALG: { name: "Algeria", flag: "flags/dz.svg", color: "#ffffff" },
  AUS: { name: "Australia", flag: "flags/au.svg", color: "#243576" },
  EGY: { name: "Egypt", flag: "flags/eg.svg", color: "#cf6963" },
  ARG: { name: "Argentina", flag: "flags/ar.svg", color: "#262626" },
  CPV: { name: "Cape Verde", flag: "flags/cv.svg", color: "#243576" },
  COL: { name: "Colombia", flag: "flags/co.svg", color: "#e5da5f" },
  GHA: { name: "Ghana", flag: "flags/gh.svg", color: "#e5da5f" },
};

// Remaining fixtures (ET kickoffs). R16 pairings fill in as R32 resolves.
export const REMAINING_MATCHES = [
  // Round of 32 — still to play
  { round: "R32", date: "2026-07-01", home: "USA", away: "BIH" },
  { round: "R32", date: "2026-07-02", home: "ESP", away: "AUT" },
  { round: "R32", date: "2026-07-02", home: "POR", away: "CRO" },
  { round: "R32", date: "2026-07-02", home: "SUI", away: "ALG" },
  { round: "R32", date: "2026-07-03", home: "AUS", away: "EGY" },
  { round: "R32", date: "2026-07-03", home: "ARG", away: "CPV" },
  { round: "R32", date: "2026-07-03", home: "COL", away: "GHA" },

  // Round of 16 (July 4-7)
  { round: "R16", date: "2026-07-04", home: "CAN", away: "MAR" },
  { round: "R16", date: "2026-07-04", home: "PAR", away: "FRA" },
  { round: "R16", date: "2026-07-05", home: "BRA", away: "NOR" },
  { round: "R16", date: "2026-07-05", home: "MEX", away: "ENG" },
  { round: "R16", date: "2026-07-06", home: "USA/BIH", away: "BEL" },
  { round: "R16", date: null, home: "POR/CRO", away: "ESP/AUT" },
  { round: "R16", date: null, home: "ARG/CPV", away: "AUS/EGY" },
  { round: "R16", date: null, home: "SUI/ALG", away: "COL/GHA" },
];
