import { Language } from '../types/disaster';

export interface Translations {
  appName: string;
  tagline: string;
  nav: {
    home: string;
    communication: string;
    profile: string;
    climateAlerts: string;
    alerts: string;
    location: string;
    emergencyInfo: string;
    assistant: string;
  };
  home: {
    searchPlaceholder: string;
    locationCardTitle: string;
    weatherCardTitle: string;
    disasterAlertsCardTitle: string;
    activeAlertsCount: string;
    noActiveAlerts: string;
    noActiveAlertsSubtitle: string;
    addReportTooltip: string;
    quickActions: string;
    emergencyInfo: string;
    disasterAssistant: string;
    climateAlerts: string;
    offlineCommunication: string;
    statusActive: string;
    updatedRecently: string;
    temperature: string;
    rainfall: string;
    humidity: string;
    wind: string;
  };
  alerts: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    filterHazard: string;
    filterSeverity: string;
    filterLocation: string;
    allSeverities: string;
    critical: string;
    high: string;
    moderate: string;
    low: string;
    officialSource: string;
    issuedBy: string;
    savedOnly: string;
    noAlertsFound: string;
    communityReportNotice: string;
    readAloud: string;
    stopReading: string;
    bookmark: string;
    bookmarked: string;
    evacuationRoutes: string;
    dos: string;
    donts: string;
    affectedRadius: string;
    climateCategories: {
      all: string;
      immediate: string;
      shortTerm: string;
      longTerm: string;
    };
  };
  location: {
    title: string;
    subtitle: string;
    modeSelector: string;
    useGps: string;
    detectingGps: string;
    cachedNotice: string;
    manualPickerTitle: string;
    selectDistrict: string;
    vulnerabilityZone: string;
    radarInfo: string;
    geoCoordinates: string;
    saveAsDefault: string;
  };
  assistant: {
    title: string;
    badge: string;
    offlineReadyNotice: string;
    suggestedQuestions: string;
    inputPlaceholder: string;
    send: string;
    phaseNote: string;
    popularTopics: string;
  };
  emergencyInfo: {
    title: string;
    subtitle: string;
    contactsTab: string;
    survivalKitTab: string;
    sheltersTab: string;
    nationalHelpline: string;
    directCall: string;
    checklistProgress: string;
    shelterDistance: string;
    capacity: string;
    occupied: string;
  };
  addReport: {
    title: string;
    subtitle: string;
    unverifiedNotice: string;
    hazardType: string;
    affectedLocation: string;
    description: string;
    severity: string;
    dateTime: string;
    supportingInfo: string;
    saveLocally: string;
    cancel: string;
    successMessage: string;
  };
  communication: {
    title: string;
    statusNotConnected: string;
    statusConnected: string;
    placeholderNotice: string;
    nearbyDevices: string;
    conversationList: string;
    typeMessage: string;
    send: string;
    offlineStatus: string;
  };
  profile: {
    title: string;
    subtitle: string;
    medicalCard: string;
    fullName: string;
    bloodGroup: string;
    primaryContact: string;
    secondaryContact: string;
    allergies: string;
    conditions: string;
    saveProfile: string;
    appSettings: string;
    language: string;
    notifications: string;
    locationSettings: string;
    offlineStorage: string;
    clearStorage: string;
    privacyNotice: string;
    helpAndInfo: string;
  };
  hazards: {
    flood: string;
    flash_flood: string;
    cyclone: string;
    heavy_rainfall: string;
    heatwave: string;
    drought: string;
    landslide: string;
    wildfire: string;
    earthquake: string;
    tsunami: string;
    lightning: string;
    climate_risk: string;
    industrial: string;
  };
}

export const translations: Record<Language, Translations> = {
  en: {
    appName: 'THE ALERTER',
    tagline: 'Safer Communities • Stronger India',
    nav: {
      home: 'Home',
      communication: 'CHAT',
      profile: 'Profile',
      climateAlerts: 'Climate Alerts',
      alerts: 'Disaster Alerts',
      location: 'Location',
      emergencyInfo: 'Emergency Info',
      assistant: 'Disaster Assistant',
    },
    home: {
      searchPlaceholder: 'Search alerts, hazards, and safety information...',
      locationCardTitle: 'Current Location & Weather',
      weatherCardTitle: 'Atmospheric Conditions',
      disasterAlertsCardTitle: 'Disaster Alerts',
      activeAlertsCount: 'Active Warnings in Region',
      noActiveAlerts: 'No active alerts available',
      noActiveAlertsSubtitle: 'Alerts will appear here when information is received.',
      addReportTooltip: 'Add Community Report',
      quickActions: 'Emergency Quick Actions',
      emergencyInfo: 'Emergency Information',
      disasterAssistant: 'Disaster Assistant',
      climateAlerts: 'Climate Alerts',
      offlineCommunication: 'Offline Communication',
      statusActive: 'GPS Connected',
      updatedRecently: 'Updated just now',
      temperature: 'Temp',
      rainfall: 'Rainfall',
      humidity: 'Humidity',
      wind: 'Wind',
    },
    alerts: {
      title: 'Disaster & Weather Alerts',
      subtitle: 'Official early warnings & verified safety protocols',
      searchPlaceholder: 'Search by hazard, district, or keyword...',
      filterHazard: 'Filter Hazard',
      filterSeverity: 'Filter Severity',
      filterLocation: 'Filter Location',
      allSeverities: 'All Warnings',
      critical: 'Critical Warning (Red)',
      high: 'High Warning (Orange)',
      moderate: 'Moderate Advisory (Yellow)',
      low: 'Low Advisory / Watch (Green)',
      officialSource: 'Issuing Authority',
      issuedBy: 'Issuing Authority',
      savedOnly: 'Saved Offline',
      noAlertsFound: 'No alerts match your filter.',
      communityReportNotice: 'UNVERIFIED COMMUNITY REPORT — NOT AN OFFICIAL GOVERNMENT WARNING',
      readAloud: 'Read Alert (Audio)',
      stopReading: 'Stop Audio',
      bookmark: 'Save Offline',
      bookmarked: 'Saved Locally',
      evacuationRoutes: 'Evacuation Route',
      dos: 'Mandatory Do’s',
      donts: 'Critical Don’ts',
      affectedRadius: 'Affected Radius',
      climateCategories: {
        all: 'All Categories',
        immediate: 'Immediate Weather Warnings',
        shortTerm: 'Short-Term Severe Risks (24-72h)',
        longTerm: 'Long-Term Climate Information',
      },
    },
    location: {
      title: 'Location & Vulnerability Radar',
      subtitle: 'Manage Live GPS, cached positions, and manual district selection',
      modeSelector: 'Location Provider Mode',
      useGps: 'Acquire Live Device GPS',
      detectingGps: 'Acquiring satellite lock...',
      cachedNotice: 'Cached location stored locally on-device for offline resilience.',
      manualPickerTitle: 'Select District Manually',
      selectDistrict: 'Choose District in India',
      vulnerabilityZone: 'Disaster Vulnerability Classification',
      radarInfo: 'Proximity Analysis & Risk Level',
      geoCoordinates: 'Coordinates',
      saveAsDefault: 'Save as Default Location',
    },
    assistant: {
      title: 'Offline Disaster Assistant',
      badge: 'Local Knowledge Engine',
      offlineReadyNotice: 'Functions 100% without internet. Verified standard operating procedures (SOPs) for disaster survival.',
      suggestedQuestions: 'Quick Safety & First-Aid SOPs',
      inputPlaceholder: 'Ask a disaster survival question (e.g. Cyclone Do’s, CPR steps)...',
      send: 'Send',
      phaseNote: 'Phase 1 uses an embedded local knowledge triage engine. Phase 2 native Android will connect to on-device MediaPipe/Gemma SLM.',
      popularTopics: 'Survival Playbooks',
    },
    emergencyInfo: {
      title: 'Emergency Directory & Resources',
      subtitle: 'Essential survival contacts, 72-hour bug-out bag, and relief centers',
      contactsTab: 'Emergency Helplines',
      survivalKitTab: '72h Survival Kit',
      sheltersTab: 'Relief Shelters',
      nationalHelpline: 'Emergency Services (India)',
      directCall: 'Tap to Dial',
      checklistProgress: 'Kit Preparation Readiness',
      shelterDistance: 'Distance',
      capacity: 'Capacity',
      occupied: 'Occupancy',
    },
    addReport: {
      title: 'Submit Community Report',
      subtitle: 'Local on-the-ground hazard report',
      unverifiedNotice: 'Notice: This report will be saved locally on your device as an UNVERIFIED COMMUNITY REPORT. It will not be represented as an official government alert.',
      hazardType: 'Hazard Category',
      affectedLocation: 'Affected Location / Landmark',
      description: 'Observation & Description',
      severity: 'Assessed Severity',
      dateTime: 'Date and Time Observed',
      supportingInfo: 'Optional Supporting Notes / Water Depth / Contacts',
      saveLocally: 'Save Report Locally',
      cancel: 'Cancel',
      successMessage: 'Community report saved locally to your device alert stream.',
    },
    communication: {
      title: 'COMMUNICATOR — ALERTER MESH',
      statusNotConnected: 'Mesh: Offline / Disconnected',
      statusConnected: 'ALERTER MESH: Connected',
      placeholderNotice: 'ALERTER MESH transport active. Real Web Bluetooth API connects directly to hardware peripherals on service UUID F47B5E2D-4A9E-4C5A-9B3F-8E1D2C3A4B5C. Full Kotlin bridge provided for native Android Studio builds.',
      nearbyDevices: 'Discovered ALERTER Nodes',
      conversationList: 'Mesh Channels & Direct Peers',
      typeMessage: 'Type offline message across mesh...',
      send: 'Transmit',
      offlineStatus: 'Awaiting ALERTER peer connection',
    },
    profile: {
      title: 'Profile & Settings',
      subtitle: 'Emergency medical card, languages & offline preferences',
      medicalCard: 'Emergency Medical Identity Card (ICE)',
      fullName: 'Full Name',
      bloodGroup: 'Blood Group',
      primaryContact: 'Primary Emergency Contact (Next of Kin)',
      secondaryContact: 'Secondary Emergency Contact',
      allergies: 'Allergies & Regular Medications',
      conditions: 'Pre-existing Medical Conditions',
      saveProfile: 'Save Profile Locally',
      appSettings: 'Application Settings',
      language: 'App Interface Language',
      notifications: 'Notification Preferences',
      locationSettings: 'Location Provider Settings',
      offlineStorage: 'Offline Storage & Cache',
      clearStorage: 'Reset Stored Data',
      privacyNotice: 'All data is stored exclusively on your local device. No personal data is sent to external servers.',
      helpAndInfo: 'Help & Disaster Helplines',
    },
    hazards: {
      flood: 'River Flood',
      flash_flood: 'Flash Flood',
      cyclone: 'Cyclone / Gale Storm',
      heavy_rainfall: 'Heavy Rainfall',
      heatwave: 'Heatwave',
      drought: 'Drought Stress',
      landslide: 'Landslide',
      wildfire: 'Wildfire / Forest Fire',
      earthquake: 'Earthquake',
      tsunami: 'Tsunami Watch',
      lightning: 'Lightning & Thunderstorm',
      climate_risk: 'Long-term Climate Risk',
      industrial: 'Industrial Hazard',
    },
  },
  te: {
    appName: 'THE ALERTER',
    tagline: 'సురక్షిత సమాజాలు • శక్తివంతమైన భారతం',
    nav: {
      home: 'హోమ్',
      communication: 'సందేశాలు',
      profile: 'ప్రొఫైల్',
      climateAlerts: 'వాతావరణ హెచ్చరికలు',
      alerts: 'విపత్తు హెచ్చరికలు',
      location: 'స్థానం',
      emergencyInfo: 'అత్యవసర సమాచారం',
      assistant: 'సహాయకుడు',
    },
    home: {
      searchPlaceholder: 'హెచ్చరికలు, ప్రమాదాలు, భద్రతా సమాచారాన్ని శోధించండి...',
      locationCardTitle: 'ప్రస్తుత స్థానం & వాతావరణం',
      weatherCardTitle: 'వాతావరణ పరిస్థితులు',
      disasterAlertsCardTitle: 'విపత్తు హెచ్చరికలు',
      activeAlertsCount: 'ప్రాంతంలో క్రియాశీల హెచ్చరికలు',
      noActiveAlerts: 'క్రియాశీల హెచ్చరికలు అందుబాటులో లేవు',
      noActiveAlertsSubtitle: 'సమాచారం అందినప్పుడు హెచ్చరికలు ఇక్కడ కనిపిస్తాయి.',
      addReportTooltip: 'కమ్యూనిటీ నివేదికను జోడించండి',
      quickActions: 'అత్యవసర చర్యలు',
      emergencyInfo: 'అత్యవసర సమాచారం',
      disasterAssistant: 'విపత్తు సహాయకుడు',
      climateAlerts: 'వాతావరణ హెచ్చరికలు',
      offlineCommunication: 'ఆఫ్‌లైన్ సందేశాలు',
      statusActive: 'జీపీఎస్ కనెక్ట్ అయింది',
      updatedRecently: 'ఇప్పుడే నవీకరించబడింది',
      temperature: 'ఉష్ణోగ్రత',
      rainfall: 'వర్షపాతం',
      humidity: 'తేమ',
      wind: 'గాలి వేగం',
    },
    alerts: {
      title: 'విపత్తు & వాతావరణ హెచ్చరికలు',
      subtitle: 'అధికారిక ముందస్తు హెచ్చరికలు & భద్రతా నియమాలు',
      searchPlaceholder: 'జిల్లా లేదా విపత్తును శోధించండి...',
      filterHazard: 'విపత్తు రకం',
      filterSeverity: 'తీవ్రత',
      filterLocation: 'ప్రాంతం',
      allSeverities: 'అన్ని హెచ్చరికలు',
      critical: 'రెడ్ హెచ్చరిక (తీవ్రమైన)',
      high: 'ఆరెంజ్ హెచ్చరిక (మధ్యస్థ-అధిక)',
      moderate: 'ఎల్లో అడ్వైజరీ (ముందస్తు సూచన)',
      low: 'గ్రీన్ (సాధారణం)',
      officialSource: 'జారీ చేసిన విభాగం',
      issuedBy: 'జారీ చేసిన విభాగం',
      savedOnly: 'సేవ్ చేసినవి',
      noAlertsFound: 'ఎలాంటి హెచ్చరికలు కనుగొనబడలేదు.',
      communityReportNotice: 'ధృవీకరించబడని కమ్యూనిటీ నివేదిక — అధికారిక ప్రభుత్వ హెచ్చరిక కాదు',
      readAloud: 'చదివి వినిపించు',
      stopReading: 'ఆడియో ఆపండి',
      bookmark: 'ఆఫ్‌లైన్ సేవ్ చేయండి',
      bookmarked: 'సేవ్ చేయబడింది',
      evacuationRoutes: 'తరలింపు మార్గం',
      dos: 'చేయవలసినవి',
      donts: 'చేయకూడనివి',
      affectedRadius: 'ప్రభావిత పరిధి',
      climateCategories: {
        all: 'అన్ని వర్గాలు',
        immediate: 'తక్షణ వాతావరణ హెచ్చరికలు',
        shortTerm: 'స్వల్పకాలిక ముప్పులు (24-72 గం.)',
        longTerm: 'దీర్ఖకాలిక వాతావరణ సమాచారం',
      },
    },
    location: {
      title: 'స్థానం & ప్రమాద అంచనా',
      subtitle: 'లైవ్ జీపీఎస్, కాష్డ్ లొకేషన్, లేదా జిల్లాను ఎంచుకోండి',
      modeSelector: 'స్థాన విధానం',
      useGps: 'లైవ్ జీపీఎస్ పొందండి',
      detectingGps: 'శాటిలైట్ సిగ్నల్ వెతుకుతోంది...',
      cachedNotice: 'ఆఫ్‌లైన్ కోసం మునుపటి స్థానం భద్రపరచబడింది.',
      manualPickerTitle: 'జిల్లాను మాన్యువల్‌గా ఎంచుకోండి',
      selectDistrict: 'భారతదేశ జిల్లాను ఎంచుకోండి',
      vulnerabilityZone: 'విపత్తు ప్రమాద స్థాయి',
      radarInfo: 'పరిధి విశ్లేషణ & రిస్క్ లెవల్',
      geoCoordinates: 'కోఆర్డినేట్లు',
      saveAsDefault: 'ప్రాథమిక స్థానంగా సేవ్ చేయండి',
    },
    assistant: {
      title: 'ఆఫ్‌లైన్ విపత్తు సహాయకుడు',
      badge: 'స్థానిక జ్ఞాన ఇంజిన్',
      offlineReadyNotice: 'ఇంటర్నెట్ లేకుండా 100% పనిచేస్తుంది. ప్రామాణిక రక్షణ సూత్రాలు.',
      suggestedQuestions: 'భద్రతా ప్రశ్నలు & ప్రథమ చికిత్స',
      inputPlaceholder: 'ప్రశ్న అడగండి (ఉదా: తుఫాను సమయంలో ఏం చేయాలి?)...',
      send: 'పంపు',
      phaseNote: 'ఫేజ్ 1 లో స్థానిక రక్షణ డేటాబేస్ ఉంది. ఫేజ్ 2 లో ఆండ్రాయిడ్ ఆన్-డివైస్ మోడల్ జోడించబడుతుంది.',
      popularTopics: 'ప్రధాన భద్రతా పద్ధతులు',
    },
    emergencyInfo: {
      title: 'అత్యవసర సమాచారం & వనరులు',
      subtitle: 'ముఖ్యమైన ఫోన్ నంబర్లు, రక్షణ కిట్ మరియు ఆశ్రయాలు',
      contactsTab: 'హెల్ప్‌లైన్లు',
      survivalKitTab: '72 గంటల కిట్',
      sheltersTab: 'పునరావాస కేంద్రాలు',
      nationalHelpline: 'భారత అత్యవసర సేవలు',
      directCall: 'కాల్ చేయడానికి నొక్కండి',
      checklistProgress: 'కిట్ సిద్ధమైన శాతం',
      shelterDistance: 'దూరం',
      capacity: 'సామర్థ్యం',
      occupied: 'ప్రస్తుతం ఉన్నవారు',
    },
    addReport: {
      title: 'కమ్యూనిటీ నివేదికను నమోదు చేయండి',
      subtitle: 'క్షేత్రస్థాయి ప్రమాద వివరాలు',
      unverifiedNotice: 'గమనిక: ఈ నివేదిక మీ పరికరంలో మాత్రమే ధృవీకరించబడని నివేదికగా భద్రపరచబడుతుంది. అధికారిక హెచ్చరికగా పరిగణించబడదు.',
      hazardType: 'విపత్తు రకం',
      affectedLocation: 'ప్రభావిత ప్రాంతం / ల్యాండ్‌మార్క్',
      description: 'గమనించిన వివరాలు',
      severity: 'తీవ్రత స్థాయి',
      dateTime: 'తేదీ & సమయం',
      supportingInfo: 'అదనపు వివరాలు / నీటి లోతు',
      saveLocally: 'పరికరంలో భద్రపరచండి',
      cancel: 'రద్దు చేయండి',
      successMessage: 'కమ్యూనిటీ నివేదిక మీ పరికరంలో భద్రపరచబడింది.',
    },
    communication: {
      title: 'ఆఫ్‌లైన్ వ్యక్తిగత సంభాషణలు',
      statusNotConnected: 'బ్లూటూత్: కనెక్ట్ కాలేదు',
      statusConnected: 'బ్లూటూత్: డెమో మోడ్',
      placeholderNotice: 'గమనిక: వాస్తవ బ్లూటూత్ మెష్ కోసం ఫ్లట్టర్ / నేటివ్ ఆండ్రాయిడ్ ఫేజ్ 2 అవసరం.',
      nearbyDevices: 'సమీపంలోని పరికరాలు (సిమ్యులేటెడ్)',
      conversationList: 'అత్యవసర చానెళ్లు',
      typeMessage: 'సందేశం టైప్ చేయండి...',
      send: 'పంపు',
      offlineStatus: 'కనెక్షన్ కోసం వేచి ఉంది',
    },
    profile: {
      title: 'ప్రొఫైల్ & సెట్టింగ్‌లు',
      subtitle: 'వైద్య సమాచారం, భాష & నిల్వ ప్రాధాన్యతలు',
      medicalCard: 'అత్యవసర వైద్య గుర్తింపు కార్డు (ICE)',
      fullName: 'పూర్తి పేరు',
      bloodGroup: 'రక్త వర్గం',
      primaryContact: 'మొదటి అత్యవసర సంప్రదింపు',
      secondaryContact: 'రెండవ అత్యవసర సంప్రదింపు',
      allergies: 'అలర్జీలు & మందులు',
      conditions: 'ఆరోగ్య సమస్యలు',
      saveProfile: 'ప్రొఫైల్ సేవ్ చేయండి',
      appSettings: 'యాప్ సెట్టింగ్‌లు',
      language: 'ఇంటర్‌ఫేస్ భాష',
      notifications: 'నోటిఫికేషన్లు',
      locationSettings: 'స్థాన ప్రాధాన్యతలు',
      offlineStorage: 'ఆఫ్‌లైన్ స్టోరేజ్',
      clearStorage: 'డేటా తొలగించండి',
      privacyNotice: 'మీ సమాచారం మీ ఫోన్‌లో మాత్రమే భద్రంగా ఉంటుంది.',
      helpAndInfo: 'సహాయం & హెల్ప్‌లైన్లు',
    },
    hazards: {
      flood: 'నదీ వరద',
      flash_flood: 'ఆకస్మిక వరద',
      cyclone: 'తుఫాను / పెనుగాలులు',
      heavy_rainfall: 'భారీ వర్షపాతం',
      heatwave: 'తీవ్ర వడగాల్పులు',
      drought: 'కరువు పరిస్థితులు',
      landslide: 'కొండచరియలు విరిగిపడటం',
      wildfire: 'దావానలం / కార్చిచ్చు',
      earthquake: 'భూకంపం',
      tsunami: 'సునామీ హెచ్చరిక',
      lightning: 'పిడుగులు & ఉరుములు',
      climate_risk: 'దీర్ఘకాలిక వాతావరణ ముప్పు',
      industrial: 'పారిశ్రామిక ప్రమాదం',
    },
  },
  ta: {
    appName: 'THE ALERTER',
    tagline: 'பாதுகாப்பான சமூகம் • வலிமையான இந்தியா',
    nav: {
      home: 'முகப்பு',
      communication: 'தொடர்பு',
      profile: 'சுயவிவரம்',
      climateAlerts: 'காலநிலை எச்சரிக்கைகள்',
      alerts: 'பேரிடர் எச்சரிக்கைகள்',
      location: 'இருப்பிடம்',
      emergencyInfo: 'அவசர தகவல்',
      assistant: 'உதவியாளர்',
    },
    home: {
      searchPlaceholder: 'எச்சரிக்கைகள், ஆபத்துகள் மற்றும் பாதுகாப்பு தகவல்களைத் தேடுங்கள்...',
      locationCardTitle: 'தற்போதைய இடம் & வானிலை',
      weatherCardTitle: 'வானிலை சூழல்',
      disasterAlertsCardTitle: 'பேரிடர் எச்சரிக்கைகள்',
      activeAlertsCount: 'பகுதியில் செயலில் உள்ள எச்சரிக்கைகள்',
      noActiveAlerts: 'செயலில் எச்சரிக்கைகள் இல்லை',
      noActiveAlertsSubtitle: 'தகவல் பெறப்பட்டவுடன் எச்சரிக்கைகள் இங்கு தோன்றும்.',
      addReportTooltip: 'சமூக அறிக்கையைச் சேர்க்கவும்',
      quickActions: 'அவசர வழிகள்',
      emergencyInfo: 'அவசர தகவல்',
      disasterAssistant: 'பேரிடர் உதவியாளர்',
      climateAlerts: 'காலநிலை எச்சரிக்கைகள்',
      offlineCommunication: 'ஆஃப்லைன் தொடர்பு',
      statusActive: 'ஜிபிஎஸ் செயலில் உள்ளது',
      updatedRecently: 'சற்று முன் புதுப்பிக்கப்பட்டது',
      temperature: 'வெப்பநிலை',
      rainfall: 'மழைப்பொழிவு',
      humidity: 'ஈரப்பதம்',
      wind: 'காற்று வேகம்',
    },
    alerts: {
      title: 'பேரிடர் & வானிலை எச்சரிக்கைகள்',
      subtitle: 'அதிகாரப்பூர்வ முன்னறிவிப்புகள் & பாதுகாப்பு நெறிமுறைகள்',
      searchPlaceholder: 'மாவட்டம் அல்லது பேரிடரைத் தேடுங்கள்...',
      filterHazard: 'பேரிடர் வகை',
      filterSeverity: 'தீவிரம்',
      filterLocation: 'பகுதி',
      allSeverities: 'அனைத்து எச்சரிக்கைகள்',
      critical: 'சிவப்பு எச்சரிக்கை (தீவிரமானது)',
      high: 'ஆரஞ்சு எச்சரிக்கை (மிதமானது)',
      moderate: 'மஞ்சள் எச்சரிக்கை (முன்னறிவிப்பு)',
      low: 'பச்சை (இயல்பு)',
      officialSource: 'வெளியிட்ட ஆணையம்',
      issuedBy: 'வெளியிட்ட ஆணையம்',
      savedOnly: 'சேமிக்கப்பட்டவை',
      noAlertsFound: 'எச்சரிக்கைகள் எதுவும் கிடைக்கவில்லை.',
      communityReportNotice: 'சரிபார்க்கப்படாத சமூக அறிக்கை — அதிகாரப்பூர்வ அரசு எச்சரிக்கை அல்ல',
      readAloud: 'வாசித்து கேள்',
      stopReading: 'நிறுத்து',
      bookmark: 'ஆஃப்லைனில் சேமி',
      bookmarked: 'சேமிக்கப்பட்டது',
      evacuationRoutes: 'வெளியேற்ற வழி',
      dos: 'செய்ய வேண்டியவை',
      donts: 'செய்யக் கூடாதவை',
      affectedRadius: 'பாதிக்கப்பட்ட ஆரம்',
      climateCategories: {
        all: 'அனைத்து பிரிவுகள்',
        immediate: 'உடனடி வானிலை எச்சரிக்கைகள்',
        shortTerm: 'குறுகிய கால ஆபத்துகள் (24-72 மணி)',
        longTerm: 'நீண்டகால காலநிலை தகவல்',
      },
    },
    location: {
      title: 'இருப்பிடம் & ஆபத்து பகுப்பாய்வு',
      subtitle: 'நேரலை ஜிபிஎஸ் அல்லது மாவட்டத்தைத் தேர்வுசெய்க',
      modeSelector: 'இருப்பிட முறை',
      useGps: 'நேரலை ஜிபிஎஸ் பெறுக',
      detectingGps: 'செயற்கைக்கோள் சிக்னல் தேடுகிறது...',
      cachedNotice: 'ஆஃப்லைன் பயன்பாட்டிற்காக முந்தைய இருப்பிடம் சேமிக்கப்பட்டுள்ளது.',
      manualPickerTitle: 'மாவட்டத்தை நேரடியாகத் தேர்ந்தெடுக்கவும்',
      selectDistrict: 'இந்திய மாவட்டத்தைத் தேர்ந்தெடுக்கவும்',
      vulnerabilityZone: 'பேரிடர் பாதிப்பு வகைப்பாடு',
      radarInfo: 'அருகாமை பகுப்பாய்வு & ஆபத்து நிலை',
      geoCoordinates: 'ஆயத்தொலைவுகள்',
      saveAsDefault: 'இயல்புநிலை இடமாக சேமிக்கவும்',
    },
    assistant: {
      title: 'ஆஃப்லைன் பேரிடர் உதவியாளர்',
      badge: 'உள்ளூர் அறிவு தளம்',
      offlineReadyNotice: 'இணையம் இல்லாமல் 100% செயல்படும் உயிர்வாழும் வழிகாட்டிகள்.',
      suggestedQuestions: 'முக்கிய பாதுகாப்பு & முதலுதவி வினாக்கள்',
      inputPlaceholder: 'கேள்வியைத் தட்டச்சு செய்க (எ.கா: புயலின் போது என்ன செய்ய வேண்டும்?)...',
      send: 'அனுப்பு',
      phaseNote: 'கட்டம் 1-ல் உள்ளமைக்கப்பட்ட அறிவு தளம் உள்ளது. கட்டம் 2-ல் சாதனத்தில் இயங்கும் ஆன்-டிவைஸ் மாதிரி இணைக்கப்படும்.',
      popularTopics: 'பாதுகாப்பு கையேடுகள்',
    },
    emergencyInfo: {
      title: 'அவசர எண்கள் & வளங்கள்',
      subtitle: 'அத்தியாவசிய எண்கள், பாதுகாப்பு பெட்டகம் மற்றும் நிவாரண மையங்கள்',
      contactsTab: 'அவசர உதவி எண்கள்',
      survivalKitTab: '72 மணிநேர பெட்டகம்',
      sheltersTab: 'நிவாரண முகாம்கள்',
      nationalHelpline: 'இந்திய அவசர சேவைகள்',
      directCall: 'அழைக்க தட்டவும்',
      checklistProgress: 'தயார்நிலை முன்னேற்றம்',
      shelterDistance: 'தொலைவு',
      capacity: 'கொள்ளளவு',
      occupied: 'தற்போதைய நபர்கள்',
    },
    addReport: {
      title: 'சமூக அறிக்கையைச் சமர்ப்பிக்கவும்',
      subtitle: 'உள்ளூர் ஆபத்து தகவல்',
      unverifiedNotice: 'குறிப்பு: இந்த அறிக்கை உங்கள் சாதனத்தில் மட்டுமே சரிபார்க்கப்படாத சமூக அறிக்கையாக சேமிக்கப்படும்.',
      hazardType: 'ஆபத்து வகை',
      affectedLocation: 'பாதிக்கப்பட்ட இடம் / அடையாளம்',
      description: 'விளக்கம்',
      severity: 'தீவிர நிலை',
      dateTime: 'தேதி & நேரம்',
      supportingInfo: 'கூடுதல் குறிப்புகள் / நீர் மட்டம்',
      saveLocally: 'சாதனத்தில் சேமி',
      cancel: 'ரத்து செய்',
      successMessage: 'சமூக அறிக்கை உங்கள் சாதனத்தில் வெற்றிகரமாக சேமிக்கப்பட்டது.',
    },
    communication: {
      title: 'ஆஃப்லைன் நபர்-நபர் தொடர்பு',
      statusNotConnected: 'புளூடூத்: இணைக்கப்படவில்லை',
      statusConnected: 'புளூடூத்: மாதிரி முறை',
      placeholderNotice: 'குறிப்பு: உண்மையான ஆஃப்லைன் புளூடூத் மெஷ் தொடர்புக்கு கட்டம் 2-ல் நேட்டிவ் ஆண்ட்ராய்டு / ஃப்ளட்டர் தேவை.',
      nearbyDevices: 'அருகிலுள்ள சாதனங்கள்',
      conversationList: 'அவசர அலைவரிசைகள்',
      typeMessage: 'செய்தியைத் தட்டச்சு செய்க...',
      send: 'அனுப்பு',
      offlineStatus: 'இணைப்பு நிலுவையில் உள்ளது',
    },
    profile: {
      title: 'சுயவிவரம் & அமைப்புகள்',
      subtitle: 'மருத்துவ அடையாள அட்டை, மொழி & சேமிப்பு',
      medicalCard: 'அவசர மருத்துவ அட்டை (ICE)',
      fullName: 'முழு பெயர்',
      bloodGroup: 'இரத்த வகை',
      primaryContact: 'முதன்மை தொடர்பு எண்',
      secondaryContact: 'இரண்டாம் தொடர்பு எண்',
      allergies: 'ஒவ்வாமை & மருந்துகள்',
      conditions: 'உடல்நலப் பிரச்சினைகள்',
      saveProfile: 'சுயவிவரத்தை சேமிக்கவும்',
      appSettings: 'பயன்பாட்டு அமைப்புகள்',
      language: 'பயன்பாட்டு மொழி',
      notifications: 'அறிவிப்புகள்',
      locationSettings: 'இருப்பிட விருப்பங்கள்',
      offlineStorage: 'ஆஃப்லைன் சேமிப்பு',
      clearStorage: 'தரவை மீட்டமைக்க',
      privacyNotice: 'உங்கள் தரவு உங்கள் தொலைபேசியில் மட்டுமே பாதுகாப்பாக இருக்கும்.',
      helpAndInfo: 'உதவி & எண்கள்',
    },
    hazards: {
      flood: 'ஆற்று வெள்ளம்',
      flash_flood: 'திடீர் வெள்ளப்பெருக்கு',
      cyclone: 'புயல் / சூறாவளி',
      heavy_rainfall: 'கனமழை',
      heatwave: 'கடும் வெப்ப அலை',
      drought: 'வறட்சி நிலை',
      landslide: 'நிலச்சரிவு',
      wildfire: 'காட்டுத்தீ',
      earthquake: 'நிலநடுக்கம்',
      tsunami: 'சுனாமி எச்சரிக்கை',
      lightning: 'மின்னல் & இடிமுழக்கம்',
      climate_risk: 'நீண்டகால காலநிலை ஆபத்து',
      industrial: 'தொழில்துறை ஆபத்து',
    },
  },
  hi: {
    appName: 'THE ALERTER',
    tagline: 'सुरक्षित समुदाय • सशक्त भारत',
    nav: {
      home: 'होम',
      communication: 'संदेश',
      profile: 'प्रोफ़ाइल',
      climateAlerts: 'जलवायु अलर्ट',
      alerts: 'आपदा अलर्ट',
      location: 'स्थान',
      emergencyInfo: 'आपातकालीन जानकारी',
      assistant: 'सहायक',
    },
    home: {
      searchPlaceholder: 'अलर्ट, खतरे और सुरक्षा जानकारी खोजें...',
      locationCardTitle: 'वर्तमान स्थान एवं मौसम',
      weatherCardTitle: 'वायुमंडलीय परिस्थितियां',
      disasterAlertsCardTitle: 'आपदा अलर्ट',
      activeAlertsCount: 'क्षेत्र में सक्रिय चेतावनियां',
      noActiveAlerts: 'कोई सक्रिय अलर्ट उपलब्ध नहीं है',
      noActiveAlertsSubtitle: 'जानकारी प्राप्त होने पर अलर्ट यहां दिखाई देंगे।',
      addReportTooltip: 'समुदाय रिपोर्ट जोड़ें',
      quickActions: 'त्वरित आपातकालीन कार्य',
      emergencyInfo: 'आपातकालीन जानकारी',
      disasterAssistant: 'आपदा सहायक',
      climateAlerts: 'जलवायु अलर्ट',
      offlineCommunication: 'ऑफ़लाइन संचार',
      statusActive: 'जीपीएस सक्रिय',
      updatedRecently: 'अभी अपडेट हुआ',
      temperature: 'तापमान',
      rainfall: 'वर्षा',
      humidity: 'आर्द्रता',
      wind: 'हवा',
    },
    alerts: {
      title: 'आपदा एवं मौसम अलर्ट',
      subtitle: 'आधिकारिक पूर्व चेतावनियां और सुरक्षा नियम',
      searchPlaceholder: 'खतरे या जिले के नाम से खोजें...',
      filterHazard: 'आपदा प्रकार',
      filterSeverity: 'गंभीरता',
      filterLocation: 'स्थान',
      allSeverities: 'सभी चेतावनियां',
      critical: 'रेड चेतावनी (अति गंभीर)',
      high: 'ऑरेंज अलर्ट (गंभीर)',
      moderate: 'येलो वॉच (सलाहकार)',
      low: 'ग्रीन (सामान्य)',
      officialSource: 'जारीकर्ता प्राधिकरण',
      issuedBy: 'जारीकर्ता प्राधिकरण',
      savedOnly: 'सहेजे गए अलर्ट',
      noAlertsFound: 'कोई अलर्ट नहीं मिला।',
      communityReportNotice: 'असत्यापित समुदाय रिपोर्ट — यह कोई आधिकारिक सरकारी चेतावनी नहीं है',
      readAloud: 'सुनकर समझें',
      stopReading: 'रोकें',
      bookmark: 'ऑफ़लाइन सहेजें',
      bookmarked: 'सहेजा गया',
      evacuationRoutes: 'निकासी मार्ग',
      dos: 'क्या करें',
      donts: 'क्या न करें',
      affectedRadius: 'प्रभावित दायरा',
      climateCategories: {
        all: 'सभी श्रेणियां',
        immediate: 'तात्कालिक मौसम चेतावनी',
        shortTerm: 'अल्पकालिक गंभीर जोखिम (24-72 घंटे)',
        longTerm: 'दीर्घकालिक जलवायु जानकारी',
      },
    },
    location: {
      title: 'स्थान एवं संवेदनशीलता',
      subtitle: 'लाइव जीपीएस, सुरक्षित स्थान, या मैन्युअल जिला चयन',
      modeSelector: 'स्थान चयन मोड',
      useGps: 'लाइव डिवाइस जीपीएस प्राप्त करें',
      detectingGps: 'सैटेलाइट सिग्नल खोजा जा रहा है...',
      cachedNotice: 'पूर्ण ऑफ़लाइन संचालन के लिए पिछला स्थान सहेजा गया है।',
      manualPickerTitle: 'मैन्युअल रूप से जिला चुनें',
      selectDistrict: 'भारत का जिला चुनें',
      vulnerabilityZone: 'आपदा संवेदनशीलता वर्गीकरण',
      radarInfo: 'समीपस्थ विश्लेषण और जोखिम स्तर',
      geoCoordinates: 'निर्देशांक',
      saveAsDefault: 'डिफ़ॉल्ट स्थान के रूप में सहेजें',
    },
    assistant: {
      title: 'ऑफ़लाइन आपदा सहायक',
      badge: 'स्थानीय ज्ञान इंजन',
      offlineReadyNotice: 'बिना इंटरनेट 100% कार्य करता है। प्रमाणित आपदा उत्तरजीविता नियम।',
      suggestedQuestions: 'त्वरित सुरक्षा और प्राथमिक चिकित्सा प्रश्न',
      inputPlaceholder: 'आपदा सुरक्षा पर प्रश्न पूछें (उदा. चक्रवात में क्या करें?)...',
      send: 'भेजें',
      phaseNote: 'चरण 1 में स्थानीय ज्ञान डेटाबेस है। चरण 2 में डिवाइस पर चलने वाला ऑन-डिवाइस मॉडल जुड़ेगा।',
      popularTopics: 'सुरक्षा नियमावली',
    },
    emergencyInfo: {
      title: 'आपातकालीन निर्देशिका एवं संसाधन',
      subtitle: 'आवश्यक हेल्पलाइन, 72-घंटे का किट और राहत केंद्र',
      contactsTab: 'हेल्पलाइन नंबर',
      survivalKitTab: '72h सर्वाइवल किट',
      sheltersTab: 'राहत शिविर',
      nationalHelpline: 'भारतीय आपातकालीन सेवाएं',
      directCall: 'कॉल करने के लिए टैप करें',
      checklistProgress: 'किट तैयारी प्रगति',
      shelterDistance: 'दूरी',
      capacity: 'क्षमता',
      occupied: 'वर्तमान उपस्थिति',
    },
    addReport: {
      title: 'समुदाय रिपोर्ट दर्ज करें',
      subtitle: 'जमीनी स्तर पर देखी गई आपदा स्थिति',
      unverifiedNotice: 'सूचना: यह रिपोर्ट केवल आपके डिवाइस पर असत्यापित समुदाय रिपोर्ट के रूप में सहेजी जाएगी। इसे आधिकारिक सरकारी अलर्ट के रूप में प्रस्तुत नहीं किया जाएगा।',
      hazardType: 'आपदा श्रेणी',
      affectedLocation: 'प्रभावित स्थान / लैंडमार्क',
      description: 'विवरण एवं स्थिति',
      severity: 'अनुमानित गंभीरता',
      dateTime: 'समय एवं दिनांक',
      supportingInfo: 'अतिरिक्त विवरण / जल स्तर / संपर्क',
      saveLocally: 'डिवाइस पर सहेजें',
      cancel: 'रद्द करें',
      successMessage: 'रिपोर्ट सफलतापूर्वक आपके डिवाइस पर सहेजी गई।',
    },
    communication: {
      title: 'ऑफ़लाइन व्यक्ति-से-व्यक्ति संचार',
      statusNotConnected: 'ब्लूटूथ: कनेक्ट नहीं है',
      statusConnected: 'ब्लूटूथ: डेमो मोड सक्रिय',
      placeholderNotice: 'सूचना: वास्तविक फोन-से-फोन ब्लूटूथ मेश के लिए चरण 2 में फ़्लटर / नेटिव एंड्रॉइड आवश्यक है।',
      nearbyDevices: 'निकटवर्ती डिवाइस (सिम्युलेटेड)',
      conversationList: 'आपातकालीन चैनल',
      typeMessage: 'ऑफ़लाइन संदेश लिखें...',
      send: 'भेजें',
      offlineStatus: 'कनेक्शन लंबित',
    },
    profile: {
      title: 'प्रोफ़ाइल एवं सेटिंग्स',
      subtitle: 'चिकित्सा पहचान पत्र, भाषा और ऑफ़लाइन डेटा',
      medicalCard: 'आपातकालीन चिकित्सा कार्ड (ICE)',
      fullName: 'पूरा नाम',
      bloodGroup: 'रक्त समूह',
      primaryContact: 'प्राथमिक आपातकालीन संपर्क',
      secondaryContact: 'द्वितीयक आपातकालीन संपर्क',
      allergies: 'एलर्जी और नियमित दवाएं',
      conditions: 'पूर्व चिकित्सीय स्थिति',
      saveProfile: 'कार्ड को सहेजें',
      appSettings: 'अनुप्रयोग सेटिंग्स',
      language: 'भाषा चयन',
      notifications: 'सूचनाएं',
      locationSettings: 'स्थान सेटिंग्स',
      offlineStorage: 'ऑफ़लाइन स्टोरेज',
      clearStorage: 'डेटा हटाएं',
      privacyNotice: 'आपकी जानकारी पूरी तरह आपके स्थानीय डिवाइस पर सुरक्षित है।',
      helpAndInfo: 'सहायता एवं हेल्पलाइन',
    },
    hazards: {
      flood: 'नदी बाढ़',
      flash_flood: 'आकस्मिक बाढ़',
      cyclone: 'चक्रवात / आंधी',
      heavy_rainfall: 'अति भारी वर्षा',
      heatwave: 'भीषण लू (हीटवेव)',
      drought: 'सूखा तनाव',
      landslide: 'भूस्खलन',
      wildfire: 'दावानल / जंगल की आग',
      earthquake: 'भूकंप',
      tsunami: 'सुनामी चेतावनी',
      lightning: 'वज्रपात एवं आकाशीय बिजली',
      climate_risk: 'दीर्घकालिक जलवायु जोखिम',
      industrial: 'औद्योगिक खतरा',
    },
  },
};
