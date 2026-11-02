// Mock open-tender feed — matches production OpenTender shape from
// frontend/lib/search-austender-atm.ts
// Close dates are staggered so all urgency states render in the UI.

export interface OpenTender {
  sourceId: string;
  title: string;
  agency: string;
  category: string;
  closeDate: string; // ISO 8601
  sourceUrl: string;
  description: string;
  lastUpdated: string;
}

function futureDate(days: number, hours = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(d.getHours() + hours);
  return d.toISOString();
}

function pastDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export const openTenders: OpenTender[] = [
  {
    sourceId: 'CN5001100',
    title: 'Enterprise AI/ML Platform',
    agency: 'Services Australia',
    category: 'Information and Communications Technology',
    closeDate: futureDate(2, 4),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5001100',
    description: 'Design and implementation of an enterprise-grade AI/ML platform for predictive analytics, natural language processing and computer vision capabilities.',
    lastUpdated: pastDate(1),
  },
  {
    sourceId: 'CN5001200',
    title: 'Cloud Security Posture Management',
    agency: 'ATO',
    category: 'Information and Communications Technology',
    closeDate: futureDate(14),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5001200',
    description: 'CSPM solution for continuous cloud security monitoring, compliance automation and threat detection across multi-cloud environments.',
    lastUpdated: pastDate(2),
  },
  {
    sourceId: 'CN5001300',
    title: 'Government Service Delivery Portal',
    agency: 'Service NSW',
    category: 'Information and Communications Technology',
    closeDate: futureDate(5),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5001300',
    description: 'Development of a unified citizen service delivery portal with identity verification, document management and case tracking.',
    lastUpdated: pastDate(1),
  },
  {
    sourceId: 'CN5001400',
    title: 'Enterprise Data Lake & Analytics Platform',
    agency: 'Department of Industry',
    category: 'Information and Communications Technology',
    closeDate: futureDate(21),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5001400',
    description: 'Implementation of a scalable data lake architecture with real-time analytics, BI dashboards and self-service data access.',
    lastUpdated: pastDate(3),
  },
  {
    sourceId: 'CN5002100',
    title: 'Electronic Medical Records (EMR) System',
    agency: 'QLD Health',
    category: 'Health',
    closeDate: futureDate(1, 8),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5002100',
    description: 'State-wide electronic medical records system implementation across 25 public hospitals including interoperability with GP and pharmacy systems.',
    lastUpdated: pastDate(1),
  },
  {
    sourceId: 'CN5002200',
    title: 'Telehealth Platform Expansion',
    agency: 'WA Country Health Service',
    category: 'Health',
    closeDate: futureDate(10),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5002200',
    description: 'Expansion of existing telehealth platform to support remote patient monitoring, virtual consultations and integrated diagnostics.',
    lastUpdated: pastDate(2),
  },
  {
    sourceId: 'CN5002300',
    title: 'Medical Imaging AI Solution',
    agency: 'NSW Health Pathology',
    category: 'Health',
    closeDate: futureDate(18),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5002300',
    description: 'AI-powered medical imaging analysis platform for radiology departments, supporting detection and diagnosis across X-ray, MRI and CT modalities.',
    lastUpdated: pastDate(4),
  },
  {
    sourceId: 'CN5003100',
    title: 'Major Road Upgrade — Pacific Highway Section',
    agency: 'Transport for NSW',
    category: 'Works',
    closeDate: futureDate(45),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5003100',
    description: 'Design and construction of 12km highway upgrade including bridge widening, intersection improvements, noise barriers and cycling infrastructure.',
    lastUpdated: pastDate(5),
  },
  {
    sourceId: 'CN5003200',
    title: 'Regional Hospital Redevelopment',
    agency: 'VIC Health Infrastructure',
    category: 'Works',
    closeDate: futureDate(30),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5003200',
    description: 'Design and construction of a new 150-bed regional hospital with emergency department, surgical suites, maternity ward and mental health unit.',
    lastUpdated: pastDate(6),
  },
  {
    sourceId: 'CN5003300',
    title: 'Public Housing Development — Stage 3',
    agency: 'Housing NSW',
    category: 'Works',
    closeDate: futureDate(6),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5003300',
    description: 'Construction of 250 new social and affordable housing dwellings including community spaces, landscaping and sustainable building features.',
    lastUpdated: pastDate(2),
  },
  {
    sourceId: 'CN5004100',
    title: 'Secure Communications System',
    agency: 'Department of Defence',
    category: 'Defence',
    closeDate: futureDate(60),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5004100',
    description: 'Design and delivery of a hardened military-grade secure communications system for deployed forces with satellite backhaul and mesh networking capabilities.',
    lastUpdated: pastDate(7),
  },
  {
    sourceId: 'CN5004200',
    title: 'Cyber Threat Intelligence Platform',
    agency: 'Australian Signals Directorate',
    category: 'Defence',
    closeDate: futureDate(4),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5004200',
    description: 'Advanced cyber threat intelligence platform with automated threat detection, SOC integration and cross-government information sharing capabilities.',
    lastUpdated: pastDate(1),
  },
  {
    sourceId: 'CN5005100',
    title: 'School Digital Infrastructure Program',
    agency: 'NSW Department of Education',
    category: 'Education',
    closeDate: futureDate(12),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5005100',
    description: 'Upgrade of digital infrastructure across 200+ public schools including high-speed broadband, campus Wi-Fi, device management and cybersecurity baseline implementation.',
    lastUpdated: pastDate(3),
  },
  {
    sourceId: 'CN5005200',
    title: 'Online Learning Management System',
    agency: 'TAFE NSW',
    category: 'Education',
    closeDate: futureDate(8),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5005200',
    description: 'Implementation of a unified learning management system for TAFE and vocational training providers supporting competency-based assessment and micro-credentialing.',
    lastUpdated: pastDate(2),
  },
  {
    sourceId: 'CN5006100',
    title: 'Smart Ticketing System — Regional Rail',
    agency: 'Transport for NSW',
    category: 'Transport',
    closeDate: futureDate(25),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5006100',
    description: 'Implementation of contactless smart ticketing across regional rail networks including account-based ticketing, fare compliance and real-time passenger information.',
    lastUpdated: pastDate(4),
  },
  {
    sourceId: 'CN5006200',
    title: 'Electric Bus Fleet Procurement',
    agency: 'Transit Australia',
    category: 'Transport',
    closeDate: futureDate(50),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5006200',
    description: 'Supply of 100 electric buses with charging infrastructure, depot upgrades and 5-year maintenance agreement for zero-emission public transport transition.',
    lastUpdated: pastDate(5),
  },
  {
    sourceId: 'CN5006300',
    title: 'Intelligent Transport System',
    agency: 'VicRoads',
    category: 'Transport',
    closeDate: futureDate(3, 6),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5006300',
    description: 'AI-powered traffic management system including adaptive traffic signals, incident detection and corridor optimisation for major metropolitan road network.',
    lastUpdated: pastDate(1),
  },
  {
    sourceId: 'CN5007100',
    title: 'Solar Farm Development — Regional NSW',
    agency: 'NSW Energy Corporation',
    category: 'Energy',
    closeDate: futureDate(90),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5007100',
    description: 'Design, construction and 20-year operation of a 100MW solar farm with battery storage, grid connection and community benefit scheme.',
    lastUpdated: pastDate(8),
  },
  {
    sourceId: 'CN5007200',
    title: 'Smart Meter Rollout — Phase 4',
    agency: 'Ausgrid',
    category: 'Energy',
    closeDate: futureDate(15),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5007200',
    description: 'Supply and installation of 500,000 smart electricity meters including communications module, data platform integration and consumer portal.',
    lastUpdated: pastDate(3),
  },
  {
    sourceId: 'CN5008100',
    title: 'Organisational Change Management',
    agency: 'Department of Finance',
    category: 'Services',
    closeDate: futureDate(9),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5008100',
    description: 'Change management services for a major government digital transformation program spanning 5 departments, 3,000+ staff and 18-month implementation timeline.',
    lastUpdated: pastDate(2),
  },
  {
    sourceId: 'CN5008200',
    title: 'Procurement Process Optimisation',
    agency: 'QLD Government',
    category: 'Services',
    closeDate: futureDate(22),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5008200',
    description: 'Strategic review and optimisation of procurement processes including category management strategy, supplier relationship framework and technology recommendation.',
    lastUpdated: pastDate(4),
  },
  {
    sourceId: 'CN5008300',
    title: 'Financial Modelling & Audit Services',
    agency: 'NSW Treasury',
    category: 'Services',
    closeDate: futureDate(40),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5008300',
    description: 'Financial modelling, independent audit and assurance services for infrastructure projects over $50M including cost-benefit analysis and risk assessment.',
    lastUpdated: pastDate(5),
  },
  {
    sourceId: 'CN5009100',
    title: 'Cybersecurity Assessment and Penetration Testing Services',
    agency: 'NSW Department of Customer Service',
    category: 'Services',
    closeDate: futureDate(1, 2),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5009100',
    description: 'Provision of comprehensive cybersecurity assessment, vulnerability scanning, and penetration testing services for critical government infrastructure across New South Wales state agencies.',
    lastUpdated: pastDate(1),
  },
  {
    sourceId: 'CN5009200',
    title: 'Digital Transformation Strategy & Implementation',
    agency: 'VIC Department of Premier and Cabinet',
    category: 'Services',
    closeDate: futureDate(11),
    sourceUrl: 'https://www.tenders.gov.au/atm/show/?ATMId=CN5009200',
    description: 'End-to-end digital transformation services including legacy system modernisation, cloud migration strategy, and change management for Victorian government departments.',
    lastUpdated: pastDate(2),
  },
];

// Normalised category slugs for UI filtering
export const categoryMeta: Record<string, { name: string; color: string }> = {
  'information and communications technology': { name: 'ICT & Technology', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  'health': { name: 'Healthcare & Medical', color: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300' },
  'works': { name: 'Construction & Infrastructure', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300' },
  'defence': { name: 'Defence & Security', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  'education': { name: 'Education & Training', color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' },
  'transport': { name: 'Transport & Logistics', color: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300' },
  'energy': { name: 'Energy & Environment', color: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' },
  'services': { name: 'Consulting & Professional Services', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300' },
};
