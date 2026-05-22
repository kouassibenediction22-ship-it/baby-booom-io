/**
 * Localités complètes de Côte d'Ivoire (départements, sous-préfectures, communes).
 * Source : PDF officiel "communes_de_ci".
 *
 * Chaque entrée indique :
 *  - `name`            : nom affiché (commune / sous-préfecture)
 *  - `subPrefecture`   : sous-préfecture parente
 *  - `department`      : département (région administrative)
 *  - `deliveryCity`    : si la zone est éligible LIVRAISON (Abidjan, Bingerville,
 *                        Grand-Bassam) — sinon `null` (= EXPÉDITION intérieur)
 */

export type DeliveryCity = "Abidjan" | "Bingerville" | "Grand-Bassam" | null;

export interface CILocality {
  name: string;
  subPrefecture: string;
  department: string;
  deliveryCity: DeliveryCity;
}

/** Helper : normalise un texte pour la recherche (sans accents, minuscule). */
export const normalizeLoc = (v: string) =>
  (v || "")
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

// ---------- Dataset ----------

const D = (
  department: string,
  subPrefecture: string,
  names: string[],
  deliveryCity: DeliveryCity = null,
): CILocality[] =>
  names.map((name) => ({ name, subPrefecture, department, deliveryCity }));

export const CI_LOCALITIES: CILocality[] = [
  // ===== ABIDJAN (livraison) =====
  ...D("ABIDJAN", "Abidjan", [
    "Abobo", "Adjamé", "Attécoubé", "Cocody", "Koumassi",
    "Marcory", "Plateau", "Port-Bouët", "Treichville", "Yopougon",
  ], "Abidjan"),
  ...D("ABIDJAN", "Anyama", ["Anyama"], "Abidjan"),
  ...D("ABIDJAN", "Bingerville", ["Bingerville"], "Bingerville"),
  ...D("ABIDJAN", "Songon", ["Songon"], "Abidjan"),

  // ===== GRAND-BASSAM (livraison) =====
  ...D("GRAND-BASSAM", "Grand-Bassam", ["Grand-Bassam"], "Grand-Bassam"),
  ...D("GRAND-BASSAM", "Bonoua", ["Bonoua"], "Grand-Bassam"),

  // ===== Reste du pays (expédition) =====
  ...D("ALEPE", "Alépé", ["Alépé"]),
  ...D("ALEPE", "Oghwyapo", ["Oghwyapo"]),
  ...D("DABOU", "Dabou", ["Dabou"]),
  ...D("DABOU", "Sikensi", ["Sikensi"]),
  ...D("GRAND-LAHOU", "Grand-Lahou", ["Grand-Lahou"]),
  ...D("JACQUEVILLE", "Jacqueville", ["Jacqueville"]),
  ...D("TIASSALE", "Tiassalé", ["Tiassalé"]),
  ...D("TIASSALE", "Taabo", ["Taabo"]),
  ...D("BOUNDIALI", "Boundiali", ["Boundiali", "Kasséré", "Kolia", "Kouto", "Gbon"]),
  ...D("BOUNDIALI", "Dikodougou", ["Dikodougou"]),
  ...D("BOUNDIALI", "Guiembé", ["Guiembé"]),
  ...D("BOUNDIALI", "Karakoro", ["Karakoro"]),
  ...D("BOUNDIALI", "Korhogo", ["Korhogo"]),
  ...D("BOUNDIALI", "Komborodougou", ["Komborodougou"]),
  ...D("BOUNDIALI", "M'bengué", ["M'bengué"]),
  ...D("BOUNDIALI", "Napiélédougou", ["Napiélédougou"]),
  ...D("BOUNDIALI", "Niofoin", ["Niofoin"]),
  ...D("BOUNDIALI", "Tioroniaradougou", ["Tioroniaradougou"]),
  ...D("BOUNDIALI", "Sinematiali", ["Sinematiali"]),
  ...D("BOUNDIALI", "Sirasso", ["Sirasso"]),
  ...D("FERKESSEDOUGOU", "Ferkessedougou", ["Ferkessedougou"]),
  ...D("FERKESSEDOUGOU", "Diawala", ["Diawala"]),
  ...D("FERKESSEDOUGOU", "Kong", ["Kong"]),
  ...D("FERKESSEDOUGOU", "Koumbala", ["Koumbala"]),
  ...D("FERKESSEDOUGOU", "Niellé", ["Niellé"]),
  ...D("FERKESSEDOUGOU", "Ouangolodougou", ["Ouangolodougou"]),
  ...D("TENGRELA", "Tengréla", ["Tengréla", "Kanakono"]),
  ...D("ABOISSO", "Aboisso", ["Aboisso", "Ayamé", "Bianouan", "Maféré", "Tiapoum"]),
  ...D("ADIAKE", "Adiaké", ["Adiaké", "Assinie-Mafia", "Etuéboué"]),
  ...D("DALOA", "Daloa", ["Daloa", "Bediala", "Gadouan", "Gboguhé", "Zaïbo", "Zoukougbeu"]),
  ...D("ISSIA", "Issia", ["Issia", "Boguedia", "Iboguhe", "Saïoua"]),
  ...D("VAVOUA", "Vavoua", ["Vavoua", "Dania", "Seitifla"]),
  ...D("AGBOVILLE", "Agboville", ["Agboville", "Azaguié", "Cechi", "Grand Morie", "Oress-Krobou", "Rubino"]),
  ...D("ADZOPE", "Adzopé", ["Adzopé", "Agou", "Afféry", "Becedi-Brignan", "Akoupé", "Assikoi", "Yakassé-Attobrou"]),
  ...D("ABENGOUROU", "Abengourou", ["Abengourou", "Bettié", "Niablé"]),
  ...D("AGNIBILEKROU", "Agnibilékrou", ["Agnibilékrou"]),
  ...D("BOUAKE", "Bouaké", ["Bouaké", "Diabo", "Djebonoua", "Brobo", "Botro", "Languibonou"]),
  ...D("BEOUMI", "Beoumi", ["Beoumi", "Bodokro", "Ando-Kekrenou", "Kondrobo"]),
  ...D("DABAKALA", "Dabakala", ["Dabakala", "Bassawa", "Bonieredougou", "Foumbolo", "Satama-Sokoro", "Satama-Sokouro"]),
  ...D("KATIOLA", "Katiola", ["Katiola", "Fronan", "Niakaramandougou", "Tafiré", "Tortiya", "Timbe"]),
  ...D("SAKASSOU", "Sakassou", ["Sakassou", "Tomoudi-Sakassou"]),
  ...D("MAN", "Man", ["Man", "Facobly", "Kouibly", "Logoualé", "Sangouiné", "Semien", "Niadrou", "Totrodrou"]),
  ...D("BANGOLO", "Bangolo", ["Bangolo", "Dieouzon", "Zeo", "Zou"]),
  ...D("BIANKOUMA", "Biankouma", ["Biankouma", "Gbonné", "Sipilou"]),
  ...D("DANANE", "Danané", ["Danané", "Bin-Houyé", "Zouan-Hounien", "Mahapleu"]),
  ...D("DIVO", "Divo", ["Divo", "Fresco", "Guitry", "Hiré", "Yocoboué"]),
  ...D("LAKOTA", "Lakota", ["Lakota", "Niambezaria", "Zikisso"]),
  ...D("GAGNOA", "Gagnoa", ["Gagnoa", "Bayota", "Gnagbodugnoa", "Guibéroua", "Ouragahio"]),
  ...D("OUME", "Oumé", ["Oumé", "Diégonéfla"]),
  ...D("YAMOUSSOUKRO", "Yamoussoukro", ["Yamoussoukro", "Didiévi", "Attiegouakro"]),
  ...D("TIEBISSOU", "Tiébissou", ["Tiébissou", "Tié-N'Diekro"]),
  ...D("TOUMODI", "Toumodi", ["Toumodi", "Djékanou", "Angoda", "Kpouebo", "Kokoumbo"]),
  ...D("DUEKOUE", "Duékoué", ["Duékoué", "Bagohouo", "Gbapleu", "Guehiebly", "Guezon"]),
  ...D("GUIGLO", "Guiglo", ["Guiglo", "Bloléquin", "Taï"]),
  ...D("TOULEPLEU", "Toulepleu", ["Toulepleu", "Bakoubly", "Pehe", "Tiobly"]),
  ...D("BONDOUKOU", "Bondoukou", ["Bondoukou", "Goumere", "Tabagne", "Taoudi", "Sorobango", "Sapli", "Sandégué"]),
  ...D("BOUNA", "Bouna", ["Bouna", "Doropo", "Nassian", "Tehini"]),
  ...D("TANDA", "Tanda", ["Tanda", "Assuefry", "Kouassi-Datekro", "Transua", "Tankesse"]),
  ...D("TOUBA", "Touba", ["Touba", "Booko", "Borotou", "Guintéguéla", "Koonan", "Koro", "Ouaninou", "Foungbesso"]),
  ...D("SAN-PEDRO", "San-Pédro", ["San-Pédro", "Grand-Béréby"]),
  ...D("SASSANDRA", "Sassandra", ["Sassandra", "Gueyo", "Sago"]),
  ...D("SOUBRE", "Soubré", ["Soubré", "Buyo", "Grand-Zattry", "Méagui", "Okrouyo"]),
  ...D("TABOU", "Tabou", ["Tabou", "Grabo"]),
  ...D("DIMBOKRO", "Dimbokro", ["Dimbokro"]),
  ...D("BONGOUANOU", "Bongouanou", ["Bongouanou", "Anoumaba", "Arrah", "M'batto", "Tiemelékro"]),
  ...D("BOCANDA", "Bocanda", ["Bocanda"]),
  ...D("DAOUKRO", "Daoukro", ["Daoukro", "Ettrokro", "Kouassi-Kouassikro", "Ouellé"]),
  ...D("M'BAHIAKRO", "M'bahiakro", ["M'bahiakro", "Banguera", "Koffi-Amonkro", "Prikro"]),
  ...D("BOUAFLE", "Bouaflé", ["Bouaflé", "Bonon"]),
  ...D("SINFRA", "Sinfra", ["Sinfra", "Kouetinfla", "Bazre", "Konefla"]),
  ...D("ZUENOULA", "Zuénoula", ["Zuénoula", "Gohitafla"]),
  ...D("MANKONO", "Mankono", ["Mankono", "Dianra", "Kongasso", "Kounahiri", "Marandallah", "Sarhala", "Tieningboue"]),
  ...D("SEGUELA", "Seguela", ["Seguela", "Djibrosso", "Dualla", "Kani", "Massala", "Morondo", "Sifié", "Worofla"]),
  ...D("ODIENNE", "Odienné", ["Odienné", "Bako", "Dioulatiédou", "Gbeleban", "Goulia", "Kaniasso", "Madinani", "Minignan", "Samatiguila", "Séguélon", "Seydougou", "Tiémé", "Tienko"]),
];

// ---------- API utilitaire ----------

/** Index trié unique des localités (commune ou sous-préfecture) pour les dropdowns. */
export const ALL_CI_LOCALITY_NAMES: string[] = Array.from(
  new Set(CI_LOCALITIES.map((l) => l.name)),
).sort((a, b) => a.localeCompare(b, "fr"));

/** Toutes les localités hors Abidjan/Bingerville/Grand-Bassam = expédition intérieur. */
export const INTERIOR_LOCALITIES: CILocality[] = CI_LOCALITIES.filter(
  (l) => l.deliveryCity === null,
);

/** Liste triée des noms de localités intérieures (utilisée par le dropdown checkout). */
export const INTERIOR_LOCALITY_NAMES: string[] = Array.from(
  new Set(INTERIOR_LOCALITIES.map((l) => l.name)),
).sort((a, b) => a.localeCompare(b, "fr"));

/**
 * Cherche une localité par nom (tolérant aux accents / casse).
 * Retourne la première correspondance exacte, sinon la première qui commence par.
 */
export function findLocality(query: string): CILocality | null {
  const q = normalizeLoc(query);
  if (!q) return null;
  // Exact match
  let hit = CI_LOCALITIES.find((l) => normalizeLoc(l.name) === q);
  if (hit) return hit;
  // Sub-prefecture match
  hit = CI_LOCALITIES.find((l) => normalizeLoc(l.subPrefecture) === q);
  if (hit) return hit;
  // Department match
  hit = CI_LOCALITIES.find((l) => normalizeLoc(l.department) === q);
  if (hit) return hit;
  // Starts with
  hit = CI_LOCALITIES.find((l) => normalizeLoc(l.name).startsWith(q));
  if (hit) return hit;
  // Contains
  hit = CI_LOCALITIES.find((l) => normalizeLoc(l.name).includes(q));
  return hit ?? null;
}

/**
 * Renvoie les suggestions de localités (max `limit`) classées par pertinence
 * pour un autocomplete.
 */
export function searchLocalities(query: string, limit = 12): CILocality[] {
  const q = normalizeLoc(query);
  if (!q) return [];
  const exact: CILocality[] = [];
  const starts: CILocality[] = [];
  const contains: CILocality[] = [];
  for (const l of CI_LOCALITIES) {
    const n = normalizeLoc(l.name);
    const sp = normalizeLoc(l.subPrefecture);
    const dep = normalizeLoc(l.department);
    if (n === q) exact.push(l);
    else if (n.startsWith(q) || sp.startsWith(q)) starts.push(l);
    else if (n.includes(q) || sp.includes(q) || dep.includes(q)) contains.push(l);
  }
  return [...exact, ...starts, ...contains].slice(0, limit);
}

/**
 * Détermine si une localité saisie correspond à une LIVRAISON
 * (Abidjan/Bingerville/Grand-Bassam) ou une EXPÉDITION intérieur.
 */
export function classifyLocality(query: string): {
  type: "livraison" | "expedition" | "inconnu";
  locality: CILocality | null;
  deliveryCity: DeliveryCity;
  label: string;
} {
  const loc = findLocality(query);
  if (!loc) return { type: "inconnu", locality: null, deliveryCity: null, label: "" };
  const type: "livraison" | "expedition" = loc.deliveryCity ? "livraison" : "expedition";
  const label = loc.deliveryCity
    ? `${loc.name} — ${loc.deliveryCity}`
    : `${loc.name} — ${loc.subPrefecture} (${loc.department.charAt(0) + loc.department.slice(1).toLowerCase()})`;
  return { type, locality: loc, deliveryCity: loc.deliveryCity, label };
}