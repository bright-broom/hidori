/** 用途別の紹介ページ（/for/…）と、そこから始めたときに入れておく時刻 */
export const occasions = {
  drinks: { times: ['19:00'], dates: ['2027-05-14', '2027-05-15', '2027-05-21'] },
  reunion: { times: ['18:00'], dates: ['2027-08-13', '2027-08-14', '2027-08-15'] },
  club: { times: ['13:00'], dates: ['2027-05-08', '2027-05-15', '2027-05-22'] },
} as const satisfies Record<string, { times: readonly string[]; dates: readonly string[] }>;
export type Occasion = keyof typeof occasions;
export const occasionNames = Object.keys(occasions) as Occasion[];
export const isOccasion = (value: string): value is Occasion => Object.hasOwn(occasions, value);
export const occasionPath = (name: Occasion) => `/for/${name}`;
