import type { Lang } from "./i18n";

/** Copy for the lower half of the entry page: "en|ar|fr|de|it". */
const story = {
  callTitle:
    "You make the call. This prepares the words.|إنت اللي بتتصل، وهنا بترتّب الكلام.|C’est vous qui appelez. Ici, vous préparez les mots.|Sie rufen an. Hier legen Sie sich die Worte zurecht.|La chiamata la fai tu. Qui prepari le parole.",
  callBody:
    "AEGIS X never contacts the police, an ambulance or the fire service. Write or say what you noticed, then read the finished brief to whoever answers.|AEGIS X مابيكلمش النجدة ولا الإسعاف ولا المطافي. اكتب أو قول اللي لاحظته، وبعدين اقرا الملخص للي يرد عليك.|AEGIS X ne contacte jamais la police, l’ambulance ni les pompiers. Écrivez ou dictez ce que vous avez remarqué, puis lisez le résumé à la personne qui répond.|AEGIS X alarmiert weder Polizei noch Rettungsdienst noch Feuerwehr. Schreiben oder diktieren Sie, was Sie bemerkt haben, und lesen Sie die Notiz am Telefon vor.|AEGIS X non contatta mai polizia, ambulanza o vigili del fuoco. Scrivi o detta ciò che hai notato, poi leggi il riepilogo a chi risponde.",
  ambulance:
    "An Egyptian Ambulance Organization vehicle, with its number on the door.|عربية إسعاف من هيئة الإسعاف المصرية، ورقمها مكتوب على الباب.|Un véhicule de l’Organisation égyptienne des ambulances, son numéro sur la porte.|Ein Fahrzeug der ägyptischen Ambulanzorganisation mit der Nummer auf der Tür.|Un mezzo dell’Organizzazione egiziana delle ambulanze, con il numero sulla porta.",
  photoBy: "Photo|تصوير|Photo|Foto|Foto",
  exercise: "Fictional exercise|تمرين خيالي|Exercice fictif|Fiktive Übung|Esercizio immaginario",
  mapTitle:
    "A diesel tanker burns on 6th October Bridge|ناقلة سولار بتولّع على كوبري ٦ أكتوبر|Un camion-citerne de gazole brûle sur le pont du 6-Octobre|Ein Dieseltankwagen brennt auf der Brücke des 6. Oktober|Un’autocisterna di gasolio brucia sul ponte 6 Ottobre",
  mapBody:
    "An analyst sees the same streets with the danger worked out: how far the heat reaches, who lives inside it and which roads to close.|المحلّل بيشوف نفس الشوارع ومعاها الخطر محسوب: الحرارة واصلة لفين، ومين ساكن جواها، وأنهي طرق تتقفل.|L’analyste voit les mêmes rues avec le danger calculé : la portée de la chaleur, les habitants concernés et les routes à fermer.|Die Analyse zeigt dieselben Straßen mit berechneter Gefahr: Reichweite der Hitze, betroffene Bewohner und zu sperrende Straßen.|L’analista vede le stesse strade con il pericolo calcolato: fin dove arriva il calore, chi ci abita e quali strade chiudere.",
  red: "Red zone, protected crews only|المنطقة الحمرا، للأطقم المحمية بس|Zone rouge, équipes protégées seulement|Rote Zone, nur geschützte Kräfte|Zona rossa, solo squadre protette",
  residents:
    "Residents inside the outer zone|السكان جوه المنطقة الأوسع|Habitants dans la zone extérieure|Bewohner in der äußeren Zone|Residenti nella zona esterna",
  segments:
    "Road segments to close|مقاطع طرق تتقفل|Tronçons à fermer|Zu sperrende Straßenabschnitte|Tratti stradali da chiudere",
  from: "from the tanker|من الناقلة|depuis le camion|vom Tankwagen|dall’autocisterna",
  mapSource:
    "Calculated offline by this engine with standard night weather. Streets © OpenStreetMap contributors, residents from WorldPop.|محسوبة أوفلاين بنفس المحرّك وبطقس ليلي قياسي. الشوارع © المساهمون في OpenStreetMap، والسكان من WorldPop.|Calculé hors ligne par ce moteur avec une météo nocturne standard. Rues © les contributeurs d’OpenStreetMap, habitants d’après WorldPop.|Offline mit diesem System und Standard-Nachtwetter berechnet. Straßen © OpenStreetMap-Mitwirkende, Bewohner nach WorldPop.|Calcolato offline da questo motore con meteo notturno standard. Strade © contributori OpenStreetMap, residenti da WorldPop.",
  open: "Open incident analysis|افتح تحليل الحادث|Ouvrir l’analyse d’incident|Ereignisanalyse öffnen|Apri l’analisi incidente",
  gatesTitle:
    "Eleven agents, three barriers|أحد عشر وكيل وتلات حواجز|Onze agents, trois barrières|Elf Agenten, drei Schranken|Undici agenti, tre barriere",
  gatesBody:
    "A language model reads the report and writes the messages. Every distance, population and route comes from published models and road data. At each barrier the Guardian compares the work with that record, and sends it back when something has no source.|نموذج لغوي بيقرا البلاغ ويكتب الرسائل. أي مسافة أو عدد سكان أو طريق جاي من نماذج منشورة وبيانات طرق. عند كل حاجز الحارس بيراجع الشغل على السجل، ويرجّعه لو فيه حاجة ملهاش مصدر.|Un modèle de langage lit le signalement et rédige les messages. Distances, populations et itinéraires viennent de modèles publiés et de données routières. À chaque barrière, le Gardien compare le travail au registre et le renvoie si une source manque.|Ein Sprachmodell liest die Meldung und schreibt die Nachrichten. Entfernungen, Bevölkerung und Routen stammen aus veröffentlichten Modellen und Straßendaten. An jeder Schranke vergleicht der Wächter die Arbeit mit dem Protokoll und weist sie zurück, wenn eine Quelle fehlt.|Un modello linguistico legge la segnalazione e scrive i messaggi. Distanze, popolazione e percorsi vengono da modelli pubblicati e dati stradali. A ogni barriera il Guardiano confronta il lavoro con il registro e lo rimanda se manca una fonte.",
  gate1:
    "Is the record what the report says?|هل السجل هو نفس كلام البلاغ؟|Le dossier correspond-il au signalement ?|Entspricht die Akte der Meldung?|La scheda corrisponde alla segnalazione?",
  gate2:
    "Does every number match its calculation?|هل كل رقم مطابق لحسابه؟|Chaque chiffre correspond-il à son calcul ?|Stimmt jede Zahl mit ihrer Berechnung überein?|Ogni numero corrisponde al suo calcolo?",
  gate3:
    "Can the plan be carried out on these roads?|هل الخطة تتنفّذ على الطرق دي؟|Le plan est-il réalisable sur ces routes ?|Ist der Plan auf diesen Straßen umsetzbar?|Il piano è realizzabile su queste strade?",
  resultsTitle:
    "Five recorded incidents, tested end to end|خمس حوادث موثّقة اتجرّبت من الأول للآخر|Cinq incidents documentés, testés de bout en bout|Fünf dokumentierte Vorfälle, vollständig getestet|Cinque incidenti documentati, testati dall’inizio alla fine",
  resultsBody:
    "The type of hazard was right in all five. Fourteen of fifteen barriers passed. In Majiya the open data holds no hospital, so the plan was sent back instead of approved.|نوع الخطر طلع صح في الخمسة. أربعتاشر حاجز من خمستاشر عدّوا. في ماجيا البيانات المفتوحة مفيهاش ولا مستشفى، فالخطة رجعت بدل ما تتعمد.|Le type de danger était juste dans les cinq cas. Quatorze barrières sur quinze ont été franchies. À Majiya, les données ouvertes ne contiennent aucun hôpital : le plan a été renvoyé.|Die Gefahrenart war in allen fünf Fällen richtig. Vierzehn von fünfzehn Schranken wurden passiert. In Majiya enthalten die offenen Daten kein Krankenhaus, daher ging der Plan zurück.|Il tipo di pericolo era giusto in tutti e cinque i casi. Quattordici barriere su quindici superate. A Majiya i dati aperti non hanno ospedali, quindi il piano è stato rimandato.",
  results: "Read the evaluation|اقرا التقييم|Lire l’évaluation|Auswertung lesen|Leggi la valutazione",
  code: "See the source code|شوف الكود المصدري|Voir le code source|Quellcode ansehen|Vedi il codice sorgente",
  credit:
    "Designed, developed and maintained by Mustafa ElSherif.|تصميم وتطوير وصيانة مصطفى الشريف.|Conçu, développé et maintenu par Mustafa ElSherif.|Entworfen, entwickelt und gepflegt von Mustafa ElSherif.|Progettato, sviluppato e mantenuto da Mustafa ElSherif.",
};

export const storyWords = (lang: Lang) => (key: keyof typeof story) =>
  story[key].split("|")[["en", "ar", "fr", "de", "it"].indexOf(lang)];
