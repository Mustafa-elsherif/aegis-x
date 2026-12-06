import type { Lang } from "./i18n";

/** What the system does, as set out in the proposal, with where each part lives in the app. */
export interface ProposalCopy {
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
  criteriaTitle: string;
  criteriaHead: [string, string, string];
  criteria: [string, number, string][];
  awardsTitle: string;
  awards: [string, string][];
}

const WEIGHTS = [20, 20, 20, 15, 10, 10, 5];

const en: ProposalCopy = {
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
  harmIntro: "Every plan and every what-if option is scored on four measures, shown side by side in the console's What-if mode.",
  harm: [
    "Vehicles entering the innermost zone",
    "People in the middle zone",
    "Minutes to definitive care",
    "Secondary transfers between hospitals",
  ],
  noDeaths: "The system does not forecast deaths.",
  loopTitle: "Operating loop",
  loop: ["Sense", "Assess", "Decide", "Act"],
  loopNote: "A guardian gate sits between each phase and a person approves every action. Nothing is sent automatically.",
  modes: [
    ["Live", "Reports come in and a checked plan follows."],
    ["Replay", "A reference incident is played back from its cited timeline."],
    ["What-if", "Interventions are compared on the four measures before one is chosen."],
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
    ["Coordination", "ReAct agents in LangGraph"],
  ],
  dataTitle: "Data sources",
  data: [
    ["Roads and buildings", "OpenStreetMap"],
    ["Hospitals and beds", "Ministry of Health lists, matched to OpenStreetMap"],
    ["Population", "WorldPop at 100 m"],
    ["Weather", "Open-Meteo"],
    ["Traffic", "Traffic API; typical speeds are labelled as typical"],
    ["Chemicals", "ERG 2024 and AEGL tables"],
    ["Reference incidents", "Public reports, every entry cited"],
  ],
  techTitle: "Technology",
  tech: [
    ["Agents and contracts", "LangGraph and Pydantic"],
    ["Language model", "Gemini, called only from the server"],
    ["Vision", "YOLO on PyTorch, exported to ONNX"],
    ["City twin", "OSMnx, NetworkX, GeoPandas, Shapely and OR-Tools"],
    ["Interface", "React, MapLibre, right-to-left Arabic"],
    ["Deployment", "Docker on Hugging Face Spaces"],
  ],
  safetyTitle: "Safety",
  safety: [
    "A person stays in command; the system recommends and the officer decides.",
    "No victim data is collected or stored.",
    "Hazard models are screening-level and say so.",
    "Every estimate carries its label: measured, modelled, typical or unknown.",
  ],
  criteriaTitle: "Judging criteria and where to see them",
  criteriaHead: ["Criterion", "Weight", "Where in the app"],
  criteria: [
    ["Innovation", 0, "Guardian gates and evidence ledger, in the console's agent rail and trace"],
    ["Technical", 0, "Physics tools, road twin and OR-Tools hospital assignment, on the console map"],
    ["AI methodology", 0, "Eleven agents and their trace, in the console; scores on the Evaluation page"],
    ["Impact", 0, "The four harm measures, in the console's What-if mode"],
    ["Scalability", 0, "City mode builds the twin for another city from open data"],
    ["User experience", 0, "Five languages, Arabic right-to-left, the Ask AEGIS assistant"],
    ["Presentation", 0, "This site, the reference-incident replays and the Evaluation page"],
  ],
  awardsTitle: "Special awards",
  awards: [
    ["Best Arabic AI Solution", "Arabic is the default language, laid out right to left; Ask AEGIS answers in Egyptian Arabic."],
    ["Best Social Impact Project", "Plans are judged on harm avoided: fewer people and vehicles in danger, faster care."],
    ["Best Generative AI Solution", "Gemini turns free-text reports into checked facts and drafts the public alerts in the Alerts mode."],
  ],
};

const ar: ProposalCopy = {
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
  loop: ["الرصد", "التقدير", "القرار", "التنفيذ"],
  loopNote: "بين كل مرحلة وأخرى بوابة تحقق، وكل إجراء يوافق عليه إنسان. لا شيء يُرسل تلقائيًا.",
  modes: [
    ["مباشر", "تصل البلاغات وتتبعها خطة مُراجَعة."],
    ["إعادة تشغيل", "حادثة مرجعية تُعاد من خطها الزمني الموثق."],
    ["ماذا لو", "تُقارن التدخلات بالمقاييس الأربعة قبل اختيار أحدها."],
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
    ["التنسيق", "وكلاء ReAct في LangGraph"],
  ],
  dataTitle: "مصادر البيانات",
  data: [
    ["الطرق والمباني", "OpenStreetMap"],
    ["المستشفيات والأسرّة", "قوائم وزارة الصحة مطابقة مع OpenStreetMap"],
    ["السكان", "WorldPop بدقة ١٠٠ متر"],
    ["الطقس", "Open-Meteo"],
    ["المرور", "واجهة بيانات المرور؛ السرعات المعتادة موسومة بأنها معتادة"],
    ["المواد الكيميائية", "دليل ERG 2024 وجداول AEGL"],
    ["الحوادث المرجعية", "تقارير منشورة، ولكل معلومة مصدرها"],
  ],
  techTitle: "التقنيات",
  tech: [
    ["الوكلاء والعقود", "LangGraph وPydantic"],
    ["النموذج اللغوي", "Gemini، يُستدعى من الخادم فقط"],
    ["الرؤية", "YOLO على PyTorch، مُصدَّر إلى ONNX"],
    ["التوأم الرقمي للمدينة", "OSMnx وNetworkX وGeoPandas وShapely وOR-Tools"],
    ["الواجهة", "React وMapLibre، بالعربية من اليمين إلى اليسار"],
    ["النشر", "Docker على Hugging Face Spaces"],
  ],
  safetyTitle: "السلامة",
  safety: [
    "القرار يبقى للإنسان؛ النظام يوصي والضابط يقرر.",
    "لا تُجمع ولا تُحفظ أي بيانات عن المصابين.",
    "نماذج الخطر تقديرات أولية، وهذا مكتوب عليها.",
    "كل تقدير يحمل وسمه: مَقيس أو محسوب أو معتاد أو غير معروف.",
  ],
  criteriaTitle: "معايير التحكيم وأين تظهر",
  criteriaHead: ["المعيار", "الوزن", "مكانه في التطبيق"],
  criteria: [
    ["الابتكار", 0, "بوابات التحقق وسجل الأدلة، في شريط الوكلاء ومسار التنفيذ في غرفة القيادة"],
    ["الجانب التقني", 0, "أدوات الفيزياء وتوأم الطرق وتوزيع المستشفيات بـ OR-Tools، على خريطة غرفة القيادة"],
    ["منهجية الذكاء الاصطناعي", 0, "أحد عشر وكيلًا ومسار عملهم في غرفة القيادة، ونتائجهم في صفحة التقييم"],
    ["الأثر", 0, "مقاييس الضرر الأربعة في وضع «ماذا لو»"],
    ["قابلية التوسع", 0, "وضع المدينة يبني التوأم لمدينة أخرى من بيانات مفتوحة"],
    ["تجربة المستخدم", 0, "خمس لغات، العربية من اليمين إلى اليسار، ومساعد «اسأل AEGIS»"],
    ["العرض", 0, "هذا الموقع وإعادة تشغيل الحوادث المرجعية وصفحة التقييم"],
  ],
  awardsTitle: "الجوائز الخاصة",
  awards: [
    ["أفضل حل ذكاء اصطناعي عربي", "العربية هي اللغة الافتراضية من اليمين إلى اليسار، و«اسأل AEGIS» يجيب باللهجة المصرية."],
    ["أفضل مشروع للأثر المجتمعي", "الخطط تُقاس بالضرر الذي تمنعه: أشخاص ومركبات أقل في الخطر ورعاية أسرع."],
    ["أفضل حل للذكاء الاصطناعي التوليدي", "Gemini يحوّل البلاغات الحرة إلى وقائع مُراجَعة ويصوغ التنبيهات العامة في وضع التنبيهات."],
  ],
};

const fr: ProposalCopy = {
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
  harmIntro: "Chaque plan et chaque option est évalué sur quatre mesures, affichées côte à côte dans le mode Et si de la console.",
  harm: [
    "Véhicules entrant dans la zone intérieure",
    "Personnes dans la zone intermédiaire",
    "Minutes avant les soins définitifs",
    "Transferts secondaires entre hôpitaux",
  ],
  noDeaths: "Le système ne prévoit pas de décès.",
  loopTitle: "Boucle opérationnelle",
  loop: ["Percevoir", "Évaluer", "Décider", "Agir"],
  loopNote: "Une porte de contrôle sépare chaque phase et une personne approuve chaque action. Rien n'est envoyé automatiquement.",
  modes: [
    ["Direct", "Les signalements arrivent et un plan vérifié suit."],
    ["Rejeu", "Un incident de référence est rejoué à partir de sa chronologie sourcée."],
    ["Et si", "Les interventions sont comparées sur les quatre mesures avant d'en choisir une."],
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
    ["Coordination", "Agents ReAct dans LangGraph"],
  ],
  dataTitle: "Sources de données",
  data: [
    ["Routes et bâtiments", "OpenStreetMap"],
    ["Hôpitaux et lits", "Listes du ministère de la Santé, rapprochées d'OpenStreetMap"],
    ["Population", "WorldPop à 100 m"],
    ["Météo", "Open-Meteo"],
    ["Trafic", "API de trafic ; les vitesses habituelles sont signalées comme telles"],
    ["Produits chimiques", "ERG 2024 et tables AEGL"],
    ["Incidents de référence", "Rapports publics, chaque entrée citée"],
  ],
  techTitle: "Technologies",
  tech: [
    ["Agents et contrats", "LangGraph et Pydantic"],
    ["Modèle de langage", "Gemini, appelé uniquement côté serveur"],
    ["Vision", "YOLO sur PyTorch, exporté en ONNX"],
    ["Jumeau urbain", "OSMnx, NetworkX, GeoPandas, Shapely et OR-Tools"],
    ["Interface", "React, MapLibre, arabe de droite à gauche"],
    ["Déploiement", "Docker sur Hugging Face Spaces"],
  ],
  safetyTitle: "Sécurité",
  safety: [
    "Une personne garde le commandement ; le système recommande, l'officier décide.",
    "Aucune donnée sur les victimes n'est collectée ni conservée.",
    "Les modèles de danger sont des estimations de criblage et l'indiquent.",
    "Chaque estimation porte son étiquette : mesurée, modélisée, habituelle ou inconnue.",
  ],
  criteriaTitle: "Critères du jury et où les voir",
  criteriaHead: ["Critère", "Poids", "Où dans l'application"],
  criteria: [
    ["Innovation", 0, "Portes du gardien et registre des preuves, dans la colonne des agents et la trace de la console"],
    ["Technique", 0, "Outils physiques, jumeau routier et affectation hospitalière OR-Tools, sur la carte de la console"],
    ["Méthodologie IA", 0, "Onze agents et leur trace dans la console ; scores sur la page Évaluation"],
    ["Impact", 0, "Les quatre mesures de dommage, dans le mode Et si"],
    ["Passage à l'échelle", 0, "Le mode Ville construit le jumeau d'une autre ville à partir de données ouvertes"],
    ["Expérience utilisateur", 0, "Cinq langues, arabe de droite à gauche, l'assistant Ask AEGIS"],
    ["Présentation", 0, "Ce site, les rejeux d'incidents de référence et la page Évaluation"],
  ],
  awardsTitle: "Prix spéciaux",
  awards: [
    ["Meilleure solution d'IA arabe", "L'arabe est la langue par défaut, de droite à gauche ; Ask AEGIS répond en arabe égyptien."],
    ["Meilleur projet à impact social", "Les plans sont jugés sur le mal évité : moins de personnes et de véhicules exposés, des soins plus rapides."],
    ["Meilleure solution d'IA générative", "Gemini transforme les signalements libres en faits vérifiés et rédige les alertes publiques du mode Alertes."],
  ],
};

const de: ProposalCopy = {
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
  harmIntro: "Jeder Plan und jede Option wird an vier Maßen gemessen, nebeneinander im Was-wäre-wenn-Modus der Konsole.",
  harm: [
    "Fahrzeuge, die in die innerste Zone fahren",
    "Personen in der mittleren Zone",
    "Minuten bis zur endgültigen Versorgung",
    "Sekundärverlegungen zwischen Kliniken",
  ],
  noDeaths: "Das System sagt keine Todesfälle voraus.",
  loopTitle: "Arbeitszyklus",
  loop: ["Erfassen", "Bewerten", "Entscheiden", "Handeln"],
  loopNote: "Zwischen den Phasen steht jeweils eine Prüfschranke, und ein Mensch genehmigt jede Maßnahme. Nichts wird automatisch versendet.",
  modes: [
    ["Live", "Meldungen kommen an, ein geprüfter Plan folgt."],
    ["Wiedergabe", "Ein Referenzereignis wird anhand seiner belegten Zeitleiste abgespielt."],
    ["Was wäre wenn", "Maßnahmen werden an den vier Maßen verglichen, bevor eine gewählt wird."],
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
    ["Koordination", "ReAct-Agenten in LangGraph"],
  ],
  dataTitle: "Datenquellen",
  data: [
    ["Straßen und Gebäude", "OpenStreetMap"],
    ["Kliniken und Betten", "Listen des Gesundheitsministeriums, abgeglichen mit OpenStreetMap"],
    ["Bevölkerung", "WorldPop mit 100 m"],
    ["Wetter", "Open-Meteo"],
    ["Verkehr", "Verkehrs-API; übliche Geschwindigkeiten sind als üblich gekennzeichnet"],
    ["Gefahrstoffe", "ERG 2024 und AEGL-Tabellen"],
    ["Referenzereignisse", "Öffentliche Berichte, jeder Eintrag belegt"],
  ],
  techTitle: "Technik",
  tech: [
    ["Agenten und Verträge", "LangGraph und Pydantic"],
    ["Sprachmodell", "Gemini, nur vom Server aufgerufen"],
    ["Bildanalyse", "YOLO auf PyTorch, als ONNX exportiert"],
    ["Stadtzwilling", "OSMnx, NetworkX, GeoPandas, Shapely und OR-Tools"],
    ["Oberfläche", "React, MapLibre, Arabisch von rechts nach links"],
    ["Betrieb", "Docker auf Hugging Face Spaces"],
  ],
  safetyTitle: "Sicherheit",
  safety: [
    "Ein Mensch behält das Kommando; das System empfiehlt, die Einsatzleitung entscheidet.",
    "Es werden keine Daten über Betroffene erhoben oder gespeichert.",
    "Gefahrenmodelle sind Screening-Rechnungen und als solche gekennzeichnet.",
    "Jede Schätzung trägt ihre Kennzeichnung: gemessen, modelliert, üblich oder unbekannt.",
  ],
  criteriaTitle: "Bewertungskriterien und wo sie zu sehen sind",
  criteriaHead: ["Kriterium", "Gewicht", "Ort in der Anwendung"],
  criteria: [
    ["Innovation", 0, "Prüfschranken und Belegregister, in der Agentenleiste und im Ablauf der Konsole"],
    ["Technik", 0, "Physikwerkzeuge, Straßenzwilling und OR-Tools-Klinikzuweisung, auf der Konsolenkarte"],
    ["KI-Methodik", 0, "Elf Agenten und ihr Ablauf in der Konsole; Ergebnisse auf der Seite Auswertung"],
    ["Wirkung", 0, "Die vier Schadensmaße im Was-wäre-wenn-Modus"],
    ["Skalierbarkeit", 0, "Der Stadtmodus baut den Zwilling einer anderen Stadt aus offenen Daten"],
    ["Bedienung", 0, "Fünf Sprachen, Arabisch von rechts nach links, der Assistent Ask AEGIS"],
    ["Präsentation", 0, "Diese Website, die Wiedergaben der Referenzereignisse und die Seite Auswertung"],
  ],
  awardsTitle: "Sonderpreise",
  awards: [
    ["Beste arabische KI-Lösung", "Arabisch ist die Standardsprache, von rechts nach links; Ask AEGIS antwortet auf Ägyptisch-Arabisch."],
    ["Bestes Projekt mit sozialer Wirkung", "Pläne werden am vermiedenen Schaden gemessen: weniger Menschen und Fahrzeuge in Gefahr, schnellere Versorgung."],
    ["Beste generative KI-Lösung", "Gemini macht aus freien Meldungen geprüfte Fakten und entwirft die öffentlichen Warnungen im Warnmodus."],
  ],
};

const it: ProposalCopy = {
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
  harmIntro: "Ogni piano e ogni opzione è valutato su quattro misure, affiancate nella modalità E se della console.",
  harm: [
    "Veicoli che entrano nella zona più interna",
    "Persone nella zona intermedia",
    "Minuti fino alle cure definitive",
    "Trasferimenti secondari tra ospedali",
  ],
  noDeaths: "Il sistema non prevede decessi.",
  loopTitle: "Ciclo operativo",
  loop: ["Rilevare", "Valutare", "Decidere", "Agire"],
  loopNote: "Tra una fase e l'altra c'è un varco di controllo e una persona approva ogni azione. Nulla viene inviato automaticamente.",
  modes: [
    ["Diretta", "Arrivano le segnalazioni e segue un piano verificato."],
    ["Riproduzione", "Un incidente di riferimento viene riprodotto dalla sua cronologia documentata."],
    ["E se", "Gli interventi si confrontano sulle quattro misure prima di sceglierne uno."],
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
    ["Coordinamento", "Agenti ReAct in LangGraph"],
  ],
  dataTitle: "Fonti dei dati",
  data: [
    ["Strade ed edifici", "OpenStreetMap"],
    ["Ospedali e posti letto", "Elenchi del Ministero della Salute, abbinati a OpenStreetMap"],
    ["Popolazione", "WorldPop a 100 m"],
    ["Meteo", "Open-Meteo"],
    ["Traffico", "API del traffico; le velocità tipiche sono indicate come tipiche"],
    ["Sostanze chimiche", "ERG 2024 e tabelle AEGL"],
    ["Incidenti di riferimento", "Rapporti pubblici, ogni voce citata"],
  ],
  techTitle: "Tecnologie",
  tech: [
    ["Agenti e contratti", "LangGraph e Pydantic"],
    ["Modello linguistico", "Gemini, chiamato solo dal server"],
    ["Visione", "YOLO su PyTorch, esportato in ONNX"],
    ["Gemello urbano", "OSMnx, NetworkX, GeoPandas, Shapely e OR-Tools"],
    ["Interfaccia", "React, MapLibre, arabo da destra a sinistra"],
    ["Distribuzione", "Docker su Hugging Face Spaces"],
  ],
  safetyTitle: "Sicurezza",
  safety: [
    "Una persona resta al comando; il sistema consiglia, l'ufficiale decide.",
    "Nessun dato sulle vittime viene raccolto o conservato.",
    "I modelli di pericolo sono stime di screening e lo dichiarano.",
    "Ogni stima porta la sua etichetta: misurata, modellata, tipica o sconosciuta.",
  ],
  criteriaTitle: "Criteri di valutazione e dove vederli",
  criteriaHead: ["Criterio", "Peso", "Dove nell'applicazione"],
  criteria: [
    ["Innovazione", 0, "Varchi del guardiano e registro delle prove, nella colonna agenti e nella traccia della console"],
    ["Tecnica", 0, "Strumenti fisici, gemello stradale e assegnazione ospedaliera OR-Tools, sulla mappa della console"],
    ["Metodologia IA", 0, "Undici agenti e la loro traccia nella console; punteggi nella pagina Valutazione"],
    ["Impatto", 0, "Le quattro misure di danno, nella modalità E se"],
    ["Scalabilità", 0, "La modalità Città costruisce il gemello di un'altra città da dati aperti"],
    ["Esperienza d'uso", 0, "Cinque lingue, arabo da destra a sinistra, l'assistente Ask AEGIS"],
    ["Presentazione", 0, "Questo sito, le riproduzioni degli incidenti di riferimento e la pagina Valutazione"],
  ],
  awardsTitle: "Premi speciali",
  awards: [
    ["Miglior soluzione di IA araba", "L'arabo è la lingua predefinita, da destra a sinistra; Ask AEGIS risponde in arabo egiziano."],
    ["Miglior progetto a impatto sociale", "I piani si giudicano dal danno evitato: meno persone e veicoli in pericolo, cure più rapide."],
    ["Miglior soluzione di IA generativa", "Gemini trasforma segnalazioni libere in fatti verificati e redige gli avvisi pubblici della modalità Avvisi."],
  ],
};

for (const copy of [en, ar, fr, de, it]) {
  copy.criteria = copy.criteria.map(([name, , where], i) => [name, WEIGHTS[i], where]);
}

export const PROPOSAL: Record<Lang, ProposalCopy> = { ar, en, fr, de, it };
