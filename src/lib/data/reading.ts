import { mc, rf, type Part } from './mocktests.ts';

// 20 short A1 reading exercises of my own, 4 questions each; not real exam texts.
const I = 'Đọc văn bản. Với câu Richtig/Falsch, câu đó đúng hay sai? Với câu còn lại, chọn đáp án đúng.';
const part = (title: string, text: string, items: Part['items']): Part => ({ title, instruction: I, text, items });

export const READING: Part[] = [
	part(
		'Übung 1 · E-Mail an eine Freundin',
		'Hallo Anna,\nwie geht es dir? Mir geht es gut. Ich lerne jetzt Gitarre. Jeden Dienstag habe ich Unterricht, von 17 bis 18 Uhr. Am Wochenende spiele ich mit meinem Bruder. Er spielt Klavier. Hast du Lust, uns zu hören?\nLiebe Grüße\nTom',
		[
			rf('Tom lernt Gitarre.', true, '"Ich lerne jetzt Gitarre".'),
			rf('Der Unterricht ist am Mittwoch.', false, '"Jeden Dienstag" — thứ Ba.'),
			mc('Wie lange dauert der Unterricht?', ['30 Minuten', 'eine Stunde', 'zwei Stunden'], 1, '17–18 Uhr = 1 giờ.'),
			mc('Was spielt Toms Bruder?', ['Gitarre', 'Klavier', 'Geige'], 1, '"Er spielt Klavier".')
		]
	),
	part(
		'Übung 2 · Wohnungsanzeige',
		'Zu vermieten: 2-Zimmer-Wohnung, 55 m², Küche und Bad, Balkon. Miete: 520 Euro im Monat, ohne Nebenkosten. Ab 1. März frei. Keine Haustiere. Tel. 0151 / 234 567.',
		[
			rf('Die Wohnung hat zwei Zimmer.', true, '"2-Zimmer-Wohnung".'),
			rf('Man darf einen Hund mitbringen.', false, '"Keine Haustiere" — không nuôi thú cưng.'),
			mc('Wie viel kostet die Wohnung im Monat?', ['420 Euro', '520 Euro', '55 Euro'], 1, '"520 Euro im Monat"; 55 là diện tích (m²).'),
			mc('Ab wann ist die Wohnung frei?', ['ab 1. Januar', 'ab 1. März', 'ab 1. Mai'], 1, '"Ab 1. März".')
		]
	),
	part(
		'Übung 3 · Stundenplan Deutschkurs',
		'Deutschkurs A1 – Stundenplan\nMontag: 9.00–12.00 Uhr Grammatik\nMittwoch: 9.00–12.00 Uhr Sprechen\nFreitag: 9.00–11.00 Uhr Hören und Schreiben\nPause: um 10.30 Uhr, 15 Minuten.',
		[
			rf('Der Kurs ist dreimal pro Woche.', true, 'Thứ Hai, thứ Tư, thứ Sáu.'),
			rf('Am Mittwoch lernt man Grammatik.', false, 'Thứ Tư là Sprechen; Grammatik là thứ Hai.'),
			mc('Wann ist der Kurs am Freitag zu Ende?', ['um 10 Uhr', 'um 11 Uhr', 'um 12 Uhr'], 1, 'Freitag 9.00–11.00 Uhr.'),
			mc('Wie lange ist die Pause?', ['5 Minuten', '15 Minuten', '30 Minuten'], 1, '"15 Minuten".')
		]
	),
	part(
		'Übung 4 · Speisekarte',
		'Café Sonne\nFrühstück (8–11 Uhr): Brötchen mit Käse 3,50 € · Müsli mit Obst 4,20 € · Rührei mit Brot 5,00 €\nGetränke: Kaffee 2,80 € · Tee 2,50 € · Orangensaft 3,00 €\nMontags geschlossen.',
		[
			rf('Man kann um 12 Uhr frühstücken.', false, 'Frühstück chỉ đến 11 Uhr.'),
			rf('Der Kaffee kostet 2,80 Euro.', true, '"Kaffee 2,80 €".'),
			mc('Was kostet Müsli mit Obst?', ['3,50 €', '4,20 €', '5,00 €'], 1, '"Müsli mit Obst 4,20 €".'),
			mc('Wann ist das Café zu?', ['am Montag', 'am Sonntag', 'am Freitag'], 0, '"Montags geschlossen".')
		]
	),
	part(
		'Übung 5 · Zettel von Max',
		'Hallo Sara,\nich bin heute bis 20 Uhr an der Uni. Im Kühlschrank ist Suppe. Bitte kauf Brot und Milch, ich habe kein Geld mehr. Danke! Ich koche morgen für uns.\nMax',
		[
			rf('Max ist heute den ganzen Abend zu Hause.', false, '"bis 20 Uhr an der Uni".'),
			rf('Im Kühlschrank ist Suppe.', true, '"Im Kühlschrank ist Suppe".'),
			mc('Was soll Sara kaufen?', ['Brot und Milch', 'Suppe und Käse', 'Kaffee und Tee'], 0, '"Bitte kauf Brot und Milch".'),
			mc('Wer kocht morgen?', ['Sara', 'Max', 'niemand'], 1, '"Ich koche morgen für uns" — người viết là Max.')
		]
	),
	part(
		'Übung 6 · Einladung',
		'Liebe Familie Weber,\nunsere Tochter Lena wird am Samstag, den 14. Juni, sechs Jahre alt. Wir feiern im Garten, von 15 bis 18 Uhr. Es gibt Kuchen und Eis. Bitte sagen Sie bis Donnerstag, ob Ihr Sohn kommt.\nFamilie Braun',
		[
			rf('Lena wird sechs Jahre alt.', true, '"sechs Jahre alt".'),
			rf('Die Feier ist im Restaurant.', false, '"im Garten".'),
			mc('Wann beginnt die Feier?', ['um 14 Uhr', 'um 15 Uhr', 'um 18 Uhr'], 1, '"von 15 bis 18 Uhr".'),
			mc('Was soll Familie Weber bis Donnerstag tun?', ['Kuchen mitbringen', 'sagen, ob der Sohn kommt', 'Lena anrufen'], 1, '"Bitte sagen Sie bis Donnerstag, ob Ihr Sohn kommt".')
		]
	),
	part(
		'Übung 7 · Wetterbericht',
		'Das Wetter morgen: Im Norden regnet es den ganzen Tag, es sind nur 9 Grad. In der Mitte ist es bewölkt, aber trocken, 14 Grad. Im Süden scheint die Sonne, und es wird 21 Grad warm. Am Abend gibt es im Süden vielleicht Wind.',
		[
			rf('Im Norden regnet es.', true, '"Im Norden regnet es".'),
			rf('Im Süden ist es kalt.', false, 'Miền Nam nắng, 21 độ.'),
			mc('Wie warm ist es in der Mitte?', ['9 Grad', '14 Grad', '21 Grad'], 1, '"In der Mitte … 14 Grad".'),
			mc('Wo scheint morgen die Sonne?', ['im Norden', 'in der Mitte', 'im Süden'], 2, '"Im Süden scheint die Sonne".')
		]
	),
	part(
		'Übung 8 · Sprechzeiten beim Arzt',
		'Praxis Dr. Keller – Sprechzeiten\nMontag, Dienstag, Donnerstag: 8–12 Uhr und 15–18 Uhr\nMittwoch: 8–12 Uhr\nFreitag: 8–13 Uhr\nSamstag und Sonntag: geschlossen\nTermine bitte telefonisch: 040 / 55 66 77',
		[
			rf('Am Mittwochnachmittag ist die Praxis offen.', false, 'Thứ Tư chỉ 8–12 Uhr.'),
			rf('Man soll einen Termin telefonisch machen.', true, '"Termine bitte telefonisch".'),
			mc('Wann ist die Praxis am Freitag offen?', ['8–12 Uhr', '8–13 Uhr', '15–18 Uhr'], 1, '"Freitag: 8–13 Uhr".'),
			mc('An welchem Tag ist die Praxis zu?', ['am Freitag', 'am Dienstag', 'am Sonntag'], 2, '"Samstag und Sonntag: geschlossen".')
		]
	),
	part(
		'Übung 9 · Postkarte',
		'Liebe Oma,\nviele Grüße aus Spanien! Das Hotel ist schön und liegt direkt am Meer. Das Essen schmeckt super. Wir schwimmen jeden Tag und gehen abends in die Stadt. Nächsten Sonntag fliegen wir nach Hause. Bis bald!\nDein Felix',
		[
			rf('Felix ist in Spanien.', true, '"Grüße aus Spanien".'),
			rf('Das Hotel ist weit vom Meer.', false, '"direkt am Meer" — ngay cạnh biển.'),
			mc('Was macht Felix jeden Tag?', ['Er schwimmt.', 'Er arbeitet.', 'Er kocht.'], 0, '"Wir schwimmen jeden Tag".'),
			mc('Wann fliegt Felix nach Hause?', ['heute', 'nächsten Sonntag', 'morgen'], 1, '"Nächsten Sonntag fliegen wir nach Hause".')
		]
	),
	part(
		'Übung 10 · Stellenanzeige',
		'Supermarkt Frisch sucht Verkäufer/in\nArbeitszeit: Dienstag, Donnerstag und Freitag, 14 bis 20 Uhr (18 Stunden pro Woche)\nSie sind freundlich und sprechen etwas Deutsch.\nWir bieten: 11 Euro pro Stunde.\nBitte rufen Sie Frau Roth an: 030 / 12 34 56.',
		[
			rf('Man arbeitet am Montag.', false, 'Chỉ thứ Ba, thứ Năm, thứ Sáu.'),
			rf('Man muss freundlich sein.', true, '"Sie sind freundlich".'),
			mc('Wie viel Geld bekommt man pro Stunde?', ['9 Euro', '11 Euro', '14 Euro'], 1, '"11 Euro pro Stunde".'),
			mc('Wen soll man anrufen?', ['Frau Roth', 'Herrn Frisch', 'den Verkäufer'], 0, '"Bitte rufen Sie Frau Roth an".')
		]
	),
	part(
		'Übung 11 · Zugverbindung',
		'Zug nach München\nAbfahrt Frankfurt: 8.12 Uhr, Gleis 5\nAnkunft München: 11.40 Uhr\nIm Zug gibt es ein Restaurant.\nTicket: 49 Euro. Kinder bis 6 Jahre fahren frei.',
		[
			rf('Der Zug fährt von Gleis 5.', true, '"Gleis 5".'),
			rf('Ein Kind mit 5 Jahren braucht ein Ticket.', false, 'Trẻ đến 6 tuổi đi miễn phí.'),
			mc('Wann kommt der Zug in München an?', ['um 8.12 Uhr', 'um 11.40 Uhr', 'um 5.00 Uhr'], 1, '"Ankunft München: 11.40 Uhr".'),
			mc('Was gibt es im Zug?', ['ein Restaurant', 'ein Kino', 'ein Hotel'], 0, '"Im Zug gibt es ein Restaurant".')
		]
	),
	part(
		'Übung 12 · Im Kleidungsgeschäft',
		'Verkäuferin: Guten Tag, kann ich Ihnen helfen?\nKunde: Ja, ich suche eine Jacke. Größe M, bitte.\nVerkäuferin: Wir haben diese in Schwarz und in Blau. Sie kostet 59 Euro.\nKunde: Blau gefällt mir. Kann ich sie anprobieren?\nVerkäuferin: Natürlich. Die Kabinen sind dort links.',
		[
			rf('Der Kunde sucht eine Hose.', false, '"ich suche eine Jacke".'),
			rf('Die Jacke gibt es in zwei Farben.', true, 'Schwarz và Blau.'),
			mc('Wie viel kostet die Jacke?', ['49 Euro', '59 Euro', '95 Euro'], 1, '"Sie kostet 59 Euro".'),
			mc('Wo sind die Kabinen?', ['links', 'rechts', 'oben'], 0, '"dort links".')
		]
	),
	part(
		'Übung 13 · Der Weg zum Bahnhof',
		'Entschuldigung, wo ist der Bahnhof?\n– Gehen Sie hier geradeaus bis zur Ampel. Dann biegen Sie rechts ab. Nach 200 Metern sehen Sie links den Bahnhof. Er ist neben der Post. Zu Fuß braucht man ungefähr fünf Minuten.',
		[
			rf('Man geht zuerst geradeaus.', true, '"Gehen Sie hier geradeaus".'),
			rf('Der Bahnhof ist rechts.', false, '"sehen Sie links den Bahnhof".'),
			mc('Wo ist der Bahnhof?', ['neben der Post', 'neben der Schule', 'neben dem Park'], 0, '"Er ist neben der Post".'),
			mc('Wie lange geht man zu Fuß?', ['5 Minuten', '15 Minuten', '50 Minuten'], 0, '"ungefähr fünf Minuten".')
		]
	),
	part(
		'Übung 14 · Meine Familie',
		'Ich heiße Hanna und bin 34 Jahre alt. Ich bin verheiratet und habe zwei Kinder: einen Sohn und eine Tochter. Mein Sohn Jan ist acht, meine Tochter Mia ist vier. Mein Mann Peter arbeitet als Lehrer. Ich bin Krankenschwester und arbeite im Krankenhaus.',
		[
			rf('Hanna hat drei Kinder.', false, '"zwei Kinder".'),
			rf('Peter ist Lehrer.', true, '"Mein Mann Peter arbeitet als Lehrer".'),
			mc('Wie alt ist Mia?', ['4', '8', '34'], 0, '"meine Tochter Mia ist vier"; 8 là Jan, 34 là Hanna.'),
			mc('Was ist Hanna von Beruf?', ['Lehrerin', 'Krankenschwester', 'Verkäuferin'], 1, '"Ich bin Krankenschwester".')
		]
	),
	part(
		'Übung 15 · Stadtbibliothek',
		'Stadtbibliothek – Öffnungszeiten: Mo–Fr 10–19 Uhr, Sa 10–14 Uhr. Man kann Bücher drei Wochen leihen. Handys bitte leise stellen. Essen und Trinken ist nicht erlaubt. Der Ausweis kostet 10 Euro im Jahr.',
		[
			rf('Am Samstag ist die Bibliothek bis 14 Uhr offen.', true, '"Sa 10–14 Uhr".'),
			rf('Man darf in der Bibliothek essen.', false, '"Essen und Trinken ist nicht erlaubt".'),
			mc('Wie lange kann man ein Buch leihen?', ['eine Woche', 'drei Wochen', 'drei Monate'], 1, '"drei Wochen leihen".'),
			mc('Was kostet der Ausweis?', ['10 Euro im Jahr', '10 Euro im Monat', '3 Euro'], 0, '"10 Euro im Jahr".')
		]
	),
	part(
		'Übung 16 · SMS vom Friseur',
		'Hallo Frau Klein, hier ist Friseur Moda. Ihr Termin am Dienstag um 10 Uhr ist leider nicht möglich, denn ich bin krank. Können Sie am Mittwoch um 14 Uhr kommen? Bitte rufen Sie zurück: 0171 / 99 88 77. Danke!',
		[
			rf('Der Friseur ist krank.', true, '"ich bin krank".'),
			rf('Frau Klein soll eine E-Mail schreiben.', false, '"Bitte rufen Sie zurück" — gọi lại.'),
			mc('Wann war der erste Termin?', ['Dienstag um 10 Uhr', 'Mittwoch um 14 Uhr', 'Dienstag um 14 Uhr'], 0, '"Ihr Termin am Dienstag um 10 Uhr".'),
			mc('Welchen neuen Termin schlägt der Friseur vor?', ['Mittwoch, 14 Uhr', 'Dienstag, 14 Uhr', 'Mittwoch, 10 Uhr'], 0, '"am Mittwoch um 14 Uhr".')
		]
	),
	part(
		'Übung 17 · Mein Tag',
		'Ich stehe jeden Tag um 6.30 Uhr auf. Um 7 Uhr frühstücke ich: Brot mit Marmelade und Tee. Um 8 Uhr fahre ich mit dem Bus zur Arbeit. Mittags esse ich in der Kantine. Um 17 Uhr bin ich zu Hause. Am Abend sehe ich fern oder telefoniere mit meiner Mutter. Um 22 Uhr gehe ich ins Bett.',
		[
			rf('Die Person steht um 7 Uhr auf.', false, 'Dậy lúc 6.30; 7 Uhr là giờ ăn sáng.'),
			rf('Mittags isst die Person in der Kantine.', true, '"Mittags esse ich in der Kantine".'),
			mc('Wie fährt die Person zur Arbeit?', ['mit dem Bus', 'mit dem Auto', 'mit dem Fahrrad'], 0, '"fahre ich mit dem Bus".'),
			mc('Was macht die Person am Abend?', ['Sie lernt Deutsch.', 'Sie sieht fern oder telefoniert.', 'Sie geht einkaufen.'], 1, '"sehe ich fern oder telefoniere".')
		]
	),
	part(
		'Übung 18 · Angebote im Supermarkt',
		'Angebote diese Woche: Äpfel 1 kg – 2,49 € · Bananen 1 kg – 1,69 € · Milch 1 Liter – 0,99 € · Brot 500 g – 2,20 € · Käse 200 g – 2,79 €\nGültig von Montag bis Samstag.',
		[
			rf('Ein Kilo Bananen kostet 1,69 Euro.', true, '"Bananen 1 kg – 1,69 €".'),
			rf('Die Angebote gelten auch am Sonntag.', false, '"von Montag bis Samstag".'),
			mc('Was kostet am wenigsten?', ['Milch', 'Brot', 'Käse'], 0, 'Milch 0,99 € là giá thấp nhất.'),
			mc('Wie viel Käse bekommt man für 2,79 Euro?', ['100 g', '200 g', '500 g'], 1, '"Käse 200 g – 2,79 €".')
		]
	),
	part(
		'Übung 19 · Schwimmbad',
		'Schwimmbad Blau – Preise: Erwachsene 4 Euro, Kinder (6–14 Jahre) 2 Euro, Kinder unter 6 Jahren frei. Offen: täglich 9–21 Uhr. Dienstag ist Frauentag: Von 9 bis 12 Uhr dürfen nur Frauen kommen. Bitte duschen Sie vor dem Schwimmen!',
		[
			rf('Ein Kind mit 4 Jahren zahlt nichts.', true, '"unter 6 Jahren frei".'),
			rf('Das Schwimmbad ist nur am Wochenende offen.', false, '"täglich" — mỗi ngày.'),
			mc('Wie viel zahlt ein Mann am Mittwoch?', ['2 Euro', '4 Euro', '6 Euro'], 1, 'Người lớn 4 Euro; Frauentag chỉ áp dụng thứ Ba.'),
			mc('Wann dürfen am Dienstag nur Frauen schwimmen?', ['9–12 Uhr', '12–21 Uhr', 'den ganzen Tag'], 0, '"Von 9 bis 12 Uhr dürfen nur Frauen kommen".')
		]
	),
	part(
		'Übung 20 · Mail von der Chefin',
		'Liebe Kolleginnen und Kollegen,\nam Freitag ist unser Büro geschlossen, denn wir machen einen Ausflug nach Heidelberg. Wir treffen uns um 9 Uhr am Hauptbahnhof und fahren mit dem Zug. Das Mittagessen bezahlt die Firma. Wer nicht mitkommen kann, sagt bitte bis Mittwoch Bescheid.\nViele Grüße\nIhre Chefin',
		[
			rf('Das Büro ist am Freitag offen.', false, '"am Freitag ist unser Büro geschlossen".'),
			rf('Das Mittagessen müssen die Kollegen selbst bezahlen.', false, '"bezahlt die Firma" — công ty trả tiền.'),
			mc('Wo treffen sich alle?', ['am Hauptbahnhof', 'im Büro', 'in Heidelberg'], 0, '"Wir treffen uns um 9 Uhr am Hauptbahnhof".'),
			mc('Bis wann soll man Bescheid sagen?', ['bis Montag', 'bis Mittwoch', 'bis Freitag'], 1, '"bis Mittwoch Bescheid".')
		]
	)
];
