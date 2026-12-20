import type { Lang } from "./i18n";

export const languages = { ar: "العربية", en: "English", fr: "Français", de: "Deutsch", it: "Italiano" };
const dictionary = {
  level: "Bridge level|مستوى الكوبري|Niveau du pont|Brückenebene|Livello del ponte",
  above: "On the bridge|فوق الكوبري|Sur le pont|Auf der Brücke|Sul ponte",
  below: "Under the bridge|تحت الكوبري|Sous le pont|Unter der Brücke|Sotto il ponte",
  direction:
    "Direction seen from a distance|الاتجاه اللي شايفه من بعيد|Direction observée de loin|Beobachtete Richtung|Direzione osservata",
  photoResult:
    "Image labels for review|نتيجة الصورة للمراجعة|Observations à vérifier|Bildhinweise zur Prüfung|Osservazioni da verificare",
  replace: "Apply correction|طبّق التصحيح|Appliquer la correction|Korrektur übernehmen|Applica correzione",
  proposal: "Proposed change|التعديل المقترح|Changement proposé|Vorschlag|Modifica proposta",
  separate:
    "Separate session · No automatic transfer.|جلسة مستقلة. لا يُنقل البلاغ تلقائيًا.|Session distincte sans transfert automatique.|Eigene Sitzung ohne automatische Übernahme.|Sessione separata senza trasferimento automatico.",
  sendAudio:
    "Send audio to Gemini for transcription|إرسال الصوت إلى Gemini للتفريغ|Transcrire via Gemini|Audio an Gemini senden|Trascrivi con Gemini",
  cover:
    "Tap to cover private details. Upload this copy to AEGIS X for analysis.|اضغط لتغطية البيانات الخاصة. ارفع النسخة دي بس للتحليل.|Touchez pour masquer puis envoyez cette copie à AEGIS X.|Details durch Tippen verdecken. Kopie an AEGIS X senden.|Tocca per coprire i dati. Invia questa copia ad AEGIS X.",
  gps: "Incident here · Use my location once|الحادث هنا · استخدم موقعي مرة واحدة|Ici · Localisation unique|Hier · Standort einmal nutzen|Qui · Usa posizione una volta",
  lookupNotice:
    "Coordinates sent to AEGIS X for lookup|الإحداثيات هتتبعت لـ AEGIS X للبحث|Coordonnées envoyées à AEGIS X|Koordinaten an AEGIS X senden|Coordinate inviate ad AEGIS X",
  archived:
    "English reference report · Recorded model answers may be used.|تقرير مرجعي بالإنجليزية. قد تُستخدم إجابات مسجلة.|Rapport anglais avec réponses enregistrées possibles.|Englischer Bericht mit möglichen gespeicherten Antworten.|Rapporto inglese con possibili risposte registrate.",
  redact:
    "Hide free text, time and coordinates|إخفاء النص الحر والوقت والإحداثيات|Masquer texte, heure et coordonnées|Text, Zeit und Koordinaten ausblenden|Nascondi testo, ora e coordinate",
  entranceNote:
    "Choose only if known. This identifies an entrance, never your position.|اختار لو متأكد. ده مدخل الحادث مش مكانك.|Choisir seulement si connu. Entrée du lieu, pas votre position.|Nur falls bekannt. Eingang am Ereignisort, nicht Ihr Standort.|Scegli solo se conosci l’ingresso del luogo.",
  pending:
    "Check the entrance before relying on any ranking.|راجع المدخل قبل الاعتماد على أي ترتيب.|Vérifiez l’entrée avant tout classement.|Eingang vor Nutzung der Rangfolge klären.|Verifica l’ingresso prima di usare la classifica.",
  independent:
    "Independent sources unverified|استقلال المصادر غير مؤكد|Indépendance non vérifiée|Unabhängigkeit ungeklärt|Indipendenza non verificata",
  home: "Home|الرئيسية|Accueil|Start|Home",
  report:
    "Prepare a report|جهّز تفاصيل البلاغ|Préparer un signalement|Meldung vorbereiten|Prepara segnalazione",
  practice: "Try safely|جرّب بأمان|Essai guidé|Sicher üben|Prova guidata",
  review: "Review evidence|مساحة التحليل|Analyser les faits|Analyse|Analisi",
  danger:
    "In danger? Call emergency services now.|في خطر دلوقتي؟ اتصل بالطوارئ فورًا.|En danger ? Appelez les secours immédiatement.|In Gefahr? Sofort den Notruf wählen.|In pericolo? Chiama subito i soccorsi.",
  egypt: "Egypt only|داخل مصر فقط|Égypte uniquement|Nur Ägypten|Solo Egitto",
  police: "Police|النجدة|Police|Polizei|Polizia",
  ambulance: "Ambulance|الإسعاف|Ambulance|Rettung|Ambulanza",
  fire: "Fire|الإطفاء|Pompiers|Feuerwehr|Vigili del fuoco",
  here: "I’m calling from Egypt|أنا بتصل من مصر|J’appelle d’Égypte|Ich rufe aus Ägypten an|Chiamo dall’Egitto",
  abroad:
    "Elsewhere, use local numbers.|خارج مصر استخدم أرقام الطوارئ المحلية.|Ailleurs, utilisez les numéros locaux.|Im Ausland lokale Nummern nutzen.|Altrove usa i numeri locali.",
  phone:
    "Dialer requested. Connection unknown.|تم طلب فتح الهاتف. الاتصال غير مؤكد.|Appel demandé. Connexion inconnue.|Wählfunktion angefordert. Verbindung unklar.|Chiamata richiesta. Connessione ignota.",
  headline:
    "What did you notice?|إيه اللي لاحظته؟|Qu’avez-vous remarqué ?|Was haben Sie bemerkt?|Cosa hai notato?",
  sub: "Put what you know into a short call brief.|رتّب اللي تعرفه في ملخص تقراه وقت المكالمة.|Préparez un résumé à lire au téléphone.|Bereiten Sie eine kurze Gesprächsnotiz vor.|Prepara un breve riepilogo per la chiamata.",
  hint: "Describe only what you know…|اكتب اللي تعرفه بس…|Décrivez les faits…|Nur bekannte Fakten…|Descrivi solo ciò che sai…",
  silent: "Use choices only|بلاغ من غير كلام|Sans parler|Ohne Sprache|Senza parlare",
  next: "Add a location|حدّد المكان|Préciser le lieu|Ort ergänzen|Indica il luogo",
  draft:
    "Private draft · Nothing sent|مسودة خاصة · لم يُرسل لأي جهة|Brouillon privé · Rien envoyé|Privater Entwurf · Nichts gesendet|Bozza privata · Nulla inviato",
  safe: "Practice · Calls and uploads off|تمرين · الاتصال والرفع معطّلين|Exercice · Appels et envois bloqués|Übung · Anruf und Upload aus|Esercizio · Chiamate e invii disattivati",
  exit: "Exit to real help|خروج للمساعدة الحقيقية|Quitter et obtenir de l’aide|Zur echten Hilfe|Esci e chiedi aiuto",
  training: "Fictional bridge|كوبري خيالي|Pont fictif|Fiktive Brücke|Ponte immaginario",
  prompt:
    "Two accounts. One crossing. See which detail changes the result.|روايتين ومعبر واحد. شوف إيه اللي يغيّر النتيجة.|Deux récits, un pont. Quel détail change le résultat ?|Zwei Aussagen, eine Brücke. Was ändert das Ergebnis?|Due racconti, un ponte. Quale dettaglio cambia il risultato?",
  start: "Start exercise|ابدأ التمرين|Commencer|Übung starten|Inizia",
  learn:
    "Explore a fictional exercise or inspect a source timeline.|جرّب موقف خيالي أو راجع تسلسل الأدلة التاريخية.|Exercice fictif ou sources historiques.|Übung oder historische Quellen erkunden.|Esercizio o fonti storiche.",
  expert:
    "Compare accounts, test assumptions and inspect the evidence.|قارن الروايات وجرّب الفرضيات وراجع مصدر كل معلومة.|Comparer les récits et tester les hypothèses.|Aussagen und Annahmen prüfen.|Confronta racconti e ipotesi.",
  history: "Historical sources|حالات موثّقة|Sources historiques|Historische Quellen|Fonti storiche",
  run: "Run isolated analysis|شغّل تحليل معزول|Analyse isolée|Isoliert analysieren|Analisi isolata",
  back: "Back|رجوع|Retour|Zurück|Indietro",
  undo: "Undo|تراجع|Annuler|Rückgängig|Annulla",
  unknown: "Unknown|مش عارف|Inconnu|Unbekannt|Non so",
  smoke: "Smoke|دخان|Fumée|Rauch|Fumo",
  injury: "Injury|إصابة|Blessure|Verletzung|Ferita",
  other: "Other|أخرى|Autre|Sonstiges|Altro",
  event: "Observation|الملاحظة|Observation|Beobachtung|Osservazione",
  place: "Where is the incident?|الحادث فين؟|Où est l’incident ?|Wo ist der Vorfall?|Dov’è l’incidente?",
  area: "Landmark, district or direction|علامة مميزة أو حي أو اتجاه|Repère, quartier ou direction|Orientierungspunkt oder Richtung|Punto di riferimento o direzione",
  entrance: "Which entrance?|أنهي مدخل؟|Quelle entrée ?|Welcher Eingang?|Quale ingresso?",
  E: "East entrance|المدخل الشرقي|Entrée est|Osteingang|Ingresso est",
  W: "West entrance|المدخل الغربي|Entrée ouest|Westeingang|Ingresso ovest",
  crossing: "Main crossing|المعبر الرئيسي|Pont principal|Hauptbrücke|Ponte principale",
  open: "Open|مفتوح|Ouvert|Offen|Aperto",
  closed: "Closed|مغلق|Fermé|Gesperrt|Chiuso",
  remote:
    "I’m away from the incident|أنا بعيد عن مكان الحادث|Je suis à distance|Ich bin weiter entfernt|Sono lontano dal luogo",
  seen: "I saw it|شفته|J’ai vu|Gesehen|Ho visto",
  heard: "I heard it|سمعته|J’ai entendu|Gehört|Ho sentito",
  relayed: "Second-hand|منقول|Rapporté|Aus zweiter Hand|Riferito",
  account: "How do you know?|سمعت ولا شفت؟|Quelle est la source ?|Welche Quelle?|Quale fonte?",
  brief: "Call brief|ملخص المكالمة|Résumé d’appel|Gesprächsnotiz|Riepilogo",
  injuries: "Injuries|المصابين|Blessés|Verletzte|Feriti",
  note: "Only answer from memory. Stay away from danger.|جاوب من اللي تعرفه بس. ما تقرّبش من الخطر.|Restez à distance. Ne vérifiez rien sur place.|Abstand halten. Nichts vor Ort prüfen.|Resta lontano dal pericolo. Non andare a verificare.",
  reading: "Read aloud|عرض للقراءة|Lire|Vorlesen|Leggi",
  snap: "Mark what I shared|حدّد اللي قلته|Marquer ce que j’ai dit|Gesagtes markieren|Segna quanto detto",
  save: "Save snapshot|احفظ النسخة|Garder cette version|Stand merken|Salva versione",
  changes: "Since I called|إيه اللي اتغيّر؟|Depuis mon appel|Seit dem Anruf|Dalla chiamata",
  same: "No changes|مفيش تغييرات|Aucun changement|Keine Änderung|Nessuna modifica",
  clear: "Clear|مسح|Effacer|Löschen|Cancella",
  copy: "Copy|نسخ|Copier|Kopieren|Copia",
  print: "Print / PDF|طباعة / PDF|Imprimer / PDF|Drucken / PDF|Stampa / PDF",
  witness: "Ask another witness|اسأل شاهد تاني|Demander à un témoin|Zeugen fragen|Chiedi a un testimone",
  confirm: "Confirm answer|تأكيد الإجابة|Confirmer|Bestätigen|Conferma",
  private:
    "Hand the phone to the witness|سلّم الهاتف للشاهد|Passez le téléphone au témoin|Telefon weitergeben|Passa il telefono al testimone",
  second: "Second account|الشاهد التاني|Autre témoin|Zweite Aussage|Seconda versione",
  conflict:
    "Accounts disagree. Entrance unconfirmed.|الروايتين مختلفتين. المدخل غير مؤكد.|Récits divergents. Entrée incertaine.|Widerspruch. Eingang unklar.|Versioni discordanti. Ingresso incerto.",
  sample:
    "Inspect a sample photo|حلّل صورة تدريب|Analyser une image exemple|Beispielbild prüfen|Analizza foto di esempio",
  detect: "Run detector|شغّل الكاشف|Détecter|Erkennung starten|Rileva",
  caveat:
    "Separate training image. No proof of cause or safety.|صورة تدريب مستقلة. مش دليل على السبب أو الأمان.|Exemple distinct. Cause et sécurité inconnues.|Separates Beispiel. Ursache und Sicherheit unklar.|Esempio separato. Causa e sicurezza ignote.",
  evidence: "Evidence|الأدلة|Preuves|Belege|Evidenze",
  agents: "Agent trace|سجل الوكلاء|Trace des agents|Agentenprotokoll|Registro agenti",
  scenario: "What-if|ماذا لو؟|Et si ?|Was wäre wenn?|E se?",
  result: "Road comparison|مقارنة الطرق|Comparaison des routes|Straßenvergleich|Confronto stradale",
  stable: "Shortest from|الأقصر من|Plus court depuis|Kürzester Weg ab|Più breve da",
  split: "No single ranking|مفيش ترتيب ثابت|Classement variable|Keine feste Reihenfolge|Ordine variabile",
  why: "The entrance changes which base is closer.|المدخل بيغيّر أنهي نقطة أقرب.|L’entrée change la base la plus proche.|Der Eingang ändert die nächste Station.|L’ingresso cambia la base più vicina.",
  whyRoad:
    "The crossing changes which base is closer.|حالة المعبر بتغيّر أنهي نقطة أقرب.|Le pont change la base la plus proche.|Die Brücke ändert die nächste Station.|Il ponte cambia la base più vicina.",
  caution:
    "Fictional road lengths. Vehicle availability unknown.|أطوال طرق خيالية. توافر العربيات غير معروف.|Routes fictives. Disponibilité inconnue.|Fiktive Wege. Verfügbarkeit unklar.|Strade fittizie. Disponibilità ignota.",
  gate: "No verified coordinates. Ground analysis blocked.|مفيش إحداثيات مؤكدة. التحليل الميداني متوقف.|Coordonnées non vérifiées. Analyse bloquée.|Keine bestätigten Koordinaten. Analyse gesperrt.|Coordinate non verificate. Analisi bloccata.",
  human:
    "Human review required|لازم مراجعة بشرية|Vérification humaine requise|Menschliche Prüfung nötig|Revisione umana necessaria",
  base: "Reported|المبلّغ عنه|Signalé|Gemeldet|Segnalato",
  reset: "Restore baseline|ارجع للأصل|Rétablir|Zurücksetzen|Ripristina",
  ask: "Ask AEGIS|اسأل AEGIS|Demander à AEGIS|AEGIS fragen|Chiedi ad AEGIS",
  question:
    "What is still uncertain?|إيه اللي لسه مش مؤكد؟|Que reste-t-il à confirmer ?|Was ist noch unklar?|Cosa resta da confermare?",
  unavailable:
    "Unavailable. Keep using the text brief.|غير متاح. تقدر تكمل بالملخص النصي.|Indisponible. Continuez par écrit.|Nicht verfügbar. Text weiter nutzen.|Non disponibile. Continua con il testo.",
  model:
    "Advanced hazard analysis|تحليل المخاطر المتقدم|Analyse avancée des risques|Erweiterte Gefahrenanalyse|Analisi avanzata dei rischi",
  time: "Time observed|وقت الملاحظة|Heure observée|Beobachtungszeit|Ora di osservazione",
  version: "Revision|نسخة|Version|Stand|Versione",
  voice: "Voice|صوت|Voix|Sprache|Voce",
  photo: "Photo|صورة|Photo|Foto|Foto",
  directory: "Nearby records|نقاط مسجلة قريبة|Points répertoriés|Einträge in der Nähe|Punti registrati",
  lookup:
    "Look up this incident point|ابحث من نقطة الحادث دي|Chercher autour du point|An diesem Ort suchen|Cerca da questo punto",
  distance:
    "Straight line · No availability data|خط مستقيم · التوافر غير معروف|À vol d’oiseau · Disponibilité inconnue|Luftlinie · Verfügbarkeit unklar|Linea d’aria · Disponibilità ignota",
  hospital: "Hospital|مستشفى|Hôpital|Krankenhaus|Ospedale",
  method: "Evaluation|التقييم|Évaluation|Auswertung|Valutazione",
  about: "About|عن المشروع|À propos|Über uns|Informazioni",
  offline: "Local template|قالب محلي|Modèle local|Lokale Vorlage|Modello locale",
  inspect: "Review brief|راجع الملخص|Vérifier le résumé|Notiz prüfen|Rivedi riepilogo",
  source: "Source|المصدر|Source|Quelle|Fonte",
  none: "No records|لا توجد سجلات|Aucune donnée|Keine Einträge|Nessun dato",
  read: "Speak|استمع|Écouter|Anhören|Ascolta",
  stop: "Stop|إيقاف|Arrêter|Stopp|Ferma",
  edit: "Edit|تعديل|Modifier|Bearbeiten|Modifica",
  path: "Paths and sources|المسارات والمصادر|Trajets et sources|Wege und Quellen|Percorsi e fonti",
  details: "More details|تفاصيل أكتر|Détails|Details|Dettagli",
};
export type Word = keyof typeof dictionary;
export const words = (lang: Lang) => (key: Word | "?") =>
  dictionary[key === "?" ? "unknown" : key].split("|")[["en", "ar", "fr", "de", "it"].indexOf(lang)];
export type Translate = ReturnType<typeof words>;
