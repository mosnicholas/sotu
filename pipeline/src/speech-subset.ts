/**
 * Representative subset of ~20 SOTU speeches spanning all eras.
 * Used by pipeline extraction passes to produce demo data.
 */

export const SPEECH_SUBSET: string[] = [
  // Founding era (1790-1830)
  "1790-george-washington",     // First ever SOTU
  "1801-thomas-jefferson",      // First written message
  "1823-james-monroe",          // Monroe Doctrine year

  // Expansion / Civil War (1830-1870)
  "1845-james-k-polk",          // Manifest Destiny era
  "1862-abraham-lincoln",       // Civil War
  "1865-andrew-johnson",        // Reconstruction begins

  // Reconstruction / Gilded Age (1870-1910)
  "1877-rutherford-b-hayes",    // End of Reconstruction
  "1901-theodore-roosevelt",    // Progressive era begins
  "1906-theodore-roosevelt",    // Trust-busting era

  // World Wars era (1910-1945)
  "1913-woodrow-wilson",        // First spoken SOTU in over a century
  "1934-franklin-d-roosevelt",  // New Deal
  "1942-franklin-d-roosevelt",  // WWII

  // Cold War (1945-1975)
  "1947-harry-s-truman",        // Early Cold War
  "1962-john-f-kennedy",        // Cuban Missile Crisis era
  "1970-richard-nixon",          // Vietnam era

  // Modern era (1975-2000)
  "1981-jimmy-carter",          // End of Carter presidency
  "1986-ronald-reagan",         // Reagan era
  "1996-william-j-clinton",     // Clinton era

  // 2000-present
  "2003-george-w-bush",         // Post-9/11, Iraq war buildup
  "2015-barack-obama",          // Obama late presidency
  "2024-joseph-r-biden-jr",     // Most recent Biden
];
