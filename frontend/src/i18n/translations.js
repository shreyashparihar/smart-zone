/**
 * SmartZone Mumbai — Internationalization & Linguistic Translations (i18n)
 * Native multilingual support for Mumbai Cab Drivers:
 * - English (en) - Default
 * - हिन्दी / Hindi (hi) - Widely spoken by Mumbai drivers
 * - मराठी / Marathi (mr) - Official state language of Maharashtra & local taxi unions
 * - ગુજરાતી / Gujarati (gu) - Major commuting & business language in Mumbai
 */

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English', flag: '🇬🇧' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', flag: '🇮🇳' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', flag: '🇮🇳' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી', flag: '🇮🇳' },
];

export const ZONE_TRANSLATIONS = {
  Airoli: { hi: 'ऐरोली', mr: 'ऐरोली', gu: 'ઐરોલી' },
  Andheri: { hi: 'अंधेरी', mr: 'अंधेरी', gu: 'અંધેરી' },
  BKC: { hi: 'बीकेसी', mr: 'बीकेसी', gu: 'બીકેસી' },
  Bandra: { hi: 'बांद्रा', mr: 'वांद्रे', gu: 'બાંદ્રા' },
  'Bandra Kurla Complex': {
    hi: 'बांद्रा कुर्ला कॉम्प्लेक्स',
    mr: 'वांद्रे कुर्ला संकुल',
    gu: 'બાંદ્રા કુર્લા કોમ્પ્લેક્સ',
  },
  Belapur: { hi: 'बेलापुर', mr: 'बेलापूर', gu: 'બેલાપુર' },
  Bhandup: { hi: 'भांडुप', mr: 'भांडुप', gu: 'ભાંડુપ' },
  Borivali: { hi: 'बोरिवली', mr: 'बोरिवली', gu: 'બોરીવલી' },
  Byculla: { hi: 'भायखला', mr: 'भायखळा', gu: 'ભાયખલા' },
  Chembur: { hi: 'चेंबूर', mr: 'चेंबूर', gu: 'ચેમ્બુર' },
  Churchgate: { hi: 'चर्चगेट', mr: 'चर्चगेट', gu: 'ચર્ચગેટ' },
  Colaba: { hi: 'कुलाबा', mr: 'कुलाबा', gu: 'કોલાબા' },
  Dadar: { hi: 'दादर', mr: 'दादर', gu: 'દાદર' },
  Dahisar: { hi: 'दहिसर', mr: 'दहिसर', gu: 'દહિસર' },
  Fort: { hi: 'फोर्ट', mr: 'फोर्ट', gu: 'ફોર્ટ' },
  Ghatkopar: { hi: 'घाटकोपर', mr: 'घाटकोपर', gu: 'ઘાટકોપર' },
  Girgaon: { hi: 'गिरगांव', mr: 'गिरगाव', gu: 'ગિરગાવ' },
  Goregaon: { hi: 'गोरेगांव', mr: 'गोरेगाव', gu: 'ગોરેગાવ' },
  Govandi: { hi: 'गोवंडी', mr: 'गोवंडी', gu: 'ગોવંડી' },
  Jogeshwari: { hi: 'जोगेश्वरी', mr: 'जोगेश्वरी', gu: 'જોગેશ્વરી' },
  Kandivali: { hi: 'कांदिवली', mr: 'कांदिवली', gu: 'કાંદિવલી' },
  Khar: { hi: 'खार', mr: 'खार', gu: 'ખાર' },
  Kurla: { hi: 'कुर्ला', mr: 'कुर्ला', gu: 'કુર્લા' },
  'Kurla East': { hi: 'कुर्ला पूर्व', mr: 'कुर्ला पूर्व', gu: 'કુર્લા પૂર્વ' },
  'Lower Parel': { hi: 'लोअर परेल', mr: 'लोअर परळ', gu: 'લોઅર પરેલ' },
  Mahim: { hi: 'माहिम', mr: 'माहीम', gu: 'માહિમ' },
  Malad: { hi: 'मालाड', mr: 'मालाड', gu: 'માલાડ' },
  Mankhurd: { hi: 'मानखुर्द', mr: 'मानखुर्द', gu: 'માનખુર્દ' },
  'Marine Lines': { hi: 'मरीन लाइन्स', mr: 'मरीन लाईन्स', gu: 'મરીન લાઇન્સ' },
  Matunga: { hi: 'माटुंगा', mr: 'माटुंगा', gu: 'માટુંગા' },
  'Mira Road': { hi: 'मीरा रोड', mr: 'मीरा रोड', gu: 'મીરા રોડ' },
  Mulund: { hi: 'मुलुंड', mr: 'मुलुंड', gu: 'મુલુંડ' },
  'Mumbai Central': { hi: 'मुंबई सेंट्रल', mr: 'मुंबई सेंट्रल', gu: 'મુંબઈ સેન્ટ્રલ' },
  Nalasopara: { hi: 'नालासोपारा', mr: 'नालासोपारा', gu: 'નાલાસોપારા' },
  Nerul: { hi: 'नेरुल', mr: 'नेरुळ', gu: 'નેરુલ' },
  Powai: { hi: 'पवई', mr: 'पवई', gu: 'પવઈ' },
  Sanpada: { hi: 'सानपाड़ा', mr: 'सानपाडा', gu: 'સાનપાડા' },
  Santacruz: { hi: 'सांताक्रूज', mr: 'सांताक्रूझ', gu: 'સાંતાક્રુઝ' },
  Seawoods: { hi: 'सीवूड्स', mr: 'सीवूड्स', gu: 'સીવુડ્સ' },
  Sion: { hi: 'सायन', mr: 'सायन', gu: 'સાયન' },
  Thane: { hi: 'ठाणे', mr: 'ठाणे', gu: 'થાણે' },
  Vasai: { hi: 'वसई', mr: 'वसई', gu: 'વસઈ' },
  Vashi: { hi: 'वाशी', mr: 'वाशी', gu: 'વાશી' },
  Vikhroli: { hi: 'विक्रोली', mr: 'विक्रोळी', gu: 'વિક્રોલી' },
  'Vile Parle': { hi: 'विलेपार्ले', mr: 'विलेपार्ले', gu: 'વિલે પાર્લે' },
  Virar: { hi: 'विरार', mr: 'विरार', gu: 'વિરાર' },
  Wadala: { hi: 'वडाला', mr: 'वडाळा', gu: 'વડાલા' },
  Worli: { hi: 'वर्ली', mr: 'वरळी', gu: 'વરલી' },
};

export const UI_TRANSLATIONS = {
  en: {
    // Header
    'header.brandTitle': 'SmartZone Mumbai',
    'header.brandSubtitle': 'HCI Decision-Support for Cab Drivers • Demand Hotspots & Proximity',
    'header.reportRides': 'Report Rides',
    'header.language': 'Language',

    // Status Banner
    'status.loading': 'Loading prepared Mumbai demand dataset (864 records)...',
    'status.outsideCoverage': 'Current time ({time}) is outside dataset coverage (6:00 AM – 11:00 PM). Defaulting to 5:00 PM slot.',

    // Controls Dock
    'locality.label': 'Your Current Locality (Starting Area)',
    'locality.selectAria': 'Select your current Mumbai locality',
    'locality.bkcCentroidA': '(Bandra Kurla Centroid A)',
    'locality.bkcCentroidB': '(Centroid B)',

    'timeSlot.label': 'Planning Time Slot (Hourly Only)',
    'timeSlot.slotBadge': '{slot} Slot',
    'timeSlot.ariaLabel': 'Hourly time slots',

    // Map View Switcher & Indicators
    'map.viewGeographic': 'Geographic Map',
    'map.viewAccessibleList': 'Accessible List View',
    'map.fullScreen': 'Full Screen',
    'map.exitFullScreen': 'Exit Full Screen',
    'map.timePrefix': 'Time: ',
    'map.tileError': 'Map tiles are slow or offline. You can switch to the Accessible List View anytime.',
    'map.youAreHere': 'You Are Here (Current Locality)',
    'map.youAreHereShort': 'You Are Here',
    'map.estimatedDemand': 'Estimated Demand:',
    'map.rides': 'rides',
    'map.category': 'Category:',
    'map.approxDistance': 'Approx. Distance:',
    'map.straightLine': 'straight-line',
    'map.addToCompare': 'Add to Comparison',
    'map.setStarting': 'Set as My Current Locality',

    // Map Legend
    'legend.title': 'Demand Guide',
    'legend.driverPos': 'Current Location',
    'legend.highDemand': 'High Demand',
    'legend.medDemand': 'Moderate Demand',
    'legend.lowDemand': 'Low Demand',

    // Demand Categories
    'demand.high': 'High Demand',
    'demand.med': 'Moderate Demand',
    'demand.low': 'Low Demand',
    'demand.descHigh': 'Top third for this hour (≥ {t2} rides)',
    'demand.descMed': 'Mid third for this hour ({t1} – {t2_1} rides)',
    'demand.descLow': 'Lower third for this hour (< {t1} rides)',

    // Recommendations Sidebar
    'recs.title': 'Recommended Areas',
    'recs.youAreHere': 'You Are Here',
    'recs.stayHereHigh': 'High local demand — Consider staying here rather than driving!',
    'recs.leaveHereLow': 'Local demand is moderate/low. Consider the top recommended zones below.',
    'recs.localDemand': 'Local Demand',
    'recs.inCompare': 'In Compare',
    'recs.addCompare': '+ Compare',
    'recs.demandLevel': 'Demand Level',
    'recs.approxStraightLine': 'Approx. Straight-Line',
    'recs.showTop5': '▲ Show Top 5 Destinations',
    'recs.expandTop10': '▼ Expand to Top 10 Destinations ({count} total)',

    // Side-by-Side Comparison
    'compare.title': 'Side-by-Side Zone Comparison',
    'compare.reset': 'Reset',
    'compare.emptyHint': 'Select any two zones from the recommendation list or map to compare demand estimates, distance, and realistic trade-offs.',
    'compare.selectZone1': 'Select Zone 1',
    'compare.selectZone2': 'Select Zone 2',
    'compare.chooseFromList': 'Choose a zone from list',
    'compare.chooseSecondZone': 'Choose second zone',
    'compare.rank': 'Rank:',
    'compare.demand': 'Demand:',
    'compare.straightLine': 'Straight-Line:',
    'compare.decisionInsight': 'Decision Insight:',

    // Trade-off Insights
    'tradeoff.selectTwo': 'Select two zones from the list or map to compare trade-offs.',
    'tradeoff.sameZone': "Both selections are '{zone}'. Choose two different zones to compare trade-offs.",
    'tradeoff.similar': '{zoneA} and {zoneB} offer very similar estimated demand ({demandA} vs {demandB}) and distance ({distA} km vs {distB} km approx. straight-line from {startZone}).',
    'tradeoff.aBetter': '{zoneA} has higher estimated demand ({demandA} vs {demandB}) and is closer ({distA} km vs {distB} km approx. straight-line from {startZone}).',
    'tradeoff.bBetter': '{zoneB} has higher estimated demand ({demandB} vs {demandA}) and is closer ({distB} km vs {distA} km approx. straight-line from {startZone}).',
    'tradeoff.aHigherFurther': 'Trade-off: {zoneA} has higher estimated demand ({demandA} vs {demandB}) but requires longer travel ({distA} km vs {distB} km approx. straight-line from {startZone}). {zoneB} is closer but has lower estimated demand.',
    'tradeoff.bHigherFurther': 'Trade-off: {zoneB} has higher estimated demand ({demandB} vs {demandA}) but requires longer travel ({distB} km vs {distA} km approx. straight-line from {startZone}). {zoneA} is closer but has lower estimated demand.',

    // Accessible Zone List View
    'accessible.title': 'Accessible Zone List View (Hour {hour}:00)',
    'accessible.subtitle': 'High-contrast, screen-reader accessible tabular overview of all 48 Mumbai region zones.',
    'accessible.filterPlaceholder': 'Filter zones...',
    'accessible.colZone': 'Zone Name',
    'accessible.colDemand': 'Hour Demand',
    'accessible.colCategory': 'Demand Category',
    'accessible.colDistance': 'Approx. Distance',
    'accessible.colAction': 'Status / Action',
    'accessible.setStarting': 'Set Starting',

    // Feedback Modal
    'feedback.title': 'Optional Ride Feedback (Evaluation Only)',
    'feedback.close': 'Close dialog',
    'feedback.reportingWindow': 'Reporting Time Window:',
    'feedback.zoneWaited': 'Zone where you waited:',
    'feedback.ridesQuestion': 'How many ride requests/trips did you personally receive while in this zone?',
    'feedback.skipOption': 'Skip / Did not wait in this zone',
    'feedback.skipBtn': 'Skip / Did not wait here',
    'feedback.submitBtn': 'Submit Feedback',
    'feedback.submitting': 'Submitting...',
    'feedback.skippedTitle': 'Feedback Skipped',
    'feedback.recordedTitle': 'Feedback Recorded in SQLite',
    'feedback.offlineTitle': 'Feedback Saved (Offline Mode)',
    'feedback.offlineDetail': 'Saved locally for evaluation. Backend service currently offline.',
  },

  hi: {
    // Header
    'header.brandTitle': 'स्मार्टज़ोन मुंबई',
    'header.brandSubtitle': 'कैब चालकों के लिए निर्णय सहायता • मांग हॉटस्पॉट और निकटता',
    'header.reportRides': 'सवारी दर्ज करें',
    'header.language': 'भाषा',

    // Status Banner
    'status.loading': 'मुंबई मांग डेटासेट लोड हो रहा है (864 रिकॉर्ड्स)...',
    'status.outsideCoverage': 'वर्तमान समय ({time}) कवरेज (सुबह 6:00 – रात 11:00) से बाहर है। डिफ़ॉल्ट शाम 5:00 स्लॉट चुना गया।',

    // Controls Dock
    'locality.label': 'आपका वर्तमान इलाका (शुरुआती क्षेत्र)',
    'locality.selectAria': 'अपना वर्तमान मुंबई इलाका चुनें',
    'locality.bkcCentroidA': '(बांद्रा कुर्ला केंद्र A)',
    'locality.bkcCentroidB': '(केंद्र B)',

    'timeSlot.label': 'योजना समय स्लॉट (केवल प्रति घंटा)',
    'timeSlot.slotBadge': '{slot} स्लॉट',
    'timeSlot.ariaLabel': 'प्रति घंटा समय स्लॉट',

    // Map View Switcher & Indicators
    'map.viewGeographic': 'भौगोलिक नक्शा',
    'map.viewAccessibleList': 'सुलभ सूची दृश्य',
    'map.fullScreen': 'फुल स्क्रीन',
    'map.exitFullScreen': 'फुल स्क्रीन से बाहर निकलें',
    'map.timePrefix': 'समय: ',
    'map.tileError': 'नक्शा टाइल धीमे या ऑफ़लाइन हैं। आप कभी भी सुलभ सूची दृश्य पर स्विच कर सकते हैं।',
    'map.youAreHere': 'आप यहाँ हैं (वर्तमान इलाका)',
    'map.youAreHereShort': 'आप यहाँ हैं',
    'map.estimatedDemand': 'अनुमानित मांग:',
    'map.rides': 'सवारियां',
    'map.category': 'श्रेणी:',
    'map.approxDistance': 'अनुमानित दूरी:',
    'map.straightLine': 'सीधी रेखा',
    'map.addToCompare': 'तुलना में जोड़ें',
    'map.setStarting': 'मेरा वर्तमान इलाका बनाएं',

    // Map Legend
    'legend.title': 'मांग गाइड',
    'legend.driverPos': 'वर्तमान स्थान',
    'legend.highDemand': 'उच्च मांग',
    'legend.medDemand': 'मध्यम मांग',
    'legend.lowDemand': 'कम मांग',

    // Demand Categories
    'demand.high': 'उच्च मांग',
    'demand.med': 'मध्यम मांग',
    'demand.low': 'कम मांग',
    'demand.descHigh': 'इस घंटे का शीर्ष तीसरा भाग (≥ {t2} सवारियां)',
    'demand.descMed': 'इस घंटे का मध्यम तीसरा भाग ({t1} – {t2_1} सवारियां)',
    'demand.descLow': 'इस घंटे का निचला तीसरा भाग (< {t1} सवारियां)',

    // Recommendations Sidebar
    'recs.title': 'अनुशंसित क्षेत्र',
    'recs.youAreHere': 'आप यहाँ हैं',
    'recs.stayHereHigh': 'स्थानीय मांग उच्च है — गाड़ी चलाने के बजाय यहीं रुकने पर विचार करें!',
    'recs.leaveHereLow': 'स्थानीय मांग मध्यम/कम है। नीचे दिए गए शीर्ष अनुशंसित क्षेत्रों पर विचार करें।',
    'recs.localDemand': 'स्थानीय मांग',
    'recs.inCompare': 'तुलना में है',
    'recs.addCompare': '+ तुलना',
    'recs.demandLevel': 'मांग स्तर',
    'recs.approxStraightLine': 'अनुमानित दूरी',
    'recs.showTop5': '▲ शीर्ष 5 गंतव्य दिखाएं',
    'recs.expandTop10': '▼ शीर्ष 10 गंतव्य देखें (कुल {count})',

    // Side-by-Side Comparison
    'compare.title': 'दो क्षेत्रों की सीधी तुलना',
    'compare.reset': 'रीसेट',
    'compare.emptyHint': 'मांग अनुमान, दूरी और व्यावहारिक लाभ-हानि की तुलना करने के लिए सूची या नक्शे से किन्हीं दो क्षेत्रों को चुनें।',
    'compare.selectZone1': 'क्षेत्र 1 चुनें',
    'compare.selectZone2': 'क्षेत्र 2 चुनें',
    'compare.chooseFromList': 'सूची से क्षेत्र चुनें',
    'compare.chooseSecondZone': 'दूसरा क्षेत्र चुनें',
    'compare.rank': 'रैंक:',
    'compare.demand': 'मांग:',
    'compare.straightLine': 'सीधी रेखा:',
    'compare.decisionInsight': 'निर्णय अंतर्दृष्टि:',

    // Trade-off Insights
    'tradeoff.selectTwo': 'तुलना देखने के लिए सूची या नक्शे से दो क्षेत्र चुनें।',
    'tradeoff.sameZone': "दोनों चयन '{zone}' हैं। तुलना के लिए दो अलग-अलग क्षेत्र चुनें।",
    'tradeoff.similar': '{zoneA} और {zoneB} में लगभग समान अनुमानित मांग ({demandA} बनाम {demandB}) और दूरी ({startZone} से लगभग {distA} किमी बनाम {distB} किमी सीधी रेखा) है।',
    'tradeoff.aBetter': '{zoneA} में अधिक अनुमानित मांग है ({demandA} बनाम {demandB}) और यह पास है ({startZone} से लगभग {distA} किमी बनाम {distB} किमी सीधी रेखा)।',
    'tradeoff.bBetter': '{zoneB} में अधिक अनुमानित मांग है ({demandB} बनाम {demandA}) और यह पास है ({startZone} से लगभग {distB} किमी बनाम {distA} किमी सीधी रेखा)।',
    'tradeoff.aHigherFurther': 'व्यावहारिक लाभ-हानि: {zoneA} में अधिक अनुमानित मांग है ({demandA} बनाम {demandB}) लेकिन अधिक यात्रा करनी होगी ({startZone} से लगभग {distA} किमी बनाम {distB} किमी)। {zoneB} पास है लेकिन अनुमानित मांग कम है।',
    'tradeoff.bHigherFurther': 'व्यावहारिक लाभ-हानि: {zoneB} में अधिक अनुमानित मांग है ({demandB} बनाम {demandA}) लेकिन अधिक यात्रा करनी होगी ({startZone} से लगभग {distB} किमी बनाम {distA} किमी)। {zoneA} पास है लेकिन अनुमानित मांग कम है।',

    // Accessible Zone List View
    'accessible.title': 'सुलभ क्षेत्र सूची दृश्य (घंटा {hour}:00)',
    'accessible.subtitle': 'मुंबई क्षेत्र के सभी 48 क्षेत्रों का उच्च-विपरीत, स्क्रीन-रीडर अनुकूल सारणीबद्ध विवरण।',
    'accessible.filterPlaceholder': 'क्षेत्र खोजें...',
    'accessible.colZone': 'क्षेत्र का नाम',
    'accessible.colDemand': 'घंटे की मांग',
    'accessible.colCategory': 'मांग श्रेणी',
    'accessible.colDistance': 'अनुमानित दूरी',
    'accessible.colAction': 'स्थिति / कार्रवाई',
    'accessible.setStarting': 'शुरुआती बनाएं',

    // Feedback Modal
    'feedback.title': 'वैकल्पिक सवारी फीडबैक (केवल मूल्यांकन हेतु)',
    'feedback.close': 'संवाद बंद करें',
    'feedback.reportingWindow': 'रिपोर्टिंग समय विंडो:',
    'feedback.zoneWaited': 'वह क्षेत्र जहाँ आपने प्रतीक्षा की:',
    'feedback.ridesQuestion': 'इस क्षेत्र में रहते हुए आपको व्यक्तिगत रूप से कितने राइड अनुरोध/ट्रिप मिले?',
    'feedback.skipOption': 'छोड़ें / इस क्षेत्र में प्रतीक्षा नहीं की',
    'feedback.skipBtn': 'छोड़ें / यहाँ प्रतीक्षा नहीं की',
    'feedback.submitBtn': 'फीडबैक दर्ज करें',
    'feedback.submitting': 'दर्ज हो रहा है...',
    'feedback.skippedTitle': 'फीडबैक छोड़ दिया गया',
    'feedback.recordedTitle': 'SQLite में फीडबैक दर्ज हुआ',
    'feedback.offlineTitle': 'फीडबैक सहेजा गया (ऑफ़लाइन मोड)',
    'feedback.offlineDetail': 'मूल्यांकन के लिए स्थानीय रूप से सहेजा गया। बैकएंड सेवा अभी ऑफ़लाइन है।',
  },

  mr: {
    // Header
    'header.brandTitle': 'स्मार्टझोन मुंबई',
    'header.brandSubtitle': 'टॅक्सी चालकांसाठी निर्णय-साहाय्य • मागणीचे हॉटस्पॉट आणि अंतर',
    'header.reportRides': 'राइड्स नोंदवा',
    'header.language': 'भाषा',

    // Status Banner
    'status.loading': 'मुंबई मागणी डेटासेट लोड होत आहे (864 नोंदी)...',
    'status.outsideCoverage': 'सध्याची वेळ ({time}) कव्हरेजच्या बाहेर आहे (सकाळी 6:00 – रात्री 11:00). डीफॉल्ट संध्याकाळी 5:00 स्लॉट निवडला.',

    // Controls Dock
    'locality.label': 'तुमचा सध्याचा परिसर (सुरुवातीचे क्षेत्र)',
    'locality.selectAria': 'तुमचा सध्याचा मुंबई परिसर निवडा',
    'locality.bkcCentroidA': '(वांद्रे कुर्ला केंद्र A)',
    'locality.bkcCentroidB': '(केंद्र B)',

    'timeSlot.label': 'नियोजन वेळ स्लॉट (फक्त तासाप्रमाणे)',
    'timeSlot.slotBadge': '{slot} स्लॉट',
    'timeSlot.ariaLabel': 'तासाचे वेळ स्लॉट',

    // Map View Switcher & Indicators
    'map.viewGeographic': 'भौगोलिक नकाशा',
    'map.viewAccessibleList': 'सुलभ यादी दृश्य',
    'map.fullScreen': 'फुल स्क्रीन',
    'map.exitFullScreen': 'फुल स्क्रीन बंद करा',
    'map.timePrefix': 'वेळ: ',
    'map.tileError': 'नकाशा टाइल्स धीमे किंवा ऑफलाइन आहेत. तुम्ही केव्हाही सुलभ यादी दृश्यावर स्विच करू शकता.',
    'map.youAreHere': 'तुम्ही येथे आहात (सध्याचा परिसर)',
    'map.youAreHereShort': 'तुम्ही येथे आहात',
    'map.estimatedDemand': 'अंदाजे मागणी:',
    'map.rides': 'राइड्स',
    'map.category': 'श्रेणी:',
    'map.approxDistance': 'अंदाजे अंतर:',
    'map.straightLine': 'थेट अंतर',
    'map.addToCompare': 'तुलनेत जोडा',
    'map.setStarting': 'माझा सध्याचा परिसर निवडा',

    // Map Legend
    'legend.title': 'मागणी मार्गदर्शक',
    'legend.driverPos': 'सध्याचे स्थान',
    'legend.highDemand': 'जास्त मागणी',
    'legend.medDemand': 'मध्यम मागणी',
    'legend.lowDemand': 'कमी मागणी',

    // Demand Categories
    'demand.high': 'जास्त मागणी',
    'demand.med': 'मध्यम मागणी',
    'demand.low': 'कमी मागणी',
    'demand.descHigh': 'या तासाचा सर्वोच्च तिसरा भाग (≥ {t2} राइड्स)',
    'demand.descMed': 'या तासाचा मध्यम तिसरा भाग ({t1} – {t2_1} राइड्स)',
    'demand.descLow': 'या तासाचा खालचा तिसरा भाग (< {t1} राइड्स)',

    // Recommendations Sidebar
    'recs.title': 'शिफारस केलेले क्षेत्र',
    'recs.youAreHere': 'तुम्ही येथे आहात',
    'recs.stayHereHigh': 'स्थानिक मागणी जास्त आहे — गाडी चालवण्याऐवजी येथेच थांबण्याचा विचार करा!',
    'recs.leaveHereLow': 'स्थानिक मागणी मध्यम/कमी आहे. खालील प्रमुख शिफारस केलेल्या क्षेत्रांचा विचार करा.',
    'recs.localDemand': 'स्थानिक मागणी',
    'recs.inCompare': 'तुलनेत आहे',
    'recs.addCompare': '+ तुलना',
    'recs.demandLevel': 'मागणी स्तर',
    'recs.approxStraightLine': 'अंदाजे थेट अंतर',
    'recs.showTop5': '▲ शीर्ष 5 ठिकाणे दाखवा',
    'recs.expandTop10': '▼ शीर्ष 10 ठिकाणे पहा (एकूण {count})',

    // Side-by-Side Comparison
    'compare.title': 'दोन क्षेत्रांची समोरासमोर तुलना',
    'compare.reset': 'रीसेट',
    'compare.emptyHint': 'मागणी अंदाज, अंतर आणि व्यवहारातील नफा-तोटा यांची तुलना करण्यासाठी यादी किंवा नकाशामधून दोन क्षेत्रे निवडा.',
    'compare.selectZone1': 'क्षेत्र 1 निवडा',
    'compare.selectZone2': 'क्षेत्र 2 निवडा',
    'compare.chooseFromList': 'यादीतून क्षेत्र निवडा',
    'compare.chooseSecondZone': 'दुसरे क्षेत्र निवडा',
    'compare.rank': 'क्रमांक:',
    'compare.demand': 'मागणी:',
    'compare.straightLine': 'थेट अंतर:',
    'compare.decisionInsight': 'निर्णय अंतर्दृष्टी:',

    // Trade-off Insights
    'tradeoff.selectTwo': 'तडजोड पाहण्यासाठी यादी किंवा नकाशामधून दोन क्षेत्रे निवडा.',
    'tradeoff.sameZone': "दोन्ही निवडी '{zone}' आहेत. तुलना करण्यासाठी दोन वेगवेगळे क्षेत्र निवडा.",
    'tradeoff.similar': '{zoneA} आणि {zoneB} मध्ये जवळपास सारखीच अंदाजे मागणी ({demandA} वि {demandB}) आणि अंतर ({startZone} पासून अंदाजे {distA} किमी वि {distB} किमी थेट अंतर) आहे.',
    'tradeoff.aBetter': '{zoneA} येथे अंदाजे मागणी जास्त आहे ({demandA} वि {demandB}) आणि ते जवळ आहे ({startZone} पासून अंदाजे {distA} किमी वि {distB} किमी).',
    'tradeoff.bBetter': '{zoneB} येथे अंदाजे मागणी जास्त आहे ({demandB} वि {demandA}) आणि ते जवळ आहे ({startZone} पासून अंदाजे {distB} किमी वि {distA} किमी).',
    'tradeoff.aHigherFurther': 'व्यावहारिक तडजोड: {zoneA} येथे अंदाजे मागणी जास्त आहे ({demandA} वि {demandB}) पण जास्त प्रवास करावा लागेल ({startZone} पासून अंदाजे {distA} किमी वि {distB} किमी). {zoneB} जवळ आहे पण मागणी कमी आहे.',
    'tradeoff.bHigherFurther': 'व्यावहारिक तडजोड: {zoneB} येथे अंदाजे मागणी जास्त आहे ({demandB} वि {demandA}) पण जास्त प्रवास करावा लागेल ({startZone} पासून अंदाजे {distB} किमी वि {distA} किमी). {zoneA} जवळ आहे पण मागणी कमी आहे.',

    // Accessible Zone List View
    'accessible.title': 'सुलभ क्षेत्र यादी दृश्य (तास {hour}:00)',
    'accessible.subtitle': 'मुंबई परिसरातील सर्व 48 क्षेत्रांचे उच्च-कॉन्ट्रास्ट, स्क्रीन-रीडर अनुकूल टेबल विहंगावलोकन.',
    'accessible.filterPlaceholder': 'क्षेत्र शोधा...',
    'accessible.colZone': 'क्षेत्राचे नाव',
    'accessible.colDemand': 'तासाची मागणी',
    'accessible.colCategory': 'मागणी श्रेणी',
    'accessible.colDistance': 'अंदाजे अंतर',
    'accessible.colAction': 'स्थिती / कृती',
    'accessible.setStarting': 'सुरुवात निवडा',

    // Feedback Modal
    'feedback.title': 'ऐच्छिक राइड फीडबॅक (फक्त मूल्यांकनासाठी)',
    'feedback.close': 'संवाद बंद करा',
    'feedback.reportingWindow': 'रिपोर्टिंग वेळ विंडो:',
    'feedback.zoneWaited': 'तुम्ही प्रतीक्षा केलेले क्षेत्र:',
    'feedback.ridesQuestion': 'या भागात असताना तुम्हाला वैयक्तिकरित्या किती राइड विनंत्या/ट्रिप्स मिळाल्या?',
    'feedback.skipOption': 'वगळा / या भागात प्रतीक्षा केली नाही',
    'feedback.skipBtn': 'वगळा / येथे प्रतीक्षा केली नाही',
    'feedback.submitBtn': 'फीडबॅक सबमिट करा',
    'feedback.submitting': 'सबमिट होत आहे...',
    'feedback.skippedTitle': 'फीडबॅक वगळला',
    'feedback.recordedTitle': 'SQLite मध्ये फीडबॅक नोंदवला गेला',
    'feedback.offlineTitle': 'फीडबॅक जतन केला (ऑफलाइन मोड)',
    'feedback.offlineDetail': 'मूल्यांकनासाठी स्थानिक पातळीवर जतन केला. बॅकएंड सेवा सध्या ऑफलाइन आहे.',
  },

  gu: {
    // Header
    'header.brandTitle': 'સ્માર્ટઝોન મુંબઈ',
    'header.brandSubtitle': 'કેબ ડ્રાઇવરો માટે નિર્ણય સહાય • માંગ હોટસ્પોટ્સ અને નિકટતા',
    'header.reportRides': 'રાઇડ્સ રિપોર્ટ કરો',
    'header.language': 'ભાષા',

    // Status Banner
    'status.loading': 'મુંબઈ માંગ ડેટાસેટ લોડ થઈ રહ્યું છે (864 રેકોર્ડ્સ)...',
    'status.outsideCoverage': 'વર્તમાન સમય ({time}) કવરેજ (સવારે 6:00 – રાત્રે 11:00) ની બહાર છે. ડિફૉલ્ટ સાંજે 5:00 સ્લોટ પસંદ કર્યો.',

    // Controls Dock
    'locality.label': 'તમારો વર્તમાન વિસ્તાર (પ્રારંભિક ક્ષેત્ર)',
    'locality.selectAria': 'તમારો વર્તમાન મુંબઈ વિસ્તાર પસંદ કરો',
    'locality.bkcCentroidA': '(બાંદ્રા કુર્લા કેન્દ્ર A)',
    'locality.bkcCentroidB': '(કેન્દ્ર B)',

    'timeSlot.label': 'આયોજન સમય સ્લોટ (માત્ર કલાકદીઠ)',
    'timeSlot.slotBadge': '{slot} સ્લોટ',
    'timeSlot.ariaLabel': 'કલાકદીઠ સમય સ્લોટ',

    // Map View Switcher & Indicators
    'map.viewGeographic': 'ભૌગોલિક નકશો',
    'map.viewAccessibleList': 'સુલભ યાદી દૃશ્ય',
    'map.fullScreen': 'પૂર્ણ સ્ક્રીન',
    'map.exitFullScreen': 'પૂર્ણ સ્ક્રીનમાંથી બહાર નીકળો',
    'map.timePrefix': 'સમય: ',
    'map.tileError': 'નકશા ટાઇલ્સ ધીમી અથવા ઑફલાઇન છે. તમે ગમે ત્યારે સુલભ યાદી દૃશ્ય પર સ્વિચ કરી શકો છો.',
    'map.youAreHere': 'તમે અહીં છો (વર્તમાન વિસ્તાર)',
    'map.youAreHereShort': 'તમે અહીં છો',
    'map.estimatedDemand': 'અંદાજિત માંગ:',
    'map.rides': 'રાઇડ્સ',
    'map.category': 'કેટેગરી:',
    'map.approxDistance': 'અંદાજિત અંતર:',
    'map.straightLine': 'સીધી રેખા',
    'map.addToCompare': 'સરખામણીમાં ઉમેરો',
    'map.setStarting': 'મારો વર્તમાન વિસ્તાર બનાવો',

    // Map Legend
    'legend.title': 'માંગ માર્ગદર્શિકા',
    'legend.driverPos': 'વર્તમાન સ્થાન',
    'legend.highDemand': 'ઉચ્ચ માંગ',
    'legend.medDemand': 'મધ્યમ માંગ',
    'legend.lowDemand': 'ઓછી માંગ',

    // Demand Categories
    'demand.high': 'ઉચ્ચ માંગ',
    'demand.med': 'મધ્યમ માંગ',
    'demand.low': 'ઓછી માંગ',
    'demand.descHigh': 'આ કલાકનો ટોચનો ત્રીજો ભાગ (≥ {t2} રાઇડ્સ)',
    'demand.descMed': 'આ કલાકનો મધ્યમ ત્રીજો ભાગ ({t1} – {t2_1} રાઇડ્સ)',
    'demand.descLow': 'આ કલાકનો નીચલો ત્રીજો ભાગ (< {t1} રાઇડ્સ)',

    // Recommendations Sidebar
    'recs.title': 'ભલામણ કરેલ વિસ્તારો',
    'recs.youAreHere': 'તમે અહીં છો',
    'recs.stayHereHigh': 'સ્થાનિક માંગ વધુ છે — ગાડી ચલાવવાને બદલે અહીં જ રહેવાનું વિચારો!',
    'recs.leaveHereLow': 'સ્થાનિક માંગ મધ્યમ/ઓછી છે. નીચે આપેલા ટોચના ભલામણ કરેલ વિસ્તારોનો વિચાર કરો.',
    'recs.localDemand': 'સ્થાનિક માંગ',
    'recs.inCompare': 'સરખામણીમાં છે',
    'recs.addCompare': '+ સરખામણી',
    'recs.demandLevel': 'માંગ સ્તર',
    'recs.approxStraightLine': 'અંદાજિત અંતર',
    'recs.showTop5': '▲ ટોચના 5 ગંતવ્ય બતાવો',
    'recs.expandTop10': '▼ ટોચના 10 ગંતવ્ય વિસ્તૃત કરો (કુલ {count})',

    // Side-by-Side Comparison
    'compare.title': 'બે વિસ્તારોની સામસામે સરખામણી',
    'compare.reset': 'રીસેટ',
    'compare.emptyHint': 'માંગના અંદાજ, અંતર અને વાસ્તવિક ટ્રેડ-ઓફની સરખામણી કરવા માટે યાદી અથવા નકશામાંથી કોઈપણ બે વિસ્તારો પસંદ કરો.',
    'compare.selectZone1': 'વિસ્તાર 1 પસંદ કરો',
    'compare.selectZone2': 'વિસ્તાર 2 પસંદ કરો',
    'compare.chooseFromList': 'યાદીમાંથી વિસ્તાર પસંદ કરો',
    'compare.chooseSecondZone': 'બીજો વિસ્તાર પસંદ કરો',
    'compare.rank': 'રેન્ક:',
    'compare.demand': 'માંગ:',
    'compare.straightLine': 'સીધી રેખા:',
    'compare.decisionInsight': 'નિર્ણય સૂઝ:',

    // Trade-off Insights
    'tradeoff.selectTwo': 'ટ્રેડ-ઓફ જોવા માટે યાદી અથવા નકશામાંથી બે વિસ્તારો પસંદ કરો.',
    'tradeoff.sameZone': "બંને પસંદગીઓ '{zone}' છે. સરખામણી માટે બે અલગ વિસ્તારો પસંદ કરો.",
    'tradeoff.similar': '{zoneA} અને {zoneB} ખૂબ જ સમાન અંદાજિત માંગ ({demandA} વિ {demandB}) અને અંતર ({startZone} થી આશરે {distA} કિમી વિ {distB} કિમી સીધી રેખા) આપે છે.',
    'tradeoff.aBetter': '{zoneA} માં અંદાજિત માંગ વધુ છે ({demandA} વિ {demandB}) અને નજીક છે ({startZone} થી આશરે {distA} કિમી વિ {distB} કિમી).',
    'tradeoff.bBetter': '{zoneB} માં અંદાજિત માંગ વધુ છે ({demandB} વિ {demandA}) અને નજીક છે ({startZone} થી આશરે {distB} કિમી વિ {distA} કિમી).',
    'tradeoff.aHigherFurther': 'ટ્રેડ-ઓફ: {zoneA} માં અંદાજિત માંગ વધુ છે ({demandA} વિ {demandB}) પરંતુ લાંબી મુસાફરી જરૂરી છે ({startZone} થી આશરે {distA} કિમી વિ {distB} કિમી). {zoneB} નજીક છે પરંતુ ઓછી માંગ ધરાવે છે.',
    'tradeoff.bHigherFurther': 'ટ્રેડ-ઓફ: {zoneB} માં અંદાજિત માંગ વધુ છે ({demandB} વિ {demandA}) પરંતુ લાંબી મુસાફરી જરૂરી છે ({startZone} થી આશરે {distB} કિમી વિ {distA} કિમી). {zoneA} નજીક છે પરંતુ ઓછી માંગ ધરાવે છે.',

    // Accessible Zone List View
    'accessible.title': 'સુલભ વિસ્તાર યાદી દૃશ્ય (કલાક {hour}:00)',
    'accessible.subtitle': 'મુંબઈ પ્રદેશના તમામ 48 વિસ્તારોની હાઈ-કોન્ટ્રાસ્ટ, સ્ક્રીન-રીડર સુલભ કોષ્ટક વિહંગાવલોકન.',
    'accessible.filterPlaceholder': 'વિસ્તારો ફિલ્ટર કરો...',
    'accessible.colZone': 'વિસ્તારનું નામ',
    'accessible.colDemand': 'કલાકની માંગ',
    'accessible.colCategory': 'માંગ કેટેગરી',
    'accessible.colDistance': 'અંદાજિત અંતર',
    'accessible.colAction': 'સ્થિતિ / ક્રિયા',
    'accessible.setStarting': 'શરૂઆત સેટ કરો',

    // Feedback Modal
    'feedback.title': 'વૈકલ્પિક રાઇડ પ્રતિસાદ (માત્ર મૂલ્યાંકન માટે)',
    'feedback.close': 'સંવાદ બંધ કરો',
    'feedback.reportingWindow': 'રિપોર્ટિંગ સમય ગાળો:',
    'feedback.zoneWaited': 'વિસ્તાર જ્યાં તમે રાહ જોઈ:',
    'feedback.ridesQuestion': 'આ વિસ્તારમાં હો ત્યારે તમને વ્યક્તિગત રીતે કેટલી રાઇડ વિનંતીઓ/ટ્રીપ્સ મળી?',
    'feedback.skipOption': 'છોડો / આ વિસ્તારમાં રાહ જોઈ નથી',
    'feedback.skipBtn': 'છોડો / અહીં રાહ જોઈ નથી',
    'feedback.submitBtn': 'પ્રતિસાદ સબમિટ કરો',
    'feedback.submitting': 'સબમિટ થઈ રહ્યું છે...',
    'feedback.skippedTitle': 'પ્રતિસાદ છોડી દીધો',
    'feedback.recordedTitle': 'SQLite માં પ્રતિસાદ નોંધાઈ ગયો',
    'feedback.offlineTitle': 'પ્રતિસાદ સાચવ્યો (ઑફલાઇન મોડ)',
    'feedback.offlineDetail': 'મૂલ્યાંકન માટે સ્થાનિક રીતે સાચવવામાં આવ્યો. બેકએન્ડ સેવા હાલમાં ઑફલાઇન છે.',
  },
};

/**
 * Format localized time slot label
 */
export function formatTimeSlotLabel(hour, lang = 'en') {
  const startHour12 = hour % 12 || 12;
  const endHour = (hour + 1) % 24;
  const endHour12 = endHour % 12 || 12;
  const isStartPm = hour >= 12;
  const isEndPm = endHour >= 12;

  const startStr = `${String(startHour12).padStart(2, '0')}:00`;
  const endStr = `${String(endHour12).padStart(2, '0')}:00`;

  if (lang === 'hi') {
    const period = hour < 12 ? 'सुबह' : hour < 16 ? 'दोपहर' : hour < 20 ? 'शाम' : 'रात';
    return `${period} ${startStr} – ${endStr}`;
  }
  if (lang === 'mr') {
    const period = hour < 12 ? 'सकाळी' : hour < 16 ? 'दुपारी' : hour < 20 ? 'संध्याकाळी' : 'रात्री';
    return `${period} ${startStr} – ${endStr}`;
  }
  if (lang === 'gu') {
    const period = hour < 12 ? 'સવારે' : hour < 16 ? 'બપોરે' : hour < 20 ? 'સાંજે' : 'રાત્રે';
    return `${period} ${startStr} – ${endStr}`;
  }

  return `${startStr} ${isStartPm ? 'PM' : 'AM'} – ${endStr} ${isEndPm ? 'PM' : 'AM'}`;
}
