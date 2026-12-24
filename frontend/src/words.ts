import type { Lang } from "./i18n";

export const languages = { ar: "العربية", en: "English", fr: "Français", de: "Deutsch", it: "Italiano" };
const dictionary = {
  "aqaba-2022":
    "Aqaba port chlorine gas release|تسرّب الكلور في ميناء العقبة|Fuite de chlore au port d’Aqaba|Chlorgasaustritt im Hafen von Aqaba|Fuga di cloro nel porto di Aqaba",
  "majiya-2024":
    "Majiya fuel tanker explosion|انفجار ناقلة وقود في ماجيا|Explosion d’un camion-citerne à Majiya|Tankwagenexplosion in Majiya|Esplosione di un’autocisterna a Majiya",
  "ramses-2019":
    "Ramses Station locomotive crash and fire|اصطدام جرار وحريق بمحطة رمسيس|Collision et incendie à la gare Ramsès|Lokunfall und Brand im Ramses-Bahnhof|Incidente ferroviario e incendio alla stazione Ramses",
  "tleil-2021":
    "Al-Tleil fuel tank explosion, Akkar|انفجار خزان وقود في التليل بعكار|Explosion d’un réservoir à Al-Tleil, Akkar|Tankexplosion in Al-Tleil, Akkar|Esplosione di un serbatoio ad Al-Tleil, Akkar",
  "warraq-2026":
    "Al-Warraq Ring Road fuel tanker fire|حريق ناقلة وقود على الدائري بالوراق|Incendie d’un camion-citerne à Al-Warraq|Tankwagenbrand auf der Ringstraße in Al-Warraq|Incendio di un’autocisterna sulla tangenziale di Al-Warraq",
  official: "Official source|مصدر رسمي|Source officielle|Offizielle Quelle|Fonte ufficiale",
  press: "Press|صحافة|Presse|Presse|Stampa",
  conflicting:
    "Conflicting accounts|روايات متضاربة|Récits contradictoires|Widersprüchliche Angaben|Versioni discordanti",
  original: "Original text|النص الأصلي|Texte original|Originaltext|Testo originale",
  cairo: "Cairo|القاهرة|Le Caire|Kairo|Il Cairo",
  onlineMap: "Load street map|تحميل خريطة الشوارع|Charger le plan|Straßenkarte laden|Carica mappa stradale",
  tileNotice:
    "OpenFreeMap receives your IP address and the area in view.|هيظهر لـ OpenFreeMap عنوان IP والمنطقة المعروضة.|OpenFreeMap reçoit votre adresse IP et la zone affichée.|OpenFreeMap erhält Ihre IP-Adresse und den angezeigten Bereich.|OpenFreeMap riceve il tuo indirizzo IP e la zona visualizzata.",
  tileError:
    "Street map unavailable. The local diagram still works.|خريطة الشوارع غير متاحة. الرسم المحلي ما زال متاحًا.|Plan indisponible. Le schéma local reste disponible.|Karte nicht verfügbar. Die lokale Skizze bleibt verfügbar.|Mappa non disponibile. Lo schema locale funziona ancora.",
  invalidPoint:
    "Enter latitude (−90 to 90), then longitude (−180 to 180), separated by a comma.|اكتب دائرة العرض (من ‎−90 إلى 90) ثم فاصلة ثم خط الطول (من ‎−180 إلى 180).|Saisissez la latitude (−90 à 90), une virgule et la longitude (−180 à 180).|Breite (−90 bis 90) und Länge (−180 bis 180) mit Komma trennen.|Inserisci latitudine (da −90 a 90) e longitudine (da −180 a 180) separate da virgola.",
  plateNote:
    "Greater Cairo: main roads, hospitals and where people live. © OpenStreetMap contributors, WorldPop, Copernicus|القاهرة الكبرى: الطرق الرئيسية والمستشفيات وأماكن السكن. © المساهمون في OpenStreetMap وWorldPop وCopernicus|Le Grand Caire : routes principales, hôpitaux et zones habitées. © contributeurs OpenStreetMap, WorldPop, Copernicus|Großraum Kairo: Hauptstraßen, Krankenhäuser, Wohngebiete. © OpenStreetMap-Mitwirkende, WorldPop, Copernicus|Il Cairo e dintorni: strade principali, ospedali, zone abitate. © contributori OpenStreetMap, WorldPop, Copernicus",
  pickHint:
    "Choose a point on the map, or type its coordinates.|اختار نقطة على الخريطة أو اكتب إحداثياتها.|Choisissez un point sur le plan ou saisissez ses coordonnées.|Punkt auf der Karte wählen oder Koordinaten eingeben.|Scegli un punto sulla mappa o scrivi le coordinate.",
  noStreets:
    "No installed streets here|مفيش شوارع مسجّلة هنا|Aucune rue installée ici|Keine installierten Straßen hier|Nessuna strada installata qui",
  streetSource:
    "Main streets © OpenStreetMap contributors, drawn from this server.|الشوارع الرئيسية © المساهمون في OpenStreetMap، مرسومة من السيرفر ده.|Rues principales © les contributeurs d’OpenStreetMap, tracées depuis ce serveur.|Hauptstraßen © OpenStreetMap-Mitwirkende, von diesem Server gezeichnet.|Strade principali © contributori OpenStreetMap, disegnate da questo server.",
  zoomIn: "Zoom in|تكبير|Agrandir|Vergrößern|Ingrandisci",
  zoomOut: "Zoom out|تصغير|Réduire|Verkleinern|Riduci",
  recentre: "Back to the incident|رجوع لمكان الحادث|Revenir à l’incident|Zurück zum Vorfall|Torna all’incidente",
  diagram: "Local diagram|رسم محلي|Schéma local|Lokale Skizze|Schema locale",
  changeDistance:
    "Distance changes|التغيّر في المسافة|Écarts de distance|Distanzänderungen|Variazioni di distanza",
  contents: "On this page|محتويات الصفحة|Sur cette page|Auf dieser Seite|In questa pagina",
  assessment:
    "Simulation only. Model output needs human review.|محاكاة فقط. النتائج محتاجة مراجعة بشرية.|Simulation uniquement. Vérification humaine nécessaire.|Nur Simulation. Ergebnisse von Menschen prüfen lassen.|Solo simulazione. È necessaria una verifica umana.",

  routes: "Navigation|التنقل|Navigation|Navigation|Navigazione",
  language: "Language|اللغة|Langue|Sprache|Lingua",
  timeline:
    "Decision history|سجل القرارات|Historique des décisions|Entscheidungsverlauf|Cronologia decisioni",
  revisions: "Recent changes|آخر التعديلات|Modifications récentes|Letzte Änderungen|Modifiche recenti",
  restore:
    "Restore this version|استرجع النسخة دي|Restaurer cette version|Diese Version wiederherstellen|Ripristina questa versione",
  system: "System status|حالة النظام|État du système|Systemstatus|Stato del sistema",
  licences: "Licences|التراخيص|Licences|Lizenzen|Licenze",
  coverage: "Map coverage|تغطية الخريطة|Couverture cartographique|Kartenabdeckung|Copertura della mappa",
  coverageNote:
    "OpenStreetMap records by area. Counts do not indicate availability.|سجلات OpenStreetMap حسب المنطقة. الأعداد لا تعني جاهزية الخدمة.|Données OpenStreetMap par zone, sans garantie de disponibilité.|OpenStreetMap-Einträge je Gebiet, ohne Verfügbarkeitsgarantie.|Dati OpenStreetMap per zona, senza garanzia di disponibilità.",
  localBrief:
    "You can prepare a brief on this page without a map, location or AI provider.|تقدر تجهز الملخص هنا من غير خريطة أو تحديد موقعك أو خدمة ذكاء اصطناعي.|Préparez un résumé ici sans carte, localisation ou IA.|Eine Gesprächsnotiz ist hier ohne Karte, Standort oder KI möglich.|Prepara un riepilogo qui senza mappa, posizione o IA.",
  dispatch:
    "Agency dispatch|إرسال للجهات الرسمية|Envoi aux secours|Alarmierung von Einsatzkräften|Invio ai soccorsi",
  configured: "Configured|مُعدّ|Configuré|Konfiguriert|Configurato",
  disabled: "Off|متوقف|Désactivé|Aus|Disattivato",
  detector:
    "Image detector · YOLO11|كاشف الصور · YOLO11|Détection visuelle · YOLO11|Bilderkennung · YOLO11|Rilevamento immagini · YOLO11",
  provider:
    "External AI · Gemini|ذكاء اصطناعي خارجي · Gemini|IA externe · Gemini|Externe KI · Gemini|IA esterna · Gemini",
  refresh: "Refresh|تحديث|Actualiser|Aktualisieren|Aggiorna",
  loadingNow: "Loading…|جار التحميل…|Chargement…|Ladevorgang…|Caricamento…",
  partial:
    "Some areas could not load.|تعذر تحميل بعض المناطق.|Certaines zones sont indisponibles.|Einige Gebiete fehlen.|Alcune zone non sono disponibili.",
  closeSheet: "Close|إغلاق|Fermer|Schließen|Chiudi",
  location: "Location|المكان|Lieu|Ort|Luogo",
  intelligence: "Incident analysis|تحليل الحادث|Analyse d’incident|Ereignisanalyse|Analisi incidente",
  describe:
    "Describe what you saw or heard|احكي اللي شفته أو سمعته|Décrivez ce que vous avez vu ou entendu|Was haben Sie gesehen oder gehört?|Descrivi ciò che hai visto o sentito",
  moveOn: "Continue|متابعة|Continuer|Weiter|Continua",
  situation:
    "Prepare a call brief|جهّز ملخص المكالمة|Préparer un résumé d’appel|Gesprächsnotiz vorbereiten|Prepara una nota per la chiamata",
  readOnly:
    "Review only · No dispatch|للمراجعة فقط · لا يوجد إرسال|Examen uniquement · Aucun envoi|Nur zur Prüfung · Kein Versand|Solo revisione · Nessun invio",
  approve: "Selected|تم الاختيار|Choisi|Ausgewählt|Selezionato",
  reject: "Rejected|مرفوض|Rejeté|Abgelehnt|Rifiutato",
  correction: "Edited|تم التعديل|Modifié|Bearbeitet|Modificato",
  lat: "Latitude|دائرة العرض|Latitude|Breitengrad|Latitudine",
  lon: "Longitude|خط الطول|Longitude|Längengrad|Longitudine",
  safeExit: "Exit|خروج|Quitter|Beenden|Esci",
  stepLabel: "Steps|الخطوات|Étapes|Schritte|Passaggi",
  callNumbers:
    "Emergency numbers in Egypt|أرقام الطوارئ في مصر|Numéros d’urgence en Égypte|Notrufnummern in Ägypten|Numeri di emergenza in Egitto",

  requested:
    "Requested from AEGIS · No emergency report sent|طلب من AEGIS · مفيش بلاغ اتبعت للطوارئ|Demande à AEGIS · Aucun envoi aux secours|Anfrage an AEGIS · Keine Notfallmeldung gesendet|Richiesta ad AEGIS · Nessun invio ai soccorsi",
  zones: "Modelled zones|النطاقات المحسوبة|Zones simulées|Modellzonen|Zone simulate",
  red: "Inner|داخلي|Intérieure|Innen|Interna",
  orange: "Middle|أوسط|Intermédiaire|Mitte|Intermedia",
  yellow: "Outer|خارجي|Extérieure|Außen|Esterna",
  dateSeen:
    "Observation date · optional|تاريخ المشاهدة · اختياري|Date observée · facultative|Beobachtungsdatum · optional|Data osservata · facoltativa",
  basisQuestion:
    "Why did the ranking change?|ليه الترتيب اتغيّر؟|Pourquoi ce classement ?|Warum dieser Rang?|Perché cambia l’ordine?",
  calculated:
    "Computed on the fictional network|محسوب على شبكة خيالية|Calcul sur réseau fictif|Im fiktiven Netz berechnet|Calcolo su rete fittizia",
  graphHelp:
    "Each count is a pair of conflicting rankings the answer separates. A tie favours the entrance. No probabilities.|العدد هو أزواج الترتيبات المختلفة اللي الإجابة بتفصل بينهم. وقت التعادل بنسأل عن المدخل. دي مش احتمالات.|Nombre de paires en désaccord distinguées. Priorité à l’entrée en cas d’égalité. Aucune probabilité.|Anzahl getrennter Rangkonflikte. Bei Gleichstand zuerst Eingang. Keine Wahrscheinlichkeit.|Coppie discordanti separate dalla risposta. A parità, prima l’ingresso. Nessuna probabilità.",
  marked:
    "Time since observation if dated, otherwise time since entry|العمر من وقت المشاهدة المؤرخة أو من وقت تسجيل المعلومة|Âge depuis observation datée ou saisie|Alter ab datierter Beobachtung oder Eingabe|Età da osservazione datata o inserimento",
  sensitivity: "Test assumptions|اختبار الافتراضات|Tester les hypothèses|Annahmen prüfen|Verifica ipotesi",
  rankingUncertain:
    "Ranking depends on assumptions|الترتيب متوقف على الافتراضات|Classement incertain|Reihenfolge unsicher|Ordine incerto",
  stressExplanation:
    "Simulation only. Each row removes one assumed benefit and shows the lowest model score. Check the missing capability before relying on a ranking.|محاكاة فقط. كل سطر بيلغي فائدة مفترضة وبيعرض أقل درجة في النموذج. راجع توافر الإمكانية قبل الاعتماد على الترتيب.|Simulation. Chaque ligne retire un avantage supposé et indique le score minimal. Vérifier les moyens.|Simulation. Jede Zeile entfernt einen angenommenen Vorteil und zeigt den kleinsten Modellwert. Kapazität prüfen.|Simulazione. Ogni riga elimina un vantaggio ipotetico e mostra il punteggio minimo. Verifica la capacità.",
  alertCheck:
    "Compare with source|راجع مع المصدر|Comparer à la source|Mit Quelle vergleichen|Confronta con la fonte",
  alertNotice:
    "Review drafts only. No alerts sent.|مسودات للمراجعة فقط. مفيش أي إرسال.|Brouillons à vérifier. Aucun envoi.|Entwürfe zur Prüfung. Kein Versand.|Bozze da verificare. Nessun invio.",
  alertChanged:
    "Wording or instruction changed. Copy blocked.|النص أو التعليمات اتغيروا. النسخ مقفول.|Texte modifié. Copie bloquée.|Text geändert. Kopie gesperrt.|Testo modificato. Copia bloccata.",
  alertNumbers:
    "Check quantities, units and time.|راجع الأرقام والوحدات والتوقيت.|Vérifier chiffres, unités et heure.|Zahlen, Einheiten und Uhrzeit prüfen.|Controlla cifre, unità e ora.",
  alertNegation:
    "Check missing or altered negation.|راجع النفي المحذوف أو المتغير.|Vérifier la négation.|Verneinung prüfen.|Controlla la negazione.",
  alertSign:
    "I checked this exact text and its evidence|راجعت النص ده وأدلته|J’ai vérifié ce texte et ses sources|Text und Belege geprüft|Ho verificato testo e fonti",
  pinHint:
    "Use the coordinate fields or continue without a map.|اكتب الإحداثيات أو كمّل من غير خريطة.|Saisissez les coordonnées ou continuez sans carte.|Koordinaten eingeben oder ohne Karte fortfahren.|Inserisci le coordinate o continua senza mappa.",
  schematic:
    "Local diagram · model output for review only|رسم محلي · ناتج نموذج للمراجعة فقط|Schéma local · calcul à vérifier|Lokale Skizze · Modell prüfen|Schema locale · simulazione da verificare",
  discard: "Discard this analysis|امسح التحليل ده|Supprimer cette analyse|Analyse löschen|Elimina analisi",
  analysisConsent:
    "Analysis sends the report to AEGIS. It may use Gemini and external weather. Nothing goes to emergency services.|التحليل بيبعت البيانات لـ AEGIS وممكن يستخدم Gemini وخدمة طقس خارجية. مفيش إرسال للطوارئ.|Analyse via AEGIS avec Gemini et météo externe possibles. Aucun envoi aux secours.|Analyse durch AEGIS, eventuell mit Gemini und Wetterdienst. Kein Versand an Rettungsdienste.|Analisi su AEGIS con possibile uso di Gemini e meteo esterno. Nessun invio ai soccorsi.",
  adjust:
    "Move the point or edit coordinates, then look up again.|حرّك النقطة أو عدّل الإحداثيات وابحث تاني.|Déplacez le point ou modifiez les coordonnées puis relancez.|Punkt verschieben oder Koordinaten ändern und erneut suchen.|Sposta il punto o modifica le coordinate e cerca di nuovo.",
  deviceOff:
    "Device dictation unavailable. Type or record below.|الإملاء المحلي مش متاح. اكتب أو سجّل هنا.|Dictée locale indisponible. Tapez ou enregistrez.|Lokales Diktat fehlt. Tippen oder aufnehmen.|Dettatura locale non disponibile. Scrivi o registra.",
  device: "Dictate on device|إملاء على جهازك|Dictée locale|Lokal diktieren|Dettatura locale",
  verifyWords:
    "Check names, numbers and negatives.|راجع الأسماء والأرقام والنفي.|Vérifiez noms, chiffres et négations.|Namen, Zahlen und Verneinung prüfen.|Verifica nomi, numeri e negazioni.",
  camera: "Rear camera|كاميرا خلفية|Caméra arrière|Rückkamera|Fotocamera posteriore",
  front: "Front camera|كاميرا أمامية|Caméra avant|Frontkamera|Fotocamera anteriore",
  capture: "Capture|التقط|Prendre|Aufnehmen|Scatta",
  compareFrames:
    "Compare two frames|قارن صورتين|Comparer deux images|Zwei Bilder vergleichen|Confronta due immagini",
  pinFrame: "Keep this frame here|احتفظ بالصورة هنا|Garder cette image|Bild hier behalten|Tieni questa foto",
  angle:
    "I have added a second view from the same position|اخترت صورة تانية من نفس الزاوية|Deuxième image du même angle|Zweites Bild aus demselben Winkel|Seconda foto dalla stessa angolazione",
  frameConsent:
    "Use only photos you may compare. Keep one here and choose another. Comparison stays on this device.|استخدم صور مسموح لك تقارنها. احتفظ بواحدة واختار التانية. المقارنة على الجهاز بس.|Avec accord, gardez une photo puis ouvrez la seconde. Comparaison locale.|Mit Einwilligung ein Bild behalten, zweites öffnen. Vergleich nur lokal.|Con consenso tieni una foto e apri la seconda. Confronto locale.",
  frameLimits:
    "Human review only. Pixel changes cannot establish spread or safety.|للمراجعة البشرية بس. اختلاف الصورة ما يثبتش انتشار أو أمان.|Vérification humaine. Ni propagation ni sécurité établies.|Manuell prüfen. Kein Nachweis für Ausbreitung oder Sicherheit.|Verifica umana. Nessuna prova di diffusione o sicurezza.",
  repeatFrame: "Repeated copy|نسخة مكررة|Copie identique|Identische Kopie|Copia identica",
  oneFrame:
    "2 frames · 1 image source|صورتين · مصدر صورة واحد|2 images · 1 source|2 Bilder · 1 Quelle|2 immagini · 1 fonte",
  linkFrames:
    "Link as copies of one source|اربطهم كمصدر واحد|Relier à la même source|Als Kopien verknüpfen|Collega come copie",
  moved:
    "Cannot align views|الزاويتين مش متطابقين|Vues incompatibles|Ausschnitte unvereinbar|Viste non allineate",
  lighting:
    "Lighting changed. Compare manually.|الإضاءة اتغيّرت. راجع بنفسك.|Éclairage modifié. Comparer à la main.|Licht geändert. Manuell prüfen.|Luce diversa. Confronto manuale.",
  quality:
    "Insufficient contrast or detail|تفاصيل الصورة مش واضحة|Détail insuffisant|Zu wenig Details|Dettagli insufficienti",
  difference:
    "Review highlighted differences|راجع الفروق المحددة|Vérifier les écarts|Unterschiede prüfen|Verifica le differenze",
  similar: "Possible duplicate|ممكن تكون نسخة|Copie possible|Mögliches Duplikat|Possibile copia",
  added: "Added|اتضافت|Ajoutée|Hinzugefügt|Aggiunta",
  handover: "Shift handover|استلام الوردية|Relève|Schichtübergabe|Cambio turno",
  snapshotNote:
    "Static copy. Check the latest revision before use.|نسخة ثابتة. راجع آخر تعديل قبل الاستخدام.|Copie figée. Vérifier la dernière version.|Statische Kopie. Aktuelle Version prüfen.|Copia statica. Verifica l’ultima versione.",
  minimal:
    "Send field status, times, source types and conflict flags to AEGIS for review. Text, images and coordinates stay here.|ابعت حالة الحقول والتوقيت ونوع المصدر والتعارض للمراجعة في AEGIS. النص والصور والإحداثيات هتفضل هنا.|Envoyer les états, horaires, types de sources et conflits à AEGIS. Texte, images et coordonnées restent ici.|Status, Zeiten, Quellentypen und Konflikte an AEGIS senden. Text, Bilder und Koordinaten bleiben hier.|Invia stati, orari, fonti e conflitti ad AEGIS. Testo, immagini e coordinate restano qui.",
  check:
    "Check dependencies|راجع تأثير التعديل|Vérifier les dépendances|Abhängigkeiten prüfen|Verifica dipendenze",
  modified: "Changed|اتغيّر|Modifié|Geändert|Modificato",
  reviewing: "Needs review|محتاج مراجعة|À vérifier|Prüfen|Da verificare",
  recheck: "Review by|راجع قبل|Revoir avant|Prüfen bis|Verifica entro",
  superseded:
    "Earlier check. Review the new facts.|مراجعة قديمة. راجع المعلومات الجديدة.|Vérification antérieure. Revoir les faits.|Ältere Prüfung. Neue Angaben prüfen.|Controllo precedente. Verifica i nuovi dati.",
  expired: "Review overdue|فات وقت المراجعة|Révision en retard|Prüfung überfällig|Verifica scaduta",
  recorded: "Reported|تم تدوينه|Signalé|Gemeldet|Riferito",
  vision: "Image model|نموذج الصور|Modèle visuel|Bildmodell|Modello visivo",
  receiptRule:
    "Minutes for seen / heard / forwarded / image / unknown are 15 / 10 / 5 / 10 / 5. No entry means unobserved.|بالدقائق للمشاهد والمسموع والمنقول والصورة والمجهول بالترتيب ١٥ و١٠ و٥ و١٠ و٥. غياب المعلومة مش دليل أمان.|Rappel en minutes. Vu, entendu, relayé, image, inconnu 15 / 10 / 5 / 10 / 5. Absence de données sans garantie.|Minuten für gesehen, gehört, weitergeleitet, Bild, unbekannt 15 / 10 / 5 / 10 / 5. Keine Daten sind keine Entwarnung.|Minuti per visto, sentito, inoltrato, foto, ignoto 15 / 10 / 5 / 10 / 5. Nessuna garanzia senza dati.",
  obstruction:
    "Also block a link|اقفل وصلة كمان|Bloquer un autre lien|Weitere Sperrung|Blocca un altro tratto",
  changedRank: "The ranking changed|الترتيب اتغيّر|Le classement change|Reihenfolge geändert|Ordine cambiato",
  sameRank: "Same conclusion|نفس الاستنتاج|Même conclusion|Gleicher Befund|Stessa conclusione",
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
  fire: "Fire|حريق|Incendie|Brand|Incendio",
  fireService: "Fire|الإطفاء|Pompiers|Feuerwehr|Vigili del fuoco",
  here: "I’m calling from Egypt|أنا بتصل من مصر|J’appelle d’Égypte|Ich rufe aus Ägypten an|Chiamo dall’Egitto",
  abroad:
    "Elsewhere, use local numbers.|خارج مصر استخدم أرقام الطوارئ المحلية.|Ailleurs, utilisez les numéros locaux.|Im Ausland lokale Nummern nutzen.|Altrove usa i numeri locali.",
  phone:
    "Dialer requested. Connection unknown.|تم طلب فتح الهاتف. الاتصال غير مؤكد.|Appel demandé. Connexion inconnue.|Wählfunktion angefordert. Verbindung unklar.|Chiamata richiesta. Connessione ignota.",
  headline:
    "What did you notice?|إيه اللي لاحظته؟|Qu’avez-vous remarqué ?|Was haben Sie bemerkt?|Cosa hai notato?",
  sub: "Put what you know into a short call brief.|رتّب اللي تعرفه في ملخص تقراه وقت المكالمة.|Préparez un résumé à lire au téléphone.|Bereiten Sie eine kurze Gesprächsnotiz vor.|Prepara un breve riepilogo per la chiamata.",
  hint: "Describe only what you know…|اكتب اللي تعرفه بس…|Décrivez les faits…|Nur bekannte Fakten…|Descrivi solo ciò che sai…",
  silent: "Use choices only|استخدم الاختيارات بس|Utiliser les choix|Nur Auswahlfelder|Usa solo le opzioni",
  next: "Add a location|حدّد المكان|Préciser le lieu|Ort ergänzen|Indica il luogo",
  draft:
    "Private draft · Nothing sent|مسودة خاصة · لم يُرسل لأي جهة|Brouillon privé · Rien envoyé|Privater Entwurf · Nichts gesendet|Bozza privata · Nulla inviato",
  safe: "Practice · Calls and uploads off|تمرين · الاتصال والرفع معطّلين|Exercice · Appels et envois bloqués|Übung · Anruf und Upload aus|Esercizio · Chiamate e invii disattivati",
  exit: "Exit to real help|خروج للمساعدة الحقيقية|Quitter et obtenir de l’aide|Zur echten Hilfe|Esci e chiedi aiuto",
  training: "Fictional bridge|كوبري خيالي|Pont fictif|Fiktive Brücke|Ponte immaginario",
  bridgePhoto:
    "The Tahya Misr bridge in Cairo. The bridge in the exercise is invented.|كوبري تحيا مصر في القاهرة. كوبري التمرين متخيَّل.|Le pont Tahya Misr au Caire. Celui de l’exercice est inventé.|Die Tahya-Misr-Brücke in Kairo. Die Brücke der Übung ist erfunden.|Il ponte Tahya Misr al Cairo. Quello dell’esercizio è inventato.",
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
export function areaName(id: string, t: Translate) {
  return ["cairo", "aqaba-2022", "majiya-2024", "ramses-2019", "tleil-2021", "warraq-2026"].includes(id)
    ? t(id as Word)
    : id;
}
export type Word = keyof typeof dictionary;
export const words = (lang: Lang) => (key: Word | "?") =>
  dictionary[key === "?" ? "unknown" : key].split("|")[["en", "ar", "fr", "de", "it"].indexOf(lang)];
export type Translate = ReturnType<typeof words>;
