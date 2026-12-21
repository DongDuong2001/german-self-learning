// Original practice material in the shape of Goethe "Start Deutsch 1"; not real exam papers.
export interface Item {
	q: string;
	options: string[];
	/** index into options */
	answer: number;
	why: string;
	/** listening: what is read aloud, hidden until the answers are checked */
	audio?: string;
}

export interface Part {
	title: string;
	instruction: string;
	text?: string;
	items: Item[];
}

export interface MockTest {
	id: string;
	title: string;
	listening: Part[];
	reading: Part[];
	form: { text: string; fields: { label: string; accept: string[] }[] };
	message: { task: string; points: string[]; model: string };
	speaking: { title: string; instruction: string; prompts: { card: string; model: string }[] }[];
}

const RF = ['Richtig', 'Falsch'];
export const rf = (q: string, right: boolean, why: string, audio?: string): Item => ({ q, options: RF, answer: right ? 0 : 1, why, audio });
export const mc = (q: string, options: string[], answer: number, why: string, audio?: string): Item => ({ q, options, answer, why, audio });

const H1 = 'Nghe và chọn đáp án đúng.';
const H2 = 'Nghe thông báo. Câu sau đúng (Richtig) hay sai (Falsch)?';
const H3 = 'Nghe lời nhắn và chọn đáp án đúng.';
const L1 = 'Đọc thư. Câu sau đúng hay sai?';
const L2 = 'Bạn cần tìm thông tin. Trang nào phù hợp: a hay b?';
const L3 = 'Đọc biển báo. Câu sau đúng hay sai?';
const S1 = 'Tự giới thiệu theo các từ khóa.';
const S2 = 'Đặt một câu hỏi theo thẻ, rồi tự trả lời.';
const S3 = 'Nói một lời đề nghị theo thẻ, rồi đáp lại.';

const intro = (model: string) => ({
	title: 'Teil 1 · Sich vorstellen',
	instruction: S1,
	prompts: [{ card: 'Name · Alter · Land · Wohnort · Sprachen · Beruf · Hobby', model }]
});

export const TESTS: MockTest[] = [
	{
		id: 'a1-1',
		title: 'Modelltest 1 · Alltag',
		listening: [
			{
				title: 'Teil 1',
				instruction: H1,
				items: [
					mc('Was kostet der Pullover?', ['15 Euro', '19 Euro', '50 Euro'], 1, '"neunzehn Euro".', 'Entschuldigung, was kostet der Pullover? Heute nur neunzehn Euro.'),
					mc('Wann kommt der Mann?', ['um 3 Uhr', 'um 3:30 Uhr', 'um 4 Uhr'], 1, '"halb vier" = 3:30.', 'Wann kommst du? Ich komme um halb vier.'),
					mc('Was möchte die Frau trinken?', ['Kaffee', 'Tee', 'Wasser'], 1, 'Cô ấy nói "lieber einen Tee".', 'Möchten Sie einen Kaffee? Nein, danke. Lieber einen Tee, bitte.'),
					mc('Wie ist die Zimmernummer?', ['214', '241', '412'], 0, '"zweihundertvierzehn" = 214.', 'Wo ist das Büro von Herrn Klein? Im zweiten Stock, Zimmer zweihundertvierzehn.'),
					mc('Wie fährt der Mann zur Arbeit?', ['mit dem Auto', 'mit dem Bus', 'mit dem Fahrrad'], 2, '"Heute fahre ich Fahrrad".', 'Nimmst du den Bus? Nein, das Auto ist kaputt und der Bus ist zu voll. Heute fahre ich Fahrrad.'),
					mc('Wo ist die Brille?', ['auf dem Tisch', 'in der Tasche', 'im Auto'], 1, 'Brille ở trong túi.', 'Wo ist meine Brille? Auf dem Tisch? Nein, sie ist in deiner Tasche.')
				]
			},
			{
				title: 'Teil 2',
				instruction: H2,
				items: [
					rf('Der Zug nach Köln fährt heute von Gleis 5.', true, 'Đổi sang Gleis 5.', 'Achtung: Der Zug nach Köln fährt heute nicht von Gleis zwei, sondern von Gleis fünf.'),
					rf('Der Supermarkt schließt um 21 Uhr.', false, 'Đóng lúc 20 giờ.', 'Liebe Kunden, unser Supermarkt schließt heute um zwanzig Uhr.'),
					rf('Frau Berger soll zur Information kommen.', true, '"kommen Sie zur Information".', 'Frau Berger, bitte kommen Sie zur Information. Ihr Kind wartet dort.'),
					rf('Heute gibt es Obst billiger.', false, 'Giảm giá là bánh mì, không phải trái cây.', 'Heute im Angebot: Brot und Brötchen für nur einen Euro.')
				]
			},
			{
				title: 'Teil 3',
				instruction: H3,
				items: [
					mc('Wann ist der neue Termin?', ['Montag', 'Dienstag', 'Donnerstag'], 2, 'Dời sang Donnerstag.', 'Guten Tag, hier ist die Praxis Dr. Lang. Ihr Termin am Montag geht leider nicht. Kommen Sie bitte am Donnerstag um zehn Uhr.'),
					mc('Was soll Tom kaufen?', ['Milch', 'Eier', 'Käse'], 0, '"Kauf bitte Milch".', 'Hallo Tom, ich bin es. Kauf bitte Milch. Eier und Käse haben wir noch.'),
					mc('Wo treffen sie sich?', ['am Kino', 'am Bahnhof', 'im Café'], 2, '"im Café neben dem Kino".', 'Hi Anna, wir treffen uns nicht am Kino, sondern im Café neben dem Kino.'),
					mc('Wann kommt Herr Sommer?', ['heute', 'morgen', 'nächste Woche'], 1, '"erst morgen".', 'Hier Sommer. Mein Zug hat Probleme. Ich komme erst morgen.'),
					mc('Wie lange ist das Museum am Samstag offen?', ['bis 16 Uhr', 'bis 18 Uhr', 'bis 20 Uhr'], 1, 'Thứ Bảy đến 18 giờ.', 'Das Stadtmuseum ist von Dienstag bis Freitag bis sechzehn Uhr geöffnet, am Samstag bis achtzehn Uhr.')
				]
			}
		],
		reading: [
			{
				title: 'Teil 1',
				instruction: L1,
				text: 'Hallo Lukas,\nich habe jetzt eine neue Wohnung in Bremen. Sie ist klein, aber hell. Am Samstag mache ich eine Party. Kommst du? Die Party beginnt um 19 Uhr. Bring bitte nichts zu essen mit, nur gute Musik. Du kannst bei mir schlafen.\nViele Grüße\nJulia',
				items: [
					rf('Julia wohnt jetzt in Bremen.', true, '"eine neue Wohnung in Bremen".'),
					rf('Die Wohnung ist groß.', false, '"Sie ist klein".'),
					rf('Die Party ist am Samstag.', true, '"Am Samstag mache ich eine Party".'),
					rf('Lukas soll Essen mitbringen.', false, '"Bring bitte nichts zu essen mit".'),
					rf('Lukas kann bei Julia schlafen.', true, '"Du kannst bei mir schlafen".')
				]
			},
			{
				title: 'Teil 2',
				instruction: L2,
				items: [
					mc('Sie möchten am Abend Deutsch lernen.', ['a) sprachschule-nord.de: Deutschkurse Mo und Mi, 18–20 Uhr', 'b) lernhaus.de: Deutschkurse jeden Vormittag, 9–12 Uhr'], 0, 'Cần lớp buổi tối.'),
					mc('Sie suchen ein billiges Zimmer für eine Nacht.', ['a) hotel-park.de: Doppelzimmer ab 140 Euro', 'b) jugendherberge.de: Bett ab 22 Euro pro Nacht'], 1, '22 € rẻ hơn nhiều.'),
					mc('Sie wollen mit dem Zug nach Berlin fahren.', ['a) bahn.de: Fahrplan und Tickets für Züge', 'b) flug24.de: billige Flüge nach Berlin'], 0, 'Đi tàu, không bay.'),
					mc('Sie suchen Arbeit am Wochenende.', ['a) Bäckerei Voss sucht Verkäufer, Montag bis Freitag', 'b) Café Mond sucht Hilfe, Samstag und Sonntag'], 1, 'Cần việc cuối tuần.'),
					mc('Ihr Fahrrad ist kaputt.', ['a) rad-service.de: Wir reparieren Fahrräder', 'b) radwelt.de: Fahrradtouren am Sonntag'], 0, '"reparieren" = sửa chữa.')
				]
			},
			{
				title: 'Teil 3',
				instruction: L3,
				items: [
					rf('Auf einem Schild: "Rauchen verboten". Hier darf man rauchen.', false, '"verboten" = cấm.'),
					rf('An der Bäckerei: "Montags geschlossen". Am Montag kann man hier kein Brot kaufen.', true, 'Thứ Hai đóng cửa.'),
					rf('Im Haus: "Aufzug außer Betrieb. Bitte Treppe benutzen." Man muss zu Fuß gehen.', true, 'Thang máy hỏng, đi cầu thang.'),
					rf('Am Kino: "Kinder unter 12 Jahren frei". Ein Kind mit 14 Jahren zahlt nichts.', false, 'Chỉ dưới 12 tuổi được miễn phí.'),
					rf('An der Tür: "Bitte klingeln". Man muss laut rufen.', false, '"klingeln" = bấm chuông.')
				]
			}
		],
		form: {
			text: 'Ihre Freundin Mai Tran möchte einen Deutschkurs machen. Sie ist am 4. Mai 2001 geboren und kommt aus Vietnam. Sie wohnt in der Gartenstraße 12 in 50667 Köln. Sie kann nur am Abend lernen und bezahlt bar. Füllen Sie das Formular aus.',
			fields: [
				{ label: 'Familienname', accept: ['Tran'] },
				{ label: 'Geburtsland', accept: ['Vietnam'] },
				{ label: 'Postleitzahl', accept: ['50667'] },
				{ label: 'Kurszeit (Vormittag / Nachmittag / Abend)', accept: ['Abend', 'am Abend'] },
				{ label: 'Zahlung (bar / Karte)', accept: ['bar'] }
			]
		},
		message: {
			task: 'Ihr Freund Paul hat Sie zum Geburtstag eingeladen. Sie können nicht kommen. Schreiben Sie etwa 30 Wörter.',
			points: ['Cảm ơn lời mời', 'Vì sao bạn không đến được', 'Đề nghị một ngày khác'],
			model: 'Lieber Paul,\nvielen Dank für die Einladung. Leider kann ich am Samstag nicht kommen, denn ich muss arbeiten. Hast du am Sonntag Zeit? Dann trinken wir Kaffee.\nViele Grüße\nLinh'
		},
		speaking: [
			intro('Ich heiße Linh. Ich bin 22 Jahre alt. Ich komme aus Vietnam und wohne in Hanoi. Ich spreche Vietnamesisch, Englisch und ein bisschen Deutsch. Ich bin Studentin. Mein Hobby ist Lesen.'),
			{
				title: 'Teil 2 · Thema: Essen und Trinken',
				instruction: S2,
				prompts: [
					{ card: 'Frühstück', model: 'Was isst du zum Frühstück? – Ich esse Brot mit Ei.' },
					{ card: 'Lieblingsessen', model: 'Was ist dein Lieblingsessen? – Mein Lieblingsessen ist Pho.' },
					{ card: 'Kaffee', model: 'Trinkst du gern Kaffee? – Ja, ich trinke jeden Morgen Kaffee.' }
				]
			},
			{
				title: 'Teil 3 · Bitten',
				instruction: S3,
				prompts: [
					{ card: 'Fenster (mở cửa sổ)', model: 'Kannst du bitte das Fenster aufmachen? – Ja, gern.' },
					{ card: 'Stift (mượn bút)', model: 'Gib mir bitte einen Stift. – Hier, bitte.' },
					{ card: 'Wasser (xin nước)', model: 'Ich möchte bitte ein Glas Wasser. – Natürlich, sofort.' }
				]
			}
		]
	},
	{
		id: 'a1-2',
		title: 'Modelltest 2 · Reisen & Stadt',
		listening: [
			{
				title: 'Teil 1',
				instruction: H1,
				items: [
					mc('Wohin will der Mann?', ['zur Post', 'zum Bahnhof', 'zur Bank'], 1, '"Wie komme ich zum Bahnhof?"', 'Entschuldigung, wie komme ich zum Bahnhof? Gehen Sie geradeaus und dann links.'),
					mc('Was kostet die Fahrkarte?', ['2,60 Euro', '6,20 Euro', '16 Euro'], 0, '"zwei Euro sechzig".', 'Eine Fahrkarte bis zum Zentrum, bitte. Das macht zwei Euro sechzig.'),
					mc('Welche Buslinie fährt zum Zoo?', ['Linie 3', 'Linie 13', 'Linie 30'], 1, '"dreizehn" = 13.', 'Fährt dieser Bus zum Zoo? Nein, da müssen Sie die Linie dreizehn nehmen.'),
					mc('Wie ist das Wetter am Urlaubsort?', ['warm', 'kalt', 'es regnet'], 2, '"es regnet die ganze Zeit".', 'Wie ist euer Urlaub? Ist es warm? Leider nein, es regnet die ganze Zeit.'),
					mc('Wann fährt der Zug ab?', ['8:15 Uhr', '8:45 Uhr', '9:15 Uhr'], 1, '"Viertel vor neun" = 8:45.', 'Wann fährt unser Zug? Um Viertel vor neun.'),
					mc('Was hat die Frau vergessen?', ['den Pass', 'das Handy', 'den Koffer'], 0, '"Mein Pass ist zu Hause".', 'Hast du alles? Handy, Koffer? Ja, aber oh nein, mein Pass ist zu Hause!')
				]
			},
			{
				title: 'Teil 2',
				instruction: H2,
				items: [
					rf('Der Flug nach Wien hat Verspätung.', true, '"30 Minuten später".', 'Der Flug nach Wien startet heute dreißig Minuten später.'),
					rf('Die Fahrgäste sollen rechts aussteigen.', false, 'Xuống bên trái.', 'Nächster Halt: Hauptbahnhof. Bitte steigen Sie links aus.'),
					rf('Das Restaurant im Zug ist geöffnet.', true, '"ist jetzt geöffnet".', 'Liebe Fahrgäste, unser Bordrestaurant in Wagen sieben ist jetzt geöffnet.'),
					rf('Die Stadtführung beginnt um 11 Uhr.', false, 'Bắt đầu lúc 10 giờ.', 'Unsere Stadtführung beginnt um zehn Uhr am Rathaus.')
				]
			},
			{
				title: 'Teil 3',
				instruction: H3,
				items: [
					mc('Wann kommt Peter an?', ['um 17 Uhr', 'um 18 Uhr', 'um 19 Uhr'], 2, '"erst um neunzehn Uhr".', 'Hallo, hier Peter. Mein Zug hat Verspätung. Ich komme erst um neunzehn Uhr an.'),
					mc('Wie soll Eva zum Hotel fahren?', ['mit dem Taxi', 'mit der U-Bahn', 'mit dem Bus'], 1, '"Nimm die U-Bahn".', 'Eva, nimm nicht das Taxi, das ist teuer. Nimm die U-Bahn bis Marktplatz.'),
					mc('Welches Zimmer ist reserviert?', ['Einzelzimmer', 'Doppelzimmer', 'Familienzimmer'], 1, '"ein Doppelzimmer".', 'Hotel Sonne, guten Tag. Wir haben für Sie ein Doppelzimmer mit Frühstück reserviert.'),
					mc('Was ist kaputt?', ['die Dusche', 'die Heizung', 'der Fernseher'], 0, '"die Dusche funktioniert nicht".', 'Hier Zimmer zwölf. Die Dusche funktioniert nicht. Können Sie bitte kommen?'),
					mc('Wo ist der Schlüssel?', ['an der Rezeption', 'beim Nachbarn', 'unter der Matte'], 1, '"beim Nachbarn".', 'Willkommen! Ich bin nicht zu Hause. Der Schlüssel ist beim Nachbarn, Herrn Wolf.')
				]
			}
		],
		reading: [
			{
				title: 'Teil 1',
				instruction: L1,
				text: 'Liebe Oma,\nviele Grüße aus Hamburg! Wir sind seit Montag hier. Das Hotel ist schön und liegt im Zentrum. Gestern haben wir den Hafen gesehen. Heute gehen wir ins Museum, denn es regnet. Am Freitag fahren wir mit dem Zug nach Hause.\nDeine Sara',
				items: [
					rf('Sara ist in Hamburg.', true, '"Grüße aus Hamburg".'),
					rf('Das Hotel ist weit vom Zentrum.', false, '"liegt im Zentrum".'),
					rf('Sara hat schon den Hafen gesehen.', true, '"Gestern haben wir den Hafen gesehen".'),
					rf('Heute scheint die Sonne.', false, '"es regnet".'),
					rf('Am Freitag fahren sie mit dem Auto zurück.', false, 'Họ đi tàu.')
				]
			},
			{
				title: 'Teil 2',
				instruction: L2,
				items: [
					mc('Sie brauchen ein Auto für das Wochenende.', ['a) auto-miete.de: Mietwagen für einen Tag oder mehr', 'b) autohaus-kern.de: Neue Autos kaufen'], 0, 'Thuê (Miet-), không mua.'),
					mc('Sie möchten wissen, wie das Wetter morgen ist.', ['a) reise-welt.de: Urlaub am Meer', 'b) wetter.de: Das Wetter für heute und morgen'], 1, 'Cần dự báo thời tiết.'),
					mc('Sie wollen in Berlin mit Kindern etwas machen.', ['a) zoo-berlin.de: Tiere sehen, Spielplatz, Familienkarte', 'b) nachtclub.de: Musik und Tanz ab 18 Jahren'], 0, 'Phù hợp trẻ em.'),
					mc('Sie suchen ein vegetarisches Restaurant.', ['a) grillhaus.de: Fleisch und Wurst vom Grill', 'b) gruene-kueche.de: Essen ohne Fleisch'], 1, '"ohne Fleisch" = không thịt.'),
					mc('Sie brauchen am Sonntag Medikamente.', ['a) apotheke-am-markt.de: auch sonntags geöffnet', 'b) drogerie-fix.de: Montag bis Samstag'], 0, 'Cần mở Chủ nhật.')
				]
			},
			{
				title: 'Teil 3',
				instruction: L3,
				items: [
					rf('Am Parkplatz: "Parken nur für Hotelgäste". Jeder darf hier parken.', false, 'Chỉ khách của khách sạn.'),
					rf('Am Bahnhof: "Fahrkarten nur am Automaten". Am Schalter kann man keine Karten kaufen.', true, 'Chỉ mua ở máy.'),
					rf('Im Museum: "Fotografieren verboten". Man darf keine Fotos machen.', true, 'Cấm chụp ảnh.'),
					rf('An der Haltestelle: "Heute kein Busverkehr". Der Bus kommt in zehn Minuten.', false, 'Hôm nay không có xe buýt.'),
					rf('Im Hotel: "Frühstück von 7 bis 10 Uhr". Um 11 Uhr gibt es kein Frühstück mehr.', true, 'Kết thúc lúc 10 giờ.')
				]
			}
		],
		form: {
			text: 'Herr Nam Le bucht ein Hotelzimmer in München. Er kommt mit seiner Frau vom 3. bis 6. August. Sie möchten Frühstück. Er bezahlt mit Kreditkarte. Er kommt mit dem Zug. Füllen Sie das Formular aus.',
			fields: [
				{ label: 'Anzahl Personen', accept: ['2', 'zwei'] },
				{ label: 'Anzahl Nächte', accept: ['3', 'drei'] },
				{ label: 'Frühstück (ja / nein)', accept: ['ja'] },
				{ label: 'Zahlung', accept: ['Kreditkarte', 'mit Kreditkarte', 'Karte'] },
				{ label: 'Anreise mit', accept: ['Zug', 'dem Zug', 'Bahn'] }
			]
		},
		message: {
			task: 'Sie wollen im Sommer nach Dresden fahren. Schreiben Sie an die Touristeninformation. Etwa 30 Wörter.',
			points: ['Vì sao bạn viết', 'Hỏi thông tin khách sạn', 'Hỏi về điểm tham quan'],
			model: 'Sehr geehrte Damen und Herren,\nich möchte im Juli nach Dresden fahren. Haben Sie Informationen über billige Hotels? Was kann man in Dresden besichtigen? Vielen Dank.\nMit freundlichen Grüßen\nNam Le'
		},
		speaking: [
			intro('Mein Name ist Nam Le. Ich bin 30 Jahre alt, komme aus Vietnam und wohne jetzt in München. Ich spreche Vietnamesisch und etwas Deutsch. Ich bin Ingenieur. Ich reise gern.'),
			{
				title: 'Teil 2 · Thema: Reisen',
				instruction: S2,
				prompts: [
					{ card: 'Urlaub', model: 'Wohin fährst du im Urlaub? – Ich fahre ans Meer.' },
					{ card: 'Zug', model: 'Fährst du gern mit dem Zug? – Ja, sehr gern.' },
					{ card: 'Koffer', model: 'Was ist in deinem Koffer? – Kleidung und ein Buch.' }
				]
			},
			{
				title: 'Teil 3 · Bitten',
				instruction: S3,
				prompts: [
					{ card: 'Stadtplan (xin bản đồ)', model: 'Haben Sie bitte einen Stadtplan? – Ja, hier.' },
					{ card: 'Taxi (gọi taxi)', model: 'Rufen Sie mir bitte ein Taxi. – Gern, einen Moment.' },
					{ card: 'Foto (nhờ chụp ảnh)', model: 'Können Sie bitte ein Foto machen? – Ja, natürlich.' }
				]
			}
		]
	},
	{
		id: 'a1-3',
		title: 'Modelltest 3 · Arbeit & Freizeit',
		listening: [
			{
				title: 'Teil 1',
				instruction: H1,
				items: [
					mc('Was ist die Frau von Beruf?', ['Lehrerin', 'Ärztin', 'Verkäuferin'], 1, '"Ich bin Ärztin".', 'Sind Sie Lehrerin? Nein, ich bin Ärztin. Ich arbeite im Krankenhaus.'),
					mc('Wann hat der Mann frei?', ['Freitag', 'Samstag', 'Sonntag'], 0, '"am Freitag habe ich frei".', 'Arbeitest du am Freitag? Nein, am Freitag habe ich frei, aber am Samstag muss ich arbeiten.'),
					mc('Was macht die Frau gern?', ['schwimmen', 'tanzen', 'kochen'], 1, '"ich tanze lieber".', 'Gehst du gern schwimmen? Nicht so gern. Ich tanze lieber.'),
					mc('Wie alt ist das Kind?', ['6', '7', '16'], 0, 'Hôm nay vẫn 6 tuổi, mai mới 7.', 'Wie alt ist deine Tochter? Sie ist noch sechs, aber morgen wird sie sieben.'),
					mc('Wie viel Uhr ist es?', ['12:30', '13:30', '14:30'], 0, '"halb eins" = 12:30.', 'Wie spät ist es? Es ist halb eins. Zeit für die Mittagspause.'),
					mc('Was kauft der Mann?', ['eine Hose', 'ein Hemd', 'Schuhe'], 2, 'Anh ấy lấy giày.', 'Brauchen Sie ein Hemd oder eine Hose? Nein, ich suche Schuhe. Diese hier nehme ich.')
				]
			},
			{
				title: 'Teil 2',
				instruction: H2,
				items: [
					rf('Das Schwimmbad ist heute geschlossen.', true, '"bleibt heute geschlossen".', 'Liebe Besucher, das Schwimmbad bleibt heute wegen Reparaturen geschlossen.'),
					rf('Der Sportkurs findet in Raum 3 statt.', false, 'Chuyển sang Raum 8.', 'Der Sportkurs ist heute nicht in Raum drei, sondern in Raum acht.'),
					rf('Die Mitarbeiter sollen um 14 Uhr zur Besprechung kommen.', true, 'Họp lúc 14 giờ.', 'An alle Mitarbeiter: Die Besprechung beginnt um vierzehn Uhr. Bitte seien Sie pünktlich.'),
					rf('Das Konzert kostet nichts.', false, 'Vé 5 euro.', 'Heute Abend Konzert im Park! Eintritt nur fünf Euro.')
				]
			},
			{
				title: 'Teil 3',
				instruction: H3,
				items: [
					mc('Warum kommt Frau Koch nicht?', ['Sie ist krank.', 'Sie hat Urlaub.', 'Ihr Auto ist kaputt.'], 0, '"ich bin krank".', 'Guten Morgen, hier Koch. Ich kann heute nicht kommen, ich bin krank.'),
					mc('Wann ist das Fußballspiel?', ['Samstag, 15 Uhr', 'Sonntag, 15 Uhr', 'Sonntag, 17 Uhr'], 1, '"am Sonntag um fünfzehn Uhr".', 'Hi Ben, das Spiel ist nicht am Samstag, sondern am Sonntag um fünfzehn Uhr.'),
					mc('Was soll Lena mitbringen?', ['einen Salat', 'einen Kuchen', 'Getränke'], 2, '"Bring bitte Getränke mit".', 'Lena, Salat und Kuchen haben wir schon. Bring bitte Getränke mit.'),
					mc('Wen soll man anrufen?', ['den Chef', 'die Sekretärin', 'den Kunden'], 2, '"Rufen Sie bitte den Kunden an".', 'Herr Braun, der Chef ist nicht da. Rufen Sie bitte den Kunden Herrn Fischer an.'),
					mc('Wo ist der Kurs?', ['in der Schule', 'in der Bibliothek', 'im Rathaus'], 1, '"in der Bibliothek".', 'Unser Kochkurs ist diese Woche nicht in der Schule, sondern in der Bibliothek.')
				]
			}
		],
		reading: [
			{
				title: 'Teil 1',
				instruction: L1,
				text: 'Hallo Herr Schmidt,\nich kann morgen erst um 10 Uhr ins Büro kommen. Ich muss mit meinem Sohn zum Arzt. Die Besprechung mit Frau Wagner ist um 11 Uhr, da bin ich sicher da. Können Sie bitte die Papiere kopieren? Sie liegen auf meinem Schreibtisch.\nDanke und viele Grüße\nMaria Weber',
				items: [
					rf('Frau Weber kommt morgen später.', true, 'Đến lúc 10 giờ mới tới.'),
					rf('Frau Weber ist krank und muss zum Arzt.', false, 'Cô đưa con trai đi khám.'),
					rf('Die Besprechung ist um 10 Uhr.', false, 'Họp lúc 11 giờ.'),
					rf('Herr Schmidt soll etwas kopieren.', true, '"die Papiere kopieren".'),
					rf('Die Papiere liegen auf dem Schreibtisch von Frau Weber.', true, '"auf meinem Schreibtisch".')
				]
			},
			{
				title: 'Teil 2',
				instruction: L2,
				items: [
					mc('Sie möchten Gitarre spielen lernen.', ['a) musikschule-ton.de: Gitarrenkurse für Anfänger', 'b) musik-laden.de: Gitarren billig kaufen'], 0, 'Cần khóa học.'),
					mc('Sie suchen Arbeit als Fahrer.', ['a) fahrschule-blitz.de: Führerschein in 4 Wochen', 'b) jobs-stadt.de: Paketdienst sucht Fahrer'], 1, 'Tìm việc, không học lái.'),
					mc('Sie wollen am Sonntag wandern.', ['a) wanderclub.de: Jeden Sonntag Touren im Wald', 'b) schuh-online.de: Wanderschuhe'], 0, 'Cần chuyến đi bộ.'),
					mc('Sie möchten einen Film auf Deutsch sehen.', ['a) buchhaus.de: Bücher auf Deutsch', 'b) kino-central.de: Programm, alle Filme auf Deutsch'], 1, 'Xem phim thì vào rạp.'),
					mc('Ihr Computer ist kaputt.', ['a) pc-hilfe.de: Reparatur zu Hause', 'b) computerkurs.de: Lernen Sie Word und Excel'], 0, 'Cần sửa máy.')
				]
			},
			{
				title: 'Teil 3',
				instruction: L3,
				items: [
					rf('Im Büro: "Bitte Handys ausschalten". Hier soll man nicht telefonieren.', true, 'Phải tắt điện thoại.'),
					rf('Am Sportplatz: "Eintritt frei". Man muss bezahlen.', false, '"frei" = miễn phí.'),
					rf('An der Bibliothek: "Di–Fr 10–18 Uhr". Am Montag ist die Bibliothek offen.', false, 'Chỉ mở thứ Ba đến thứ Sáu.'),
					rf('Am Schwimmbad: "Hunde müssen draußen bleiben". Hunde dürfen nicht hinein.', true, 'Chó phải ở ngoài.'),
					rf('Im Café: "Bitte an der Theke bestellen". Man wartet am Tisch auf den Kellner.', false, 'Gọi món tại quầy.')
				]
			}
		],
		form: {
			text: 'Frau Anna Pham möchte Mitglied in einem Sportverein werden. Sie ist 25 Jahre alt, ledig und Studentin. Sie möchte Volleyball spielen und kann nur mittwochs. Füllen Sie das Formular aus.',
			fields: [
				{ label: 'Vorname', accept: ['Anna'] },
				{ label: 'Alter', accept: ['25', 'fünfundzwanzig'] },
				{ label: 'Familienstand (ledig / verheiratet)', accept: ['ledig'] },
				{ label: 'Sportart', accept: ['Volleyball'] },
				{ label: 'Trainingstag', accept: ['Mittwoch', 'mittwochs'] }
			]
		},
		message: {
			task: 'Sie sind krank und können nicht zum Deutschkurs kommen. Schreiben Sie an Ihre Lehrerin, Frau Meyer. Etwa 30 Wörter.',
			points: ['Vì sao bạn viết', 'Bao giờ bạn đi học lại', 'Hỏi bài tập về nhà'],
			model: 'Liebe Frau Meyer,\nich bin krank und kann heute nicht zum Kurs kommen. Am Montag komme ich wieder. Was sind die Hausaufgaben?\nViele Grüße\nAnna Pham'
		},
		speaking: [
			intro('Ich heiße Anna Pham und bin 25. Ich komme aus Vietnam und wohne in Leipzig. Ich spreche Vietnamesisch und Deutsch. Ich studiere Wirtschaft. In meiner Freizeit spiele ich Volleyball.'),
			{
				title: 'Teil 2 · Thema: Freizeit',
				instruction: S2,
				prompts: [
					{ card: 'Wochenende', model: 'Was machst du am Wochenende? – Ich treffe Freunde.' },
					{ card: 'Sport', model: 'Welchen Sport machst du? – Ich spiele Volleyball.' },
					{ card: 'Musik', model: 'Hörst du gern Musik? – Ja, ich höre gern Popmusik.' }
				]
			},
			{
				title: 'Teil 3 · Bitten',
				instruction: S3,
				prompts: [
					{ card: 'Wiederholen (nhờ nhắc lại)', model: 'Können Sie das bitte wiederholen? – Ja, natürlich.' },
					{ card: 'Langsam (nói chậm)', model: 'Sprechen Sie bitte langsam. – Ja, gern.' },
					{ card: 'Tür (đóng cửa)', model: 'Mach bitte die Tür zu. – Okay, sofort.' }
				]
			}
		]
	}
];

/** Form answers ignore case and extra spaces. */
export const matches = (input: string, accept: string[]) => {
	const norm = (s: string) => s.trim().replace(/\s+/g, ' ').toLocaleLowerCase('de');
	return accept.some((a) => norm(a) === norm(input));
};
