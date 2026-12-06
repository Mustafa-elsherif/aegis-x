"""The words of the Incident Action Plan PDF in each interface language.

The planner stores its plan in Arabic, the language of the responders it was built for.
The PDF rebuilds every sentence it can from the plan's structured fields (zone kind and
level, hazard model, weather reading, chosen option) in the reader's language, and maps
the planner's and medical agent's fixed notes to their translations. Place, road and
hospital names stay as the map gives them.
"""

from __future__ import annotations

import re
from typing import Any

from aegis.agents.communications import CLASS_LABELS
from aegis.agents.planner import (
    COMMAND_AR,
    COMPASS_AR,
    INTERVENTIONS_AR,
    KIND_AR,
    LEVEL_AR,
    MODEL_AR,
    STABILITY_AR,
    TEAMS_AR,
)

LANGS = ("ar", "en", "fr", "de", "it")

# The planner's and medical agent's fixed notes, as they are stored.
NOTES_AR = {
    "baseline": "لم يُختر بديل من تحليل ماذا لو؛ الخطة مبنية على خط الأساس.",
    "no_count": "لم يُبلَّغ عن عدد المصابين بعد؛ المستشفيات مرتبة حسب زمن الوصول فقط.",
    "no_hospital": "لا يوجد مستشفى ضمن نطاق التوأم الرقمي؛ لم يُخطَّط أي نقل.",
    "no_ccp": "لا توجد نقطة على الطريق خارج المنطقة الحمراء تصل إلى مستشفى؛ راجعوا الإغلاقات.",
    "no_burn": "لا يوجد في الخطة مستشفى بوحدة حروق مؤكدة؛ تحققوا من أسرّة الحروق.",
}
CHOSEN_AR = "الخطة مبنية على البديل الأعلى ترتيبًا: {x}."
UNPLACED_AR = re.compile(r"^(\d+) من المصابين المبلغ عنهم بلا مكان في مستشفيات الخطة\.$")
NO_WEATHER_AR = "لا تتوفر قراءة طقس لهذا الحادث؛ نماذج الانتشار تعمل بافتراضات محافظة."
LINK_AR = re.compile(r"^وصلة (\d+)$")
SIDE_STREETS_AR = "شوارع جانبية غير مسماة"
SECTOR_AR = re.compile(r"^القطاع (\d+) \((.+)\)$")

TEXT: dict[str, dict[str, Any]] = {
    "ar": {
        "title": "خطة عمل الحادث",
        "meta": "الحادث {id} · صدرت {when}",
        "sec": {
            "summary": "ملخص الحادث",
            "sectors": "القطاعات والفرق",
            "closures": "إغلاق الطرق",
            "detours": "المسارات البديلة",
            "routes": "نقل المصابين",
            "resources": "الموارد",
            "command": "هيكل القيادة",
            "notes": "ملاحظات",
        },
        "empty": {
            "sectors": "لم تُحسب مناطق خطر.",
            "closures": "لا توجد إغلاقات في هذه الخطة.",
            "detours": "لا توجد مسارات بديلة لازمة.",
            "routes": "لا يوجد نقل مخطط.",
        },
        "summary": {
            "class": "نوع الحادث",
            "place": "المكان",
            "substance": "المادة",
            "quantity": "الكمية",
            "casualties": "المصابون المبلغ عنهم",
            "weather": "الطقس",
        },
        "h_sectors": ["القطاع", "الخطر", "المدى", "السكان (تقدير)", "الطرق المغلقة", "الفرق"],
        "h_closures": ["الطريق", "نقطة الإغلاق"],
        "h_detours": ["الطريق المغلق", "عبر", "طول البديل", "التأخير"],
        "h_routes": ["المستشفى", "الدور", "المصابون", "زمن الوصول", "وحدة حروق"],
        "routes_note": "الانطلاق من نقطة تجميع المصابين خارج المنطقة الحمراء.",
        "unit": {"kg": "كجم", "m3": "م³", "m": "م", "km": "كم", "min": "د"},
        "yes": "نعم",
        "no": "لا",
        "unconfirmed": "غير مؤكد",
        "conflicting": "متضارب: ",
        "unknown": "غير معروف",
        "list_sep": "، ",
        "unnamed_road": "طريق غير مسمى",
        "link": "وصلة {n}",
        "side_streets": SIDE_STREETS_AR,
        "page": "صفحة {n}",
        "disclaimer": (
            "هذه الخطة تقديرات أولية من نماذج فيزيائية وبيانات مفتوحة، وكل رقم فيها مسجل في "
            "سجل التدقيق. لا تغني عن تقييم الموقع وقرار القائد الميداني."
        ),
        "role": {"receiving": "استقبال", "standby": "احتياط"},
        "resources": {
            "patients_to_transport": "المصابون المطلوب نقلهم",
            "hospitals_receiving": "مستشفيات الاستقبال",
            "hospitals_on_standby": "مستشفيات الاحتياط",
            "burn_capable_hospitals": "مستشفيات بوحدة حروق",
            "closure_points": "نقاط الإغلاق",
            "detours": "المسارات البديلة",
            "sectors": "القطاعات",
        },
        "command": {
            "incident_commander": "قائد الحادث",
            "operations_chief": "رئيس العمليات",
            "safety_officer": "ضابط السلامة",
            "liaison_officer": "ضابط الاتصال",
        },
        "command_value": COMMAND_AR,
        "hazard": MODEL_AR,
        "teams": TEAMS_AR,
        "level": LEVEL_AR,
        "kind": KIND_AR,
        "sector": "القطاع {i} ({kind} {level})",
        "compass": COMPASS_AR,
        "stability": STABILITY_AR,
        "weather": (
            "الحرارة {t:.0f}°م، الرياح من {dir} بسرعة {ws:.1f} م/ث، الرطوبة {rh:.0f}٪، "
            "استقرار الجو فئة {s} ({stab})."
        ),
        "no_weather": NO_WEATHER_AR,
        "intervention": INTERVENTIONS_AR,
        "chosen": CHOSEN_AR,
        "notes": NOTES_AR,
        "unplaced": "{n} من المصابين المبلغ عنهم بلا مكان في مستشفيات الخطة.",
    },
    "en": {
        "title": "Incident Action Plan",
        "meta": "Incident {id} · issued {when}",
        "sec": {
            "summary": "Incident summary",
            "sectors": "Sectors and teams",
            "closures": "Road closures",
            "detours": "Detours",
            "routes": "Casualty transport",
            "resources": "Resources",
            "command": "Command structure",
            "notes": "Notes",
        },
        "empty": {
            "sectors": "No hazard zones were computed.",
            "closures": "No road closures in this plan.",
            "detours": "No detours needed.",
            "routes": "No transport planned.",
        },
        "summary": {
            "class": "Incident type",
            "place": "Location",
            "substance": "Substance",
            "quantity": "Quantity",
            "casualties": "Casualties reported",
            "weather": "Weather",
        },
        "h_sectors": ["Sector", "Hazard", "Reach", "People (est.)", "Closed roads", "Teams"],
        "h_closures": ["Road", "Closure point"],
        "h_detours": ["Closed road", "Via", "Detour length", "Delay"],
        "h_routes": ["Hospital", "Role", "Patients", "Travel time", "Burn unit"],
        "routes_note": "Departing from the casualty collection point outside the red zone.",
        "unit": {"kg": "kg", "m3": "m³", "m": "m", "km": "km", "min": "min"},
        "yes": "Yes",
        "no": "No",
        "unconfirmed": "Unconfirmed",
        "conflicting": "Conflicting: ",
        "unknown": "Unknown",
        "list_sep": ", ",
        "unnamed_road": "Unnamed road",
        "link": "Link {n}",
        "side_streets": "unnamed side streets",
        "page": "Page {n}",
        "disclaimer": (
            "This plan is a first estimate from physical models and open data, and every "
            "figure in it is recorded in the audit ledger. It does not replace an on-scene "
            "assessment or the incident commander's decision."
        ),
        "role": {"receiving": "Receiving", "standby": "Standby"},
        "resources": {
            "patients_to_transport": "Patients to transport",
            "hospitals_receiving": "Receiving hospitals",
            "hospitals_on_standby": "Standby hospitals",
            "burn_capable_hospitals": "Hospitals with a burn unit",
            "closure_points": "Closure points",
            "detours": "Detours",
            "sectors": "Sectors",
        },
        "command": {
            "incident_commander": "Incident commander",
            "operations_chief": "Operations chief",
            "safety_officer": "Safety officer",
            "liaison_officer": "Liaison officer",
        },
        "command_value": {
            "incident_commander": "Most senior Civil Protection officer on scene",
            "operations_chief": "Civil Protection operations sector lead",
            "safety_officer": "Safety officer assigned by Civil Protection",
            "liaison_officer": "Liaison to police, ambulance service and hospitals",
        },
        "hazard": {
            "pool_fire_solid_flame": "Pool fire radiation",
            "jet_fire_point_source": "Jet fire radiation",
            "fireball_solid_flame": "Fireball radiation",
            "tnt_equivalence_kingery_bulmash": "Blast overpressure",
            "gaussian_plume_briggs": "Toxic plume concentration",
            "smoke_pm25_gaussian_plume": "PM2.5 smoke",
        },
        "teams": {
            ("cordon", "red"): ["Civil Protection (fire and rescue)", "Hazmat team"],
            ("cordon", "orange"): ["Civil Protection", "Ambulance", "Police (evacuation)"],
            ("cordon", "yellow"): ["Police (traffic and security)", "Ambulance"],
            ("advisory", "red"): ["Police (shelter guidance)", "Ambulance"],
            ("advisory", "orange"): ["Police (shelter guidance)", "Ambulance"],
            ("advisory", "yellow"): ["Police (shelter guidance)"],
        },
        "level": {"red": "red", "orange": "orange", "yellow": "yellow"},
        "kind": {"cordon": "cordon", "advisory": "advisory zone"},
        "sector": "Sector {i} ({level} {kind})",
        "compass": (
            "north",
            "north-east",
            "east",
            "south-east",
            "south",
            "south-west",
            "west",
            "north-west",
        ),
        "stability": {
            "A": "very unstable",
            "B": "moderately unstable",
            "C": "slightly unstable",
            "D": "neutral",
            "E": "slightly stable",
            "F": "stable",
        },
        "weather": (
            "{t:.0f} °C, wind from the {dir} at {ws:.1f} m/s, humidity {rh:.0f}%, "
            "stability class {s} ({stab})."
        ),
        "no_weather": (
            "No weather reading for this incident; the dispersion models use conservative "
            "assumptions."
        ),
        "intervention": {
            "close_early": "Close the inner cordon at the earliest reported time",
            "close_late": "Close the inner cordon 15 minutes later",
            "dispatch_burn": "Send severe burns to burn-unit hospitals first",
            "dispatch_nearest": "Send all casualties to the nearest hospitals",
            "alert_early": "Issue the public shelter alert as early as possible",
            "alert_late": "Issue the shelter alert 10 minutes later",
        },
        "chosen": "The plan follows the top-ranked option: {x}.",
        "notes": {
            "baseline": "No what-if option was chosen; the plan follows the baseline.",
            "no_count": (
                "Casualty numbers are not reported yet; hospitals are ranked by travel time only."
            ),
            "no_hospital": (
                "No hospital is inside the digital twin's coverage; no transport was planned."
            ),
            "no_ccp": (
                "No road point outside the red zone reaches a hospital; review the closures."
            ),
            "no_burn": "No hospital in the plan has a confirmed burn unit; check burn beds.",
        },
        "unplaced": "{n} of the reported casualties have no place in the plan's hospitals.",
    },
    "fr": {
        "title": "Plan d'action de l'intervention",
        "meta": "Incident {id} · émis le {when}",
        "sec": {
            "summary": "Résumé de l'incident",
            "sectors": "Secteurs et équipes",
            "closures": "Fermetures de routes",
            "detours": "Déviations",
            "routes": "Transport des victimes",
            "resources": "Moyens",
            "command": "Chaîne de commandement",
            "notes": "Remarques",
        },
        "empty": {
            "sectors": "Aucune zone de danger calculée.",
            "closures": "Aucune fermeture de route dans ce plan.",
            "detours": "Aucune déviation nécessaire.",
            "routes": "Aucun transport prévu.",
        },
        "summary": {
            "class": "Type d'incident",
            "place": "Lieu",
            "substance": "Substance",
            "quantity": "Quantité",
            "casualties": "Victimes signalées",
            "weather": "Météo",
        },
        "h_sectors": [
            "Secteur",
            "Danger",
            "Portée",
            "Habitants (est.)",
            "Routes fermées",
            "Équipes",
        ],
        "h_closures": ["Route", "Point de fermeture"],
        "h_detours": ["Route fermée", "Par", "Longueur", "Retard"],
        "h_routes": ["Hôpital", "Rôle", "Patients", "Trajet", "Brûlés"],
        "routes_note": "Départ du point de regroupement des victimes, hors de la zone rouge.",
        "unit": {"kg": "kg", "m3": "m³", "m": "m", "km": "km", "min": "min"},
        "yes": "Oui",
        "no": "Non",
        "unconfirmed": "Non confirmé",
        "conflicting": "Contradictoire : ",
        "unknown": "Inconnu",
        "list_sep": ", ",
        "unnamed_road": "Route sans nom",
        "link": "Tronçon {n}",
        "side_streets": "rues secondaires sans nom",
        "page": "Page {n}",
        "disclaimer": (
            "Ce plan est une première estimation fondée sur des modèles physiques et des "
            "données ouvertes ; chaque chiffre est consigné dans le registre d'audit. Il ne "
            "remplace ni l'évaluation sur place ni la décision du commandant des opérations."
        ),
        "role": {"receiving": "Accueil", "standby": "Réserve"},
        "resources": {
            "patients_to_transport": "Victimes à transporter",
            "hospitals_receiving": "Hôpitaux d'accueil",
            "hospitals_on_standby": "Hôpitaux en réserve",
            "burn_capable_hospitals": "Hôpitaux avec unité des brûlés",
            "closure_points": "Points de fermeture",
            "detours": "Déviations",
            "sectors": "Secteurs",
        },
        "command": {
            "incident_commander": "Commandant des opérations",
            "operations_chief": "Chef des opérations",
            "safety_officer": "Officier de sécurité",
            "liaison_officer": "Officier de liaison",
        },
        "command_value": {
            "incident_commander": "Officier de la Protection civile le plus gradé sur place",
            "operations_chief": "Chef du secteur opérations de la Protection civile",
            "safety_officer": "Officier de sécurité désigné par la Protection civile",
            "liaison_officer": "Liaison avec la police, les ambulances et les hôpitaux",
        },
        "hazard": {
            "pool_fire_solid_flame": "Rayonnement du feu de nappe",
            "jet_fire_point_source": "Rayonnement du feu torche",
            "fireball_solid_flame": "Rayonnement de la boule de feu",
            "tnt_equivalence_kingery_bulmash": "Surpression de l'explosion",
            "gaussian_plume_briggs": "Concentration du panache toxique",
            "smoke_pm25_gaussian_plume": "Fumée PM2,5",
        },
        "teams": {
            ("cordon", "red"): ["Protection civile (incendie et secours)", "Équipe NRBC"],
            ("cordon", "orange"): ["Protection civile", "Ambulances", "Police (évacuation)"],
            ("cordon", "yellow"): ["Police (circulation et sécurité)", "Ambulances"],
            ("advisory", "red"): ["Police (consignes de mise à l'abri)", "Ambulances"],
            ("advisory", "orange"): ["Police (consignes de mise à l'abri)", "Ambulances"],
            ("advisory", "yellow"): ["Police (consignes de mise à l'abri)"],
        },
        "level": {"red": "rouge", "orange": "orange", "yellow": "jaune"},
        "kind": {"cordon": "périmètre", "advisory": "zone d'alerte"},
        "sector": "Secteur {i} ({kind} {level})",
        "compass": (
            "nord",
            "nord-est",
            "est",
            "sud-est",
            "sud",
            "sud-ouest",
            "ouest",
            "nord-ouest",
        ),
        "stability": {
            "A": "très instable",
            "B": "modérément instable",
            "C": "légèrement instable",
            "D": "neutre",
            "E": "légèrement stable",
            "F": "stable",
        },
        "weather": (
            "{t:.0f} °C, vent de secteur {dir} à {ws:.1f} m/s, humidité {rh:.0f} %, "
            "classe de stabilité {s} ({stab})."
        ),
        "no_weather": (
            "Aucune mesure météo pour cet incident ; les modèles de dispersion utilisent des "
            "hypothèses prudentes."
        ),
        "intervention": {
            "close_early": "Fermer le périmètre intérieur dès l'heure signalée la plus précoce",
            "close_late": "Fermer le périmètre intérieur 15 minutes plus tard",
            "dispatch_burn": "Diriger d'abord les grands brûlés vers les unités des brûlés",
            "dispatch_nearest": "Diriger toutes les victimes vers les hôpitaux les plus proches",
            "alert_early": "Diffuser l'alerte de mise à l'abri au plus tôt",
            "alert_late": "Diffuser l'alerte de mise à l'abri 10 minutes plus tard",
        },
        "chosen": "Le plan suit l'option la mieux classée : {x}.",
        "notes": {
            "baseline": "Aucune option « et si » n'a été choisie ; le plan suit la référence.",
            "no_count": (
                "Nombre de victimes pas encore signalé ; hôpitaux classés par temps de trajet "
                "seulement."
            ),
            "no_hospital": (
                "Aucun hôpital dans la couverture du jumeau numérique ; aucun transport prévu."
            ),
            "no_ccp": (
                "Aucun point routier hors de la zone rouge n'atteint un hôpital ; revoyez les "
                "fermetures."
            ),
            "no_burn": (
                "Aucun hôpital du plan n'a d'unité des brûlés confirmée ; vérifiez les lits."
            ),
        },
        "unplaced": "{n} des victimes signalées n'ont pas de place dans les hôpitaux du plan.",
    },
    "de": {
        "title": "Einsatzplan",
        "meta": "Einsatz {id} · erstellt {when}",
        "sec": {
            "summary": "Lageübersicht",
            "sectors": "Abschnitte und Kräfte",
            "closures": "Straßensperrungen",
            "detours": "Umleitungen",
            "routes": "Patiententransport",
            "resources": "Ressourcen",
            "command": "Führungsstruktur",
            "notes": "Hinweise",
        },
        "empty": {
            "sectors": "Keine Gefahrenzonen berechnet.",
            "closures": "Keine Straßensperrungen in diesem Plan.",
            "detours": "Keine Umleitungen nötig.",
            "routes": "Kein Transport geplant.",
        },
        "summary": {
            "class": "Einsatzart",
            "place": "Ort",
            "substance": "Stoff",
            "quantity": "Menge",
            "casualties": "Gemeldete Verletzte",
            "weather": "Wetter",
        },
        "h_sectors": [
            "Abschnitt",
            "Gefahr",
            "Radius",
            "Einwohner (geschätzt)",
            "Gesperrt",
            "Kräfte",
        ],
        "h_closures": ["Straße", "Sperrpunkt"],
        "h_detours": ["Gesperrte Straße", "Über", "Umweg", "Verzögerung"],
        "h_routes": ["Krankenhaus", "Rolle", "Patienten", "Fahrzeit", "Brandbetten"],
        "routes_note": "Abfahrt vom Verletztensammelpunkt außerhalb der roten Zone.",
        "unit": {"kg": "kg", "m3": "m³", "m": "m", "km": "km", "min": "min"},
        "yes": "Ja",
        "no": "Nein",
        "unconfirmed": "Unbestätigt",
        "conflicting": "Widersprüchlich: ",
        "unknown": "Unbekannt",
        "list_sep": ", ",
        "unnamed_road": "Unbenannte Straße",
        "link": "Straßenstück {n}",
        "side_streets": "unbenannte Nebenstraßen",
        "page": "Seite {n}",
        "disclaimer": (
            "Dieser Plan ist eine erste Schätzung aus physikalischen Modellen und offenen "
            "Daten; jede Zahl darin ist im Prüfprotokoll festgehalten. Er ersetzt weder die "
            "Lagebeurteilung vor Ort noch die Entscheidung der Einsatzleitung."
        ),
        "role": {"receiving": "Aufnahme", "standby": "Bereitschaft"},
        "resources": {
            "patients_to_transport": "Zu transportierende Patienten",
            "hospitals_receiving": "Aufnehmende Krankenhäuser",
            "hospitals_on_standby": "Krankenhäuser in Bereitschaft",
            "burn_capable_hospitals": "Krankenhäuser mit Brandverletztenzentrum",
            "closure_points": "Sperrpunkte",
            "detours": "Umleitungen",
            "sectors": "Abschnitte",
        },
        "command": {
            "incident_commander": "Einsatzleitung",
            "operations_chief": "Leitung Operationen",
            "safety_officer": "Sicherheitsbeauftragte/r",
            "liaison_officer": "Verbindungsperson",
        },
        "command_value": {
            "incident_commander": "Ranghöchste Führungskraft des Zivilschutzes vor Ort",
            "operations_chief": "Abschnittsleitung Operationen des Zivilschutzes",
            "safety_officer": "Vom Zivilschutz benannte Sicherheitskraft",
            "liaison_officer": "Verbindung zu Polizei, Rettungsdienst und Krankenhäusern",
        },
        "hazard": {
            "pool_fire_solid_flame": "Wärmestrahlung Lachenbrand",
            "jet_fire_point_source": "Wärmestrahlung Strahlflamme",
            "fireball_solid_flame": "Wärmestrahlung Feuerball",
            "tnt_equivalence_kingery_bulmash": "Explosionsüberdruck",
            "gaussian_plume_briggs": "Konzentration der Giftwolke",
            "smoke_pm25_gaussian_plume": "Rauch PM2,5",
        },
        "teams": {
            ("cordon", "red"): ["Zivilschutz (Brandbekämpfung und Rettung)", "Gefahrstoffzug"],
            ("cordon", "orange"): ["Zivilschutz", "Rettungsdienst", "Polizei (Evakuierung)"],
            ("cordon", "yellow"): ["Polizei (Verkehr und Sicherung)", "Rettungsdienst"],
            ("advisory", "red"): ["Polizei (Schutzanweisungen)", "Rettungsdienst"],
            ("advisory", "orange"): ["Polizei (Schutzanweisungen)", "Rettungsdienst"],
            ("advisory", "yellow"): ["Polizei (Schutzanweisungen)"],
        },
        "level": {"red": "Rot", "orange": "Orange", "yellow": "Gelb"},
        "kind": {"cordon": "Sperrzone", "advisory": "Warnzone"},
        "sector": "Abschnitt {i} ({kind} {level})",
        "compass": (
            "Norden",
            "Nordosten",
            "Osten",
            "Südosten",
            "Süden",
            "Südwesten",
            "Westen",
            "Nordwesten",
        ),
        "stability": {
            "A": "sehr labil",
            "B": "mäßig labil",
            "C": "leicht labil",
            "D": "neutral",
            "E": "leicht stabil",
            "F": "stabil",
        },
        "weather": (
            "{t:.0f} °C, Wind aus {dir} mit {ws:.1f} m/s, Luftfeuchte {rh:.0f} %, "
            "Stabilitätsklasse {s} ({stab})."
        ),
        "no_weather": (
            "Keine Wettermessung für diesen Einsatz; die Ausbreitungsmodelle rechnen mit "
            "vorsichtigen Annahmen."
        ),
        "intervention": {
            "close_early": "Inneren Sperrbereich zum frühesten gemeldeten Zeitpunkt schließen",
            "close_late": "Inneren Sperrbereich 15 Minuten später schließen",
            "dispatch_burn": "Schwere Brandverletzte zuerst in Brandverletztenzentren bringen",
            "dispatch_nearest": "Alle Verletzten in die nächstgelegenen Krankenhäuser bringen",
            "alert_early": "Schutzwarnung an die Bevölkerung so früh wie möglich",
            "alert_late": "Schutzwarnung 10 Minuten später",
        },
        "chosen": "Der Plan folgt der bestplatzierten Option: {x}.",
        "notes": {
            "baseline": "Keine Was-wäre-wenn-Option gewählt; der Plan folgt dem Ausgangsszenario.",
            "no_count": (
                "Verletztenzahl noch nicht gemeldet; Krankenhäuser nur nach Fahrzeit geordnet."
            ),
            "no_hospital": (
                "Kein Krankenhaus im Bereich des digitalen Zwillings; kein Transport geplant."
            ),
            "no_ccp": (
                "Kein Straßenpunkt außerhalb der roten Zone erreicht ein Krankenhaus; "
                "Sperrungen prüfen."
            ),
            "no_burn": (
                "Kein Krankenhaus im Plan hat ein bestätigtes Brandverletztenzentrum; "
                "Brandbetten prüfen."
            ),
        },
        "unplaced": (
            "{n} der gemeldeten Verletzten haben keinen Platz in den Krankenhäusern des Plans."
        ),
    },
    "it": {
        "title": "Piano d'azione dell'incidente",
        "meta": "Incidente {id} · emesso il {when}",
        "sec": {
            "summary": "Sintesi dell'incidente",
            "sectors": "Settori e squadre",
            "closures": "Chiusure stradali",
            "detours": "Percorsi alternativi",
            "routes": "Trasporto dei feriti",
            "resources": "Risorse",
            "command": "Struttura di comando",
            "notes": "Note",
        },
        "empty": {
            "sectors": "Nessuna zona di pericolo calcolata.",
            "closures": "Nessuna chiusura stradale in questo piano.",
            "detours": "Nessun percorso alternativo necessario.",
            "routes": "Nessun trasporto previsto.",
        },
        "summary": {
            "class": "Tipo di incidente",
            "place": "Luogo",
            "substance": "Sostanza",
            "quantity": "Quantità",
            "casualties": "Feriti segnalati",
            "weather": "Meteo",
        },
        "h_sectors": [
            "Settore",
            "Pericolo",
            "Raggio",
            "Abitanti (stima)",
            "Strade chiuse",
            "Squadre",
        ],
        "h_closures": ["Strada", "Punto di chiusura"],
        "h_detours": ["Strada chiusa", "Via", "Lunghezza", "Ritardo"],
        "h_routes": ["Ospedale", "Ruolo", "Pazienti", "Tempo di viaggio", "Ustioni"],
        "routes_note": "Partenza dal punto di raccolta feriti, fuori dalla zona rossa.",
        "unit": {"kg": "kg", "m3": "m³", "m": "m", "km": "km", "min": "min"},
        "yes": "Sì",
        "no": "No",
        "unconfirmed": "Non confermato",
        "conflicting": "In conflitto: ",
        "unknown": "Sconosciuto",
        "list_sep": ", ",
        "unnamed_road": "Strada senza nome",
        "link": "Tratto {n}",
        "side_streets": "strade secondarie senza nome",
        "page": "Pagina {n}",
        "disclaimer": (
            "Questo piano è una prima stima basata su modelli fisici e dati aperti; ogni cifra "
            "è annotata nel registro di audit. Non sostituisce la valutazione sul posto né la "
            "decisione del comandante sul campo."
        ),
        "role": {"receiving": "Accoglienza", "standby": "Riserva"},
        "resources": {
            "patients_to_transport": "Feriti da trasportare",
            "hospitals_receiving": "Ospedali di accoglienza",
            "hospitals_on_standby": "Ospedali di riserva",
            "burn_capable_hospitals": "Ospedali con centro ustioni",
            "closure_points": "Punti di chiusura",
            "detours": "Percorsi alternativi",
            "sectors": "Settori",
        },
        "command": {
            "incident_commander": "Comandante dell'incidente",
            "operations_chief": "Capo delle operazioni",
            "safety_officer": "Responsabile della sicurezza",
            "liaison_officer": "Ufficiale di collegamento",
        },
        "command_value": {
            "incident_commander": "Ufficiale più alto in grado della Protezione civile sul posto",
            "operations_chief": "Capo del settore operazioni della Protezione civile",
            "safety_officer": "Responsabile della sicurezza nominato dalla Protezione civile",
            "liaison_officer": "Collegamento con polizia, ambulanze e ospedali",
        },
        "hazard": {
            "pool_fire_solid_flame": "Irraggiamento da incendio di pozza",
            "jet_fire_point_source": "Irraggiamento da jet fire",
            "fireball_solid_flame": "Irraggiamento da palla di fuoco",
            "tnt_equivalence_kingery_bulmash": "Sovrapressione dell'esplosione",
            "gaussian_plume_briggs": "Concentrazione della nube tossica",
            "smoke_pm25_gaussian_plume": "Fumo PM2,5",
        },
        "teams": {
            ("cordon", "red"): ["Protezione civile (antincendio e soccorso)", "Squadra NBCR"],
            ("cordon", "orange"): ["Protezione civile", "Ambulanze", "Polizia (evacuazione)"],
            ("cordon", "yellow"): ["Polizia (traffico e sicurezza)", "Ambulanze"],
            ("advisory", "red"): ["Polizia (indicazioni di riparo)", "Ambulanze"],
            ("advisory", "orange"): ["Polizia (indicazioni di riparo)", "Ambulanze"],
            ("advisory", "yellow"): ["Polizia (indicazioni di riparo)"],
        },
        "level": {"red": "rosso", "orange": "arancione", "yellow": "giallo"},
        "kind": {"cordon": "cordone", "advisory": "zona di avviso"},
        "sector": "Settore {i} ({kind}, livello {level})",
        "compass": (
            "nord",
            "nord-est",
            "est",
            "sud-est",
            "sud",
            "sud-ovest",
            "ovest",
            "nord-ovest",
        ),
        "stability": {
            "A": "molto instabile",
            "B": "moderatamente instabile",
            "C": "leggermente instabile",
            "D": "neutra",
            "E": "leggermente stabile",
            "F": "stabile",
        },
        "weather": (
            "{t:.0f} °C, vento da {dir} a {ws:.1f} m/s, umidità {rh:.0f}%, "
            "classe di stabilità {s} ({stab})."
        ),
        "no_weather": (
            "Nessuna lettura meteo per questo incidente; i modelli di dispersione usano "
            "ipotesi prudenti."
        ),
        "intervention": {
            "close_early": "Chiudere il cordone interno al primo orario segnalato",
            "close_late": "Chiudere il cordone interno 15 minuti dopo",
            "dispatch_burn": "Portare prima gli ustionati gravi nei centri ustioni",
            "dispatch_nearest": "Portare tutti i feriti agli ospedali più vicini",
            "alert_early": "Diramare l'allerta di riparo il prima possibile",
            "alert_late": "Diramare l'allerta di riparo 10 minuti dopo",
        },
        "chosen": "Il piano segue l'opzione meglio classificata: {x}.",
        "notes": {
            "baseline": "Nessuna opzione what-if scelta; il piano segue lo scenario di base.",
            "no_count": (
                "Numero dei feriti non ancora segnalato; ospedali ordinati solo per tempo di "
                "viaggio."
            ),
            "no_hospital": (
                "Nessun ospedale nella copertura del gemello digitale; nessun trasporto previsto."
            ),
            "no_ccp": (
                "Nessun punto stradale fuori dalla zona rossa raggiunge un ospedale; rivedere "
                "le chiusure."
            ),
            "no_burn": (
                "Nessun ospedale del piano ha un centro ustioni confermato; verificare i letti."
            ),
        },
        "unplaced": "{n} dei feriti segnalati non hanno posto negli ospedali del piano.",
    },
}


def normalise_lang(lang: str | None) -> str:
    """The PDF's language for an interface language code; the Egyptian dialect reads Arabic."""
    code = (lang or "").split("-")[0].lower()
    return code if code in LANGS else "en"


def class_label(lang: str, klass: str) -> str:
    return CLASS_LABELS[lang].get(klass, klass)


def _reverse(table: dict[str, str]) -> dict[str, str]:
    return {v: k for k, v in table.items()}


_LEVEL_BY_AR = _reverse(LEVEL_AR)
_KIND_BY_AR = _reverse(KIND_AR)
_NOTE_BY_AR = _reverse(NOTES_AR)
_CHOSEN_BY_AR = {CHOSEN_AR.format(x=v): k for k, v in INTERVENTIONS_AR.items()}


def sector_kind_level(sector: dict[str, Any]) -> tuple[str, str] | None:
    """A sector's zone kind and level; plans stored before they were recorded are parsed."""
    if sector.get("kind") in KIND_AR and sector.get("level") in LEVEL_AR:
        return str(sector["kind"]), str(sector["level"])
    match = SECTOR_AR.match(str(sector.get("sector", "")))
    if not match:
        return None
    for kind_ar, kind in _KIND_BY_AR.items():
        rest = match.group(2)
        if rest.startswith(kind_ar + " ") and rest[len(kind_ar) + 1 :] in _LEVEL_BY_AR:
            return kind, _LEVEL_BY_AR[rest[len(kind_ar) + 1 :]]
    return None


def sector_number(sector: dict[str, Any], fallback: int) -> int:
    match = SECTOR_AR.match(str(sector.get("sector", "")))
    return int(match.group(1)) if match else fallback


def translate_note(lang: str, note: str) -> str:
    """A stored planner or medical note in `lang`; a note this table does not know stays."""
    t = TEXT[lang]
    if note in _NOTE_BY_AR:
        return str(t["notes"][_NOTE_BY_AR[note]])
    if note in _CHOSEN_BY_AR:
        return str(t["chosen"].format(x=t["intervention"][_CHOSEN_BY_AR[note]]))
    match = UNPLACED_AR.match(note)
    if match:
        return str(t["unplaced"].format(n=match.group(1)))
    return note


def translate_road(lang: str, name: str | None) -> str:
    """A stored road name; the planner's placeholders for unnamed roads are translated."""
    t = TEXT[lang]
    if not name:
        return str(t["unnamed_road"])
    match = LINK_AR.match(name)
    if match:
        return str(t["link"].format(n=match.group(1)))
    if name == SIDE_STREETS_AR:
        return str(t["side_streets"])
    return name


def weather_text(lang: str, conditions: dict[str, Any] | None, stored: str | None) -> str:
    """The weather line rebuilt from the reading itself, or the stored line if it cannot be."""
    t = TEXT[lang]
    try:
        if conditions:
            stability = str(conditions["stability"])
            return str(
                t["weather"].format(
                    t=float(conditions["temperature_c"]),
                    dir=t["compass"][round(float(conditions["wind_from_deg"]) % 360 / 45) % 8],
                    ws=float(conditions["wind_speed_m_s"]),
                    rh=float(conditions["relative_humidity_pct"]),
                    s=stability,
                    stab=t["stability"][stability],
                )
            )
    except (KeyError, TypeError, ValueError):
        pass
    if not stored or stored == NO_WEATHER_AR:
        return str(t["no_weather"]) if stored or conditions is None else str(t["unknown"])
    return stored
