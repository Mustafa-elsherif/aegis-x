import type { Lang } from "./i18n";

/** Copy for the entry page, in the five interface languages: "en|ar|fr|de|it". */
const story = {
  where:
    "Cairo · independent research software|القاهرة · برنامج بحثي مستقل|Le Caire · logiciel de recherche indépendant|Kairo · unabhängige Forschungssoftware|Il Cairo · software di ricerca indipendente",
  headline:
    "Every emergency starts with somebody describing it.|كل حادث يبدأ بشخص يصف ما رآه.|Chaque urgence commence par quelqu’un qui la décrit.|Jeder Notfall beginnt damit, dass jemand ihn beschreibt.|Ogni emergenza comincia con qualcuno che la descrive.",
  lede:
    "AEGIS X turns that description into a brief the dispatcher can act on, then works out the danger on the real streets around it. Every number it prints carries the source it came from.|يحوّل AEGIS X هذا الوصف إلى ملخّص يستطيع عامل الطوارئ التصرّف بناءً عليه، ثم يحسب الخطر على الشوارع الحقيقية المحيطة به. وكل رقم يظهر هنا مقترن بمصدره.|AEGIS X transforme cette description en un résumé exploitable par le centre d’appels, puis calcule le danger sur les rues réelles alentour. Chaque chiffre affiché porte sa source.|AEGIS X macht aus dieser Beschreibung eine Meldung, mit der die Leitstelle arbeiten kann, und berechnet die Gefahr auf den tatsächlichen Straßen ringsum. Jede Zahl trägt ihre Quelle.|AEGIS X trasforma quella descrizione in una scheda su cui la centrale può agire, poi calcola il pericolo sulle strade reali intorno. Ogni numero riporta la sua fonte.",
  openCall:
    "Prepare a call brief|جهّز ملخّص المكالمة|Préparer un résumé d’appel|Meldung vorbereiten|Prepara la scheda della chiamata",
  openDemo:
    "Open the Cairo exercise|افتح تمرين القاهرة|Ouvrir l’exercice du Caire|Kairo-Übung öffnen|Apri l’esercitazione del Cairo",
  callFirst:
    "In danger? Call first.|في خطر؟ اتصل أولًا.|En danger ? Appelez d’abord.|In Gefahr? Erst anrufen.|In pericolo? Chiama prima.",
  callNever:
    "AEGIS X reaches no agency and sends no alert. Use these numbers in Egypt, or your local ones elsewhere.|لا يتصل AEGIS X بأي جهة ولا يرسل أي بلاغ. استخدم هذه الأرقام داخل مصر، أو أرقام بلدك خارجها.|AEGIS X ne contacte aucun service et n’envoie aucune alerte. Utilisez ces numéros en Égypte, les vôtres ailleurs.|AEGIS X alarmiert keine Stelle und sendet keine Meldung. In Ägypten diese Nummern, sonst die örtlichen.|AEGIS X non contatta alcun servizio e non invia allarmi. In Egitto usa questi numeri, altrove quelli locali.",

  callTitle:
    "You make the call. This prepares the words.|أنت من يتصل. وهذا يرتّب لك الكلمات.|C’est vous qui appelez. Ceci prépare les mots.|Sie rufen an. Das hier legt die Worte zurecht.|La chiamata la fai tu. Qui si preparano le parole.",
  callBody:
    "Write or say what you noticed. AEGIS X lays it out in the order a dispatcher asks for it — where, what, which substance, how many hurt — and marks plainly what you are sure of and what you are not. The draft stays in your tab until you read it out.|اكتب أو قل ما لاحظته. يرتّبه AEGIS X بالترتيب الذي يسأل به عامل الطوارئ: أين، وماذا، وأي مادة، وكم مصابًا، ويميّز بوضوح ما أنت متأكد منه عمّا لست متأكدًا منه. وتبقى المسودة في تبويبك حتى تقرأها بصوتك.|Écrivez ou dictez ce que vous avez remarqué. AEGIS X le met dans l’ordre où l’opérateur le demande — où, quoi, quelle substance, combien de blessés — et distingue clairement le certain de l’incertain. Le brouillon reste dans votre onglet jusqu’à ce que vous le lisiez.|Schreiben oder diktieren Sie, was Sie bemerkt haben. AEGIS X ordnet es so, wie die Leitstelle fragt — wo, was, welcher Stoff, wie viele Verletzte — und trennt klar Sicheres von Unsicherem. Der Entwurf bleibt in Ihrem Tab, bis Sie ihn vorlesen.|Scrivi o detta ciò che hai notato. AEGIS X lo mette nell’ordine in cui la centrale lo chiede — dove, cosa, quale sostanza, quanti feriti — e distingue con chiarezza il certo dall’incerto. La bozza resta nella tua scheda finché non la leggi.",
  exercise:
    "Fictional exercise, run offline by this engine|تمرين خيالي، نُفِّذ دون اتصال بنفس المحرّك|Exercice fictif, exécuté hors ligne par ce moteur|Fiktive Übung, offline von dieser Maschine gerechnet|Esercitazione immaginaria, eseguita offline da questo motore",
  mapTitle:
    "A diesel tanker burns on 6th October Bridge|ناقلة سولار تحترق على كوبري ٦ أكتوبر|Un camion-citerne de gazole brûle sur le pont du 6-Octobre|Ein Dieseltankwagen brennt auf der Brücke des 6. Oktober|Un’autocisterna di gasolio brucia sul ponte 6 Ottobre",
  mapBody:
    "Thirty thousand litres, twenty people hurt. The engine models the fire, counts who lives inside each ring, closes the roads that cross it and places the injured in hospitals over the road network.|ثلاثون ألف لتر وعشرون مصابًا. يحسب المحرّك الحريق، ويُحصي من يسكن داخل كل نطاق، ويغلق الطرق التي تعبره، ويوزّع المصابين على المستشفيات عبر شبكة الطرق.|Trente mille litres, vingt blessés. Le moteur modélise le feu, compte les habitants de chaque anneau, ferme les routes qui le traversent et répartit les blessés entre les hôpitaux sur le réseau routier.|Dreißigtausend Liter, zwanzig Verletzte. Die Maschine rechnet das Feuer, zählt die Bewohner jedes Rings, sperrt die kreuzenden Straßen und verteilt die Verletzten über das Straßennetz auf Krankenhäuser.|Trentamila litri, venti feriti. Il motore calcola l’incendio, conta chi abita dentro ogni anello, chiude le strade che lo attraversano e distribuisce i feriti negli ospedali lungo la rete stradale.",
  red: "Red zone|المنطقة الحمراء|Zone rouge|Rote Zone|Zona rossa",
  fromTanker:
    "from the tanker|من الناقلة|depuis le camion|vom Tankwagen|dall’autocisterna",
  residents:
    "Residents in the outer ring|السكان داخل النطاق الخارجي|Habitants de l’anneau extérieur|Bewohner im äußeren Ring|Residenti nell’anello esterno",
  segments:
    "Road segments closed|مقاطع طرق مغلقة|Tronçons fermés|Gesperrte Abschnitte|Tratti chiusi",
  patients:
    "Injured placed|مصابون موزَّعون|Blessés répartis|Verletzte zugewiesen|Feriti assegnati",
  hospitalsWord:
    "across {n} hospitals|على {n} مستشفيات|dans {n} hôpitaux|auf {n} Krankenhäuser|in {n} ospedali",
  care:
    "To definitive care|حتى الرعاية النهائية|Jusqu’aux soins définitifs|Bis zur Versorgung|Alle cure definitive",
  minutes: "min|دقيقة|min|Min|min",
  metres: "m|م|m|m|m",
  keyRed:
    "Red: protected crews only|الأحمر: الأطقم المحمية فقط|Rouge : équipes protégées seulement|Rot: nur geschützte Kräfte|Rosso: solo squadre protette",
  keyOrange:
    "Orange: clear the area|البرتقالي: إخلاء المنطقة|Orange : évacuer|Orange: Bereich räumen|Arancione: sgomberare",
  keyYellow:
    "Yellow: stay indoors|الأصفر: البقاء داخل المباني|Jaune : rester à l’intérieur|Gelb: drinnen bleiben|Giallo: restare al chiuso",
  mapSource:
    "Streets, hospitals and residents from the installed Cairo twin; weather from the fallback values this run recorded.|الشوارع والمستشفيات والسكان من نسخة القاهرة المثبّتة، والطقس من القيم الاحتياطية التي سجّلها هذا التشغيل.|Rues, hôpitaux et habitants depuis le jumeau du Caire installé ; météo depuis les valeurs de repli enregistrées par cette exécution.|Straßen, Krankenhäuser und Bewohner aus dem installierten Kairo-Zwilling; Wetter aus den Ersatzwerten dieses Laufs.|Strade, ospedali e residenti dal gemello del Cairo installato; meteo dai valori di ripiego registrati in questa esecuzione.",
  open: "Open the full analysis|افتح التحليل الكامل|Ouvrir l’analyse complète|Vollständige Analyse öffnen|Apri l’analisi completa",

  gatesTitle:
    "Eleven agents. Three gates. Nothing unsourced gets through.|أحد عشر وكيلًا، وثلاثة حواجز، ولا يمرّ رقم بلا مصدر.|Onze agents. Trois barrières. Rien sans source ne passe.|Elf Agenten. Drei Schranken. Nichts ohne Quelle kommt durch.|Undici agenti. Tre barriere. Nulla senza fonte passa.",
  gatesBody:
    "A language model reads the report and writes the messages. Every distance, head count, travel time and score comes from a published model or from road data and is written to a ledger with its source. At each gate an independent Guardian compares the work with that ledger, and sends it back when something has no source.|يقرأ نموذج لغوي البلاغ ويكتب الرسائل. أما كل مسافة وعدد سكان وزمن وصول ودرجة ترتيب فتأتي من نموذج منشور أو من بيانات الطرق، وتُدوَّن في سجل مع مصدرها. وعند كل حاجز يقارن حارسٌ مستقل العمل بهذا السجل، ويعيده إذا وجد شيئًا بلا مصدر.|Un modèle de langage lit le signalement et rédige les messages. Chaque distance, population, temps de trajet et score vient d’un modèle publié ou des données routières et est inscrit au registre avec sa source. À chaque barrière, un Gardien indépendant compare le travail au registre et le renvoie si une source manque.|Ein Sprachmodell liest die Meldung und schreibt die Nachrichten. Jede Entfernung, Einwohnerzahl, Fahrzeit und Bewertung stammt aus einem veröffentlichten Modell oder aus Straßendaten und wird mit ihrer Quelle ins Protokoll geschrieben. An jeder Schranke vergleicht ein unabhängiger Wächter die Arbeit damit und weist sie zurück, wenn eine Quelle fehlt.|Un modello linguistico legge la segnalazione e scrive i messaggi. Ogni distanza, popolazione, tempo di percorrenza e punteggio viene da un modello pubblicato o dai dati stradali ed è scritto nel registro con la sua fonte. A ogni barriera un Guardiano indipendente confronta il lavoro con il registro e lo rimanda indietro se manca una fonte.",
  runLabel:
    "One recorded run, agent by agent|تشغيل مسجَّل واحد، وكيلًا وكيلًا|Une exécution enregistrée, agent par agent|Ein aufgezeichneter Lauf, Agent für Agent|Un’esecuzione registrata, agente per agente",
  passed: "passed|اجتاز|passée|bestanden|superata",
  total:
    "Eleven agents end to end|أحد عشر وكيلًا من البداية للنهاية|Onze agents de bout en bout|Elf Agenten von Anfang bis Ende|Undici agenti dall’inizio alla fine",
  gate1:
    "Is the record what the report says?|هل السجل مطابق لما ورد في البلاغ؟|Le dossier correspond-il au signalement ?|Entspricht die Akte der Meldung?|La scheda corrisponde alla segnalazione?",
  gate2:
    "Does every number match its calculation?|هل كل رقم مطابق لحسابه؟|Chaque chiffre correspond-il à son calcul ?|Stimmt jede Zahl mit ihrer Berechnung?|Ogni numero corrisponde al suo calcolo?",
  gate3:
    "Can the plan be carried out on these roads?|هل يمكن تنفيذ الخطة على هذه الطرق؟|Le plan est-il réalisable sur ces routes ?|Ist der Plan auf diesen Straßen umsetzbar?|Il piano è realizzabile su queste strade?",

  proofTitle:
    "Checked, not claimed|مُختبَر، لا مُدّعى|Vérifié, pas affirmé|Geprüft, nicht behauptet|Verificato, non dichiarato",
  proof1Title:
    "Five recorded incidents|خمسة حوادث موثّقة|Cinq incidents documentés|Fünf dokumentierte Vorfälle|Cinque incidenti documentati",
  proof1:
    "Each one replayed end to end from its public timeline. The type of hazard was right in all five, and fourteen of fifteen gates passed. In Majiya the open data holds no hospital, so the plan was returned instead of approved.|أُعيد تشغيل كل حادث من بدايته إلى نهايته انطلاقًا من تسلسله الزمني المنشور. نوع الخطر كان صحيحًا في الخمسة جميعًا، واجتاز أربعة عشر حاجزًا من خمسة عشر. وفي ماجيا لا تتضمّن البيانات المفتوحة أي مستشفى، فأُعيدت الخطة بدل اعتمادها.|Chacun rejoué de bout en bout depuis sa chronologie publique. Le type de danger était juste dans les cinq cas et quatorze barrières sur quinze ont été franchies. À Majiya, les données ouvertes ne contiennent aucun hôpital : le plan a été renvoyé.|Jeder vollständig aus seiner öffentlichen Chronologie nachgespielt. Die Gefahrenart stimmte in allen fünf Fällen, vierzehn von fünfzehn Schranken wurden passiert. In Majiya enthalten die offenen Daten kein Krankenhaus, daher ging der Plan zurück.|Ognuno rieseguito dall’inizio alla fine dalla sua cronologia pubblica. Il tipo di pericolo era giusto in tutti e cinque e quattordici barriere su quindici sono state superate. A Majiya i dati aperti non hanno ospedali, quindi il piano è stato rimandato.",
  proof2Title:
    "Physics against worked examples|فيزياء مقارنة بأمثلة محلولة|Physique comparée à des exemples résolus|Physik gegen gerechnete Beispiele|Fisica a confronto con esempi risolti",
  proof2:
    "Pool fire, fireball, jet fire, blast overpressure and a Gaussian plume, each checked against the published example it comes from, within ten per cent.|حريق البركة وكرة اللهب والحريق النفّاث وضغط الانفجار والعمود الغاوسي، كلٌّ منها مُقارَن بالمثال المنشور الذي جاء منه ضمن عشرة بالمئة.|Feu de nappe, boule de feu, feu torche, surpression et panache gaussien, chacun vérifié à dix pour cent près contre l’exemple publié dont il provient.|Lachenbrand, Feuerball, Fackelbrand, Explosionsüberdruck und Gaußfahne, jeweils auf zehn Prozent genau gegen das veröffentlichte Beispiel geprüft.|Incendio di pozza, sfera di fuoco, jet fire, sovrappressione e pennacchio gaussiano, ciascuno verificato entro il dieci per cento rispetto all’esempio pubblicato.",
  proof3Title:
    "Built to be operated|مبني ليُشغَّل فعليًا|Conçu pour être exploité|Für den Betrieb gebaut|Costruito per essere gestito",
  proof3:
    "One container, a health check, tests on every push and a 512 MB hosting target. The whole Cairo analysis above ran offline, with no model and no network.|حاوية واحدة، وفحص صحة، واختبارات مع كل دفعة، وهدف استضافة بحجم 512 ميجابايت. وتحليل القاهرة أعلاه جرى دون اتصال، بلا نموذج لغوي وبلا شبكة.|Un conteneur, un contrôle de santé, des tests à chaque envoi et une cible d’hébergement de 512 Mo. L’analyse du Caire ci-dessus s’est faite hors ligne, sans modèle ni réseau.|Ein Container, ein Health-Check, Tests bei jedem Push und 512 MB Hosting-Ziel. Die Kairo-Analyse oben lief offline, ohne Modell und ohne Netz.|Un container, un health check, test a ogni push e un obiettivo di hosting da 512 MB. L’analisi del Cairo qui sopra è avvenuta offline, senza modello e senza rete.",

  limitsTitle:
    "What it will not do|ما لا يفعله|Ce qu’il ne fait pas|Was es nicht tut|Che cosa non fa",
  limit1:
    "It dispatches nobody. No agency receives anything from this service, and a person decides every step.|لا يرسل أحدًا. لا تتلقّى أي جهة شيئًا من هذه الخدمة، والقرار في كل خطوة لإنسان.|Il n’envoie personne. Aucun service ne reçoit rien d’ici, et une personne décide à chaque étape.|Es alarmiert niemanden. Keine Stelle erhält etwas von hier, und ein Mensch entscheidet jeden Schritt.|Non invia nessuno. Nessun servizio riceve nulla da qui e una persona decide ogni passo.",
  limit2:
    "The physics is screening-level: published correlations, not a fluid simulation. Zones are planning distances, never a measured boundary.|الفيزياء للفرز الأوّلي: علاقات منشورة لا محاكاة موائع. والمناطق مسافات تخطيط، لا حدود مقيسة.|La physique est de niveau criblage : corrélations publiées, pas une simulation des fluides. Les zones sont des distances de planification, jamais une limite mesurée.|Die Physik ist Screening-Niveau: veröffentlichte Korrelationen, keine Strömungssimulation. Zonen sind Planungsabstände, keine gemessenen Grenzen.|La fisica è di screening: correlazioni pubblicate, non una simulazione fluidodinamica. Le zone sono distanze di pianificazione, mai un confine misurato.",
  limit3:
    "Coverage is six installed city snapshots. Hospital capacity in open data is an estimate, and the plan says so on every line.|التغطية ست نسخ مدن مثبّتة. وسعة المستشفيات في البيانات المفتوحة تقدير، والخطة تذكر ذلك في كل سطر.|La couverture est de six instantanés de villes installés. La capacité hospitalière en données ouvertes est une estimation, et le plan le dit à chaque ligne.|Abgedeckt sind sechs installierte Stadt-Snapshots. Krankenhauskapazität aus offenen Daten ist geschätzt, und der Plan sagt das in jeder Zeile.|La copertura è di sei istantanee di città installate. La capacità ospedaliera nei dati aperti è una stima, e il piano lo dichiara in ogni riga.",
  limit4:
    "Drafts stay in the tab. Nothing is uploaded, and refreshing clears the page.|المسودّات تبقى في التبويب. لا شيء يُرفَع، وتحديث الصفحة يمسحها.|Les brouillons restent dans l’onglet. Rien n’est téléversé et l’actualisation efface la page.|Entwürfe bleiben im Tab. Nichts wird hochgeladen, und Neuladen löscht die Seite.|Le bozze restano nella scheda. Nulla viene caricato e il ricaricamento cancella la pagina.",

  endTitle:
    "Run it on a report of your own.|شغّله على بلاغ من عندك.|Lancez-le sur votre propre signalement.|Starten Sie es mit einer eigenen Meldung.|Provalo su una tua segnalazione.",
  endBody:
    "The exercise is fictional and safe to explore. The console takes a real location and a written report, and shows its working at every step.|التمرين خيالي وآمن للاستكشاف. أما لوحة التحليل فتأخذ موقعًا حقيقيًا وبلاغًا مكتوبًا، وتعرض خطواتها كاملة.|L’exercice est fictif et sans risque. La console accepte un lieu réel et un signalement écrit, et montre son raisonnement à chaque étape.|Die Übung ist fiktiv und gefahrlos. Die Konsole nimmt einen echten Ort und eine geschriebene Meldung und zeigt jeden Rechenschritt.|L’esercitazione è immaginaria e sicura. La console accetta un luogo reale e una segnalazione scritta, e mostra ogni passaggio.",
  results: "Read the evaluation|اقرأ التقييم|Lire l’évaluation|Auswertung lesen|Leggi la valutazione",
  code: "Source code|الكود المصدري|Code source|Quellcode|Codice sorgente",
  credit:
    "Designed, built and maintained by Mustafa ElSherif.|تصميم وبناء وصيانة: مصطفى الشريف.|Conçu, développé et maintenu par Mustafa ElSherif.|Entworfen, gebaut und gepflegt von Mustafa ElSherif.|Progettato, sviluppato e mantenuto da Mustafa ElSherif.",
  photoBy: "Photo|تصوير|Photo|Foto|Foto",
  ambulance:
    "An Egyptian Ambulance Organization vehicle, with its number on the door.|سيارة إسعاف تابعة لهيئة الإسعاف المصرية، ورقمها على الباب.|Un véhicule de l’Organisation égyptienne des ambulances, son numéro sur la porte.|Ein Fahrzeug der ägyptischen Ambulanzorganisation mit der Nummer an der Tür.|Un mezzo dell’Organizzazione egiziana delle ambulanze, con il numero sulla porta.",
  planCredit:
    "Plan of central Cairo drawn from open building footprints and streets.|مخطط وسط القاهرة مرسوم من مساقط المباني والشوارع المفتوحة.|Plan du centre du Caire d’après les emprises de bâtiments et les rues ouvertes.|Plan der Kairoer Innenstadt aus offenen Gebäudegrundrissen und Straßen.|Pianta del centro del Cairo da impronte di edifici e strade aperte.",
};

export type StoryKey = keyof typeof story;
const ORDER = ["en", "ar", "fr", "de", "it"];

export const storyWords =
  (lang: Lang) =>
  (key: StoryKey): string =>
    story[key].split("|")[ORDER.indexOf(lang)];
