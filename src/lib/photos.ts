/**
 * Photos du site et de l'espace réunion : un seul registre (fichier, dimensions, cadrage, texte alternatif, crédit).
 * Toutes viennent de Wikimedia Commons, sous licence libre ; les crédits s'affichent dans les mentions légales.
 */
export interface Photo {
  src: string;
  w: number;
  h: number;
  /** Point d'intérêt gardé au recadrage (object-position). */
  focus: string;
  alt: { fr: string; en: string };
  credit: { title: string; author: string; license: string; licenseUrl: string; page: string };
}

const BY_SA_4 = { license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" };
const BY_2 = { license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/" };
const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;

export const PHOTOS = {
  groupe: {
    src: "/photos/groupe.jpg", w: 1800, h: 1080, focus: "50% 45%",
    alt: { fr: "Membres d'une association de femmes réunies, en tenue assortie", en: "Members of a women's association gathered in matching outfits" },
    credit: { title: "August Meeting", author: "Beendy234", ...BY_SA_4, page: commons("August_Meeting.jpg") },
  },
  marche: {
    src: "/photos/marche.jpg", w: 1800, h: 1215, focus: "45% 55%",
    alt: { fr: "Étals et parasols colorés au marché de Foumban, au Cameroun", en: "Stalls and colourful parasols at Foumban market, Cameroon" },
    credit: { title: "Cameroon - Foumban market", author: "Elin", ...BY_2, page: commons("Cameroon_-_Foumban_market.jpg") },
  },
  vendeuses: {
    src: "/photos/vendeuses.jpg", w: 1800, h: 829, focus: "55% 45%",
    alt: { fr: "Vendeuses d'avocats au marché de Mbouda, au Cameroun", en: "Avocado sellers at Mbouda market, Cameroon" },
    credit: { title: "Avocados Sellers in Mbouda - Cameroon", author: "Bediong", ...BY_SA_4, page: commons("Avocados_Sellers_in_Mbouda_-_Cameroon.jpg") },
  },
  clan: {
    src: "/photos/clan.jpg", w: 1800, h: 1200, focus: "50% 70%",
    alt: { fr: "Danse traditionnelle en tissu ndop, dans l'Ouest du Cameroun", en: "Traditional dance in ndop cloth, West Cameroon" },
    credit: { title: "Clan d'âge", author: "Prosper Pérez", ...BY_SA_4, page: commons("Clan_d%27%C3%A2ge.jpg") },
  },
} satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof PHOTOS;
export const PHOTO_KEYS = Object.keys(PHOTOS) as PhotoKey[];
