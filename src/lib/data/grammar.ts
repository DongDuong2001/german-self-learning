export interface Drill {
	question: string;
	options: string[];
	/** index into options */
	answer: number;
	why: string;
}

export interface Topic {
	id: string;
	title: string;
	summary: string;
	sections: { heading: string; text: string; examples: [de: string, vi: string][] }[];
	drills: Drill[];
}

export const toMarkdown = (topic: Topic) =>
	topic.sections
		.map((s) => `## ${s.heading}\n\n${s.text}\n\n${s.examples.map(([de, vi]) => `- **${de}** — ${vi}`).join('\n')}`)
		.join('\n\n');

export const TOPICS: Topic[] = [
	{
		id: 'alphabet',
		title: 'Alphabet & Umlaut',
		summary: 'Bảng chữ cái gồm 26 chữ, thêm ä, ö, ü và ß.',
		sections: [
			{
				heading: 'Umlaut',
				text: 'Hai chấm trên nguyên âm làm đổi âm và có thể đổi nghĩa hoặc số. ä gần giống "e"; ö: đọc "ê" với môi tròn; ü: đọc "i" với môi tròn.',
				examples: [['der Apfel → die Äpfel', 'quả táo → những quả táo'], ['schon / schön', 'đã / đẹp']]
			},
			{
				heading: 'ß và các tổ hợp âm',
				text: 'ß đọc như "s". ei đọc như "ai", ie đọc như "i" dài, eu và äu đọc như "oi". Đầu từ, sp và st đọc như "sp/st" với âm "s" uốn thành "sh".',
				examples: [['die Straße', 'con đường'], ['nein / nie', 'không / không bao giờ'], ['heute', 'hôm nay']]
			}
		],
		drills: [
			{ question: '"ie" trong "Liebe" đọc thế nào?', options: ['ai', 'i dài', 'oi'], answer: 1, why: 'ie = i dài; ei = ai.' },
			{ question: 'Số nhiều của "der Apfel" là gì?', options: ['die Apfel', 'die Äpfel', 'die Apfeln'], answer: 1, why: 'Số nhiều này chỉ thêm umlaut.' }
		]
	},
	{
		id: 'genus',
		title: 'Genus: der, die, das',
		summary: 'Mỗi danh từ có một giống. Hãy học danh từ cùng mạo từ.',
		sections: [
			{
				heading: 'Ba giống',
				text: 'der (đực), die (cái), das (trung). Giống ngữ pháp không phải lúc nào cũng theo nghĩa. Ở số nhiều, mạo từ xác định luôn là die. Danh từ luôn viết hoa.',
				examples: [['der Tisch', 'cái bàn'], ['die Lampe', 'cái đèn'], ['das Mädchen', 'cô bé']]
			},
			{
				heading: 'Dấu hiệu theo đuôi từ',
				text: 'Thường là die: -ung, -heit, -keit, -schaft, -ion. Thường là das: -chen, -lein. Phần lớn từ tận cùng bằng -e là die, nhưng có ngoại lệ (der Name). Từ ghép lấy giống của từ cuối.',
				examples: [['die Wohnung', 'căn hộ'], ['das Brötchen', 'bánh mì tròn nhỏ'], ['die Haustür (die Tür)', 'cửa nhà']]
			}
		],
		drills: [
			{ question: '___ Zeitung', options: ['der', 'die', 'das'], answer: 1, why: 'Đuôi -ung → die.' },
			{ question: '___ Häuschen', options: ['der', 'die', 'das'], answer: 2, why: 'Đuôi -chen → das.' },
			{ question: '___ Küchentisch (die Küche + der Tisch)', options: ['der', 'die', 'das'], answer: 0, why: 'Từ cuối là Tisch → der.' }
		]
	},
	{
		id: 'praesens',
		title: 'Präsens (thì hiện tại)',
		summary: 'Bỏ -en của động từ nguyên mẫu rồi thêm đuôi theo chủ ngữ.',
		sections: [
			{
				heading: 'Đuôi chia động từ: machen',
				text: 'ich -e, du -st, er/sie/es -t, wir -en, ihr -t, sie/Sie -en.',
				examples: [['ich mache, du machst, er macht', 'tôi làm, bạn làm, anh ấy làm'], ['wir machen, ihr macht, sie machen', 'chúng tôi, các bạn, họ làm']]
			},
			{
				heading: 'sein, haben và đổi nguyên âm',
				text: 'sein: bin, bist, ist, sind, seid, sind. haben: habe, hast, hat, haben, habt, haben. Một số động từ đổi nguyên âm ở du và er/sie/es: fahren → du fährst, sprechen → du sprichst.',
				examples: [['Ich bin Student.', 'Tôi là sinh viên.'], ['Er fährt nach Berlin.', 'Anh ấy đi Berlin.']]
			}
		],
		drills: [
			{ question: 'Du ___ Deutsch.', options: ['lerne', 'lernst', 'lernt'], answer: 1, why: 'du → -st.' },
			{ question: 'Er ___ Englisch.', options: ['sprecht', 'spricht', 'sprichst'], answer: 1, why: 'sprechen: e → i ở er/sie/es.' },
			{ question: 'Ihr ___ müde.', options: ['seid', 'sind', 'seit'], answer: 0, why: 'ihr seid. "seit" nghĩa là "từ khi".' }
		]
	},
	{
		id: 'trennbar',
		title: 'Trennbare Verben',
		summary: 'Động từ tách: tiền tố chạy về cuối câu.',
		sections: [
			{
				heading: 'Vị trí',
				text: 'Với aufstehen, anrufen, einkaufen…, phần động từ chia đứng ở vị trí thứ 2, tiền tố đứng cuối câu. Sau modal verb, động từ giữ nguyên, viết liền ở cuối.',
				examples: [['Ich stehe um 7 Uhr auf.', 'Tôi dậy lúc 7 giờ.'], ['Ich muss früh aufstehen.', 'Tôi phải dậy sớm.']]
			},
			{
				heading: 'Tiền tố không tách',
				text: 'be-, ge-, er-, ver-, zer-, ent-, emp-, miss- không bao giờ tách.',
				examples: [['Ich verstehe das.', 'Tôi hiểu điều đó.']]
			}
		],
		drills: [
			{ question: 'Er ruft seine Mutter ___.', options: ['an', 'ruft', 'anrufen'], answer: 0, why: 'anrufen → er ruft … an.' },
			{ question: 'Động từ nào KHÔNG tách?', options: ['einkaufen', 'bezahlen', 'mitkommen'], answer: 1, why: 'be- là tiền tố không tách.' }
		]
	},
	{
		id: 'kasus',
		title: 'Nominativ & Akkusativ',
		summary: 'Chủ ngữ ở Nominativ, tân ngữ trực tiếp ở Akkusativ.',
		sections: [
			{
				heading: 'Chỉ giống đực đổi',
				text: 'der → den, ein → einen, kein → keinen. die, das và số nhiều giữ nguyên.',
				examples: [['Der Hund ist groß.', 'Con chó thì to.'], ['Ich sehe den Hund.', 'Tôi nhìn thấy con chó.'], ['Ich habe eine Katze.', 'Tôi có một con mèo.']]
			},
			{
				heading: 'Khi nào dùng',
				text: 'Hỏi "Wer/Was?" để tìm chủ ngữ, "Wen/Was?" để tìm tân ngữ. Sau sein và werden vẫn là Nominativ. Sau für, ohne, durch, gegen, um là Akkusativ.',
				examples: [['Das ist ein Mann.', 'Đó là một người đàn ông.'], ['Das ist für den Lehrer.', 'Cái này cho thầy giáo.']]
			}
		],
		drills: [
			{ question: 'Ich kaufe ___ Apfel.', options: ['ein', 'einen', 'eine'], answer: 1, why: 'Apfel giống đực, tân ngữ → einen.' },
			{ question: 'Er ist ___ guter Arzt.', options: ['ein', 'einen'], answer: 0, why: 'Sau sein là Nominativ.' },
			{ question: 'Wir haben ___ Auto.', options: ['einen', 'eine', 'ein'], answer: 2, why: 'das Auto không đổi ở Akkusativ.' }
		]
	},
	{
		id: 'satzbau',
		title: 'Satzbau (trật tự câu)',
		summary: 'Câu trần thuật: động từ chia luôn ở vị trí thứ 2.',
		sections: [
			{
				heading: 'Vị trí số 2',
				text: 'Có thể đưa trạng ngữ lên đầu, khi đó chủ ngữ đứng ngay sau động từ.',
				examples: [['Ich lerne heute Deutsch.', 'Hôm nay tôi học tiếng Đức.'], ['Heute lerne ich Deutsch.', 'Hôm nay tôi học tiếng Đức.']]
			},
			{
				heading: 'Câu hỏi và khung câu',
				text: 'Câu hỏi có/không: động từ đứng đầu. W-Frage: từ hỏi, rồi động từ. Với modal verb, động từ nguyên mẫu đứng cuối.',
				examples: [['Kommst du mit?', 'Bạn đi cùng không?'], ['Wo wohnst du?', 'Bạn sống ở đâu?'], ['Ich kann gut kochen.', 'Tôi nấu ăn giỏi.']]
			}
		],
		drills: [
			{ question: 'Câu nào đúng?', options: ['Morgen ich gehe ins Kino.', 'Morgen gehe ich ins Kino.', 'Morgen gehe ins Kino ich.'], answer: 1, why: 'Động từ ở vị trí 2, chủ ngữ ngay sau.' },
			{ question: 'Câu nào đúng?', options: ['Ich will Deutsch lernen.', 'Ich will lernen Deutsch.'], answer: 0, why: 'Nguyên mẫu đứng cuối câu.' }
		]
	}
];
