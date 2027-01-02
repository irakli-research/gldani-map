// Words that are covered with dots: the beginnings of the coarsest insults in Georgian, Russian and English, also in Latin letters.
// A word counts only when it begins with one of these, so that ordinary words with the same letters inside stay as they are.
const STEMS = [
  'ყლე', 'ყლის', 'ყლეობ', 'მუტელ', 'მუტლ', 'ტრაკ', 'ბოზ', 'ბოზიშვილ', 'ნაბოზარ', 'ნაბიჭვ', 'მოტყნ', 'მოვტყნ', 'მოგტყნ', 'გატყნ', 'ტყვნ', 'დედისტყვ', 'დედამოტყნ', 'პიდარ', 'პიდარასტ', 'ჩათლახ', 'ჩმორ', 'შობელძაღლ', 'გათხლეშ',
  'qleoba', 'yleo', 'mutel', 'nabozar', 'nabichv', 'motynu', 'movtynav', 'mogtynav', 'dedamotyn', 'pidaras', 'pidarast', 'chatlax', 'chatlakh', 'shobeldzagl',
  'хуй', 'хуе', 'хуё', 'хуя', 'пизд', 'ебат', 'ебан', 'ебал', 'ёбан', 'заеб', 'выеб', 'бляд', 'блят', 'сука', 'суки', 'пидор', 'пидар', 'мудак', 'мудил', 'гандон', 'чурк', 'хач',
  'fuck', 'motherfuck', 'shit', 'cunt', 'bitch', 'asshole', 'faggot', 'nigger', 'nigga', 'whore', 'retard',
];
/** Ordinary words that begin the same way */
const FINE = ['ბოზბაშ', 'ტრაკტორ', 'ტრაკტატ', 'ხაჩაპურ', 'хачапур', 'хачик', 'хачат', 'хачид', 'сукин', 'shitake', 'shiitake', 'mutely'];
const LOOKS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', '@': 'a', $: 's' };
/** Without doubled letters, small, with digits that stand for letters read as letters */
export const plain = (w) => w.toLowerCase().replace(/[013458@$]/g, (c) => LOOKS[c] || c).replace(/(.)\1+/gu, '$1');
const list = STEMS.map(plain), fine = FINE.map(plain);
export const coarse = (w) => { const p = plain(w); return !fine.some((f) => p.startsWith(f)) && list.some((s) => p.startsWith(s)); };
/** The text with such words covered: the first letter stays */
export const cover = (text) => text.replace(/[\p{L}\p{M}\d@$]+/gu, (w) => (/\p{L}/u.test(w) && coarse(w) ? [...w].map((c, i) => (i ? '•' : c)).join('') : w));
