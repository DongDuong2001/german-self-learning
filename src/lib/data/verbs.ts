/** Present tense of the A1 verbs, in the order of PRONOUNS. Separable verbs include their prefix. */
export const PRONOUNS = ['ich', 'du', 'er / sie / es', 'wir', 'ihr', 'sie / Sie'] as const;

export interface Verb {
	inf: string;
	en: string;
	forms: [string, string, string, string, string, string];
}

const v = (inf: string, en: string, ...forms: Verb['forms']): Verb => ({ inf, en, forms });

export const VERBS: Verb[] = [
	v('sein', 'to be', 'bin', 'bist', 'ist', 'sind', 'seid', 'sind'),
	v('haben', 'to have', 'habe', 'hast', 'hat', 'haben', 'habt', 'haben'),
	v('werden', 'to become', 'werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'),
	v('machen', 'to do, to make', 'mache', 'machst', 'macht', 'machen', 'macht', 'machen'),
	v('gehen', 'to go', 'gehe', 'gehst', 'geht', 'gehen', 'geht', 'gehen'),
	v('kommen', 'to come', 'komme', 'kommst', 'kommt', 'kommen', 'kommt', 'kommen'),
	v('wohnen', 'to live', 'wohne', 'wohnst', 'wohnt', 'wohnen', 'wohnt', 'wohnen'),
	v('heißen', 'to be called', 'heiße', 'heißt', 'heißt', 'heißen', 'heißt', 'heißen'),
	v('lernen', 'to learn', 'lerne', 'lernst', 'lernt', 'lernen', 'lernt', 'lernen'),
	v('arbeiten', 'to work', 'arbeite', 'arbeitest', 'arbeitet', 'arbeiten', 'arbeitet', 'arbeiten'),
	v('kaufen', 'to buy', 'kaufe', 'kaufst', 'kauft', 'kaufen', 'kauft', 'kaufen'),
	v('trinken', 'to drink', 'trinke', 'trinkst', 'trinkt', 'trinken', 'trinkt', 'trinken'),
	v('essen', 'to eat', 'esse', 'isst', 'isst', 'essen', 'esst', 'essen'),
	v('fahren', 'to drive, to travel', 'fahre', 'fährst', 'fährt', 'fahren', 'fahrt', 'fahren'),
	v('sprechen', 'to speak', 'spreche', 'sprichst', 'spricht', 'sprechen', 'sprecht', 'sprechen'),
	v('lesen', 'to read', 'lese', 'liest', 'liest', 'lesen', 'lest', 'lesen'),
	v('sehen', 'to see', 'sehe', 'siehst', 'sieht', 'sehen', 'seht', 'sehen'),
	v('nehmen', 'to take', 'nehme', 'nimmst', 'nimmt', 'nehmen', 'nehmt', 'nehmen'),
	v('schlafen', 'to sleep', 'schlafe', 'schläfst', 'schläft', 'schlafen', 'schlaft', 'schlafen'),
	v('können', 'can, to be able to', 'kann', 'kannst', 'kann', 'können', 'könnt', 'können'),
	v('müssen', 'must, to have to', 'muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'),
	v('wollen', 'to want', 'will', 'willst', 'will', 'wollen', 'wollt', 'wollen'),
	v('dürfen', 'may, to be allowed to', 'darf', 'darfst', 'darf', 'dürfen', 'dürft', 'dürfen'),
	v('sollen', 'should, to be supposed to', 'soll', 'sollst', 'soll', 'sollen', 'sollt', 'sollen'),
	v('möchten', 'would like to', 'möchte', 'möchtest', 'möchte', 'möchten', 'möchtet', 'möchten'),
	v('aufstehen', 'to get up', 'stehe auf', 'stehst auf', 'steht auf', 'stehen auf', 'steht auf', 'stehen auf'),
	v('einkaufen', 'to go shopping', 'kaufe ein', 'kaufst ein', 'kauft ein', 'kaufen ein', 'kauft ein', 'kaufen ein'),
	v('anrufen', 'to phone', 'rufe an', 'rufst an', 'ruft an', 'rufen an', 'ruft an', 'rufen an')
];
