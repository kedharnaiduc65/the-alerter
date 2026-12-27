import { ChatbotQAPair } from '../../types/chatbot';

export const LIGHTNING_ADDITIONAL_QA: ChatbotQAPair[] = [
  {
    id: 'lgt-05',
    category: 'lightning',
    intent: 'lightning_crouch_technique',
    questions: {
      en: 'What should I do if my hair stands on end during a thunderstorm in an open area?',
      te: 'ఉరుములు మెరుపుల సమయంలో బహిరంగ ప్రదేశంలో జుట్టు నిక్కబొడుచుకుంటే ఏమి చేయాలి?',
      ta: 'திறந்த வெளியில் இடி மின்னலின் போது முடி சிலிர்த்தால் என்ன செய்ய வேண்டும்?',
      hi: 'खुले मैदान में आंधी-तूफान के दौरान यदि सिर के बाल खड़े होने लगें तो क्या करें?'
    },
    keywords: {
      en: ['hair standing on end', 'lightning crouch', 'caught in open lightning', 'tingling skin lightning'],
      te: ['జుట్టు నిక్కబొడుచుకుంటే', 'బహిరంగ ప్రదేశంలో మెరుపులు', 'లైట్నింగ్ క్రౌచ్'],
      ta: ['முடி சிலிர்த்தல்', 'திறந்த வெளியில் மின்னல்', 'குந்திய நிலை'],
      hi: ['बाल खड़े होना', 'खुले मैदान में बिजली गिरना', 'लाइटनिंग क्राउच']
    },
    synonyms: {
      en: ['static electricity hair', 'lightning imminent strike', 'safety crouch'],
      te: ['పిడుగు సూచనలు'],
      ta: ['மின்னல் எச்சரிக்கை'],
      hi: ['बिजली गिरने का संकेत']
    },
    answers: {
      en: 'If your hair stands on end or your skin tingles, lightning is about to strike nearby immediately! Drop into the "Lightning Crouch": squat low on the balls of your feet with heels touching, tuck head between knees, and cover ears with hands. Never lie flat on the ground.',
      te: 'మీ జుట్టు నిక్కబొడుచుకున్నా లేదా ఒంట్లో సూదులు గుచ్చినట్లు అనిపించినా, మీ సమీపంలో పిడుగు పడే ప్రమాదం ఉంది! వెంటనే "లైట్నింగ్ క్రౌచ్" భంగిమలో కూర్చోండి: మడమలను తాకిస్తూ కాలి వేళ్లపై తక్కువ ఎత్తులో కూర్చోండి, మోకాళ్ల మధ్య తల దాచి చెవులు మూసుకోండి. నేలపై పడుకోకండి.',
      ta: 'உங்கள் தலைமுடி சிலிர்த்தால் அல்லது மின்சார உணர்வு ஏற்பட்டால் மின்னல் தாக்கப் போகிறது என்று அர்த்தம்! உடனே குதிகால்களை ஒட்டி வைத்து கால் கட்டைவிரல் நுனியில் குந்தியிருங்கள், தலையை முழங்கால்களுக்கு இடையில் வைத்து காதுகளை மூடுங்கள். தரையில் படுக்க வேண்டாம்.',
      hi: 'यदि बाल खड़े होने लगें या त्वचा में झुनझुनी हो, तो बिजली तुरंत आप पर गिर सकती है! तुरंत "लाइटनिंग क्राउच" मुद्रा में बैठें: पंजों के बल उकड़ू बैठें और एड़ियां जोड़ लें, सिर को घुटनों के बीच छुपाएं और कान बंद करें। जमीन पर कभी सपाट न लेटें।'
    },
    actionSteps: {
      en: [
        'Squat low on the balls of your feet with heels touching each other.',
        'Tuck your head between your knees and cover your ears tightly.',
        'Never lie flat on the ground — ground currents travel through wet earth.',
        'Maintain at least 15 feet separation from others in an open group.'
      ],
      te: [
        'మడమలను తాకిస్తూ కాలి వేళ్లపై కూర్చోండి.',
        'మోకాళ్ల మధ్య తల పెట్టి చేతులతో చెవులు మూసుకోండి.',
        'ఎప్పుడూ నేలపై పడుకోకండి.',
        'తోటి వ్యక్తుల నుండి కనీసం 15 అడుగుల దూరం పాటించండి.'
      ],
      ta: [
        'குதிகால்களை இணைத்து கால் விரல் நுனியில் குந்தியிருங்கள்.',
        'தலையை முழங்கால்களில் புதைத்து காதுகளை மூடுங்கள்.',
        'ஒருபோதும் தரையில் தட்டையாகப் படுக்காதீர்கள்.',
        'மற்றவர்களிடமிருந்து 15 அடி இடைவெளி விடுங்கள்.'
      ],
      hi: [
        'पंजों के बल उकड़ू बैठें और एड़ियां जोड़कर रखें।',
        'सिर को घुटनों के बीच रखें और दोनों कानों को कसकर बंद करें।',
        'जमीन पर कभी भी सपाट न लेटें।',
        'अन्य लोगों से कम से कम 15 फीट की दूरी बनाए रखें।'
      ]
    },
    emergencyHelplines: ['112', '108']
  },
  {
    id: 'lgt-06',
    category: 'lightning',
    intent: 'lightning_car_safety',
    questions: {
      en: 'Is it safe to stay inside a car or bus during a lightning storm?',
      te: 'ఉరుములు మెరుపుల సమయంలో కారు లేదా బస్సులో ఉండడం సురక్షితమేనా?',
      ta: 'இடி மின்னலின் போது கார் அல்லது பேருந்திற்குள் இருப்பது பாதுகாப்பானதா?',
      hi: 'क्या आंधी-तूफान और बिजली गिरने के दौरान कार या बस के अंदर रहना सुरक्षित है?'
    },
    keywords: {
      en: ['car safe lightning', 'vehicle thunderstorm safe', 'metal car lightning bus', 'rubber tires myth'],
      te: ['మెరుపుల సమయంలో కారులో ఉండడం సురక్షితమా', 'వాహనంలో ఉరుములు', 'బస్సులో పిడుగుపాటు'],
      ta: ['மின்னலின் போது காரில் இருப்பது பாதுகாப்பானதா', 'வாகனத்தில் இடி மின்னல்'],
      hi: ['बिजली गिरने पर कार में रहना सुरक्षित है', 'गाड़ी में आंधी तूफान']
    },
    synonyms: {
      en: ['faraday cage vehicle', 'automobile lightning protection'],
      te: ['వాహన రక్షణ'],
      ta: ['வாகன பாதுகாப்பு'],
      hi: ['वाहन में सुरक्षा']
    },
    answers: {
      en: 'YES, a fully enclosed hard-topped metal car or bus provides very good protection. The metal frame acts as a Faraday cage, diverting electric currents around the passenger compartment to the ground. Roll up windows fully and do not touch metal parts.',
      te: 'అవును, మెటల్ రూఫ్ ఉన్న కారు లేదా బస్సు లోపల ఉండడం చాలా సురక్షితం. లోహపు చట్రం ఫెరడే కేజ్ లా పనిచేసి విద్యుత్‌ను వెలుపలి నుండే భూమిలోకి మళ్లిస్తుంది. కిటికీలు పూర్తిగా మూసివేయండి మరియు లోహ భాగాలను తాకవద్దు.',
      ta: 'ஆம், உலோகக் கூரையுள்ள கார் அல்லது பேருந்து மின்னலில் இருந்து சிறந்த பாதுகாப்பை அளிக்கிறது. வாகனத்தின் உலோக அமைப்பு "ஃபாரடே கூடு" போல செயல்பட்டு மின்னலை உடலுக்குள் பாய விடாமல் தரைக்கு கடத்துகிறது. ஜன்னல்களை முழுமையாக மூடுங்கள்.',
      hi: 'हाँ, पूरी तरह बंद धातु की छत वाली कार या बस में रहना सुरक्षित है। धातु का ढांचा फैराडे केज की तरह काम करता है और बिजली को बाहर से ही जमीन में भेज देता है। खिड़कियां बंद रखें और धातु के हिस्सों को न छुएं।'
    },
    actionSteps: {
      en: [
        'Pull over safely away from tall trees and high-voltage transmission lines.',
        'Roll up all glass windows completely.',
        'Keep hands folded on your lap, off metallic fixtures and mobile chargers.',
        'Note: Two-wheelers, auto-rickshaws, and open tractors provide ZERO lightning safety.'
      ],
      te: [
        'చెట్లు మరియు విద్యుత్ స్తంభాలకు దూరంగా వాహనాన్ని ఆపండి.',
        'అద్దాలు పూర్తిగా మూసి ఉంచండి.',
        'చేతులను లోహ భాగాలకు దూరంగా ఉంచండి.',
        'ఆటోరిక్షాలు, బైకులు, ట్రాక్టర్లు రక్షణ ఇవ్వవు.'
      ],
      ta: [
        'மரங்கள் மற்றும் மின்கம்பங்களுக்கு அப்பால் வாகனத்தை நிறுத்துங்கள்.',
        'ஜன்னல் கண்ணாடிகளை இறுக்கமாக மூடுங்கள்.',
        'உலோக பாகங்களை தொடாமல் மடியில் கைகளை வையுங்கள்.',
        'இருசக்கர வாகனங்கள் மற்றும் ஆட்டோ ரிக்‌ஷாக்களில் பாதுகாப்பு இல்லை.'
      ],
      hi: [
        'पेड़ों और खंभों से दूर सुरक्षित स्थान पर गाड़ी रोकें।',
        'खिड़कियों के शीशे पूरी तरह बंद रखें।',
        'धातु के हिस्सों को न छुएं।',
        'दोपहिया वाहन और ऑटो-रिक्शा कोई सुरक्षा नहीं देते।'
      ]
    }
  },
  {
    id: 'lgt-07',
    category: 'lightning',
    intent: 'lightning_indoor_hazards',
    questions: {
      en: 'Can lightning harm you while you are inside a house?',
      te: 'పిడుగు పడే సమయంలో ఇంట్లో ఉన్నప్పటికీ ప్రమాదం జరుగుతుందా?',
      ta: 'இடி மின்னலின் போது வீட்டிற்குள் இருந்தாலும் ஆபத்து ஏற்படுமா?',
      hi: 'क्या आंधी-तूफान के समय घर के अंदर रहने पर भी बिजली से खतरा हो सकता है?'
    },
    keywords: {
      en: ['indoor lightning danger plumbing shower', 'taking bath lightning storm', 'corded phone danger'],
      te: ['ఇంట్లో పిడుగుపాటు ప్రమాదాలు స్నానం నీళ్లు', 'మెరుపులప్పుడు స్నానం చేయవచ్చా'],
      ta: ['வீட்டிற்குள் மின்னல் ஆபத்து குளியல் நீர் குழாய்'],
      hi: ['बिजली गिरने पर घर के अंदर खतरा नहाना नल']
    },
    synonyms: {
      en: ['piping conductance', 'plumbing lightning hazard'],
      te: ['నీటి పైపుల ద్వారా కరెంట్'],
      ta: ['தண்ணீர் குழாய் மின்சாரம்'],
      hi: ['पानी के पाइप में करंट']
    },
    answers: {
      en: 'Yes, lightning can enter buildings through electrical wiring, metal plumbing pipes, and corded telephones. Never take a shower or wash utensils during a storm. Unplug TV and computers, and stay off corded landline phones.',
      te: 'అవును, విద్యుత్ వైరింగ్, లోహపు నీటి పైపుల ద్వారా పిడుగు ఇళ్లలోకి ప్రవేశించవచ్చు. ఉరుముల సమయంలో స్నానం చేయడం, గిన్నెలు కడగడం వంటివి చేయరాదు. టీవీ, కంప్యూటర్ ప్లగ్‌లు తొలగించండి.',
      ta: 'ஆம், மின்சார கம்பிகள் மற்றும் தண்ணீர் குழாய்கள் வழியாக மின்னல் வீட்டிற்குள் பாயக்கூடும். இடியின் போது குளிக்கவோ, பாத்திரம் கழுவவோ கூடாது. டிவி, கணினி மின் இணைப்புகளை துண்டிக்கவும்.',
      hi: 'हाँ, बिजली के तारों और पानी के नलों के जरिए बिजली घर के अंदर आ सकती है। तूफान के दौरान नहाना या बर्तन धोना पूरी तरह टालें। टीवी और कंप्यूटर के प्लग निकाल दें।'
    },
    actionSteps: {
      en: [
        'Avoid all running tap water and showers during thunderstorms.',
        'Unplug sensitive electronic appliances.',
        'Avoid corded landline phones (battery-powered mobile phones are safe).',
        'Stay away from windows, balconies, and concrete exterior walls.'
      ],
      te: [
        'ఉరుముల సమయంలో నీటితో కూడిన పనులు ఆపండి.',
        'ఎలక్ట్రానిక్ వస్తువుల ప్లగ్గులు తీసివేయండి.',
        'ల్యాండ్‌లైన్ ఫోన్లను వాడవద్దు.',
        'కిటికీలు మరియు బాల్కనీల నుండి దూరంగా ఉండండి.'
      ],
      ta: [
        'இடி மின்னல் நேரத்தில் தண்ணீர் குழாயை திறக்காதீர்கள்.',
        'மின் சாதனங்களின் இணைப்பைத் துண்டிக்கவும்.',
        'வயர்டு லேண்ட்லைன்களைப் பயன்படுத்த வேண்டாம்.',
        'ஜன்னல்கள் மற்றும் பால்கனியிலிருந்து விலகி இருங்கள்.'
      ],
      hi: [
        'तूफान के दौरान नहाना या नल का पानी छूना बंद करें।',
        'इलेक्ट्रॉनिक उपकरणों के प्लग निकाल दें।',
        'तार वाले लैंडलाइन फोन से बात न करें।',
        'खिड़कियों और बालकनियों से दूर रहें।'
      ]
    }
  },
  {
    id: 'lgt-08',
    category: 'lightning',
    intent: 'lightning_victim_first_aid',
    questions: {
      en: 'Is it safe to touch and help someone who was just struck by lightning?',
      te: 'పిడుగుపాటుకు గురైన వ్యక్తిని తాకి సహాయం చేయడం సురక్షితమేనా?',
      ta: 'மின்னல் தாக்கிய ஒருவரை தொட்டு உதவி செய்வது பாதுகாப்பானதா?',
      hi: 'क्या बिजली गिरे हुए व्यक्ति को तुरंत छूकर सहायता करना सुरक्षित है?'
    },
    keywords: {
      en: ['touch person struck by lightning', 'first aid lightning strike CPR', 'victim carry electric charge'],
      te: ['పిడుగుపాటుకు గురైన వ్యక్తిని తాకవచ్చా ప్రథమ చికిత్స', 'కరెంట్ షాక్ పిడుగు సిపిఆర్'],
      ta: ['மின்னல் தாக்கிய நபரை தொடலாமா முதலுதவி சிபிஆர்'],
      hi: ['बिजली गिरे व्यक्ति को छू सकते हैं क्या प्राथमिक उपचार सीपीआर']
    },
    synonyms: {
      en: ['lightning casualty aid', 'residual charge myth'],
      te: ['బాధితుడి రక్షణ'],
      ta: ['மின்னல் முதலுதவி'],
      hi: ['बिजली का झटका उपचार']
    },
    answers: {
      en: 'YES! A lightning strike victim DOES NOT retain any electrical charge. You can safely touch them immediately. Check breathing and pulse, call 108 / 112 instantly, and begin CPR chest compressions without delay if unresponsive and not breathing.',
      te: 'అవును! పిడుగుపాటుకు గురైన వ్యక్తి శరీరంలో ఎటువంటి విద్యుత్ ఆవేశం ఉండదు. మీరు వెంటనే వారిని తాకి సహాయం అందించవచ్చు. వెంటనే 108 లేదా 112 కు కాల్ చేయండి. శ్వాస ఆడకపోతే తక్షణమే సిపిఆర్ ప్రారంభించండి.',
      ta: 'ஆம்! மின்னல் தாக்கிய மனிதரின் உடலில் எந்த மின்சாரமும் தேங்கி இருக்காது. நீங்கள் உடனடியாக அவரைத் தொட்டு முதலுதவி செய்யலாம். உடனே 108 அல்லது 112 அழையுங்கள். சுவாசம் இல்லை எனில் உடனடியாக சிபிஆர் தொடங்குங்கள்.',
      hi: 'हाँ! बिजली की चपेट में आए व्यक्ति के शरीर में कोई करंट नहीं रहता। आप तुरंत उन्हें छूकर जान बचाने वाला प्राथमिक उपचार दे सकते हैं। तुरंत 108 या 112 पर कॉल करें। सांस न चलने पर तुरंत सीपीआर शुरू करें।'
    },
    actionSteps: {
      en: [
        'Victim carries NO electrical charge — touch and begin first aid immediately.',
        'Dial 108 or 112 emergency medical service.',
        'Check breathing; if absent, start continuous CPR chest compressions (100–120/min).',
        'Look for burns, treat fractures, and keep victim warm.'
      ],
      te: [
        'బాధితుడి శరీరంలో కరెంట్ ఉండదు - వెంటనే తాకి సహాయం చేయవచ్చు.',
        'వెంటనే 108 లేదా 112 కి ఫోన్ చేయండి.',
        'శ్వాస ఆడకపోతే తక్షణమే సిపిఆర్ ప్రారంభించండి.',
        'కాలిన గాయాలకు ప్రథమ చికిత్స అందించండి.'
      ],
      ta: [
        'பாதிக்கப்பட்டவரின் உடலில் மின்சாரம் இருக்காது - உடனே உதவலாம்.',
        'உடனடியாக 108 அல்லது 112 அவசர எண்ணை அழைக்கவும்.',
        'சுவாசம் இல்லை எனில் உடனடியாக சிபிஆர் தொடங்குங்கள்.',
        'தீக்காயங்களை பராமரித்து கதகதப்பாக வைத்திருங்கள்.'
      ],
      hi: [
        'पीड़ित के शरीर में कोई करंट नहीं होता - तुरंत छूकर सहायता करें।',
        'तुरंत 108 या 112 पर आपातकालीन कॉल करें।',
        'सांस न चलने पर तुरंत सीपीआर (CPR) देना शुरू करें।',
        'जले हुए घावों को ढकें और मरीज को गर्म रखें।'
      ]
    },
    emergencyHelplines: ['108', '112']
  },
  {
    id: 'lgt-09',
    category: 'lightning',
    intent: 'lightning_strike_twice_fact',
    questions: {
      en: 'Does lightning never strike the same place twice?',
      te: 'పిడుగు ఒకే ప్రదేశంలో రెండుసార్లు పడదు అనేది నిజమేనా?',
      ta: 'மின்னல் ஒரே இடத்தில் இரண்டு முறை தாக்காது என்பது உண்மையா?',
      hi: 'क्या यह सच है कि बिजली एक ही जगह पर दोबारा कभी नहीं गिरती?'
    },
    keywords: {
      en: ['lightning strike twice same place', 'lightning myth fact', 'repeat lightning strike'],
      te: ['పిడుగు ఒకే చోట రెండుసార్లు పడుతుందా వాస్తవం', 'పిడుగుపాటు వాస్తవాలు'],
      ta: ['மின்னல் ஒரே இடத்தில் இரண்டு முறை தாக்குமா உண்மை'],
      hi: ['क्या बिजली एक ही जगह दोबारा गिर सकती है तथ्य', 'बिजली का सच']
    },
    synonyms: {
      en: ['lightning recurrence myth', 'tall building multiple strikes'],
      te: ['అపోహ'],
      ta: ['தவறான கருத்து'],
      hi: ['अंधविश्वास']
    },
    answers: {
      en: 'NO, that is a dangerous myth! Lightning repeatedly strikes tall structures, towers, high trees, and hilltops. For example, high transmission towers in India are struck dozens of times each monsoon. Never assume a spot that was hit is now safe.',
      te: 'కాదు! అది ప్రమాదకరమైన అపోహ. ఎత్తైన భవనాలు, టవర్లు, కొండలపై పిడుగులు పలుమార్లు పడతాయి. ఒకసారి పిడుగు పడిన స్థలం సురక్షితమని ఎన్నడూ భావించవద్దు.',
      ta: 'இல்லை! இது ஒரு தவறான நம்பிக்கை. உயரமான கட்டிடங்கள், கோபுரங்கள், மரங்கள் மற்றும் மலை உச்சிகளில் மின்னல் பலமுறை தாக்கும். ஏற்கனவே மின்னல் விழுந்த இடம் இப்போது பாதுகாப்பானது என்று நினைக்காதீர்கள்.',
      hi: 'नहीं, यह एक खतरनाक भ्रम है! बिजली एक ही जगह पर बार-बार गिर सकती है, खासकर ऊंची इमारतों, ट्रांसमिशन टावरों, पेड़ों और पहाड़ियों पर। कभी यह न समझें कि जहां बिजली गिर चुकी है वह सुरक्षित है।'
    },
    actionSteps: {
      en: [
        'Understand that lightning strikes vulnerable points repeatedly.',
        'Do not seek refuge in areas recently struck.',
        'Install certified lightning arrestors on houses and public buildings.'
      ],
      te: [
        'పిడుగులు ఒకే చోట మళ్లీ పడవచ్చునని గుర్తించండి.',
        'పిడుగు పడిన ప్రదేశంలో ఆశ్రయం పొందకండి.',
        'భవనాలకు లైట్నింగ్ అరెస్టర్లు అమర్చండి.'
      ],
      ta: [
        'மின்னல் மீண்டும் மீண்டும் தாக்கும் என்பதை உணருங்கள்.',
        'மின்னல் விழுந்த இடத்தில் அடைக்கலம் புகாதீர்கள்.',
        'வீடுகளுக்கு மின்னல் கடத்தியைப் பொருத்துங்கள்.'
      ],
      hi: [
        'समझें कि बिजली एक ही जगह पर बार-बार गिर सकती है।',
        'बिजली गिरने वाली जगह पर शरण न लें।',
        'घरों पर तड़ित चालक (लाइटनिंग कंडक्टर) लगवाएं।'
      ]
    }
  },
  {
    id: 'lgt-10',
    category: 'lightning',
    intent: 'lightning_damini_app_alerts',
    questions: {
      en: 'What official mobile app predicts lightning strikes in India?',
      te: 'భారతదేశంలో పిడుగుపాటును ముందుగానే హెచ్చరించే అధికారిక మొబైల్ యాప్ ఏది?',
      ta: 'இந்தியாவில் மின்னல் தாக்கத்தை முன்கூட்டியே எச்சரிக்கும் அதிகாரப்பூர்வ செயலி எது?',
      hi: 'भारत में बिजली गिरने का पहले से पूर्वानुमान लगाने वाला आधिकारिक ऐप कौन सा है?'
    },
    keywords: {
      en: ['damini app lightning alert india imd iitm', 'official lightning prediction app', 'thunderstorm forecast mobile'],
      te: ['దామిని యాప్ పిడుగుపాటు హెచ్చరిక భారత ప్రభుత్వం', 'మెరుపుల రాడార్ మొబైల్'],
      ta: ['தாமினி செயலி மின்னல் எச்சரிக்கை அரசு'],
      hi: ['दामिनी ऐप बिजली गिरने की चेतावनी भारत सरकार', 'बिजली का पूर्वानुमान मोबाइल']
    },
    synonyms: {
      en: ['IITM damini', 'lightning sensor network app'],
      te: ['ఐఐటీఎమ్ దామిని యాప్'],
      ta: ['தாமினி ஆப்'],
      hi: ['दामिनी मोबाइल ऐप']
    },
    answers: {
      en: 'The official app is "DAMINI", developed by IITM-Pune and the Ministry of Earth Sciences. Damini monitors India\'s lightning location network and alerts users 30–45 minutes in advance within a 20–40 km radius.',
      te: 'భారత ప్రభుత్వ ఎర్త్ సైన్సెస్ మంత్రిత్వ శాఖ మరియు IITM-పూణే రూపొందించిన అధికారిక యాప్ "దామిని" (DAMINI). ఇది 20 నుండి 40 కిమీ పరిధిలో 30 నుండి 45 నిమిషాల ముందే పిడుగుపాటు హెచ్చరికలను అందిస్తుంది.',
      ta: 'மத்திய புவி அறிவியல் அமைச்சகம் மற்றும் புனே ஐஐடிஎம் உருவாக்கிய அதிகாரப்பூர்வ செயலி "தாமினி" (DAMINI) ஆகும். இது 20 முதல் 40 கிமீ சுற்றளவில் 30-45 நிமிடங்களுக்கு முன்னதாகவே மின்னல் எச்சரிக்கைகளை வழங்குகிறது.',
      hi: 'भारतीय उष्णकटिबंधीय मौसम विज्ञान संस्थान (IITM पुणे) और पृथ्वी विज्ञान मंत्रालय का आधिकारिक ऐप "दामिनी" (DAMINI) है। यह 20 से 40 किमी के दायरे में 30 से 45 मिनट पहले ही बिजली गिरने की चेतावनी देता है।'
    },
    actionSteps: {
      en: [
        'Download the official DAMINI app from Google Play Store.',
        'Enable GPS and alert notifications for thunderstorm tracking.',
        'Seek shelter immediately when Damini warns of approaching strikes.',
        'Warn farmers and open field workers immediately.'
      ],
      te: [
        'ప్లే స్టోర్ నుండి అధికారిక "దామిని" యాప్ డౌన్‌లోడ్ చేసుకోండి.',
        'జీపీఎస్ ఆన్ చేసి హెచ్చరిక నోటిఫికేషన్లు పొందండి.',
        'హెచ్చరిక రాగానే బహిరంగ ప్రదేశాల నుంచి పక్కా భవనంలోకి వెళ్లండి.'
      ],
      ta: [
        'கூகுள் பிளே ஸ்டோரில் இருந்து DAMINI செயலியைப் பதிவிறக்கவும்.',
        'புயல் கண்காணிப்புக்கு ஜிபிஎஸ் அறிவிப்புகளை இயக்கவும்.',
        'எச்சரிக்கை வந்தவுடன் வயல்வெளிகளை விட்டு வெளியேறுங்கள்.'
      ],
      hi: [
        'गूगल प्ले स्टोर से आधिकारिक "दामिनी" ऐप डाउनलोड करें।',
        'स्थान-आधारित चेतावनी के लिए जीपीएस ऑन रखें।',
        'चेतावनी मिलते ही खेतों से पक्के मकान में आएं।'
      ]
    }
  }
];

export const PREPAREDNESS_QA: ChatbotQAPair[] = [
  {
    id: 'prep-01',
    category: 'preparedness',
    intent: 'disaster_family_plan',
    questions: {
      en: 'How do I create a family disaster preparedness plan?',
      te: 'కుటుంబ విపత్తు సంసిద్ధత ప్రణాళికను ఎలా రూపొందించుకోవాలి?',
      ta: 'குடும்ப பேரிடர் அவசரத் திட்டத்தை எவ்வாறு உருவாக்குவது?',
      hi: 'परिवार के लिए आपदा पूर्व तैयारी योजना कैसे बनाएं?'
    },
    keywords: {
      en: ['family disaster preparedness plan', 'how to prepare for disaster home', 'emergency planning steps'],
      te: ['విపత్తు సంసిద్ధత కుటుంబ అత్యవసర ప్రణాళిక', 'ఇంట్లో విపత్తు సన్నద్ధత'],
      ta: ['பேரிடர் தயார்நிலை குடும்ப அவசரத் திட்டம்', 'பேரிடருக்கு எவ்வாறு தயாராவது'],
      hi: ['आपदा की तैयारी परिवार आपातकालीन योजना', 'आपदा से पहले क्या तैयारी करें']
    },
    synonyms: {
      en: ['family emergency action plan', 'household disaster readiness'],
      te: ['కుటుంబ రక్షణ ప్లాన్'],
      ta: ['குடும்ப பாதுகாப்பு திட்டம்'],
      hi: ['पारिवारिक आपदा योजना']
    },
    answers: {
      en: 'Creating a family disaster plan saves lives: 1) Identify local hazards (cyclones, floods, quakes). 2) Choose 2 meeting spots: one near home and one outside neighborhood. 3) Designate an out-of-town contact person. 4) Memorize essential phone numbers. 5) Keep an emergency 72-hour survival kit.',
      te: 'కుటుంబ విపత్తు ప్రణాళిక ప్రాణాలను కాపాడుతుంది: 1) మీ ప్రాంతంలో వచ్చే విపత్తులను గుర్తించండి. 2) కలుసుకోవడానికి రెండు ప్రదేశాలను ఎంచుకోండి (ఇంటి బయట ఒకటి, కాలనీ బయట మరొకటి). 3) వేరైపోతే సమాచారం ఇచ్చేందుకు దూరపు బంధువు నంబర్ ఎంచుకోండి. 4) 72 గంటల అత్యవసర కిట్ సిద్ధం చేసుకోండి.',
      ta: 'குடும்ப பேரிடர் திட்டம் உயிர்களைக் காக்கும்: 1) உங்கள் பகுதி ஆபத்துகளை அடையாளம் காணுங்கள். 2) குடும்பத்தினர் ஒன்று சேர இரண்டு இடங்களைத் தேர்ந்தெடுக்கவும். 3) வெளியூர் உறவினர் ஒருவரை தொடர்பு நபராக நியமிக்கவும். 4) அவசர எண்களை மனப்பாடம் செய்யுங்கள். 5) 72 மணி நேர அவசர கிட்டை தயாராக வையுங்கள்.',
      hi: 'पारिवारिक आपदा योजना बनाना जीवन बचाता है: 1) अपने क्षेत्र के खतरों को समझें। 2) मिलने के लिए 2 स्थान तय करें: एक घर के पास और दूसरा मोहल्ले से बाहर। 3) किसी दूर के रिश्तेदार को संपर्क व्यक्ति बनाएं। 4) 72 घंटे की आपातकालीन किट तैयार रखें। 5) बच्चों के साथ अभ्यास करें।'
    },
    actionSteps: {
      en: [
        'Identify 2 emergency family meeting points.',
        'Assign an out-of-city emergency telephone contact.',
        'Prepare 72-hour emergency grab-and-go bag.',
        'Teach every member how to turn off gas and electricity.'
      ],
      te: [
        'కుటుంబం కలవడానికి 2 సమావేశ ప్రదేశాలను నిర్ణయించండి.',
        'వేరొక ఊరిలో ఉన్న బంధువును ఎమర్జెన్సీ కాంటాక్ట్‌గా ఎంచుకోండి.',
        '72 గంటల అత్యవసర బ్యాగ్‌ను సిద్ధం చేయండి.',
        'గ్యాస్, విద్యుత్ మెయిన్స్ ఎలా ఆపాలో అందరికీ నేర్పించండి.'
      ],
      ta: [
        'குடும்பத்தினர் சந்திக்க 2 இடங்களை முடிவு செய்யுங்கள்.',
        'வெளியூர் உறவினர் ஒருவரை அவசர தொடர்பாளராக வையுங்கள்.',
        '72 மணி நேர அவசர பையை தயார் நிலையில் வைக்கவும்.',
        'கேஸ் மற்றும் மின்சார மெயின் சுவிட்சை அணைக்க பழக்குங்கள்.'
      ],
      hi: [
        'मिलने के लिए 2 आपातकालीन स्थान निश्चित करें।',
        'शहर से बाहर के किसी रिश्तेदार का फोन नंबर तय करें।',
        '72 घंटे की इमरजेंसी किट तैयार रखें।',
        'गैस और बिजली की मुख्य सप्लाई बंद करना सबको सिखाएं।'
      ]
    }
  },
  {
    id: 'prep-02',
    category: 'preparedness',
    intent: 'shut_off_utilities_emergency',
    questions: {
      en: 'How and when should I turn off electricity, gas, and water during a disaster?',
      te: 'విపత్తు సమయంలో విద్యుత్, గ్యాస్ మరియు నీటి సరఫరాను ఎప్పుడు మరియు ఎలా ఆపివేయాలి?',
      ta: 'பேரிடரின் போது மின்சாரம், எரிவாயு மற்றும் குடிநீர் இணைப்புகளை எப்போது, எவ்வாறு அணைக்க வேண்டும்?',
      hi: 'आपदा के दौरान बिजली, गैस और पानी का मुख्य स्विच कब और कैसे बंद करना चाहिए?'
    },
    keywords: {
      en: ['turn off mains electricity gas water', 'shut off utilities disaster', 'mcb trip turn off cylinder'],
      te: ['విద్యుత్ గ్యాస్ మెయిన్ స్విచ్ ఆఫ్ చేయడం విపత్తు', 'కరెంట్ గ్యాస్ ఎలా ఆపాలి'],
      ta: ['மின்சாரம் எரிவாயு அணைத்தல் அவசரநிலை', 'மெயின் சுவிட்ச் ஆப் செய்தல்'],
      hi: ['गैस बिजली की मुख्य सप्लाई बंद करना आपदा', 'बिजली का मेन स्विच बंद करना']
    },
    synonyms: {
      en: ['isolate utilities', 'switch off breaker gas valve'],
      te: ['మెయిన్స్ ఆపడం'],
      ta: ['மின்சாரம் துண்டித்தல்'],
      hi: ['सप्लाई काटना']
    },
    answers: {
      en: 'Shutting off utilities prevents devastating fires and leaks: Turn off main MCB breaker before floodwaters enter or when evacuating for a cyclone/quake. Turn LPG cylinder regulator valve fully off. Turn off main municipal water stopcock if floodwaters rise.',
      te: 'యుటిలిటీలను ఆపడం వల్ల అగ్నిప్రమాదాలు నివారించవచ్చు: వరద నీరు వచ్చే ముందు లేదా ఖాళీ చేసేటప్పుడు మెయిన్ ఎంసీబీ (MCB) ఆఫ్ చేయండి. ఎల్పీజీ సిలిండర్ రెగ్యులేటర్ నాబ్‌ను ఆఫ్ చేయండి. మురుగు నీరు పైపుల్లోకి రాకుండా మెయిన్ వాటర్ వాల్వ్ కట్టేయండి.',
      ta: 'இணைப்புகளைத் துண்டிப்பது விபத்துகளைத் தடுக்கும்: வெள்ளம் புகும் முன் அல்லது வீட்டை விட்டு வெளியேறும் முன் மெயின் MCB சுவிட்சை அணைக்கவும். எல்பிஜி சிலிண்டர் ரெகுலேட்டரை மூடுங்கள். குடிநீர் மெயின் வால்வை மூடுங்கள்.',
      hi: 'सप्लाई बंद करने से आग का खतरा टलता है: बाढ़ का पानी आने से पहले या घर खाली करते समय मेन एमसीबी (MCB) स्विच बंद कर दें। रसोई गैस (LPG) का रेगुलेटर बंद करें। सीवर का पानी नलों में न जाए, इसके लिए मुख्य वाल्व बंद कर दें।'
    },
    actionSteps: {
      en: [
        'Turn off main MCB breaker before flood waters enter.',
        'Turn off LPG gas cylinder regulator valve clockwise tightly.',
        'Shut main municipal water valve to avoid contamination.',
        'Never flip electrical switches if you smell LPG gas.'
      ],
      te: [
        'వరద రాకముందే మెయిన్ విద్యుత్ స్విచ్ ఆఫ్ చేయండి.',
        'ఎల్పీజీ గ్యాస్ రెగ్యులేటర్ గట్టిగా ఆపండి.',
        'మురుగు నీరు కలవకుండా మెయిన్ వాటర్ వాల్వ్ ఆపండి.',
        'గ్యాస్ వాసన వస్తే స్విచ్‌లు వేయకండి.'
      ],
      ta: [
        'வெள்ளம் வரும் முன் மெயின் சுவிட்சை ஆப் செய்யவும்.',
        'எல்பிஜி கேஸ் சிலிண்டரை முழுமையாக அணைக்கவும்.',
        'குடிநீர் மெயின் வால்வை மூடுங்கள்.',
        'எரிவாயு வாசனை வந்தால் சுவிட்சுகளை போடாதீர்கள்.'
      ],
      hi: [
        'बाढ़ का पानी आने से पहले मुख्य एमसीबी ऑफ करें।',
        'एलपीजी सिलेंडर का रेगुलेटर अच्छी तरह बंद करें।',
        'गंदे पानी से बचने के लिए मेन वाटर वाल्व बंद करें।',
        'गैस की गंध आए तो कोई भी स्विच न छुएं।'
      ]
    }
  },
  {
    id: 'prep-03',
    category: 'preparedness',
    intent: 'protect_documents_disaster',
    questions: {
      en: 'How should I safeguard vital documents like Aadhaar, property deeds, and certificates against disasters?',
      te: 'ఆధార్, రేషన్ కార్డు, ఆస్తి పత్రాలు, సర్టిఫికెట్లను విపత్తుల నుండి ఎలా రక్షించుకోవాలి?',
      ta: 'ஆதார், குடும்ப அட்டை, சொத்து ஆவணங்கள் மற்றும் சான்றிதழ்களை பேரிடரிலிருந்து எவ்வாறு பாதுகாப்பது?',
      hi: 'आधार, राशन कार्ड, जमीन के कागजात और प्रमाणपत्रों को आपदा से कैसे सुरक्षित रखें?'
    },
    keywords: {
      en: ['protect documents waterproof disaster', 'safeguard aadhaar ration card certificates', 'digilocker disaster backup'],
      te: ['ముఖ్యమైన పత్రాల భద్రత వాటర్‌ప్రూఫ్ విపత్తు ఆధార్ కార్డు', 'సర్టిఫికెట్ల రక్షణ'],
      ta: ['முக்கிய ஆவணங்கள் பாதுகாப்பு நீர்புகா ஆதார் அட்டை', 'சான்றிதழ்கள் பாதுகாப்பு'],
      hi: ['जरूरी दस्तावेज सुरक्षित रखना वाटरप्रूफ आधार राशन कार्ड', 'सर्टिफिकेट की सुरक्षा आपदा']
    },
    synonyms: {
      en: ['waterproof document pouch', 'cloud document vault'],
      te: ['పత్రాల దాచడం'],
      ta: ['ஆவணப் பாதுகாப்பு'],
      hi: ['कागजात की सुरक्षा']
    },
    answers: {
      en: 'Protecting documents is vital for relief and compensation: Seal original Aadhaar, PAN, land deeds, and birth certificates in waterproof ziplock bags. Upload scanned digital copies to DigiLocker (official Govt portal) and save on an encrypted USB drive inside your go-bag.',
      te: 'పునరావాసం మరియు నష్టపరిహారం కోసం పత్రాల రక్షణ ముఖ్యం: ఆధార్, రేషన్ కార్డు, పట్టాదార్ పాస్‌బుక్, సర్టిఫికెట్లను సీల్ చేసిన వాటర్‌ప్రూఫ్ జిప్‌లాక్ బ్యాగ్‌లలో భద్రపరచండి. భారత ప్రభుత్వ డిజిలాకర్ (DigiLocker) లో డిజిటల్ కాపీలను అప్‌లోడ్ చేసి ఉంచండి.',
      ta: 'நிவாரணம் பெற ஆவணங்கள் மிகவும் அவசியம்: ஆதார், ரேஷன் கார்டு, பட்டா, சான்றிதழ்களை நீர்புகா ஜிப்லாக் பைகளில் பத்திரப்படுத்துங்கள். இந்திய அரசின் டிஜிலாக்கர் (DigiLocker) செயலியில் அனைத்து சான்றிதழ்களின் நகல்களையும் சேமித்து வையுங்கள்.',
      hi: 'राहत और मुआवजे के लिए दस्तावेजों की सुरक्षा जरूरी है: आधार, राशन कार्ड, रजिस्ट्री, मार्कशीट को वाटरप्रूफ जिपलॉक बैग में रखें। भारत सरकार के डिजीलॉकर (DigiLocker) पर डिजिटल कॉपी सुरक्षित रखें और एक पेनड्राइव में भी कॉपी रखें।'
    },
    actionSteps: {
      en: [
        'Encase all physical originals in heavy-duty waterproof ziplock bags.',
        'Upload verified digital copies to the official DigiLocker app.',
        'Keep a backup scan on an offline encrypted USB drive.',
        'Place this pouch at the top of your 72-hour emergency kit.'
      ],
      te: [
        'అసలు పత్రాలను వాటర్‌ప్రూఫ్ జిప్‌లాక్ కవరులో ఉంచండి.',
        'డిజిలాకర్ యాప్‌లో కాపీలను భద్రపరచండి.',
        'యూఎస్‌బీ పెన్‌డ్రైవ్‌లో స్కాన్ చేసిన కాపీలు దాచండి.',
        '72 గంటల అత్యవసర బ్యాగ్‌లో దీనిని పైభాగంలో ఉంచండి.'
      ],
      ta: [
        'அனைத்து அசல் ஆவணங்களையும் ஜிப்லாக் பையில் சீல் வைக்கவும்.',
        'டிஜிலாக்கர் (DigiLocker) செயலியில் ஆவணங்களைச் சேமிக்கவும்.',
        'பென் டிரைவில் நகல்களைப் பதிவு செய்து பாதுகாக்கவும்.',
        'அவசர கால பையில் இந்த ஆவணங்களை வையுங்கள்.'
      ],
      hi: [
        'सभी मूल कागजात वाटरप्रूफ जिपलॉक बैग में सील करें।',
        'सरकारी डिजीलॉकर (DigiLocker) ऐप में डिजिटल प्रतियां रखें।',
        'पेनड्राइव में भी स्कैन कॉपी सुरक्षित रखें।',
        'आपातकालीन बैग में हमेशा यह पाउच ऊपर रखें।'
      ]
    }
  },
  {
    id: 'prep-04',
    category: 'preparedness',
    intent: 'special_needs_disaster_care',
    questions: {
      en: 'How should we plan for the elderly, pregnant women, and disabled members during disasters?',
      te: 'విపత్తు సమయంలో వృద్ధులు, గర్భిణీ స్త్రీలు మరియు దివ్యాంగుల సంరక్షణకు ఎలా ప్లాన్ చేయాలి?',
      ta: 'பேரிடர் காலத்தில் முதியவர்கள், கர்ப்பிணிகள் மற்றும் மாற்றுத்திறனாளிகளுக்கு எவ்வாறு திட்டமிட வேண்டும்?',
      hi: 'आपदा के दौरान बुजुर्गों, गर्भवती महिलाओं और दिव्यांगों की देखभाल की क्या योजना बनाएं?'
    },
    keywords: {
      en: ['elderly pregnant disabled disaster care', 'special needs emergency plan', 'wheelchair insulin disaster'],
      te: ['వృద్ధులు గర్భిణీలు దివ్యాంగుల రక్షణ విపత్తు', 'ప్రత్యేక అవసరాల సంరక్షణ'],
      ta: ['முதியவர்கள் கர்ப்பிணிகள் மாற்றுத்திறனாளிகள் பாதுகாப்பு', 'சிறப்பு தேவைகள் கொண்டோர்'],
      hi: ['बुजुर्ग गर्भवती दिव्यांग विशेष आवश्यकता वाले लोग आपदा', 'कमजोर लोगों की सुरक्षा']
    },
    synonyms: {
      en: ['vulnerable populations emergency', 'mobility assistance disaster'],
      te: ['ప్రత్యేక సంరక్షణ'],
      ta: ['சிறப்பு பாதுகாப்பு'],
      hi: ['विशेष देखभाल']
    },
    answers: {
      en: 'Special needs members require advance preparation: Store at least a 14-day supply of critical medicines (insulin, heart meds) with written prescriptions. Keep wheelchairs and walkers near bedroom exits. Assign a dedicated buddy family member to assist them, and evacuate early.',
      te: 'ప్రత్యేక అవసరాలు ఉన్నవారికి ముందస్తు ప్రణాళిక ముఖ్యం: ఇన్సులిన్, బీపీ, గుండె జబ్బుల మందులను కనీసం 14 రోజులకు సరిపడా నిల్వ ఉంచండి. వీల్‌చైర్లు, వాకర్లను సులభంగా అందుబాటులో ఉంచండి. సహాయం చేయడానికి ఒక నిర్దిష్ట కుటుంబ సభ్యుడిని కేటాయించండి మరియు ముందుగానే తరలించండి.',
      ta: 'சிறப்பு கவனம் தேவைப்படுவோருக்கான பாதுகாப்பு: இன்சுலின், இதய மருந்துகள் போன்றவற்றை குறைந்தது 14 நாட்களுக்கு கையிருப்பு வையுங்கள். சக்கர நாற்காலிகளை வாசலுக்கு அருகில் வையுங்கள். உதவ ஒரு குறிப்பிட்ட நபரை நியமிக்கவும், முன்கூட்டியே பாதுகாப்பான இடத்திற்கு வெளியேற்றுங்கள்.',
      hi: 'विशेष देखभाल वाले सदस्यों के लिए: इंसुलिन, बीपी और दिल की जरूरी दवाइयों का कम से कम 14 दिन का स्टॉक रखें। व्हीलचेयर या लाठी को दरवाजे के पास रखें। किसी एक सदस्य की जिम्मेदारी तय करें कि वे तुरंत उनकी मदद करें और रास्ते बंद होने से पहले ही उन्हें सुरक्षित स्थान पर ले जाएं।'
    },
    actionSteps: {
      en: [
        'Pack 14-day supply of critical daily prescription medications.',
        'Keep mobility aids (canes, wheelchairs) near the primary exit.',
        'Assign a dedicated personal assistance buddy.',
        'Inform local district disaster control room (1077) of bedridden residents.'
      ],
      te: [
        '14 రోజులకు సరిపడా అవసరమైన మందులు సిద్ధం చేయండి.',
        'వీల్‌చైర్లు, వాకర్లను బయటకు వెళ్లే దారిలో ఉంచండి.',
        'సహాయం చేయడానికి ఒక వ్యక్తిని ముందుగానే నిర్ణయించండి.',
        'స్థానిక హెల్ప్‌లైన్ (1077) లో నమోదు చేసుకోండి.'
      ],
      ta: [
        '14 நாட்களுக்கான அத்தியாவசிய மருந்துகளை சேமிக்கவும்.',
        'சக்கர நாற்காலி போன்ற உபகரணங்களை எளிதில் எடுக்கும்படி வையுங்கள்.',
        'உதவி செய்ய ஒரு குறிப்பிட்ட நபரை பொறுப்பாக்குங்கள்.',
        'உள்ளூர் பேரிடர் உதவி மையத்தில் (1077) தகவல் தெரிவியுங்கள்.'
      ],
      hi: [
        'कम से कम 14 दिन की जरूरी दवाइयों का स्टॉक रखें।',
        'व्हीलचेयर और लाठी को बाहर निकलने वाले रास्ते के पास रखें।',
        'मदद के लिए परिवार के किसी एक व्यक्ति की ड्यूटी लगाएं।',
        'जिला आपदा प्रबंधन केंद्र (1077) को पहले से सूचित रखें।'
      ]
    },
    emergencyHelplines: ['108', '112', '1077']
  },
  {
    id: 'prep-05',
    category: 'preparedness',
    intent: 'animal_livestock_protection',
    questions: {
      en: 'How can I protect pets and livestock during floods and cyclones?',
      te: 'వరదలు మరియు తుఫానుల సమయంలో పెంపుడు జంతువులు, పశువులను ఎలా రక్షించాలి?',
      ta: 'வெள்ளம் மற்றும் புயலின் போது செல்லப்பிராணிகள் மற்றும் கால்நடைகளை எவ்வாறு பாதுகாப்பது?',
      hi: 'बाढ़ और चक्रवात के समय पालतू जानवरों और मवेशियों की रक्षा कैसे करें?'
    },
    keywords: {
      en: ['protect pets livestock flood cyclone', 'untie cattle animals flood', 'animal disaster safety'],
      te: ['పెంపుడు జంతువులు పశువుల రక్షణ విపత్తు ఆవులు కుక్కలు', 'వరదల్లో మూగజీవాల రక్షణ'],
      ta: ['செல்லப்பிராணிகள் கால்நடைகள் பாதுகாப்பு பேரிடர் மாடு நாய்', 'வெள்ளத்தில் விலங்குகள்'],
      hi: ['पालतू जानवर मवेशी आपदा सुरक्षा गाय कुत्ता', 'बाढ़ तूफान में जानवरों की रक्षा']
    },
    synonyms: {
      en: ['cattle evacuation', 'farm animal disaster relief'],
      te: ['మూగజీవాల కాపాడడం'],
      ta: ['கால்நடை மீட்பு'],
      hi: ['पशुधन सुरक्षा']
    },
    answers: {
      en: 'CRITICAL RULE: NEVER leave animals tied up with ropes if floodwaters rise! Untie them so they can swim to safety. Move cattle to elevated concrete platforms early. Store dry fodder and clean water under tarpaulins. Vaccinate before monsoon.',
      te: 'ముఖ్యమైన నియమం: వరదలు వచ్చేటప్పుడు పశువులను తాళ్లతో కట్టేసి ఉంచకండి! తాడు విప్పితే అవి ఈది ఎత్తైన ప్రదేశాలకు చేరుకోగలవు. పశువులను ముందుగానే ఎత్తైన సురక్షిత ప్రాంతాలకు తరలించండి. ఎండుగడ్డి, తాగునీటిని పట్టాలతో కప్పి భద్రపరచండి.',
      ta: 'முக்கிய விதி: வெள்ளம் வரும்போது கால்நடைகளை கயிற்றால் கட்டி வைக்காதீர்கள்! கயிறை அவிழ்த்துவிட்டால் அவை நீந்தி மேடான பகுதிக்கு சென்றுவிடும். மாடுகளை முன்கூட்டியே மேடான பகுதிக்கு கொண்டு செல்லுங்கள். உலர் தீவனத்தை பாதுகாக்கவும்.',
      hi: 'सबसे बड़ा नियम: बाढ़ का पानी आने पर पशुओं को कभी खूंटे से बांधकर न छोड़ें! उनकी रस्सियां खोल दें ताकि वे तैरकर ऊंचे स्थानों पर जा सकें। मवेशियों को पहले ही ऊंचे स्थान पर ले जाएं और सूखा चारा तिरपाल से ढककर सुरक्षित रखें।'
    },
    actionSteps: {
      en: [
        'Untie all animals immediately if floodwaters start rising.',
        'Move cattle to high ground or community shelters in advance.',
        'Keep dry fodder and clean drinking water wrapped in plastic tarpaulins.',
        'Tag pets with collar contact details.'
      ],
      te: [
        'వరద నీరు పెరుగుతుంటే పశువుల తాళ్లు వెంటనే విప్పండి.',
        'ముందుగానే ఎత్తైన ప్రదేశాలకు తరలించండి.',
        'ఎండుగడ్డి, తాగునీటిని ప్లాస్టిక్ పట్టాలతో భద్రపరచండి.',
        'పెంపుడు జంతువుల మెడలో ఫోన్ నంబర్ ట్యాగ్ ఉంచండి.'
      ],
      ta: [
        'வெள்ளம் அதிகரிக்கும் போது கால்நடைகளின் கயிற்றை உடனே அவிழ்த்து விடுங்கள்.',
        'விலங்குகளை மேடான இடங்களுக்கு முன்னரே மாற்றுங்கள்.',
        'உலர் தீவனத்தை பிளாஸ்டிக் விரிப்பால் மூடி பாதுகாக்கவும்.',
        'நாய்களின் கழுத்துப்பட்டியில் தொலைபேசி எண்ணை எழுதுங்கள்.'
      ],
      hi: [
        'बाढ़ का पानी बढ़ते ही जानवरों की रस्सियां तुरंत खोल दें।',
        'पशुओं को समय रहते ऊंचे सुरक्षित स्थानों पर भेजें।',
        'सूखा चारा और साफ पानी प्लास्टिक तिरपाल से ढक कर रखें।',
        'पालतू जानवरों के गले में फोन नंबर का पट्टा बांधें।'
      ]
    }
  },
  {
    id: 'prep-06',
    category: 'preparedness',
    intent: 'water_purification_emergency',
    questions: {
      en: 'What are the best methods to purify contaminated water during a disaster?',
      te: 'విపత్తు సమయంలో కలుషితమైన నీటిని శుభ్రం చేయడానికి ఉత్తమ పద్ధతులు ఏమిటి?',
      ta: 'பேரிடர் காலத்தில் அசுத்தமான தண்ணீரை சுத்திகரிக்க சிறந்த வழிகள் யாவை?',
      hi: 'आपदा के दौरान दूषित पानी को पीने योग्य बनाने के सबसे अच्छे तरीके क्या हैं?'
    },
    keywords: {
      en: ['water purification emergency boiling chlorine tablets', 'how to clean dirty water flood', 'alum fitkari muddy water'],
      te: ['నీటిని శుద్ధి చేసే పద్ధతులు క్లోరిన్ బిళ్ళలు మరిగించడం', 'వరద నీరు తాగడానికి ఎలా శుద్ధి చేయాలి'],
      ta: ['நீர் சுத்திகரிப்பு முறைகள் குளோரின் மாத்திரைகள் கொதிக்க வைத்தல்', 'வெள்ள நீரை குடிக்க மாற்றுவது'],
      hi: ['पानी साफ करने का तरीका क्लोरीन गोली उबालना फिटकरी', 'बाढ़ का पानी पीने योग्य कैसे बनाएं']
    },
    synonyms: {
      en: ['disinfect water disaster', 'halazone chlorine bleaching water'],
      te: ['నీరు మరిగించడం క్లోరినేషన్'],
      ta: ['தண்ணீர் சுத்திகரிப்பு'],
      hi: ['जल शुद्धिकरण']
    },
    answers: {
      en: 'Safe drinking water prevents cholera, typhoid, and diarrhea: 1) BOILING: Bring water to a vigorous rolling boil for at least 1 full minute. 2) CHLORINE TABLETS: 1 tablet per 2–5 litres; stir and wait 30 minutes. 3) ALUM (Fitkari): Swirl alum in muddy floodwater to settle silt, then strain through clean cloth and boil.',
      te: 'సురక్షితమైన తాగునీరు కలరా, టైఫాయిడ్ వంటి వ్యాధులను నివారిస్తుంది: 1) మరిగించడం: నీటిని కనీసం 1 నిమిషం పాటు బాగా మరిగించండి. 2) క్లోరిన్ బిళ్ళలు: 2 నుండి 5 లీటర్ల నీటికి ఒక బిళ్ళ వేసి, కలిపి 30 నిమిషాల తర్వాత తాగండి. 3) పటిక: మట్టి నీటిలో పటికను తిప్పితే బురద అడుగుకు చేరుతుంది, ఆ తర్వాత నీటిని వడగట్టి మరిగించండి.',
      ta: 'பாதுகாப்பான குடிநீர் காலரா மற்றும் டைபாய்டைத் தடுக்கிறது: 1) கொதிக்க வைத்தல்: தண்ணீரை குறைந்தது 1 முழு நிமிடம் கொதிக்க வைத்து ஆற வைக்கவும். 2) குளோரின் மாத்திரைகள்: 2-5 லிட்டர் தண்ணீருக்கு 1 மாத்திரை போட்டு 30 நிமிடங்கள் கழித்துக் குடிக்கவும். 3) படிகாரம்: கலங்கலான தண்ணீரில் படிகாரத்தைச் சுழற்றினால் அழுக்கு அடியில் தங்கும், பின் வடிகட்டி கொதிக்க வைக்கவும்.',
      hi: 'सुरक्षित पानी हैजा और टाइफाइड से बचाता है: 1) उबालना: पानी को कम से कम 1 मिनट तक खौलाएं (उबालें) और ठंडा होने दें। 2) क्लोरीन की गोलियां: 2 से 5 लीटर पानी में 1 गोली डालें और 30 मिनट बाद पिएं। 3) फिटकरी: मटमैले पानी में फिटकरी घुमाकर मिट्टी नीचे बैठाएं, फिर साफ कपड़े से छानकर उबाल लें।'
    },
    actionSteps: {
      en: [
        'Boil water vigorously for at least 1 full minute.',
        'Stock chlorine/Halazone purification tablets in your go-bag.',
        'Use alum (fitkari) to clarify turbid muddy water before disinfection.',
        'Never drink floodwater directly without treatment.'
      ],
      te: [
        'నీటిని కనీసం ఒక నిమిషం బాగా మరిగించండి.',
        'అత్యవసర కిట్‌లో క్లోరిన్ బిళ్ళలను ఉంచుకోండి.',
        'మట్టిని తొలగించడానికి పటిక ఉపయోగించండి.',
        'శుద్ధి చేయకుండా వరద నీటిని ఎన్నడూ తాగవద్దు.'
      ],
      ta: [
        'குறைந்தது 1 நிமிடம் தண்ணீரை நன்கு கொதிக்க வைக்கவும்.',
        'குளோரின் மாத்திரைகளை அவசர பையில் வைத்திருங்கள்.',
        'கலங்கலான நீரைத் தெளிவிக்க படிகாரத்தைப் பயன்படுத்துங்கள்.',
        'சுத்திகரிக்காமல் வெள்ள நீரை ஒருபோதும் பருகாதீர்கள்.'
      ],
      hi: [
        'पानी को कम से कम 1 मिनट तक तेज आंच पर उबालें।',
        'किट में क्लोरीन या हैलाजोन की गोलियां जरूर रखें।',
        'गंदे पानी की मिट्टी बैठाने के लिए फिटकरी का प्रयोग करें।',
        'बाढ़ का पानी कभी भी बिना शुद्ध किए न पिएं।'
      ]
    }
  }
];

export const EVACUATION_COMM_QA: ChatbotQAPair[] = [
  {
    id: 'evac-01',
    category: 'evacuation',
    intent: 'evacuation_trigger_order',
    questions: {
      en: 'When should I evacuate my home during a disaster, and what are the immediate steps?',
      te: 'విపత్తు సమయంలో నేను ఇంటిని ఎప్పుడు ఖాళీ చేయాలి? తక్షణమే చేయాల్సిన పనులు ఏమిటి?',
      ta: 'பேரிடரின் போது வீட்டை எப்போது காலி செய்ய வேண்டும்? உடனடியாக செய்ய வேண்டிய படிகள் என்ன?',
      hi: 'आपदा के दौरान मुझे घर कब खाली कर देना चाहिए और तुरंत क्या कदम उठाने होंगे?'
    },
    keywords: {
      en: ['when to evacuate home disaster order', 'how to evacuate safely steps', 'cyclone flood evacuation trigger'],
      te: ['తరలింపు ఆదేశం ఎప్పుడు ఇల్లు ఖాళీ చేయాలి విపత్తు', 'సురక్షితంగా ఎలా ఖాళీ చేయాలి'],
      ta: ['வெளியேற்ற உத்தரவு எப்போது வீட்டை காலி செய்ய வேண்டும்', 'பாதுகாப்பாக வெளியேறுவது எப்படி'],
      hi: ['निकासी आदेश घर कब खाली करें आपदा सुरक्षित निकासी', 'सुरक्षित बाहर कैसे निकलें']
    },
    synonyms: {
      en: ['mandatory evacuation notice', 'evacuation protocol'],
      te: ['ఇల్లు ఖాళీ చేయడం'],
      ta: ['வெளியேறுதல்'],
      hi: ['मकान खाली करना']
    },
    answers: {
      en: 'Evacuate immediately when: Authorities issue an order, water starts rising around your home, or ground cracking signals landslides. Steps: Grab your 72-hour survival kit and documents, turn off main electrical breaker and LPG cylinder, lock doors, and use official evacuation routes.',
      te: 'ఈ పరిస్థితుల్లో వెంటనే ఖాళీ చేయండి: అధికారులు ఆదేశాలు ఇచ్చినప్పుడు, ఇంటి చుట్టూ వరద నీరు వేగంగా చేరుతుంటే, కొండచరియల శబ్దాలు వినిపిస్తే. తక్షణ చర్యలు: అత్యవసర బ్యాగ్ మరియు డాక్యుమెంట్లు తీసుకోండి, కరెంట్ మరియు గ్యాస్ సిలిండర్ ఆపండి, తాళం వేసి అధికారిక మార్గాల్లో వెళ్లండి.',
      ta: 'உடனடியாக எப்போது வெளியேற வேண்டும்: அதிகாரிகள் உத்தரவு பிறப்பிக்கும் போது, நீர்மட்டம் வேகமாக உயரும் போது, விரிசல்கள் தென்படும் போது. உடனடி படிகள்: அவசர பை மற்றும் ஆவணங்களை எடுங்கள், மின்சாரம் மற்றும் எரிவாயுவை அணைக்கவும், கதவுகளை பூட்டி பாதுகாப்பான பாதையில் செல்லுங்கள்.',
      hi: 'तुरंत घर खाली करें जब: प्रशासन निकासी का आदेश दे, पानी का स्तर तेजी से बढ़ने लगे या जमीन खिसकने की आवाज आए। कदम: अपना इमरजेंसी बैग और दस्तावेज साथ लें, बिजली और रसोई गैस बंद करें, ताला लगाएं और तय सुरक्षित रास्तों से जाएं।'
    },
    actionSteps: {
      en: [
        'Leave immediately when official order is issued — do not delay.',
        'Take 72-hour survival kit and waterproofed documents.',
        'Shut off main electricity MCB and LPG gas cylinder regulator.',
        'Follow designated safe routes only; inform neighbors.'
      ],
      te: [
        'అధికారిక ఆదేశం రాగానే ఆలస్యం చేయకుండా వెంటనే బయలుదేరండి.',
        'అత్యవసర బ్యాగ్ మరియు పత్రాలు వెంట తీసుకెళ్లండి.',
        'కరెంట్ మెయిన్స్ మరియు గ్యాస్ కట్టేయండి.',
        'సూచించిన సురక్షిత మార్గాల్లో మాత్రమే వెళ్లండి.'
      ],
      ta: [
        'அதிகாரப்பூர்வ உத்தரவு வந்தவுடன் தாமதிக்காமல் வெளியேறுங்கள்.',
        'அவசர பை மற்றும் முக்கிய ஆவணங்களை எடுத்துக் கொள்ளுங்கள்.',
        'மின்சாரம் மற்றும் கேஸ் சிலிண்டரை அணைக்கவும்.',
        'அறிவிக்கப்பட்ட பாதுகாப்பான பாதைகளில் மட்டும் செல்லுங்கள்.'
      ],
      hi: [
        'प्रशासन का आदेश मिलते ही बिना देर किए तुरंत निकलें।',
        'इमरजेंसी किट और वाटरप्रूफ कागजात साथ लें।',
        'बिजली की मेन सप्लाई और गैस सिलेंडर बंद करें।',
        'केवल तय किए गए सुरक्षित रास्तों का ही उपयोग करें।'
      ]
    },
    emergencyHelplines: ['112', '1077', '1070']
  },
  {
    id: 'evac-02',
    category: 'evacuation',
    intent: 'communication_during_network_blackout',
    questions: {
      en: 'How can I communicate or call for help when mobile network towers collapse during a disaster?',
      te: 'విపత్తు సమయంలో మొబైల్ టవర్లు కూలిపోయి సిగ్నల్స్ లేనప్పుడు ఎలా సంప్రదించాలి?',
      ta: 'பேரிடரின் போது செல்போன் டவர்கள் முடங்கி சிக்னல் இல்லாத போது எவ்வாறு தொடர்புகொள்வது?',
      hi: 'आपदा में मोबाइल टावर ठप होने और नेटवर्क न होने पर संपर्क कैसे करें?'
    },
    keywords: {
      en: ['communicate phone network fails towers down offline disaster', 'no signal mobile emergency communication', 'whistle signal distress call'],
      te: ['ఫోన్ నెట్‌వర్క్ పనిచేయకపోతే ఎలా మాట్లాడాలి విపత్తు', 'టవర్లు కూలిపోతే కమ్యూనికేషన్'],
      ta: ['செல்போன் சிக்னல் இல்லாத போது தொடர்பு கொள்வது எப்படி', 'நெட்வொர்க் தோல்வி தொடர்பு'],
      hi: ['मोबाइल नेटवर्क फेल होने पर संपर्क कैसे करें बिना सिग्नल', 'टावर गिरने पर सूचना कैसे भेजें']
    },
    synonyms: {
      en: ['telecom blackout communication', 'offline distress signaling'],
      te: ['సిగ్నల్ లేనప్పుడు సందేశాలు'],
      ta: ['சிக்னல் இல்லாத தொடர்பு'],
      hi: ['बिना नेटवर्क संपर्क']
    },
    answers: {
      en: 'When mobile networks go down: 1) SEND SMS INSTEAD OF CALLING: SMS travels over signaling channels even with near-zero signal. 2) DIAL 112: Any carrier tower will route emergency calls even if your SIM shows "No Service". 3) WHISTLE & VISUAL SIGNALS: 3 sharp blasts is the universal distress signal. 4) Use battery-powered radio for official updates.',
      te: 'మొబైల్ నెట్‌వర్క్ ఆగిపోయినప్పుడు: 1) కాల్స్‌కు బదులు ఎస్ఎంఎస్ (SMS) పంపండి: వాయిస్ కాల్స్ ఆగిపోయినా తక్కువ సిగ్నల్‌లో ఎస్ఎంఎస్ చేరుతుంది. 2) 112 కు కాల్ చేయండి: ఇతర ఏ నెట్‌వర్క్ అందుబాటులో ఉన్నా 112 ఎమర్జెన్సీ కాల్ పనిచేస్తుంది. 3) విజిల్ ఊదడం: మూడుసార్లు విజిల్ ఊదడం ఆపద సంకేతం. 4) రేడియో వినండి.',
      ta: 'செல்போன் நெட்வொர்க் முடங்கினால்: 1) அழைப்புக்கு பதிலாக எஸ்எம்எஸ் அனுப்பவும்: சிக்னல் குறைவாக இருந்தாலும் எஸ்எம்எஸ் சென்றுவிடும். 2) 112 அவசர அழைப்பு: எந்த நிறுவன டவர் மூலமும் இது இணையும். 3) விசில் ஒலி: 3 முறை விசில் ஊதுவது உலகளாவிய உதவி சமிக்ஞை ஆகும். 4) வானொலி கேளுங்கள்.',
      hi: 'नेटवर्क ठप होने पर: 1) कॉल की जगह SMS भेजें: कमजोर सिग्नल में भी SMS पहुंच जाता है। 2) 112 डायल करें: आपके सिम में नेटवर्क न होने पर भी किसी भी चालू टावर से 112 लग जाती है। 3) सीटी बजाएं: 3 बार सीटी बजाना मदद मांगने का अंतरराष्ट्रीय संकेत है। 4) रेडियो पर खबरें सुनें।'
    },
    actionSteps: {
      en: [
        'Send brief SMS texts rather than placing repeated voice calls.',
        'Dial 112 — routes through ANY operating carrier cell tower.',
        'Blow whistle 3 times repeatedly for local acoustic rescue beacon.',
        'Keep phone in Ultra Battery Saver mode with GPS on demand only.'
      ],
      te: [
        'వాయిస్ కాల్స్ బదులు చిన్న ఎస్ఎంఎస్ (SMS) లు పంపండి.',
        '112 కు డయల్ చేయండి - ఏదైనా ఇతర నెట్‌వర్క్ ద్వారా కనెక్ట్ అవుతుంది.',
        'స్థానిక రక్షణ కోసం 3 సార్లు విజిల్ గట్టిగా ఊదండి.',
        'బ్యాటరీ సేవర్ ఆన్ చేసి ఛార్జింగ్ కాపాడుకోండి.'
      ],
      ta: [
        'அழைப்புகளுக்குப் பதிலாக சிறிய குறுஞ்செய்திகளை (SMS) அனுப்பவும்.',
        '112 எண்ணை அழைக்கவும் - எந்த நிறுவன டவர் மூலமும் இது இணையும்.',
        'உதவி பெற 3 முறை விசில் ஊதி சத்தத்தை எழுப்புங்கள்.',
        'போனை அல்ட்ரா பேட்டரி சேவர் முறையில் வைக்கவும்.'
      ],
      hi: [
        'बार-बार कॉल करने के बजाय छोटा SMS भेजें।',
        '112 डायल करें — यह किसी भी चालू कंपनी के टावर से लग जाता है।',
        'लोकल बचाव के लिए 3 बार तेज सीटी बजाएं।',
        'मोबाइल को अल्ट्रा बैटरी सेवर मोड में रखें।'
      ]
    },
    emergencyHelplines: ['112']
  }
];

export const EMERGENCY_KITS_QA: ChatbotQAPair[] = [
  {
    id: 'kit-01',
    category: 'emergency_kits',
    intent: 'emergency_kit_checklist',
    questions: {
      en: 'What items must be included in a 72-hour emergency survival kit?',
      te: '72 గంటల అత్యవసర రక్షణ కిట్ (సర్వైవల్ బ్యాగ్) లో ఏమేమి వస్తువులు ఉండాలి?',
      ta: '72 மணி நேர அவசர பேரிடர் கிட்டில் (Survival Kit) என்னென்ன பொருட்கள் இருக்க வேண்டும்?',
      hi: '72 घंटे की आपातकालीन किट (Emergency Survival Kit) में कौन-कौन सा सामान होना चाहिए?'
    },
    keywords: {
      en: ['what should i put in an emergency kit', 'emergency kit items checklist 72 hour survival bag bug out', 'go-bag checklist items disaster'],
      te: ['అత్యవసర కిట్‌లో ఏమేమి ఉండాలి', '72 గంటల అత్యవసర కిట్ లిస్టు బ్యాగ్'],
      ta: ['அவசர கால பெட்டியில் என்ன இருக்க வேண்டும்', '72 மணி நேர அவசர கிட் பொருட்கள் பட்டியல்'],
      hi: ['आपातकालीन किट में क्या-क्या होना चाहिए', '72 घंटे की इमरजेंसी किट चेकलिस्ट बैग']
    },
    synonyms: {
      en: ['disaster go bag', 'bug out bag checklist', 'emergency survival pack'],
      te: ['సర్వైవల్ బ్యాగ్', 'అత్యవసర వస్తువులు'],
      ta: ['அவசர பை பொருட்கள்'],
      hi: ['आपदा बैग सामग्री']
    },
    answers: {
      en: 'A 72-hour emergency kit (Go-Bag) must sustain your family: 1) WATER: 3–4 litres per person per day. 2) FOOD: Ready-to-eat non-perishable rations (roasted chana, biscuits, poha, dry fruits). 3) FIRST AID: Bandages, antiseptic, ORS, paracetamol, daily prescription medicines. 4) TOOLS: LED torch with extra batteries, loud whistle. 5) POWER: Charged 20,000mAh power bank. 6) DOCUMENTS: Aadhaar, deeds in waterproof pouch. 7) CASH: Small notes.',
      te: '72 గంటల అత్యవసర కిట్ లో ఉండవలసినవి: 1) తాగునీరు: రోజుకు మనిషికి 3-4 లీటర్లు. 2) ఆహారం: వండాల్సిన పనిలేని ఆహారాలు (వేయించిన శనగలు, బిస్కెట్లు, అటుకులు, డ్రై ఫ్రూట్స్). 3) ప్రథమ చికిత్స కిట్: బ్యాండేజీలు, డెట్టాల్, ఓఆర్ఎస్, పారాసిటమాల్, రోజువారీ మందులు. 4) టార్చ్ లైట్ మరియు విజిల్. 5) పవర్ బ్యాంక్: ఫుల్ ఛార్జ్ చేసిన పవర్ బ్యాంక్. 6) పత్రాలు: వాటర్‌ప్రూఫ్ కవర్లో ఆధార్ కార్డు, సర్టిఫికెట్లు. 7) చిల్లర నగదు.',
      ta: '72 மணி நேர அவசர கிட்டில் இருக்க வேண்டியவை: 1) குடிநீர்: நபருக்கு ஒரு நாளைக்கு 3-4 லிட்டர். 2) உணவு: சமைக்க தேவையில்லாத பொருட்கள் (பொரி, கடலை, பிஸ்கட், உலர் பழங்கள்). 3) முதலுதவி பெட்டி: பேண்டேஜ், டெட்டால், ஓஆர்எஸ், பாராசிட்டமால் மற்றும் அன்றாட மருந்துகள். 4) டார்ச் மற்றும் விசில். 5) பவர் பேங்க். 6) முக்கிய ஆவணங்கள்: ஜிப்லாக் பையில் ஆதார். 7) ரொக்கப் பணம்: சில்லறை ரூபாய் நோட்டுகள்.',
      hi: '72 घंटे की इमरजेंसी किट (Go-Bag) में: 1) पीने का पानी: प्रति व्यक्ति 3 से 4 लीटर प्रतिदिन। 2) खाद्य सामग्री: बिना पकाए खाई जाने वाली चीजें (भुने चने, बिस्कुट, चूड़ा/पोहा, गुड़, ड्राई फ्रूट्स)। 3) प्राथमिक चिकित्सा किट: पट्टियां, डेटॉल, ओआरएस पैकेट, पैरासिटामोल व जरूरी दवाइयां। 4) टॉर्च और सीटी। 5) पावर बैंक (फुल चार्ज)। 6) दस्तावेज: वाटरप्रूफ प्लास्टिक में आधार कार्ड। 7) नकदी: छोटे नोटों में कैश।'
    },
    actionSteps: {
      en: [
        'Pack 3 litres of drinking water per person per day.',
        'Store 3 days of non-perishable high-energy food.',
        'Include first aid box with ORS and 14 days of personal medications.',
        'Keep charged power bank, LED torch, whistle, and small cash notes.'
      ],
      te: [
        'మనిషికి రోజుకు 3 లీటర్ల చొప్పున తాగునీరు నిల్వ చేయండి.',
        '3 రోజులకు సరిపడా వేయించిన శనగలు, బిస్కెట్లు ఉంచండి.',
        'ఓఆర్ఎస్, రోజూ వాడే మందులతో ప్రథమ చికిత్స కిట్ పెట్టండి.',
        'ఫుల్ ఛార్జ్ పవర్ బ్యాంక్, టార్చ్ లైట్, విజిల్, నగదు సిద్ధంగా ఉంచండి.'
      ],
      ta: [
        'ஒருவருக்கு ஒரு நாளைக்கு 3 லிட்டர் குடிநீர் வீதம் பேக் செய்யவும்.',
        '3 நாட்களுக்கு கெட்டுப்போகாத உலர் உணவுகளை சேமிக்கவும்.',
        'ஓஆர்எஸ் மற்றும் அன்றாட மருந்துகளுடன் முதலுதவி பெட்டியை வைக்கவும்.',
        'பவர் பேங்க், டார்ச், விசில் மற்றும் சில்லறை பணத்தை கைவசம் வையுங்கள்.'
      ],
      hi: [
        'प्रति व्यक्ति 3 लीटर प्रतिदिन के हिसाब से पीने का पानी रखें।',
        '3 दिन के लिए बिना खराब होने वाला सूखा भोजन पैक करें।',
        'ओआरएस पैकेट, जरूरी दवाइयां और फर्स्ट एड बॉक्स रखें।',
        'फुल चार्ज पावर बैंक, एलईडी टॉर्च, सीटी और फुटकर नकदी रखें.'
      ]
    }
  },
  {
    id: 'kit-02',
    category: 'emergency_kits',
    intent: 'emergency_water_storage_calculation',
    questions: {
      en: 'Exactly how much water should I store for emergencies, and how long does it last?',
      te: 'అత్యవసర పరిస్థితుల కోసం ఎంత నీటిని నిల్వ ఉంచాలి? అది ఎంత కాలం తాజాగా ఉంటుంది?',
      ta: 'அவசர நிலைக்கு சரியாக எவ்வளவு தண்ணீர் சேமித்து வைக்க வேண்டும்? அது எவ்வளவு காலம் கெடாமல் இருக்கும்?',
      hi: 'आपातकाल के लिए प्रति व्यक्ति कितना पानी स्टोर करना चाहिए और यह कितने समय तक ठीक रहता है?'
    },
    keywords: {
      en: ['how much water store emergency', 'drinking water calculation days family', 'water storage rules disaster'],
      te: ['ఎమర్జెన్సీ కోసం ఎంత నీరు నిల్వ చేయాలి లెక్కింపు', 'తాగునీటి నిల్వ పరిమాణం'],
      ta: ['அவசர காலத்திற்கு எவ்வளவு தண்ணீர் சேமிக்க வேண்டும்', 'குடிநீர் சேமிப்பு அளவு'],
      hi: ['आपातकाल के लिए कितना पानी स्टोर करें गणना', 'पीने के पानी का भंडारण कितना जरूरी']
    },
    synonyms: {
      en: ['potable water reserve', 'litres per person emergency'],
      te: ['నీటి నిల్వ లెక్కింపు'],
      ta: ['குடிநீர் இருப்பு'],
      hi: ['पानी का कोटा']
    },
    answers: {
      en: 'NDMA and WHO recommend a minimum of 3 LITRES of clean water per person per day (4 litres in hot Indian summer). For 72 hours, a family of 4 needs 36 to 48 litres. Store in clean food-grade plastic or stainless steel containers in a cool dark spot, and refresh household tap water every 6 months.',
      te: 'ఎన్‌డీఎంఏ ప్రకారం ఒక మనిషికి రోజుకు కనీసం 3 లీటర్ల తాగునీరు అవసరం (వేసవిలో 4 లీటర్లు). 3 రోజుల కాలానికి 4 మంది ఉన్న కుటుంబానికి కనీసం 36 నుండి 48 లీటర్ల నీరు అవసరం. ఫుడ్ గ్రేడ్ క్యాన్లలో చల్లని ప్రదేశంలో ఉంచండి, ప్రతి 6 నెలలకు ఒకసారి నీటిని మార్చండి.',
      ta: 'ஒருவருக்கு ஒரு நாளைக்கு குறைந்தது 3 லிட்டர் குடிநீர் தேவை (கோடையில் 4 லிட்டர்). 3 நாட்களுக்கு 4 பேர் கொண்ட குடும்பத்திற்கு 36 முதல் 48 லிட்டர் தண்ணீர் தேவைப்படும். சுத்தமான பாத்திரங்களில் குளிர்ந்த இடத்தில் சேமித்து, ஆறு மாதங்களுக்கு ஒருமுறை தண்ணீரை மாற்றவும்.',
      hi: 'प्रति व्यक्ति प्रतिदिन कम से कम 3 लीटर साफ पानी जरूरी है (गर्मियों में 4 लीटर)। 3 दिनों के लिए 4 सदस्यों के परिवार को 36 से 48 लीटर पानी स्टोर करना चाहिए। साफ बर्तनों में ठंडी जगह रखें और हर 6 महीने में पानी बदलकर नया भरें।'
    },
    actionSteps: {
      en: [
        'Store 3 to 4 litres per person per day for at least 3 days.',
        'A family of 4 requires 36 to 48 litres total reserve.',
        'Store in clean food-grade containers away from heat.',
        'Replace stored household water every 6 months.'
      ],
      te: [
        'మనిషికి రోజుకు 3-4 లీటర్ల చొప్పున 3 రోజులకు నిల్వ చేయండి.',
        'నలుగురు సభ్యుల కుటుంబానికి 36 నుండి 48 లీటర్లు అవసరం.',
        'చల్లని ప్రదేశంలో ఫుడ్ గ్రేడ్ క్యాన్లలో దాచండి.',
        'ప్రతి 6 నెలలకు నిల్వ నీటిని మార్చండి.'
      ],
      ta: [
        'ஒரு நபருக்கு ஒரு நாளைக்கு 3-4 லிட்டர் வீதம் 3 நாட்களுக்கு சேமிக்கவும்.',
        '4 பேர் கொண்ட குடும்பத்திற்கு 36 முதல் 48 லிட்டர் இருப்பு தேவை.',
        'பாதுகாப்பான பாத்திரங்களில் குளிர்ந்த இடத்தில் வைக்கவும்.',
        '6 மாதங்களுக்கு ஒரு முறை தண்ணீரை மாற்றுங்கள்.'
      ],
      hi: [
        'प्रति व्यक्ति 3-4 लीटर प्रतिदिन के हिसाब से 3 दिन का स्टॉक रखें।',
        '4 सदस्यों के परिवार के लिए 36 से 48 लीटर पानी अनिवार्य है।',
        'साफ फूड-ग्रेड गैलन में ठंडी जगह पर रखें।',
        'हर 6 महीने में पानी बदलकर ताजा भरें।'
      ]
    }
  }
];

export const DISASTER_HELPLINES_QA: ChatbotQAPair[] = [
  {
    id: 'hlp-01',
    category: 'helplines',
    intent: 'national_112_helpline_explained',
    questions: {
      en: 'What is India’s 112 National Emergency Helpline and how does it work?',
      te: 'భారతదేశ 112 జాతీయ అత్యవసర హెల్ప్‌లైన్ ఏమిటి? అది ఎలా పనిచేస్తుంది?',
      ta: 'இந்தியாவின் 112 தேசிய அவசர உதவி எண் என்றால் என்ன? அது எவ்வாறு செயல்படுகிறது?',
      hi: 'भारत का 112 राष्ट्रीय आपातकालीन नंबर क्या है और यह कैसे काम करता है?'
    },
    keywords: {
      en: ['what is 112 emergency helpline india dial all in one', 'national emergency number 112', 'single emergency number india erss'],
      te: ['112 అత్యవసర నంబర్ భారతదేశం', 'అన్ని అత్యవసరాలకు 112 నంబర్'],
      ta: ['112 அவசர உதவி எண் இந்தியா அனைத்து அவசரநிலை', 'தேசிய அவசர எண் 112'],
      hi: ['112 आपातकालीन नंबर भारत डायल ऑल इन वन', 'राष्ट्रीय आपातकालीन हेल्पलाइन 112']
    },
    synonyms: {
      en: ['all-in-one emergency helpline', 'ERSS 112 system'],
      te: ['జాతీయ ఎమర్జెన్సీ నంబర్'],
      ta: ['அனைத்து அவசர உதவி எண்'],
      hi: ['एकीकृत आपातकालीन नंबर']
    },
    answers: {
      en: '112 is India’s unified pan-India Emergency Response Support System (ERSS). Dialing 112 immediately connects you to Police (100), Fire (101), Ambulance (108), and Disaster teams. It is free 24x7, supports regional languages, and connects even without SIM balance or cell service from your specific provider.',
      te: '112 అనేది భారతదేశపు ఏకీకృత జాతీయ అత్యవసర సహాయక వ్యవస్థ (ERSS). ఈ నంబర్‌కు కాల్ చేస్తే పోలీసులు (100), అగ్నిమాపక దళం (101), అంబులెన్స్ (108), విపత్తు బృందాలు అనుసంధానమవుతాయి. ఇది 24 గంటలూ ఉచితంగా పనిచేస్తుంది మరియు బ్యాలెన్స్ లేకపోయినా కాల్ కనెక్ట్ అవుతుంది.',
      ta: '112 என்பது இந்தியாவின் ஒருங்கிணைந்த அவசர உதவி எண் (ERSS). காவல்துறை (100), தீயணைப்பு (101), ஆம்புலன்ஸ் (108), பேரிடர் மீட்புப் படைகள் ஆகிய அனைத்தும் இணைக்கப்படும். இது 24 மணி நேரமும் இலவசமாக செயல்படும், போனில் பணம் இல்லாத போதும் அவசர அழைப்பு செல்லும்.',
      hi: '112 भारत का एकीकृत आपातकालीन नंबर (ERSS) है। इस पर कॉल करने से पुलिस (100), दमकल (101), एम्बुलेंस (108) और आपदा बल सभी से संपर्क होता है। यह 24 घंटे काम करता है और बैलेंस न होने पर भी 112 पर तुरंत कॉल लग जाती है।'
    },
    actionSteps: {
      en: [
        'Dial 112 for any life-threatening emergency across all Indian states.',
        'Integrates Police, Fire, Ambulance, and Disaster services into one call.',
        'Works free of charge without cellular balance or network lock.',
        'State your exact location, landmarks, and nature of hazard clearly.'
      ],
      te: [
        'భారతదేశంలో ప్రాణాంతక అత్యవసర పరిస్థితుల్లో 112 కు కాల్ చేయండి.',
        'పోలీస్, ఫైర్, అంబులెన్స్, డిజాస్టర్ సేవలన్నీ కలగలిసిన నంబర్.',
        'బ్యాలెన్స్ లేకపోయినా ఉచితంగా కాల్ వెళ్తుంది.',
        'మీ చిరునామా మరియు సమస్యను స్పష్టంగా చెప్పండి.'
      ],
      ta: [
        'இந்தியாவில் எந்தவொரு அவசர நிலைக்கும் 112 எண்ணை அழையுங்கள்.',
        'காவல்துறை, தீயணைப்பு, ஆம்புலன்ஸ் அனைத்தும் இணைந்த ஒரே எண்.',
        'போனில் பணம் இல்லாத போதும் இலவசமாக அழைப்பு செல்லும்.',
        'உங்கள் இருப்பிடம் மற்றும் விபத்தின் தன்மையை தெளிவாகக் கூறுங்கள்.'
      ],
      hi: [
        'भारत भर में किसी भी आपात स्थिति के लिए तुरंत 112 डायल करें।',
        'पुलिस, फायर, एम्बुलेंस और आपदा सेवा सबका एक ही नंबर है।',
        'बैलेंस न होने पर भी कॉल मुफ्त में तुरंत लग जाती है।',
        'अपनी सही लोकेशन और खतरे की जानकारी ऑपरेटर को स्पष्ट दें।'
      ]
    },
    emergencyHelplines: ['112']
  },
  {
    id: 'hlp-02',
    category: 'helplines',
    intent: 'ndma_disaster_helplines',
    questions: {
      en: 'What are the national and state disaster control room helpline numbers (NDMA / SDMA)?',
      te: 'జాతీయ మరియు రాష్ట్ర విపత్తు నియంత్రణ హెల్ప్‌లైన్ నంబర్లు (1078 / 1070 / 1077) ఏమిటి?',
      ta: 'தேசிய மற்றும் மாநில பேரிடர் கட்டுப்பாட்டு அறை உதவி எண்கள் (1078 / 1070 / 1077) யாவை?',
      hi: 'राष्ट्रीय और राज्य आपदा नियंत्रण कक्ष (NDMA / SDMA) के हेल्पलाइन नंबर क्या हैं?'
    },
    keywords: {
      en: ['ndma disaster helpline number national authority 1078 1070 1077', 'cyclone flood helpline number disaster control room'],
      te: ['ఎన్‌డీఎంఏ విపత్తు హెల్ప్‌లైన్ నంబర్ 1078 1070', 'విపత్తు సహాయక నంబర్లు'],
      ta: ['என்டிஎம்ஏ பேரிடர் உதவி எண் 1078 1070 1077'],
      hi: ['एनडीएमए आपदा हेल्पलाइन नंबर 1078 1070 1077', 'आपदा कंट्रोल रूम नंबर']
    },
    synonyms: {
      en: ['disaster management emergency numbers', 'SDMA SEOC phone number'],
      te: ['డిజాస్టర్ కంట్రోల్ రూమ్'],
      ta: ['பேரிடர் கட்டுப்பாட்டு அறை'],
      hi: ['आपदा नियंत्रण कक्ष']
    },
    answers: {
      en: 'Official Disaster Control Helplines: 1) NDMA NATIONAL HELPLINE: Dial 1078 (toll-free national disaster coordination and NDRF deployment). 2) STATE DISASTER HELPLINE: Dial 1070 (State Emergency Operation Centre). 3) DISTRICT DISASTER HELPLINE: Dial 1077 (District Collectorate for rescue boats, food, and shelters).',
      te: 'భారతదేశ అధికారిక విపత్తు నియంత్రణ నంబర్లు: 1) జాతీయ విపత్తు హెల్ప్‌లైన్ (NDMA): 1078 (టోల్-ఫ్రీ, NDRF బృందాల కోసం). 2) రాష్ట్ర విపత్తు హెల్ప్‌లైన్: 1070 (రాష్ట్ర కేంద్రం). 3) జిల్లా విపత్తు హెల్ప్‌లైన్: 1077 (కలెక్టరేట్ కంట్రోల్ రూమ్, సహాయక బోట్లు మరియు శిబిరాల కోసం).',
      ta: 'அதிகாரப்பூர்வ பேரிடர் கட்டுப்பாட்டு அறை எண்கள்: 1) தேசிய பேரிடர் உதவி எண் (NDMA): 1078 (தேசிய அளவிலான ஒருங்கிணைப்புக்கு). 2) மாநில பேரிடர் உதவி எண்: 1070 (மாநில அவசர கால மையம்). 3) மாவட்ட பேரிடர் உதவி எண்: 1077 (மாவட்ட ஆட்சியர் அலுவலகம், படகு மீட்பு மற்றும் முகாம்களுக்கு).',
      hi: 'भारत के आधिकारिक आपदा नियंत्रण कक्ष नंबर: 1) NDMA राष्ट्रीय हेल्पलाइन: 1078 (टोल-फ्री, एनडीआरएफ के लिए)। 2) राज्य आपदा नियंत्रण कक्ष: 1070 (राज्य इमरजेंसी ऑपरेशन सेंटर)। 3) जिला आपदा नियंत्रण कक्ष: 1077 (कलेक्टर ऑफिस कंट्रोल रूम - नावों और शिविरों के लिए)।'
    },
    actionSteps: {
      en: [
        'National Disaster Helpline: 1078',
        'State Disaster Control Room: 1070',
        'District Disaster Control Room: 1077',
        'Available 24/7 during cyclones, floods, and earthquakes.'
      ],
      te: [
        'జాతీయ విపత్తు హెల్ప్‌లైన్: 1078',
        'రాష్ట్ర విపత్తు కంట్రోల్ రూమ్: 1070',
        'జిల్లా విపత్తు కంట్రోల్ రూమ్: 1077',
        'తుఫానులు, వరదల్లో 24 గంటలూ అందుబాటులో ఉంటాయి.'
      ],
      ta: [
        'தேசிய பேரிடர் உதவி எண்: 1078',
        'மாநில பேரிடர் கட்டுப்பாட்டு அறை: 1070',
        'மாவட்ட பேரிடர் கட்டுப்பாட்டு அறை: 1077',
        'புயல் மற்றும் வெள்ளத்தின் போது 24 மணி நேரமும் இயங்கும்.'
      ],
      hi: [
        'राष्ट्रीय आपदा हेल्पलाइन: 1078',
        'राज्य आपदा कंट्रोल रूम: 1070',
        'जिला आपदा नियंत्रण कक्ष: 1077',
        'बाढ़ और चक्रवात के समय 24 घंटे चालू।'
      ]
    },
    emergencyHelplines: ['1078', '1070', '1077']
  },
  {
    id: 'hlp-03',
    category: 'helplines',
    intent: 'specialized_emergency_helplines',
    questions: {
      en: 'What are the essential emergency numbers in India for Ambulance, Fire, Coast Guard, Women, and Children?',
      te: 'అంబులెన్స్, అగ్నిమాపక, కోస్ట్ గార్డ్, మహిళలు, పిల్లల అత్యవసర నంబర్లు ఏవి?',
      ta: 'ஆம்புலன்ஸ், தீயணைப்பு, கடலோர காவல்படை, பெண்கள், குழந்தைகளுக்கான அவசர எண்கள் யாவை?',
      hi: 'एम्बुलेंस, फायर ब्रिगेड, कोस्ट गार्ड, महिला और बच्चों के आपातकालीन नंबर क्या हैं?'
    },
    keywords: {
      en: ['essential emergency numbers india ambulance 108 fire 101 coast guard 1554 childline 1098 women 1091', 'important emergency contact list'],
      te: ['ముఖ్యమైన భారతీయ అత్యవసర నంబర్లు అంబులెన్స్ 108 ఫైర్ 101 మహిళా 1091', 'చైల్డ్‌లైన్ 1098'],
      ta: ['முக்கிய அவசர எண்கள் பட்டியல் ஆம்புலன்ஸ் 108 தீயணைப்பு 101', 'குழந்தைகள் உதவி எண் 1098'],
      hi: ['महत्वपूर्ण आपातकालीन नंबर एम्बुलेंस 108 दमकल 101 महिला 1091', 'चाइल्डलाइन 1098 तटरक्षक 1554']
    },
    synonyms: {
      en: ['directory of emergency numbers india', 'paramedic fire rescue lines'],
      te: ['అత్యవసర డైరెక్టరీ'],
      ta: ['அவசர எண்கள்'],
      hi: ['हेल्पलाइन सूची']
    },
    answers: {
      en: 'Master Emergency Directory for India: 1) Medical Ambulance: 108 (free 24x7). 2) Fire & Rescue: 101. 3) Maritime Sea Rescue (Coast Guard): 1554. 4) Women in Distress Helpline: 1091 / 181. 5) Child Protection (Childline): 1098. 6) Railway Security / Distress: 139.',
      te: 'భారతదేశ ముఖ్యమైన అత్యవసర నంబర్లు: 1) మెడికల్ అంబులెన్స్: 108. 2) అగ్నిమాపక శాఖ (ఫైర్): 101. 3) ఇండియన్ కోస్ట్ గార్డ్ (సముద్ర రక్షణ): 1554. 4) మహిళా హెల్ప్‌లైన్: 1091 / 181. 5) చైల్డ్‌లైన్ (పిల్లల రక్షణ): 1098. 6) రైల్వే సహాయం: 139.',
      ta: 'முக்கிய அவசர எண்கள்: 1) ஆம்புலன்ஸ்: 108. 2) தீயணைப்புத்துறை: 101. 3) கடலோர காவல்படை (கடல் மீட்பு): 1554. 4) பெண்கள் உதவி எண்: 1091 / 181. 5) குழந்தைகள் உதவி (சைல்டுலைன்): 1098. 6) ரயில்வே அவசர எண்: 139.',
      hi: 'भारत के मुख्य आपातकालीन नंबर: 1) एम्बुलेंस: 108 (24 घंटे मुफ्त)। 2) फायर ब्रिगेड (दमकल): 101। 3) भारतीय तटरक्षक बल (समुद्री बचाव): 1554। 4) महिला हेल्पलाइन: 1091 / 181। 5) चाइल्डलाइन (बच्चों की सुरक्षा): 1098। 6) रेलवे सुरक्षा: 139।'
    },
    actionSteps: {
      en: [
        'Ambulance & Paramedic: 108 (Pregnancy & Delivery transit: 102)',
        'Fire Brigade & Building Trapped Victims: 101',
        'Indian Coast Guard Maritime Distress: 1554',
        'National Women Distress Helpline: 1091 or 181',
        'Child Protection Helpline (Childline): 1098',
        'Indian Railways Security & Accidents: 139'
      ],
      te: [
        'అంబులెన్స్: 108 (గర్భిణీల రవాణా: 102)',
        'అగ్నిమాపక శాఖ: 101',
        'ఇండియన్ కోస్ట్ గార్డ్: 1554',
        'మహిళల హెల్ప్‌లైన్: 1091 లేదా 181',
        'పిల్లల సంరక్షణ: 1098',
        'రైల్వే హెల్ప్‌లైన్: 139'
      ],
      ta: [
        'ஆம்புலன்ஸ்: 108 (பிரசவ உதவி: 102)',
        'தீயணைப்புத்துறை: 101',
        'கடலோர காவல்படை: 1554',
        'பெண்கள் உதவி எண்: 1091 அல்லது 181',
        'குழந்தைகள் உதவி (சைல்டுலைன்): 1098',
        'ரயில்வே அவசர எண்: 139'
      ],
      hi: [
        'एम्बुलेंस: 108 (गर्भवती महिलाओं के लिए: 102)',
        'फायर ब्रिगेड (दमकल): 101',
        'तटरक्षक बल (समुद्र में बचाव): 1554',
        'महिला हेल्पलाइन: 1091 या 181',
        'चाइल्डलाइन: 1098',
        'रेलवे हेल्पलाइन: 139'
      ]
    },
    emergencyHelplines: ['108', '101', '1554', '1091', '1098', '139', '112']
  }
];
