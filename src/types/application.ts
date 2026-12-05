export type Salutation = 'श्री.' | 'सौ.' | 'श्रीमती';
export type SeasonType = 'खरीप' | 'रब्बी' | 'उन्हाळी';
export type MemberStatus = 'असून' | 'नसून';
export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface LandRecord {
  serialNo: number;
  waterSource: string;
  gateNumber: string;
  surveyGatNumber: string;
  totalAreaHectare: string;
  totalAreaAre: string;
  possessionAreaHectare: string;
  possessionAreaAre: string;
  cropName: string;
  demandAreaHectare: string;
  demandAreaAre: string;
  remarks: string;
}

export interface WaterApplicationFormData {
  salutation: Salutation;
  applicantName: string;
  villageAddress: string;
  mobile: string;
  memberNumber: string;
  distributionNumber: string;
  outletNumber: string;
  dob: string; // YYYY-MM-DD from date input
  aadhaar: string; // 12 digits
  applicationDate: string; // YYYY-MM-DD from date input
  season: SeasonType;
  memberStatus: MemberStatus;
  landRecords: LandRecord[];
  applicantRemarks: string;
  consentAccepted: boolean;
}

export interface InstitutionSettings {
  fixedPrintedDate: string;
  seasonYear: string;
  defaultSeason: SeasonType;
  distributionNumber: string;
  registrationLine: string;
  whatsappNumber: string;
  applicationPrefix: string;
  retentionDays: number;
  updatedAt?: string;
}

export interface RotationSchedule {
  startDate: string; // YYYY-MM-DD (Asia/Kolkata)
  startTime: string; // HH:mm (24h, Asia/Kolkata)
  endDate: string; // YYYY-MM-DD (Asia/Kolkata)
  endTime: string; // HH:mm (24h, Asia/Kolkata)
  updatedAt?: string;
}

export interface InstitutionVideo {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  displayOrder: number;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export type WhatsAppDeliveryStatus = 'accepted' | 'sent' | 'delivered' | 'read' | 'failed';

export interface WhatsAppDeliveryRecord {
  id: string;
  applicationNumber: string;
  applicantName: string;
  recipientNumber: string;
  messageId: string;
  status: WhatsAppDeliveryStatus;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminSessionState {
  token: string;
  username: string;
  mustChangePassword: boolean;
}

export interface ReceiptData {
  applicationNumber: string;
  applicantName: string;
  distributionNumber: string;
  applicationDate: string; // DD/MM/YYYY
  season: SeasonType;
  seasonYear: string;
  demandArea: string;
  gatNumbers: string;
  remarks: string;
}

export interface StoredApplicationRecord {
  id: string;
  applicationNumber: string;
  salutation: Salutation;
  applicantName: string;
  villageAddress: string;
  mobile: string;
  memberNumber: string;
  distributionNumber: string;
  outletNumber: string;
  dobEncrypted: string;
  aadhaarEncrypted: string;
  aadhaarMasked: string;
  applicationDate: string; // DD/MM/YYYY
  fixedPrintedDate: string;
  season: SeasonType;
  seasonYear: string;
  memberStatus: MemberStatus;
  landRecords: LandRecord[];
  totalDemandArea: string;
  gatNumbersSummary: string;
  applicantRemarks: string;
  officeRemarks: string;
  status: ApplicationStatus;
  consentAccepted: boolean;
  submittedIsoDate: string; // YYYY-MM-DD
  createdAtIso: string;
}

export interface ValidationErrors {
  applicantName?: string;
  villageAddress?: string;
  mobile?: string;
  distributionNumber?: string;
  dob?: string;
  aadhaar?: string;
  applicationDate?: string;
  landRecords?: string;
  consentAccepted?: string;
}

export const OFFICIAL_WHATSAPP_NUMBER = '7588529180';

export const DEFAULT_INSTITUTION_SETTINGS: InstitutionSettings = {
  fixedPrintedDate: '25/02/2020',
  seasonYear: '२०२५ / २०२६',
  defaultSeason: 'खरीप',
  distributionNumber: '11',
  registrationLine: 'र. नं. जा. पा. वी / नानऊ / पावासं / 01 सन 20-20',
  whatsappNumber: OFFICIAL_WHATSAPP_NUMBER,
  applicationPrefix: 'SVPVS',
  retentionDays: 365,
};

export const EMPTY_ROTATION_SCHEDULE: RotationSchedule = {
  startDate: '',
  startTime: '',
  endDate: '',
  endTime: '',
};

export type PanVisibilityMode = 'masked' | 'hidden' | 'full';

export interface BankDetailsConfig {
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  bankName: string;
  branchName: string;
  showBankSection: boolean;
  panVisibility: PanVisibilityMode;
  panDocumentPath: string; // Internal server path or default bundled ref; never leaked publicly when masked/hidden
  transferDocumentUrl: string;
  showTransferDocument: boolean;
  updatedAt?: string;
}

export interface PublicBankDetails {
  accountHolderName: string;
  accountNumber: string;
  ifscCode: string;
  bankName: string;
  branchName: string;
  showBankSection: boolean;
  panVisibility: PanVisibilityMode;
  panPublicImageUrl: string; // Points strictly to /api/public/documents/pan?v=... or empty when hidden
  transferDocumentUrl: string;
  showTransferDocument: boolean;
  updatedAt?: string;
}

export interface FounderInstitutionProfile {
  founderName: string;
  founderPhotoUrl: string;
  institutionName: string;
  establishmentDate: string;
  location: string;
  introduction: string;
  history: string;
  objectives: string[];
  chairmanName: string;
  chairmanPhotoUrl: string;
  committeeInfo: string;
  updatedAt?: string;
}

export const DEFAULT_PAN_SOURCE_PATH =
  'public/assets/aistudio/Screenshot_2026_1205_144136_1e7c5fee.png';
export const DEFAULT_TRANSFER_DOC_URL =
  '/assets/aistudio/Screenshot_2026_1205_144157_0c6599cd.png';
export const DEFAULT_FOUNDER_PHOTO_URL =
  '/assets/aistudio/IMG-20261205-WA0000_68ca62a8.jpg';

export const DEFAULT_BANK_DETAILS: BankDetailsConfig = {
  accountHolderName: 'स्वामी विवेकानंद पाणी वापर संस्था',
  accountNumber: '3840729274',
  ifscCode: 'CBIN0281383',
  bankName: '',
  branchName: '',
  showBankSection: true,
  panVisibility: 'masked',
  panDocumentPath: DEFAULT_PAN_SOURCE_PATH,
  transferDocumentUrl: DEFAULT_TRANSFER_DOC_URL,
  showTransferDocument: true,
};

export const DEFAULT_PUBLIC_BANK_DETAILS: PublicBankDetails = {
  accountHolderName: DEFAULT_BANK_DETAILS.accountHolderName,
  accountNumber: DEFAULT_BANK_DETAILS.accountNumber,
  ifscCode: DEFAULT_BANK_DETAILS.ifscCode,
  bankName: '',
  branchName: '',
  showBankSection: true,
  panVisibility: 'masked',
  panPublicImageUrl: '/api/public/documents/pan',
  transferDocumentUrl: DEFAULT_TRANSFER_DOC_URL,
  showTransferDocument: true,
};

export const DEFAULT_FOUNDER_PROFILE: FounderInstitutionProfile = {
  founderName: 'भाऊसाहेब रावसाहेब थोटे',
  founderPhotoUrl: DEFAULT_FOUNDER_PHOTO_URL,
  institutionName: 'स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरी',
  establishmentDate: '25 फेब्रुवारी 2020 | कायदा 2005',
  location: 'विहामांडवा/हिरडपुरी, ता. पैठण, जि. छत्रपती संभाजीनगर, महाराष्ट्र.',
  introduction:
    'शेतकऱ्यांच्या सिंचनाच्या गरजा नियोजनबद्ध, न्याय्य आणि पारदर्शक पद्धतीने पूर्ण करण्यासाठी भाऊसाहेब रावसाहेब थोटे यांनी 25 फेब्रुवारी 2020 रोजी स्वामी विवेकानंद पाणी वापर संस्था विहामंडवा/हिरडपुरीची स्थापना केली. ही संस्था विहामांडवा व हिरडपुरी परिसरातील सभासद शेतकऱ्यांमध्ये समन्वय व सहकार्य वाढवून शेतीसाठी वेळेवर पाणी उपलब्ध करून देण्याचे महत्त्वाचे कार्य करत आहे.',
  history:
    'जायकवाडी पाटबंधारे विभाग, नाथ नगर (उत्तर), पैठण यांच्या समन्वयाने व अधिकृत हस्तांतरण प्रक्रिया पूर्ण करून संस्थेने वितरिका क्रमांक ११ वरील सिंचन व्यवस्थापनाची जबाबदारी स्वीकारली. पाणी आवर्तनाचे अचूक नियोजन, कालव्यांची स्वच्छता आणि शेतकऱ्यांच्या ऑनलाइन पाणी मागणी अर्जांद्वारे ग्रामीण भागातील शेती विकासासाठी संस्था सातत्याने योगदान देत आहे.',
  objectives: [
    'शेतकऱ्यांना पाणी व्यवस्थापनासाठी प्रत्यक्ष मदत व मार्गदर्शन करणे.',
    'शेतीसाठी पाण्याचे योग्य, न्याय्य आणि वेळेवर नियोजन करणे.',
    'सभासद शेतकऱ्यांमध्ये समन्वय, सहकार्य व पारदर्शकता वाढवणे.',
    'वितरिका व सिंचन व्यवस्थेचे सुयोग्य नियोजन, देखभाल व व्यवस्थापन करणे.',
    'ग्रामीण भागातील शाश्वत शेती विकासासाठी संस्थेच्या माध्यमातून योगदान देणे.',
  ],
  chairmanName: '',
  chairmanPhotoUrl: '',
  committeeInfo: '',
};

