/** Search key: ignores case, umlauts and Vietnamese tone marks. */
export const fold = (s: string) =>
	s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
