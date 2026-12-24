import type { Lang } from "./i18n";

/** What the system does, as set out in the proposal, with where each part lives in the app. */
export interface ProposalCopy {
  productTitle: string;
  product: string[];
  releaseTitle: string;
  release: string[];
  classesTitle: string;
  classesHead: [string, string, string];
  classes: [string, string, string][];
  harmTitle: string;
  harmIntro: string;
  harm: string[];
  noDeaths: string;
  loopTitle: string;
  loop: string[];
  loopNote: string;
  modes: [string, string][];
  methodsTitle: string;
  methods: [string, string][];
  dataTitle: string;
  data: [string, string][];
  techTitle: string;
  tech: [string, string][];
  safetyTitle: string;
  safety: string[];
}

const en: ProposalCopy = {
  productTitle: "What AEGIS X is",
  product: [
    "Start with what you observed. The call brief keeps what you saw separate from what someone else reported. When accounts disagree, the disputed entrance stays visible.",
    "In a separate workspace, eleven agents turn submitted test reports into a modelled scenario. Three Guardian checks can return or stop a run. Inspect the sources before interpreting any result.",
  ],
  releaseTitle: "Release",
  release: [
    "See an incident on its real streets, with the Nile, hospitals, closures and routes.",
    "Choose the location with a click, then zoom, drag or use the keyboard.",
    "Every map is drawn here. Street tiles from outside stay off until you ask for them.",
  ],
  classesTitle: "Incident classes and hazard models",
  classesHead: ["Class", "Model", "Zone thresholds"],
  classes: [
    ["Flammable liquid fire", "Pool fire (Thomas)", "10, 5 and 2 kW/m²"],
    ["Pressurised gas", "Fireball and jet fire", "10, 5 and 2 kW/m²"],
    ["Explosion", "TNT equivalent", "8, 3.5 and 1 psi"],
    ["Toxic release", "Gaussian plume and puff", "AEGL-3, AEGL-2 and AEGL-1 (60 minutes)"],
    ["Smoke from a large fire", "Gaussian screening", "Shown as screening only"],
    ["Mass casualty", "No hazard model", "Not applicable"],
  ],
  harmTitle: "How a plan is judged",
  harmIntro:
    "Every plan and every what-if option is scored on four measures, shown side by side in the console's What-if mode.",
  harm: [
    "Vehicles entering the innermost zone",
    "People in the middle zone",
    "Minutes to definitive care",
    "Secondary transfers between hospitals",
  ],
  noDeaths: "The system does not forecast deaths.",
  loopTitle: "Operating loop",
  loop: ["Observe", "Compare", "Model", "Review"],
  loopNote: "Only a person can judge whether the assumptions match the situation.",
  modes: [
    ["Call brief", "Edit in this tab. Reloading clears the draft."],
    ["Practice", "Compare two accounts on a fictional bridge or explore historical sources."],
    ["Analysis", "Inspect computed scenarios, assumptions and recorded reviews."],
  ],
  methodsTitle: "Methods",
  methods: [
    ["Heat from a burning pool", "Thomas flame length and point-source radiation"],
    ["Fireball", "CCPS fireball correlations"],
    ["Blast", "TNT-equivalent overpressure"],
    ["Toxic cloud", "Gaussian plume with Pasquill-Gifford stability and Briggs spread"],
    ["Chemical guidance", "ERG 2024 retrieval, each answer cited"],
    ["Traffic into the zone", "Lane inflow from road class and speed"],
    ["Routes", "Shortest paths with closed segments removed"],
    ["Hospitals", "OR-Tools minimum-cost flow, burn capability weighted"],
    ["Options", "What-if comparison on the four measures"],
    ["Fire in a photo", "YOLO trained on D-Fire"],
    ["Reading reports", "Gemini structured output and speech-to-text"],
    ["Coordination", "LangGraph state graph with three Guardian gates"],
  ],
  dataTitle: "Data sources",
  data: [
    ["Roads and buildings", "OpenStreetMap"],
    ["Hospitals and beds", "Ministry of Health lists, matched to OpenStreetMap"],
    ["Population", "WorldPop at 100 m"],
    ["Weather", "Open-Meteo"],
    ["Road speeds", "OpenStreetMap speed tags; where none is tagged, typical speeds labelled as typical"],
    ["Chemicals", "ERG 2024 and AEGL tables"],
    ["Reference incidents", "Public reports, every entry cited"],
  ],
  techTitle: "Technology",
  tech: [
    ["Agents and contracts", "LangGraph and Pydantic"],
    ["Language model", "Gemini, called only from the server"],
    ["Vision", "YOLO11n trained on D-Fire, run with ONNX Runtime on CPU"],
    ["Voice", "Gemini"],
    ["Hazard physics", "Dispersion, fire and blast models on NumPy and SciPy"],
    ["Weather", "Open-Meteo"],
    ["City twin", "OSMnx, NetworkX, GeoPandas, Shapely and H3"],
    ["Hospital assignment", "OR-Tools min-cost flow"],
    ["API", "FastAPI with server-sent events"],
    ["Reports", "ReportLab PDF · AR / EN / FR / DE / IT"],
    ["Interface", "React 19, TypeScript, Vite, MapLibre GL and OpenFreeMap, right-to-left Arabic"],
    ["Deployment", "Docker on Render"],
    ["Quality", "pytest, ruff, mypy, oxlint, Playwright and GitHub Actions"],
  ],
  safetyTitle: "Safety",
  safety: [
    "Keep personal information out of reports. Submitted analysis and media can be stored on the server.",
    "Modelled zones are screening estimates. Map records cannot establish current availability.",
    "In danger, contact local emergency services directly.",
  ],
};

const ar: ProposalCopy = {
  productTitle: "ما هو AEGIS X",
  product: [
    "ابدأ بما لاحظته بنفسك. يفصل ملخص المكالمة بين مشاهدتك ورواية شاهد آخر. لو اختلفت الروايتان يظل الخلاف على المدخل واضحًا.",
    "في مساحة منفصلة، يحلل أحد عشر وكيلًا بيانات الاختبار المرسلة لبناء سيناريو افتراضي. يمكن للحارس إعادة التحليل أو إيقافه في ثلاث نقاط. راجع المصادر قبل تفسير النتائج.",
  ],
  releaseTitle: "الإصدار",
  release: [
    "شوف الحادث على شوارعه الحقيقية، ومعاه النيل والمستشفيات والإغلاقات والمسارات.",
    "اختار المكان بضغطة على الخريطة، وكبّر وحرّك بالماوس أو لوحة المفاتيح.",
    "كل الخرائط بتترسم هنا. خرائط الشوارع الخارجية مقفولة لحد ما تطلبها.",
  ],
  classesTitle: "أنواع الحوادث ونماذج الخطر",
  classesHead: ["النوع", "النموذج", "حدود المناطق"],
  classes: [
    ["حريق سائل قابل للاشتعال", "حريق بركة (Thomas)", "١٠ و٥ و٢ كيلوواط/م²"],
    ["غاز مضغوط", "كرة نارية ولهب نفاث", "١٠ و٥ و٢ كيلوواط/م²"],
    ["انفجار", "مكافئ TNT", "٨ و٣٫٥ و١ رطل/بوصة²"],
    ["تسرب سام", "عمود ونفخة غاوسية", "AEGL-3 وAEGL-2 وAEGL-1 (٦٠ دقيقة)"],
    ["دخان حريق كبير", "فحص غاوسي أولي", "يُعرض على أنه تقدير أولي فقط"],
    ["إصابات جماعية", "بلا نموذج خطر", "لا ينطبق"],
  ],
  harmTitle: "كيف تُقيَّم الخطة",
  harmIntro: "كل خطة وكل بديل يُقاس بأربعة مقاييس، تظهر متجاورة في وضع «ماذا لو» في غرفة القيادة.",
  harm: [
    "المركبات الداخلة إلى المنطقة الأقرب",
    "الأشخاص في المنطقة الوسطى",
    "الدقائق حتى الرعاية النهائية",
    "التحويلات الثانية بين المستشفيات",
  ],
  noDeaths: "النظام لا يتنبأ بعدد الوفيات.",
  loopTitle: "دورة العمل",
  loop: ["لاحظ", "قارن", "حاكِ", "راجع"],
  loopNote: "يقرر الإنسان مدى ملاءمة الافتراضات للموقف.",
  modes: [
    ["ملخص المكالمة", "عدّل المسودة في علامة التبويب الحالية. تحديث الصفحة يمسحها."],
    ["التمرين", "قارن روايتين على جسر خيالي أو اطّلع على مصادر تاريخية."],
    ["التحليل", "راجع السيناريوهات المحسوبة والافتراضات وسجل المراجعات."],
  ],
  methodsTitle: "الطرق المستخدمة",
  methods: [
    ["حرارة بركة مشتعلة", "طول لهب Thomas وإشعاع المصدر النقطي"],
    ["كرة نارية", "معادلات CCPS للكرة النارية"],
    ["عصف الانفجار", "ضغط زائد بمكافئ TNT"],
    ["سحابة سامة", "عمود غاوسي بثبات Pasquill-Gifford وانتشار Briggs"],
    ["إرشادات المواد", "استرجاع من دليل ERG 2024 مع ذكر المصدر لكل إجابة"],
    ["المرور نحو المنطقة", "تدفق الحارات حسب نوع الطريق والسرعة"],
    ["المسارات", "أقصر الطرق بعد حذف المقاطع المغلقة"],
    ["المستشفيات", "تدفق بأقل تكلفة عبر OR-Tools مع ترجيح أقسام الحروق"],
    ["البدائل", "مقارنة «ماذا لو» بالمقاييس الأربعة"],
    ["النار في صورة", "نموذج YOLO مُدرَّب على D-Fire"],
    ["قراءة البلاغات", "مخرجات Gemini المنظمة وتحويل الكلام إلى نص"],
    ["التنسيق", "مخطط حالات LangGraph مع ثلاث بوابات حارسة"],
  ],
  dataTitle: "مصادر البيانات",
  data: [
    ["الطرق والمباني", "OpenStreetMap"],
    ["المستشفيات والأسرّة", "قوائم وزارة الصحة مطابقة مع OpenStreetMap"],
    ["السكان", "WorldPop بدقة ١٠٠ متر"],
    ["الطقس", "Open-Meteo"],
    ["سرعات الطرق", "وسوم السرعة في OpenStreetMap؛ وحيث لا وسم، سرعات معتادة موسومة بأنها معتادة"],
    ["المواد الكيميائية", "دليل ERG 2024 وجداول AEGL"],
    ["الحوادث المرجعية", "تقارير منشورة، ولكل معلومة مصدرها"],
  ],
  techTitle: "التقنيات",
  tech: [
    ["الوكلاء والعقود", "LangGraph وPydantic"],
    ["النموذج اللغوي", "Gemini، يُستدعى من الخادم فقط"],
    ["الرؤية", "YOLO11n مدرَّب على D-Fire، يعمل بـ ONNX Runtime على المعالج"],
    ["الصوت", "Gemini"],
    ["فيزياء الخطر", "نماذج الانتشار والحريق والانفجار على NumPy وSciPy"],
    ["الطقس", "Open-Meteo"],
    ["التوأم الرقمي للمدينة", "OSMnx وNetworkX وGeoPandas وShapely وH3"],
    ["توزيع المصابين على المستشفيات", "تدفق أقل تكلفة من OR-Tools"],
    ["الواجهة البرمجية", "FastAPI مع أحداث يرسلها الخادم"],
    ["التقارير", "ReportLab PDF · AR / EN / FR / DE / IT"],
    ["الواجهة", "React 19 وTypeScript وVite وMapLibre GL وOpenFreeMap، بالعربية من اليمين إلى اليسار"],
    ["النشر", "Docker على Render"],
    ["الجودة", "pytest وruff وmypy وoxlint وPlaywright وGitHub Actions"],
  ],
  safetyTitle: "السلامة",
  safety: [
    "تجنّب إدخال معلومات شخصية. قد يحتفظ الخادم ببيانات التحليل والوسائط المرسلة.",
    "نطاقات الخطر تقديرات أولية. وجود نقطة على الخريطة لا يثبت أنها متاحة الآن.",
    "عند الخطر اتصل بالطوارئ المحلية مباشرة.",
  ],
};

const fr: ProposalCopy = {
  productTitle: "Ce qu'est AEGIS X",
  product: [
    "Décrivez votre observation. Le résumé distingue vos propos de ceux du second témoin. En cas de désaccord, l’entrée reste incertaine.",
    "Dans un espace distinct, onze agents modélisent les signalements de test transmis. Les trois contrôles Guardian peuvent interrompre le calcul ou demander une révision. Examinez les sources.",
  ],
  releaseTitle: "Version",
  release: [
    "Voir un incident dans ses vraies rues, avec le Nil, les hôpitaux, les fermetures et les itinéraires.",
    "Choisir le lieu d’un clic, puis agrandir ou déplacer à la souris ou au clavier.",
    "Toutes les cartes sont tracées ici. Le plan externe reste désactivé tant que vous ne le demandez pas.",
  ],
  classesTitle: "Types d'incident et modèles de danger",
  classesHead: ["Type", "Modèle", "Seuils des zones"],
  classes: [
    ["Feu de liquide inflammable", "Feu de nappe (Thomas)", "10, 5 et 2 kW/m²"],
    ["Gaz sous pression", "Boule de feu et jet de flamme", "10, 5 et 2 kW/m²"],
    ["Explosion", "Équivalent TNT", "8, 3,5 et 1 psi"],
    ["Rejet toxique", "Panache et bouffée gaussiens", "AEGL-3, AEGL-2 et AEGL-1 (60 minutes)"],
    ["Fumée d'un grand incendie", "Criblage gaussien", "Présenté comme estimation de criblage"],
    ["Afflux de victimes", "Aucun modèle de danger", "Sans objet"],
  ],
  harmTitle: "Comment un plan est jugé",
  harmIntro:
    "Chaque plan et chaque option est évalué sur quatre mesures, affichées côte à côte dans le mode Et si de la console.",
  harm: [
    "Véhicules entrant dans la zone intérieure",
    "Personnes dans la zone intermédiaire",
    "Minutes avant les soins définitifs",
    "Transferts secondaires entre hôpitaux",
  ],
  noDeaths: "Le système ne prévoit pas de décès.",
  loopTitle: "Boucle opérationnelle",
  loop: ["Observer", "Comparer", "Modéliser", "Vérifier"],
  loopNote: "Une personne doit vérifier si les hypothèses correspondent à la situation.",
  modes: [
    ["Résumé", "Modifiez le brouillon dans cet onglet. Le rechargement l’efface."],
    ["Exercice", "Comparez deux récits sur un pont fictif ou explorez les sources historiques."],
    ["Analyse", "Consultez les scénarios calculés, les hypothèses et les avis enregistrés."],
  ],
  methodsTitle: "Méthodes",
  methods: [
    ["Chaleur d'une nappe en feu", "Longueur de flamme de Thomas et rayonnement ponctuel"],
    ["Boule de feu", "Corrélations CCPS"],
    ["Souffle", "Surpression en équivalent TNT"],
    ["Nuage toxique", "Panache gaussien, stabilité de Pasquill-Gifford, dispersion de Briggs"],
    ["Consignes chimiques", "Recherche dans le ERG 2024, chaque réponse citée"],
    ["Trafic vers la zone", "Débit par voie selon le type de route et la vitesse"],
    ["Itinéraires", "Plus courts chemins sans les tronçons fermés"],
    ["Hôpitaux", "Flot de coût minimal OR-Tools, capacité brûlés pondérée"],
    ["Options", "Comparaison Et si sur les quatre mesures"],
    ["Feu sur une photo", "YOLO entraîné sur D-Fire"],
    ["Lecture des signalements", "Sortie structurée Gemini et transcription vocale"],
    ["Coordination", "Graphe d'états LangGraph avec trois portes Guardian"],
  ],
  dataTitle: "Sources de données",
  data: [
    ["Routes et bâtiments", "OpenStreetMap"],
    ["Hôpitaux et lits", "Listes du ministère de la Santé, rapprochées d'OpenStreetMap"],
    ["Population", "WorldPop à 100 m"],
    ["Météo", "Open-Meteo"],
    [
      "Vitesses routières",
      "Limites de vitesse OpenStreetMap ; à défaut, vitesses habituelles signalées comme telles",
    ],
    ["Produits chimiques", "ERG 2024 et tables AEGL"],
    ["Incidents de référence", "Rapports publics, chaque entrée citée"],
  ],
  techTitle: "Technologies",
  tech: [
    ["Agents et contrats", "LangGraph et Pydantic"],
    ["Modèle de langage", "Gemini, appelé uniquement depuis le serveur"],
    ["Vision", "YOLO11n entraîné sur D-Fire, exécuté avec ONNX Runtime sur CPU"],
    ["Voix", "Gemini"],
    ["Physique du danger", "Modèles de dispersion, d'incendie et d'explosion sur NumPy et SciPy"],
    ["Météo", "Open-Meteo"],
    ["Jumeau urbain", "OSMnx, NetworkX, GeoPandas, Shapely et H3"],
    ["Affectation aux hôpitaux", "Flot à coût minimal OR-Tools"],
    ["API", "FastAPI avec événements envoyés par le serveur"],
    ["Rapports", "ReportLab PDF · AR / EN / FR / DE / IT"],
    ["Interface", "React 19, TypeScript, Vite, MapLibre GL et OpenFreeMap, arabe de droite à gauche"],
    ["Déploiement", "Docker sur Render"],
    ["Qualité", "pytest, ruff, mypy, oxlint, Playwright et GitHub Actions"],
  ],
  safetyTitle: "Sécurité",
  safety: [
    "Évitez les données personnelles. Le serveur peut conserver les analyses et médias transmis.",
    "Les zones sont des estimations préliminaires. La carte ne garantit aucune disponibilité.",
    "En cas de danger, contactez directement les secours locaux.",
  ],
};

const de: ProposalCopy = {
  productTitle: "Was AEGIS X ist",
  product: [
    "Halten Sie Ihre Beobachtung fest. Die Gesprächsnotiz trennt eigene Angaben von einer zweiten Aussage. Bei einem Widerspruch bleibt der Eingang ungeklärt.",
    "In einem eigenen Bereich berechnen elf Agenten ein Szenario aus übermittelten Testmeldungen. Drei Guardian-Prüfungen können eine Korrektur anfordern oder den Lauf stoppen. Prüfen Sie die Quellen.",
  ],
  releaseTitle: "Version",
  release: [
    "Einen Vorfall in seinen echten Straßen sehen, mit Nil, Krankenhäusern, Sperrungen und Routen.",
    "Den Ort anklicken, dann mit Maus oder Tastatur zoomen und verschieben.",
    "Alle Karten entstehen hier. Externe Straßenkarten bleiben aus, bis Sie sie anfordern.",
  ],
  classesTitle: "Ereignisarten und Gefahrenmodelle",
  classesHead: ["Art", "Modell", "Zonengrenzen"],
  classes: [
    ["Brand brennbarer Flüssigkeit", "Lachenbrand (Thomas)", "10, 5 und 2 kW/m²"],
    ["Druckgas", "Feuerball und Strahlbrand", "10, 5 und 2 kW/m²"],
    ["Explosion", "TNT-Äquivalent", "8, 3,5 und 1 psi"],
    ["Giftstofffreisetzung", "Gaußsche Fahne und Wolke", "AEGL-3, AEGL-2 und AEGL-1 (60 Minuten)"],
    ["Rauch eines Großbrands", "Gaußsche Screening-Rechnung", "Als Screening gekennzeichnet"],
    ["Massenanfall von Verletzten", "Kein Gefahrenmodell", "Entfällt"],
  ],
  harmTitle: "Wie ein Plan bewertet wird",
  harmIntro:
    "Jeder Plan und jede Option wird an vier Maßen gemessen, nebeneinander im Was-wäre-wenn-Modus der Konsole.",
  harm: [
    "Fahrzeuge, die in die innerste Zone fahren",
    "Personen in der mittleren Zone",
    "Minuten bis zur endgültigen Versorgung",
    "Sekundärverlegungen zwischen Kliniken",
  ],
  noDeaths: "Das System sagt keine Todesfälle voraus.",
  loopTitle: "Arbeitszyklus",
  loop: ["Beobachten", "Vergleichen", "Modellieren", "Prüfen"],
  loopNote: "Menschen entscheiden, ob die Annahmen zur Situation passen.",
  modes: [
    ["Gesprächsnotiz", "Der Entwurf bleibt in diesem Tab und geht beim Neuladen verloren."],
    ["Übung", "Vergleichen Sie zwei Aussagen an einer fiktiven Brücke oder lesen Sie historische Quellen."],
    ["Analyse", "Prüfen Sie Szenarien, Annahmen und gespeicherte Bewertungen."],
  ],
  methodsTitle: "Methoden",
  methods: [
    ["Wärme einer brennenden Lache", "Flammenlänge nach Thomas und Punktquellenstrahlung"],
    ["Feuerball", "CCPS-Korrelationen"],
    ["Druckwelle", "Überdruck als TNT-Äquivalent"],
    ["Giftwolke", "Gaußsche Fahne mit Pasquill-Gifford-Stabilität und Briggs-Ausbreitung"],
    ["Stoffhinweise", "Abruf aus dem ERG 2024, jede Antwort mit Quelle"],
    ["Verkehr in die Zone", "Zufluss pro Spur nach Straßenklasse und Geschwindigkeit"],
    ["Routen", "Kürzeste Wege ohne gesperrte Abschnitte"],
    ["Kliniken", "OR-Tools-Fluss mit minimalen Kosten, Verbrennungsbetten gewichtet"],
    ["Optionen", "Was-wäre-wenn-Vergleich an den vier Maßen"],
    ["Feuer auf einem Foto", "YOLO, trainiert auf D-Fire"],
    ["Meldungen lesen", "Strukturierte Gemini-Ausgabe und Sprache-zu-Text"],
    ["Koordination", "LangGraph-Zustandsgraph mit drei Guardian-Toren"],
  ],
  dataTitle: "Datenquellen",
  data: [
    ["Straßen und Gebäude", "OpenStreetMap"],
    ["Kliniken und Betten", "Listen des Gesundheitsministeriums, abgeglichen mit OpenStreetMap"],
    ["Bevölkerung", "WorldPop mit 100 m"],
    ["Wetter", "Open-Meteo"],
    [
      "Straßengeschwindigkeiten",
      "Tempoangaben aus OpenStreetMap; fehlen sie, übliche Werte, als üblich gekennzeichnet",
    ],
    ["Gefahrstoffe", "ERG 2024 und AEGL-Tabellen"],
    ["Referenzereignisse", "Öffentliche Berichte, jeder Eintrag belegt"],
  ],
  techTitle: "Technik",
  tech: [
    ["Agenten und Verträge", "LangGraph und Pydantic"],
    ["Sprachmodell", "Gemini, nur vom Server aufgerufen"],
    ["Bildanalyse", "YOLO11n, trainiert auf D-Fire, ausgeführt mit ONNX Runtime auf der CPU"],
    ["Sprache", "Gemini"],
    ["Gefahrenphysik", "Ausbreitungs-, Brand- und Explosionsmodelle auf NumPy und SciPy"],
    ["Wetter", "Open-Meteo"],
    ["Stadtzwilling", "OSMnx, NetworkX, GeoPandas, Shapely und H3"],
    ["Krankenhauszuweisung", "OR-Tools Min-Cost-Flow"],
    ["API", "FastAPI mit Server-Sent Events"],
    ["Berichte", "ReportLab PDF · AR / EN / FR / DE / IT"],
    ["Oberfläche", "React 19, TypeScript, Vite, MapLibre GL und OpenFreeMap, Arabisch von rechts nach links"],
    ["Betrieb", "Docker auf Render"],
    ["Qualität", "pytest, ruff, mypy, oxlint, Playwright und GitHub Actions"],
  ],
  safetyTitle: "Sicherheit",
  safety: [
    "Keine persönlichen Daten eingeben. Der Server kann übermittelte Analysen und Medien speichern.",
    "Gefahrenzonen sind erste Schätzungen. Karteneinträge belegen keine Verfügbarkeit.",
    "Bei Gefahr direkt den örtlichen Notruf wählen.",
  ],
};

const it: ProposalCopy = {
  productTitle: "Che cos'è AEGIS X",
  product: [
    "Descrivi ciò che hai osservato. Il riepilogo distingue la tua versione da quella di un secondo testimone. In caso di disaccordo, l’ingresso resta incerto.",
    "In uno spazio separato undici agenti simulano uno scenario dai dati di prova inviati. I tre controlli Guardian possono richiedere una revisione o fermare il calcolo. Verifica le fonti.",
  ],
  releaseTitle: "Versione",
  release: [
    "Vedi un incidente nelle sue vere strade, con il Nilo, gli ospedali, le chiusure e i percorsi.",
    "Scegli il punto con un clic, poi ingrandisci o sposta con mouse o tastiera.",
    "Tutte le mappe sono disegnate qui. Le mappe esterne restano spente finché non le chiedi.",
  ],
  classesTitle: "Tipi di incidente e modelli di pericolo",
  classesHead: ["Tipo", "Modello", "Soglie delle zone"],
  classes: [
    ["Incendio di liquido infiammabile", "Incendio di pozza (Thomas)", "10, 5 e 2 kW/m²"],
    ["Gas in pressione", "Palla di fuoco e getto di fiamma", "10, 5 e 2 kW/m²"],
    ["Esplosione", "Equivalente TNT", "8, 3,5 e 1 psi"],
    ["Rilascio tossico", "Pennacchio e sbuffo gaussiani", "AEGL-3, AEGL-2 e AEGL-1 (60 minuti)"],
    ["Fumo di un grande incendio", "Stima gaussiana di screening", "Indicato come screening"],
    ["Maxi-emergenza sanitaria", "Nessun modello di pericolo", "Non applicabile"],
  ],
  harmTitle: "Come si giudica un piano",
  harmIntro:
    "Ogni piano e ogni opzione è valutato su quattro misure, affiancate nella modalità E se della console.",
  harm: [
    "Veicoli che entrano nella zona più interna",
    "Persone nella zona intermedia",
    "Minuti fino alle cure definitive",
    "Trasferimenti secondari tra ospedali",
  ],
  noDeaths: "Il sistema non prevede decessi.",
  loopTitle: "Ciclo operativo",
  loop: ["Osserva", "Confronta", "Simula", "Verifica"],
  loopNote: "Spetta alle persone valutare se le ipotesi corrispondono alla situazione.",
  modes: [
    ["Riepilogo", "Modifica la bozza in questa scheda. Ricaricando la pagina la perderai."],
    ["Esercizio", "Confronta due versioni su un ponte immaginario o consulta le fonti storiche."],
    ["Analisi", "Esamina scenari, ipotesi e valutazioni salvate."],
  ],
  methodsTitle: "Metodi",
  methods: [
    ["Calore di una pozza in fiamme", "Lunghezza di fiamma di Thomas e irraggiamento puntiforme"],
    ["Palla di fuoco", "Correlazioni CCPS"],
    ["Onda d'urto", "Sovrapressione in equivalente TNT"],
    ["Nube tossica", "Pennacchio gaussiano con stabilità Pasquill-Gifford e dispersione di Briggs"],
    ["Indicazioni sulle sostanze", "Ricerca nel ERG 2024, ogni risposta citata"],
    ["Traffico verso la zona", "Afflusso per corsia secondo tipo di strada e velocità"],
    ["Percorsi", "Cammini minimi senza i tratti chiusi"],
    ["Ospedali", "Flusso a costo minimo OR-Tools, capacità ustioni pesata"],
    ["Opzioni", "Confronto E se sulle quattro misure"],
    ["Fuoco in una foto", "YOLO addestrato su D-Fire"],
    ["Lettura delle segnalazioni", "Output strutturato Gemini e trascrizione vocale"],
    ["Coordinamento", "Grafo di stati LangGraph con tre porte Guardian"],
  ],
  dataTitle: "Fonti dei dati",
  data: [
    ["Strade ed edifici", "OpenStreetMap"],
    ["Ospedali e posti letto", "Elenchi del Ministero della Salute, abbinati a OpenStreetMap"],
    ["Popolazione", "WorldPop a 100 m"],
    ["Meteo", "Open-Meteo"],
    [
      "Velocità stradali",
      "Limiti di velocità OpenStreetMap; dove mancano, velocità tipiche indicate come tipiche",
    ],
    ["Sostanze chimiche", "ERG 2024 e tabelle AEGL"],
    ["Incidenti di riferimento", "Rapporti pubblici, ogni voce citata"],
  ],
  techTitle: "Tecnologie",
  tech: [
    ["Agenti e contratti", "LangGraph e Pydantic"],
    ["Modello linguistico", "Gemini, chiamato solo dal server"],
    ["Visione", "YOLO11n addestrato su D-Fire, eseguito con ONNX Runtime su CPU"],
    ["Voce", "Gemini"],
    ["Fisica del pericolo", "Modelli di dispersione, incendio ed esplosione su NumPy e SciPy"],
    ["Meteo", "Open-Meteo"],
    ["Gemello urbano", "OSMnx, NetworkX, GeoPandas, Shapely e H3"],
    ["Assegnazione agli ospedali", "Flusso a costo minimo OR-Tools"],
    ["API", "FastAPI con eventi inviati dal server"],
    ["Rapporti", "ReportLab PDF · AR / EN / FR / DE / IT"],
    ["Interfaccia", "React 19, TypeScript, Vite, MapLibre GL e OpenFreeMap, arabo da destra a sinistra"],
    ["Distribuzione", "Docker su Render"],
    ["Qualità", "pytest, ruff, mypy, oxlint, Playwright e GitHub Actions"],
  ],
  safetyTitle: "Sicurezza",
  safety: [
    "Evita i dati personali. Il server può conservare le analisi e i file inviati.",
    "Le zone sono stime preliminari. La mappa non garantisce la disponibilità dei servizi.",
    "In caso di pericolo, chiama direttamente i soccorsi locali.",
  ],
};

export const PROPOSAL: Record<Lang, ProposalCopy> = { ar, en, fr, de, it };
