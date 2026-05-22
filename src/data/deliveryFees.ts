export interface DeliveryFeeRow {
  commune: string;
  quartier: string;
  petit: number;
  gros: number;
}

export const deliveryFees: DeliveryFeeRow[] = [
  // KOUMASSI
  { commune: "KOUMASSI", quartier: "Koumassi Centre", petit: 1000, gros: 1500 },
  { commune: "KOUMASSI", quartier: "Koumassi Remblais", petit: 1000, gros: 1500 },
  { commune: "KOUMASSI", quartier: "Koumassi SOPIM", petit: 1000, gros: 1500 },
  { commune: "KOUMASSI", quartier: "Koumassi Grand Campement", petit: 1000, gros: 1500 },
  { commune: "KOUMASSI", quartier: "Koumassi Extension", petit: 1000, gros: 1500 },
  { commune: "KOUMASSI", quartier: "Koumassi Sicogi", petit: 1000, gros: 1500 },
  // MARCORY
  { commune: "MARCORY", quartier: "Marcory Centre", petit: 1500, gros: 2000 },
  { commune: "MARCORY", quartier: "Marcory Zone 4", petit: 1500, gros: 2000 },
  { commune: "MARCORY", quartier: "Marcory Anoumabo", petit: 1500, gros: 2000 },
  { commune: "MARCORY", quartier: "Marcory Biafra", petit: 1500, gros: 2000 },
  { commune: "MARCORY", quartier: "Marcory Résidentiel", petit: 1500, gros: 2000 },
  // TREICHVILLE
  { commune: "TREICHVILLE", quartier: "Treichville Centre", petit: 1500, gros: 2000 },
  { commune: "TREICHVILLE", quartier: "Treichville Zone Industrielle", petit: 1500, gros: 2000 },
  // PLATEAU
  { commune: "PLATEAU", quartier: "Plateau Centre", petit: 1500, gros: 2000 },
  { commune: "PLATEAU", quartier: "Plateau Zone Commerciale", petit: 1500, gros: 2000 },
  // ADJAMÉ
  { commune: "ADJAMÉ", quartier: "Adjamé Centre", petit: 1500, gros: 2000 },
  { commune: "ADJAMÉ", quartier: "Adjamé 220 Logements", petit: 1500, gros: 2000 },
  { commune: "ADJAMÉ", quartier: "Adjamé Bracodi", petit: 1500, gros: 2000 },
  { commune: "ADJAMÉ", quartier: "Adjamé Village", petit: 1500, gros: 2000 },
  { commune: "ADJAMÉ", quartier: "Williamsville", petit: 1500, gros: 2000 },
  // ATTÉCOUBÉ
  { commune: "ATTÉCOUBÉ", quartier: "Attécoubé Centre", petit: 1500, gros: 2000 },
  { commune: "ATTÉCOUBÉ", quartier: "Locodjro", petit: 1500, gros: 2000 },
  { commune: "ATTÉCOUBÉ", quartier: "Santé", petit: 1500, gros: 2000 },
  { commune: "ATTÉCOUBÉ", quartier: "Selmer", petit: 1500, gros: 2000 },
  // PORT-BOUËT
  { commune: "PORT-BOUËT", quartier: "Port-Bouët Centre", petit: 1500, gros: 2000 },
  { commune: "PORT-BOUËT", quartier: "Vridi", petit: 1500, gros: 2000 },
  { commune: "PORT-BOUËT", quartier: "Gonzague", petit: 2000, gros: 2000 },
  { commune: "PORT-BOUËT", quartier: "Zone Aéroport", petit: 1500, gros: 2000 },
  { commune: "PORT-BOUËT", quartier: "Port-Bouët Village", petit: 1500, gros: 2000 },
  { commune: "PORT-BOUËT", quartier: "Zone Industrielle de Vridi", petit: 1500, gros: 2000 },
  // COCODY
  { commune: "COCODY", quartier: "Cocody Centre", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "Angré", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "Riviera 1", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "Riviera 2", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "Riviera 3", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "Riviera 4", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "Riviera Palmeraie", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "Riviera Bonoumin", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "II Plateaux", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "II Plateaux Vallon", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "Mermoz", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "Ambassades", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "Danga", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "Lycée Technique", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "Faya", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "Saint-Jean", petit: 1500, gros: 2000 },
  { commune: "COCODY", quartier: "Abatta", petit: 2000, gros: 2000 },
  { commune: "COCODY", quartier: "Feh Kessé", petit: 2000, gros: 2500 },
  // ABOBO
  { commune: "ABOBO", quartier: "Abobo BC", petit: 1500, gros: 2000 },
  { commune: "ABOBO", quartier: "Abobo Centre", petit: 1500, gros: 2000 },
  { commune: "ABOBO", quartier: "Abobo Baoulé", petit: 2000, gros: 2000 },
  { commune: "ABOBO", quartier: "Abobo Paris Village", petit: 2500, gros: 3000 },
  { commune: "ABOBO", quartier: "Abobo PK 18", petit: 2000, gros: 2500 },
  { commune: "ABOBO", quartier: "Abobo Garage Fofana", petit: 1500, gros: 2000 },
  { commune: "ABOBO", quartier: "Abobo Anador", petit: 1500, gros: 2000 },
  { commune: "ABOBO", quartier: "Abobo Sagbé", petit: 1500, gros: 2000 },
  { commune: "ABOBO", quartier: "Abobo Sogefiha", petit: 1500, gros: 2000 },
  { commune: "ABOBO", quartier: "Abobo Clouetcha", petit: 1500, gros: 2000 },
  { commune: "ABOBO", quartier: "Abobo Avocatier", petit: 1500, gros: 2000 },
  { commune: "ABOBO", quartier: "Abobo Derrière Rails", petit: 1500, gros: 2000 },
  { commune: "ABOBO", quartier: "Abobo Est", petit: 1500, gros: 2000 },
  { commune: "ABOBO", quartier: "Abobo Plaque", petit: 1500, gros: 2000 },
  { commune: "ABOBO", quartier: "Abobo Agnissankoi", petit: 1500, gros: 2000 },
  { commune: "ABOBO", quartier: "Abobo Banco", petit: 1500, gros: 2000 },
  // YOPOUGON
  { commune: "YOPOUGON", quartier: "Yopougon Centre", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Gesco", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Abobodoumé", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Niangon", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Niangon Nord", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Niangon Sud", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Selmer", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Siofa", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Toits Rouges", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Wassakara", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Yaosséhi", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Zone Industrielle", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Doukouré", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Samaké", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Banco", petit: 1500, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon Prison Civile", petit: 1500, gros: 2500 },
  { commune: "YOPOUGON", quartier: "Yopougon Cité Ado", petit: 1500, gros: 2500 },
  { commune: "YOPOUGON", quartier: "Yopougon Micao", petit: 2000, gros: 2500 },
  { commune: "YOPOUGON", quartier: "Yopougon Académie", petit: 2000, gros: 2000 },
  { commune: "YOPOUGON", quartier: "Yopougon KM 17", petit: 2500, gros: 3000 },
  { commune: "YOPOUGON", quartier: "Yopougon KM 21", petit: 3000, gros: 3500 },
  { commune: "YOPOUGON", quartier: "Yopougon KM 22", petit: 3500, gros: 3500 },
  { commune: "YOPOUGON", quartier: "Yopougon KM 23", petit: 3500, gros: 3500 },
  // N'DOTRÉ
  { commune: "N'DOTRÉ", quartier: "N'Dotré", petit: 2000, gros: 3000 },
  // ANYAMA
  { commune: "ANYAMA", quartier: "Anyama Centre", petit: 2500, gros: 3000 },
  { commune: "ANYAMA", quartier: "Anyama Adjamé Blingué", petit: 2500, gros: 3000 },
  // GRAND-BASSAM
  { commune: "GRAND-BASSAM", quartier: "Grand-Bassam Centre", petit: 2500, gros: 2500 },
  { commune: "GRAND-BASSAM", quartier: "Grand-Bassam Quartier France", petit: 2500, gros: 2500 },
  { commune: "GRAND-BASSAM", quartier: "Grand-Bassam Moossou", petit: 2500, gros: 2500 },
  // BINGERVILLE
  { commune: "BINGERVILLE", quartier: "Bingerville Centre", petit: 2500, gros: 2500 },
  { commune: "BINGERVILLE", quartier: "Bingerville Mairie", petit: 2500, gros: 2500 },
  { commune: "BINGERVILLE", quartier: "Bingerville Aghien", petit: 2500, gros: 2500 },
  { commune: "BINGERVILLE", quartier: "Bingerville M'Badon", petit: 2500, gros: 2500 },
  // SONGON
  { commune: "SONGON", quartier: "Songon Agban", petit: 3000, gros: 3000 },
  { commune: "SONGON", quartier: "Songon Dagbe", petit: 3000, gros: 3000 },
  { commune: "SONGON", quartier: "Songon Centre", petit: 3000, gros: 3000 },
];

const normalize = (str: string): string =>
  str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/**
 * Recherche les frais de livraison par saisie libre
 */
export function getFees(input: string): DeliveryFeeRow | null {
  if (!input || input.trim().length < 2) return null;
  const q = normalize(input);

  // 1. Recherche exacte sur le quartier
  const exact = deliveryFees.find((row) => normalize(row.quartier) === q);
  if (exact) return exact;

  // 2. Recherche partielle sur le quartier
  const partial = deliveryFees.find((row) => normalize(row.quartier).includes(q));
  if (partial) return partial;

  // 3. Recherche partielle sur la commune
  const byCommune = deliveryFees.find((row) => normalize(row.commune).includes(q));
  if (byCommune) return byCommune;

  return null;
}

/**
 * Retourne toutes les suggestions correspondant à la saisie
 */
export function getSuggestions(input: string, limit = 8): DeliveryFeeRow[] {
  if (!input || input.trim().length < 2) return [];
  const q = normalize(input);
  return deliveryFees
    .filter(
      (row) =>
        normalize(row.quartier).includes(q) ||
        normalize(row.commune).includes(q)
    )
    .slice(0, limit);
}

/**
 * Calcule le montant final des frais selon le type de colis
 */
export function calculateFee(
  feesRow: DeliveryFeeRow | null,
  type: "petit" | "gros" = "petit",
  multiGros = false
): number | null {
  if (!feesRow) return null;
  const base = type === "gros" ? feesRow.gros : feesRow.petit;
  return multiGros && type === "gros" ? base + 500 : base;
}

/**
 * Retourne la liste unique et triée de toutes les communes
 */
export function getAllCommunes(): string[] {
  return [...new Set(deliveryFees.map((row) => row.commune))].sort();
}

/**
 * Retourne tous les quartiers d'une commune donnée
 */
export function getQuartiersByCommune(commune: string): DeliveryFeeRow[] {
  return deliveryFees.filter(
    (row) => normalize(row.commune) === normalize(commune)
  );
}
