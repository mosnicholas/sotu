/**
 * Maps geographic place names (countries, cities, regions, US states)
 * to ISO 3166-1 numeric country codes matching feature IDs in
 * world-atlas@2/countries-110m.json.
 */

// ---------------------------------------------------------------------------
// Country name → ISO numeric codes
// ---------------------------------------------------------------------------

const COUNTRY_NAME_TO_ISO: Record<string, string[]> = {
  // North America
  "United States": ["840"],
  America: ["840"],
  "United States of America": ["840"],
  "the United States": ["840"],
  Canada: ["124"],
  "Dominion of Canada": ["124"],
  "Canada (Dominion of Canada)": ["124"],
  "Canada / Dominion of Canada": ["124"],
  Mexico: ["484"],

  // Western Europe
  France: ["250"],
  "Great Britain": ["826"],
  Britain: ["826"],
  England: ["826"],
  "United Kingdom": ["826"],
  "Great Britain (United Kingdom)": ["826"],
  "England (Great Britain)": ["826"],
  "England / Great Britain": ["826"],
  Spain: ["724"],
  Portugal: ["620"],
  Belgium: ["056"],
  Netherlands: ["528"],
  Holland: ["528"],
  Switzerland: ["756"],
  Ireland: ["372"],

  // Central Europe
  Germany: ["276"],
  Prussia: ["276"],
  "West Germany": ["276"],
  "East Germany": ["276"],
  "North Germany": ["276"],
  "Federal Republic of Germany": ["276"],
  "Germany (German Empire)": ["276"],
  Hannover: ["276"],
  Hanover: ["276"],
  Bavaria: ["276"],
  Wurtemberg: ["276"],
  Baden: ["276"],
  "Hesse-Darmstadt": ["276"],
  Saxony: ["276"],
  Hesse: ["276"],
  "Saxe-Coburg Gotha": ["276"],
  Austria: ["040"],
  "Austria-Hungary": ["040", "348"],
  "Austro-Hungarian Empire": ["040", "348"],
  Hungary: ["348"],
  "Czech Republic": ["203"],
  Czechoslovakia: ["203"],
  Poland: ["616"],

  // Northern Europe
  Denmark: ["208"],
  Sweden: ["752"],
  Norway: ["578"],
  "Sweden and Norway": ["752", "578"],
  Finland: ["246"],

  // Southern Europe
  Italy: ["380"],
  Naples: ["380"],
  "Two Sicilies": ["380"],
  "Kingdom of the Two Sicilies": ["380"],
  "Naples / Two Sicilies": ["380"],
  Sardinia: ["380"],
  "Italy (Italian States)": ["380"],
  "Papal States": ["380"],
  Greece: ["300"],
  Cyprus: ["196"],

  // Eastern Europe
  Russia: ["643"],
  "Soviet Union": ["643"],
  "the former Soviet Union": ["643"],
  "Russia / Empire of the Russias": ["643"],
  "Russia / St. Petersburg": ["643"],
  Ukraine: ["804"],
  Belarus: ["112"],
  Romania: ["642"],
  Rumania: ["642"],
  Roumania: ["642"],
  Bulgaria: ["100"],
  Lithuania: ["440"],
  Latvia: ["428"],
  Estonia: ["233"],
  Armenia: ["051"],

  // Balkans
  Serbia: ["688"],
  Servia: ["688"],
  "Servia (Serbia)": ["688"],
  Yugoslavia: ["688"],
  Montenegro: ["499"],
  Bosnia: ["070"],

  // Turkey & Middle East
  Turkey: ["792"],
  "Ottoman Empire": ["792"],
  "Turkish Empire": ["792"],
  "Turkey (Ottoman Empire)": ["792"],
  "Ottoman Empire (Turkey)": ["792"],
  "Ottoman Empire / Turkey": ["792"],
  Iran: ["364"],
  Persia: ["364"],
  "Persia (Tehran)": ["364"],
  Iraq: ["368"],
  Israel: ["376"],
  Syria: ["760"],
  Lebanon: ["422"],
  Jordan: ["400"],
  Kuwait: ["414"],
  "Saudi Arabia": ["682"],
  Yemen: ["887"],
  Bahrain: ["048"],

  // East Asia
  China: ["156"],
  "Communist China": ["156"],
  "mainland China": ["156"],
  "Mainland China": ["156"],
  "People's Republic of China": ["156"],
  Japan: ["392"],
  Korea: ["410"],
  "South Korea": ["410"],
  "Republic of Korea": ["410"],
  "North Korea": ["408"],
  Taiwan: ["158"],
  Formosa: ["158"],

  // Southeast Asia
  Vietnam: ["704"],
  "South Vietnam": ["704"],
  "North Vietnam": ["704"],
  "Viet-Nam": ["704"],
  Philippines: ["608"],
  Indonesia: ["360"],
  Siam: ["764"],
  Thailand: ["764"],
  Burma: ["104"],
  Cambodia: ["116"],
  Laos: ["418"],
  Singapore: ["702"],

  // South Asia
  India: ["356"],
  Pakistan: ["586"],
  Ceylon: ["144"],

  // Central Asia / Caucasus
  Afghanistan: ["004"],

  // Oceania
  Australia: ["036"],
  "New Zealand": ["554"],
  Hawaii: ["840"],
  "Hawaiian Islands": ["840"],
  "Hawaiian Kingdom": ["840"],
  "Kingdom of Hawaii": ["840"],
  Samoa: ["882"],

  // Central America & Caribbean
  Cuba: ["192"],
  Nicaragua: ["558"],
  Panama: ["591"],
  Guatemala: ["320"],
  Honduras: ["340"],
  "Costa Rica": ["188"],
  Salvador: ["222"],
  "El Salvador": ["222"],
  "Salvador (El Salvador)": ["222"],
  "San Salvador": ["222"],
  Haiti: ["332"],
  Hayti: ["332"],
  "Hayti (Haiti)": ["332"],
  "Haiti (Hayti)": ["332"],
  "Dominican Republic": ["214"],
  "Santo Domingo": ["214"],
  "San Domingo": ["214"],
  "San Domingo (Santo Domingo)": ["214"],
  "St. Domingo": ["214"],
  Bahamas: ["044"],
  Barbados: ["052"],
  "British Honduras": ["084"],

  // South America
  Brazil: ["076"],
  Venezuela: ["862"],
  Peru: ["604"],
  Chile: ["152"],
  Chili: ["152"],
  Colombia: ["170"],
  "New Granada": ["170"],
  "New Granada (Colombia)": ["170"],
  "Republic of Colombia": ["170"],
  Ecuador: ["218"],
  Bolivia: ["068"],
  Argentina: ["032"],
  "Argentine Republic": ["032"],
  "Argentine Confederation": ["032"],
  "Buenos Ayres": ["032"],
  "Buenos Aires": ["032"],
  "Buenos Ayres (Argentina)": ["032"],
  "Buenos Ayres / Argentina": ["032"],
  Paraguay: ["600"],
  Uruguay: ["858"],

  // Africa
  Egypt: ["818"],
  Morocco: ["504"],
  Tunis: ["788"],
  Tunisia: ["788"],
  Tripoli: ["434"],
  Libya: ["434"],
  Algiers: ["012"],
  Algeria: ["012"],
  Liberia: ["430"],
  Ethiopia: ["231"],
  Abyssinia: ["231"],
  "South Africa": ["710"],
  "Orange Free State": ["710"],
  Nigeria: ["566"],
  Somalia: ["706"],
  Congo: ["180"],
  Kongo: ["180"],
  Angola: ["024"],
  Zimbabwe: ["716"],
  Rhodesia: ["716"],
  Rwanda: ["646"],
  Mali: ["466"],
  Madagascar: ["450"],
  Namibia: ["516"],
  Tanzania: ["834"],
  "Sierra Leone": ["694"],

  // US territories mapped to US
  "Porto Rico": ["840"],
  "Puerto Rico": ["840"],
  Texas: ["840"],

  // Oman
  Muscat: ["512"],
};

// ---------------------------------------------------------------------------
// US states, territories, and variant names
// ---------------------------------------------------------------------------

const US_PLACES = new Set<string>([
  // 50 states
  "Alabama",
  "Alaska",
  "Arizona",
  "Arkansas",
  "California",
  "Colorado",
  "Connecticut",
  "Delaware",
  "Florida",
  "Georgia",
  "Hawaii",
  "Idaho",
  "Illinois",
  "Indiana",
  "Iowa",
  "Kansas",
  "Kentucky",
  "Louisiana",
  "Maine",
  "Maryland",
  "Massachusetts",
  "Michigan",
  "Minnesota",
  "Mississippi",
  "Missouri",
  "Montana",
  "Nebraska",
  "Nevada",
  "New Hampshire",
  "New Jersey",
  "New Mexico",
  "New York",
  "North Carolina",
  "North Dakota",
  "Ohio",
  "Oklahoma",
  "Oregon",
  "Pennsylvania",
  "Rhode Island",
  "South Carolina",
  "South Dakota",
  "Tennessee",
  "Texas",
  "Utah",
  "Vermont",
  "Virginia",
  "Washington",
  "West Virginia",
  "Wisconsin",
  "Wyoming",

  // DC & territories
  "District of Columbia",
  "Puerto Rico",
  "Porto Rico",
  "Guam",
  "American Samoa",
  "Virgin Islands",

  // Variant names
  "Washington (state)",
  "Washington State",
  "Washington (State)",
  "Virginia (Commonwealth of Virginia)",
  "Mississippi (State)",
  "Mississippi (state)",
  "Maine (State)",
  "Maine (state)",
  "New York (State)",
  "New York (state)",
  "State of New York",
  "State of Indiana",
  "Louisiana (Territory, historical reference)",
]);

// ---------------------------------------------------------------------------
// US cities and landmarks
// ---------------------------------------------------------------------------

const US_CITIES = new Set<string>([
  // Cities
  "Washington",
  "Philadelphia",
  "New York",
  "New York City",
  "New Orleans",
  "San Francisco",
  "Chicago",
  "Boston",
  "Detroit",
  "St. Louis",
  "Baltimore",
  "Charleston",
  "Honolulu",
  "Norfolk",
  "Pittsburgh",
  "Los Angeles",
  "Kansas City",
  "Atlanta",
  "Seattle",
  "El Paso",
  "Houston",
  "Cincinnati",
  "Sacramento",
  "San Antonio",
  "Buffalo",
  "San Diego",
  "Annapolis",
  "Georgetown",
  "Louisville",
  "Memphis",
  "Galveston",
  "Sitka",
  "Vincennes",
  "Carlisle",
  "Cleveland",
  "Minneapolis",
  "Pensacola",
  "Santa Fe",

  // Landmarks & locations
  "District of Columbia",
  "Washington D.C.",
  "Washington DC",
  "Washington (D.C.)",
  "Washington (city)",
  "Washington, D.C.",
  "Pearl Harbor",
  "Hampton Roads",
  "Arlington",
  "Capitol",
  "Capitol Hill",
  "Silicon Valley",
  "Mount Vernon",
  "Ellis Island",
  "Rock Creek Park",
  "Fort Bragg",
  "Fort Leavenworth",
  "West Point",
  "Valley Forge",
  "Yellowstone",
  "Omaha Beach",
  "Muscle Shoals",
  "Main Street",
  "Wall Street",
  "Niagara Falls",
]);

// ---------------------------------------------------------------------------
// Foreign city → parent country ISO code
// ---------------------------------------------------------------------------

const CITY_TO_ISO: Record<string, string> = {
  Paris: "250",
  London: "826",
  Berlin: "276",
  Madrid: "724",
  Moscow: "643",
  Geneva: "756",
  "The Hague": "528",
  Tokyo: "392",
  Peking: "156",
  Beijing: "156",
  "Rio de Janeiro": "076",
  Brussels: "056",
  Caracas: "862",
  "St. Petersburg": "643",
  Rome: "380",
  Manila: "608",
  Lisbon: "620",
  Lima: "604",
  Bogota: "170",
  Constantinople: "792",
  Istanbul: "792",
  Shanghai: "156",
  Berne: "756",
  Canton: "156",
  "Vera Cruz": "484",
  Vienna: "040",
  Santiago: "152",
  Baghdad: "368",
  Havana: "192",
  Copenhagen: "208",
  Seoul: "410",
  Tangier: "504",
  Bangkok: "764",
  Cairo: "818",
  Apia: "882",
  Sydney: "036",
  Melbourne: "036",
  Antwerp: "056",
  Halifax: "124",
  Hamburg: "276",
  Bremen: "276",
  Liverpool: "826",
  Colon: "591",
  Beirut: "422",
  Jerusalem: "376",
  Warsaw: "616",
  Tehran: "364",
  Venice: "380",
  Kabul: "004",
  Saigon: "704",
  Wuhan: "156",
};

// ---------------------------------------------------------------------------
// Region / continent → arrays of country ISO codes
// ---------------------------------------------------------------------------

const REGION_TO_ISO: Record<string, string[]> = {
  Europe: [
    "250", "276", "826", "380", "724", "620", "528", "056", "040", "756",
    "616", "203", "642", "348", "752", "578", "208", "246", "372", "100",
    "688", "191", "705", "807", "008", "300",
  ],
  "Western Europe": [
    "250", "276", "826", "380", "724", "528", "056", "756", "372", "620",
  ],
  "Eastern Europe": [
    "616", "203", "642", "348", "100", "804", "112", "440", "428", "233",
  ],
  "Southeast Asia": ["704", "764", "360", "458", "608", "116", "418", "104"],
  "Middle East": [
    "364", "368", "760", "792", "376", "400", "682", "414", "048", "634",
    "512", "784", "887", "422",
  ],
  "The Middle East": [
    "364", "368", "760", "792", "376", "400", "682", "414", "048", "634",
    "512", "784", "887", "422",
  ],
  "the Middle East": [
    "364", "368", "760", "792", "376", "400", "682", "414", "048", "634",
    "512", "784", "887", "422",
  ],
  "Far East": ["156", "392", "410", "408", "158"],
  "Near East": ["792", "760", "376", "400", "368", "364", "422"],
  "Central America": ["320", "340", "222", "558", "188", "591"],
  "Latin America": [
    "484", "076", "032", "152", "170", "218", "604", "858", "600", "068",
    "862",
  ],
  "South America": [
    "076", "032", "152", "170", "218", "604", "858", "600", "068", "862",
  ],
  Caribbean: ["192", "332", "214", "044", "052", "780", "388"],
  "West Indies": ["192", "332", "214", "044", "052", "780", "388"],
  "West India Islands": ["192", "332", "214", "044", "052", "780", "388"],
  "North Africa": ["012", "504", "788", "434", "818"],
  Africa: [
    "012", "024", "204", "072", "854", "108", "120", "132", "148", "170",
    "178", "180", "231", "266", "288", "324", "384", "404", "430", "434",
    "454", "466", "504", "508", "516", "566", "646", "686", "694", "706",
    "710", "716", "728", "729", "768", "788", "800", "818", "834", "854",
    "894",
  ],
  Asia: [
    "156", "356", "392", "410", "764", "704", "360", "458", "608", "418",
    "104", "586", "004",
  ],
  Balkans: ["008", "070", "100", "191", "300", "807", "499", "688", "705"],
  "the Balkans": [
    "008", "070", "100", "191", "300", "807", "499", "688", "705",
  ],
  "British Isles": ["826", "372"],
  Indochina: ["704", "116", "418"],
  "South Asia": ["356", "586", "050", "144", "524"],
  "Western Hemisphere": ["840", "124", "484", "076", "032"],
  Scandinavia: ["752", "578", "208"],
  "East Indies": ["360"],
  "Dutch East Indies": ["360"],
  "North America": ["840", "124", "484"],
  Americas: ["840", "124", "484", "076", "032", "152", "170"],
  "the Americas": ["840", "124", "484", "076", "032", "152", "170"],
  Australasia: ["036", "554"],
  "East Asia": ["156", "392", "410", "408"],
  "Asia-Pacific": ["156", "392", "410", "764", "036", "554"],
  "Southwest Asia": ["364", "368", "760", "792", "376", "400"],
  "Korean Peninsula": ["410", "408"],
  "Korea (Korean Peninsula)": ["410", "408"],
  "Persian Gulf": ["364", "368", "682", "414", "048", "784", "512"],
  "Horn of Africa": ["706", "231", "262"],
  "Pacific Islands": ["882", "598", "242", "090"],
};

// ---------------------------------------------------------------------------
// ISO numeric code → display name (covers all 110m TopoJSON features)
// ---------------------------------------------------------------------------

export const ISO_TO_NAME: Record<string, string> = {
  "004": "Afghanistan",
  "008": "Albania",
  "012": "Algeria",
  "024": "Angola",
  "032": "Argentina",
  "036": "Australia",
  "040": "Austria",
  "044": "Bahamas",
  "048": "Bahrain",
  "050": "Bangladesh",
  "051": "Armenia",
  "052": "Barbados",
  "056": "Belgium",
  "064": "Bhutan",
  "068": "Bolivia",
  "070": "Bosnia and Herzegovina",
  "072": "Botswana",
  "076": "Brazil",
  "084": "Belize",
  "090": "Solomon Islands",
  "096": "Brunei",
  "100": "Bulgaria",
  "104": "Myanmar",
  "108": "Burundi",
  "112": "Belarus",
  "116": "Cambodia",
  "120": "Cameroon",
  "124": "Canada",
  "140": "Central African Republic",
  "144": "Sri Lanka",
  "148": "Chad",
  "152": "Chile",
  "156": "China",
  "158": "Taiwan",
  "170": "Colombia",
  "174": "Comoros",
  "178": "Republic of the Congo",
  "180": "DR Congo",
  "188": "Costa Rica",
  "191": "Croatia",
  "192": "Cuba",
  "196": "Cyprus",
  "203": "Czech Republic",
  "204": "Benin",
  "208": "Denmark",
  "214": "Dominican Republic",
  "218": "Ecuador",
  "222": "El Salvador",
  "226": "Equatorial Guinea",
  "231": "Ethiopia",
  "232": "Eritrea",
  "233": "Estonia",
  "242": "Fiji",
  "246": "Finland",
  "250": "France",
  "262": "Djibouti",
  "266": "Gabon",
  "268": "Georgia",
  "270": "Gambia",
  "275": "Palestine",
  "276": "Germany",
  "288": "Ghana",
  "300": "Greece",
  "320": "Guatemala",
  "324": "Guinea",
  "328": "Guyana",
  "332": "Haiti",
  "340": "Honduras",
  "348": "Hungary",
  "356": "India",
  "360": "Indonesia",
  "364": "Iran",
  "368": "Iraq",
  "372": "Ireland",
  "376": "Israel",
  "380": "Italy",
  "384": "Ivory Coast",
  "388": "Jamaica",
  "392": "Japan",
  "398": "Kazakhstan",
  "400": "Jordan",
  "404": "Kenya",
  "408": "North Korea",
  "410": "South Korea",
  "414": "Kuwait",
  "418": "Laos",
  "422": "Lebanon",
  "426": "Lesotho",
  "428": "Latvia",
  "430": "Liberia",
  "434": "Libya",
  "440": "Lithuania",
  "450": "Madagascar",
  "454": "Malawi",
  "458": "Malaysia",
  "462": "Maldives",
  "466": "Mali",
  "478": "Mauritania",
  "484": "Mexico",
  "496": "Mongolia",
  "499": "Montenegro",
  "504": "Morocco",
  "508": "Mozambique",
  "512": "Oman",
  "516": "Namibia",
  "524": "Nepal",
  "528": "Netherlands",
  "540": "New Caledonia",
  "554": "New Zealand",
  "558": "Nicaragua",
  "562": "Niger",
  "566": "Nigeria",
  "578": "Norway",
  "586": "Pakistan",
  "591": "Panama",
  "598": "Papua New Guinea",
  "600": "Paraguay",
  "604": "Peru",
  "608": "Philippines",
  "616": "Poland",
  "620": "Portugal",
  "624": "Guinea-Bissau",
  "634": "Qatar",
  "642": "Romania",
  "643": "Russia",
  "646": "Rwanda",
  "682": "Saudi Arabia",
  "686": "Senegal",
  "688": "Serbia",
  "694": "Sierra Leone",
  "702": "Singapore",
  "703": "Slovakia",
  "704": "Vietnam",
  "705": "Slovenia",
  "706": "Somalia",
  "710": "South Africa",
  "716": "Zimbabwe",
  "724": "Spain",
  "728": "South Sudan",
  "729": "Sudan",
  "740": "Suriname",
  "752": "Sweden",
  "756": "Switzerland",
  "760": "Syria",
  "762": "Tajikistan",
  "764": "Thailand",
  "768": "Togo",
  "780": "Trinidad and Tobago",
  "784": "United Arab Emirates",
  "788": "Tunisia",
  "792": "Turkey",
  "795": "Turkmenistan",
  "800": "Uganda",
  "804": "Ukraine",
  "818": "Egypt",
  "826": "United Kingdom",
  "834": "Tanzania",
  "840": "United States",
  "854": "Burkina Faso",
  "858": "Uruguay",
  "860": "Uzbekistan",
  "862": "Venezuela",
  "882": "Samoa",
  "887": "Yemen",
  "894": "Zambia",
};

// ---------------------------------------------------------------------------
// Resolver
// ---------------------------------------------------------------------------

export function resolveCountryCodes(name: string, type: string): string[] {
  // 1. Direct country name match
  const direct = COUNTRY_NAME_TO_ISO[name];
  if (direct) return direct;

  // 2. US state/territory check
  if (type === "state" || type === "territory") return ["840"];
  if (US_PLACES.has(name)) return ["840"];

  // 3. US city check (only if type is 'city')
  if (US_CITIES.has(name)) return ["840"];

  // 4. Region/continent expansion
  const region = REGION_TO_ISO[name];
  if (region && region.length > 0) return region;

  // 5. Foreign city lookup
  const city = CITY_TO_ISO[name];
  if (city) return [city];

  // 6. Case-insensitive country match
  const lower = name.toLowerCase();
  for (const [key, codes] of Object.entries(COUNTRY_NAME_TO_ISO)) {
    if (key.toLowerCase() === lower) return codes;
  }

  // 7. Partial match (either direction)
  for (const [key, codes] of Object.entries(COUNTRY_NAME_TO_ISO)) {
    const keyLower = key.toLowerCase();
    if (lower.includes(keyLower) || keyLower.includes(lower)) {
      if (keyLower.length >= 4) return codes;
    }
  }

  // 8. Check if it's a US place by partial match
  for (const place of Array.from(US_PLACES)) {
    if (lower.includes(place.toLowerCase()) || place.toLowerCase().includes(lower)) {
      if (place.length >= 4) return ["840"];
    }
  }

  // Not resolvable (oceans, abstract concepts, etc.)
  return [];
}

/** Returns true if the name resolves via region/continent expansion (e.g. "Europe") */
export function isRegionExpansion(name: string): boolean {
  return name in REGION_TO_ISO;
}
