import type { UiLanguage } from './types';

export interface UiStrings {
  navQueue: string;
  navMap: string;
  navTrust: string;
  navSimulate: string;
  incomingMessages: string;
  liveIntake: string;
  demoModeFallback: string;
  tabSingle: string;
  tabMany: string;
  tabCsv: string;
  citizenMessageLabel: string;
  onePerLineLabel: string;
  voiceInput: string;
  listening: string;
  insertSample: string;
  dropCsv: string;
  csvHint: string;
  analyseMessages: string;
  analysing: string;
  queueStatePreview: string;
  sortedList: string;
  kanban: string;
  allPriorities: string;
  allStatuses: string;
  allLanguages: string;
  needsVerificationLabel: string;
  rejectedLabel: string;
  suggestedResponseTitle: string;
  suggestedResponseSub: string;
  confirmBtn: string;
  confirmedBtn: string;
  editBtn: string;
  rejectBtn: string;
  originalMessageMasked: string;
  locationUnknown: string;
  noIncidentsInQueue: string;
  noIncidentsInQueueDesc: string;
  extractorUnavailable: string;
  retryQueue: string;
  critical: string;
  high: string;
  medium: string;
  low: string;
  verifiedMapNote: string;
  verifiedIncidentsList: string;
  trustTitle: string;
  trustSubtitle: string;
  howMessageBecomesCard: string;
  safetyChecklist: string;
  recentAuditEntries: string;
  simTitle: string;
  simSubtitle: string;
  play: string;
  pause: string;
  reset: string;
  liveQueuePreview: string;
  keySystemMoments: string;
  footerNotice: string;
}

const EN: UiStrings = {
  navQueue: 'Queue',
  navMap: 'Verified Map',
  navTrust: 'Trust Panel',
  navSimulate: 'Simulate Night',
  incomingMessages: 'Incoming messages',
  liveIntake: 'Live Intake',
  demoModeFallback: 'Demo Mode · Fallback',
  tabSingle: 'Single',
  tabMany: 'Paste many',
  tabCsv: 'Upload CSV',
  citizenMessageLabel: 'Citizen message (HI / BN / EN / Mixed)',
  onePerLineLabel: 'One message per line',
  voiceInput: 'Voice input',
  listening: 'Listening…',
  insertSample: 'Insert sample',
  dropCsv: 'Drop CSV file here or browse',
  csvHint: 'Columns: timestamp, message, source_channel. Phone numbers auto-masked.',
  analyseMessages: 'Analyse messages',
  analysing: 'Analysing…',
  queueStatePreview: 'Queue state preview',
  sortedList: 'Sorted list',
  kanban: 'Kanban',
  allPriorities: 'All priorities',
  allStatuses: 'All statuses',
  allLanguages: 'All languages',
  needsVerificationLabel: 'Needs verification',
  rejectedLabel: 'Rejected',
  suggestedResponseTitle: 'Suggested response (not dispatched)',
  suggestedResponseSub: 'Advisory resource pairings for top-ranked incidents. Human operator coordinates dispatch externally.',
  confirmBtn: 'Confirm',
  confirmedBtn: 'Confirmed',
  editBtn: 'Edit',
  rejectBtn: 'Reject',
  originalMessageMasked: 'Original message (masked)',
  locationUnknown: 'Location unknown',
  noIncidentsInQueue: 'No incidents in queue',
  noIncidentsInQueueDesc: 'Paste citizen messages or upload a CSV on the left to extract and rank incidents.',
  extractorUnavailable: 'Extractor temporarily unavailable',
  retryQueue: 'Retry queue',
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  verifiedMapNote: 'Only human-verified incidents with a known location are shown.',
  verifiedIncidentsList: 'Verified & located incidents',
  trustTitle: 'Trust & Explainability Panel',
  trustSubtitle: 'How SahayQ structures messy citizen messages into ranked incident cards, what it refuses to guess, and how human operators retain final authority.',
  howMessageBecomesCard: 'How a message becomes a card',
  safetyChecklist: 'Safety & governance checklist',
  recentAuditEntries: 'Recent audit entries',
  simTitle: 'Replay a night of incoming messages',
  simSubtitle: 'Observe how SahayQ ranks, merges, isolates unknown locations, and flags prompt injections between 22:00 and 04:00 IST.',
  play: 'Play',
  pause: 'Pause',
  reset: 'Reset',
  liveQueuePreview: 'Live queue preview',
  keySystemMoments: 'Key system moments',
  footerNotice: 'SahayQ is a human-in-the-loop decision-support prototype. No automated dispatch is performed.',
};

const HI: UiStrings = {
  ...EN,
  navQueue: 'कतार',
  navMap: 'सत्यापित मानचित्र',
  navTrust: 'विश्वास पैनल',
  navSimulate: 'रात्रि सिमुलेशन',
  incomingMessages: 'आने वाले संदेश',
  liveIntake: 'लाइव इनटेक',
  demoModeFallback: 'डेमो मोड · फ़ॉलबैक',
  tabSingle: 'एक संदेश',
  tabMany: 'कई संदेश',
  tabCsv: 'CSV अपलोड',
  citizenMessageLabel: 'नागरिक संदेश (HI / BN / EN / Mixed)',
  onePerLineLabel: 'प्रति पंक्ति एक संदेश',
  voiceInput: 'वॉइस इनपुट',
  listening: 'सुन रहा है…',
  insertSample: 'नमूना डालें',
  dropCsv: 'CSV फ़ाइल यहाँ छोड़ें या चुनें',
  analyseMessages: 'संदेश विश्लेषण करें',
  analysing: 'विश्लेषण हो रहा है…',
  queueStatePreview: 'कतार स्थिति पूर्वावलोकन',
  sortedList: 'क्रमबद्ध सूची',
  kanban: 'कानबान',
  allPriorities: 'सभी प्राथमिकताएँ',
  allStatuses: 'सभी स्थितियाँ',
  allLanguages: 'सभी भाषाएँ',
  needsVerificationLabel: 'सत्यापन आवश्यक',
  rejectedLabel: 'अस्वीकृत',
  suggestedResponseTitle: 'सुझावित प्रतिक्रिया (प्रेषित नहीं)',
  suggestedResponseSub: 'शीर्ष घटनाओं के लिए सलाहकार संसाधन सुझाव। अंतिम निर्णय मानव ऑपरेटर का है।',
  confirmBtn: 'पुष्टि करें',
  confirmedBtn: 'पुष्ट',
  editBtn: 'संपादित करें',
  rejectBtn: 'अस्वीकार',
  originalMessageMasked: 'मूल संदेश (मास्क किया गया)',
  locationUnknown: 'Location unknown',
  noIncidentsInQueue: 'कतार में कोई घटना नहीं',
  retryQueue: 'पुनः प्रयास करें',
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  verifiedMapNote: 'केवल ज्ञात स्थान वाली मानव-सत्यापित घटनाएँ दिखाई जाती हैं।',
  verifiedIncidentsList: 'सत्यापित और स्थित घटनाएँ',
  trustTitle: 'विश्वास एवं पारदर्शिता पैनल',
  howMessageBecomesCard: 'संदेश से कार्ड बनने की प्रक्रिया',
  safetyChecklist: 'सुरक्षा एवं शासन जांचसूची',
  recentAuditEntries: 'हालिया ऑडिट प्रविष्टियाँ',
  simTitle: 'रात भर के संदेशों का रीप्ले',
  play: 'चलाएं',
  pause: 'रोकें',
  reset: 'रीसेट',
  liveQueuePreview: 'लाइव कतार पूर्वावलोकन',
  keySystemMoments: 'मुख्य सिस्टम क्षण',
};

const BN: UiStrings = {
  ...EN,
  navQueue: 'কিউ',
  navMap: 'যাচাইকৃত মানচিত্র',
  navTrust: 'ট্রাস্ট প্যানেল',
  navSimulate: 'রাতের সিমুলেশন',
  incomingMessages: 'আগত বার্তা',
  liveIntake: 'লাইভ ইনটেক',
  demoModeFallback: 'ডেমো মোড · ফলব্যাক',
  tabSingle: 'একক',
  tabMany: 'একাধিক',
  tabCsv: 'CSV আপলোড',
  citizenMessageLabel: 'নাগরিক বার্তা (HI / BN / EN / Mixed)',
  onePerLineLabel: 'প্রতি লাইনে একটি বার্তা',
  voiceInput: 'ভয়েস ইনপুট',
  listening: 'শুনছে…',
  insertSample: 'নমুনা দিন',
  dropCsv: 'এখানে CSV ফাইল দিন বা বাছাই করুন',
  analyseMessages: 'বার্তা বিশ্লেষণ করুন',
  analysing: 'বিশ্লেষণ চলছে…',
  queueStatePreview: 'কিউ স্টেট প্রিভিউ',
  sortedList: 'সাজানো তালিকা',
  kanban: 'কানবান',
  allPriorities: 'সব অগ্রাধিকার',
  allStatuses: 'সব অবস্থা',
  allLanguages: 'সব ভাষা',
  needsVerificationLabel: 'যাচাই প্রয়োজন',
  rejectedLabel: 'বাতিল',
  suggestedResponseTitle: 'প্রস্তাবিত সহায়তা (প্রেরিত নয়)',
  suggestedResponseSub: 'শীর্ষ ঘটনার জন্য পরামর্শমূলক দল। চূড়ান্ত সিদ্ধান্ত মানব অপারেটরের।',
  confirmBtn: 'নিশ্চিত করুন',
  confirmedBtn: 'নিশ্চিত',
  editBtn: 'সম্পাদনা',
  rejectBtn: 'বাতিল',
  originalMessageMasked: 'মূল বার্তা (মাস্ক করা)',
  locationUnknown: 'Location unknown',
  noIncidentsInQueue: 'কিউতে কোনো ঘটনা নেই',
  retryQueue: 'আবার চেষ্টা করুন',
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  verifiedMapNote: 'শুধুমাত্র জানা অবস্থানসহ মানব-যাচাইকৃত ঘটনা দেখানো হয়েছে।',
  verifiedIncidentsList: 'যাচাইকৃত ও অবস্থানযুক্ত ঘটনা',
  trustTitle: 'ট্রাস্ট ও ব্যাখ্যা প্যানেল',
  howMessageBecomesCard: 'বার্তা যেভাবে কার্ডে পরিণত হয়',
  safetyChecklist: 'নিরাপত্তা ও নীতিমালা তালিকা',
  recentAuditEntries: 'সাম্প্রতিক অডিট লগ',
  simTitle: 'এক রাতের আগত বার্তার রিপ্লে',
  play: 'চালু করুন',
  pause: 'বিরতি',
  reset: 'রিসেট',
  liveQueuePreview: 'লাইভ কিউ প্রিভিউ',
  keySystemMoments: 'গুরুত্বপূর্ণ সিস্টেম মুহূর্ত',
};

export const I18N_DICTIONARY: Record<UiLanguage, UiStrings> = {
  EN,
  HI,
  BN,
};
