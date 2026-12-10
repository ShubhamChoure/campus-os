import {
  MAHARASHTRA_EXPANSION_COLLEGES,
  enrichMaharashtraCollege,
  type MaharashtraRegion,
} from './maharashtra-colleges';

export interface College {
  id: string;
  dteCode?: string;
  name: string;
  city: string;
  district?: string;
  region?: MaharashtraRegion;
  university?: string;
  type: 'Private' | 'Government' | 'Autonomous';
  branches: string[];
  fees: number; // annual in INR
  rating: number; // out of 5
  realityScore: number; // out of 100
  matchPercent?: number;
  tier: 'Dream' | 'Target' | 'Safe';
  placementRate: number; // percentage
  avgPackage: number; // LPA
  highestPackage: number; // LPA
  campusSize: string; // e.g. '25 acres'
  naacGrade: string;
  established: number;
  studentCount: number;
  facultyCount: number;
  image: string; // placeholder URL
}

export interface Club {
  id: string;
  name: string;
  category: 'Technical' | 'Cultural' | 'Sports' | 'Social';
  members: number;
  description: string;
  icon: string; // emoji
  nextEvent?: string;
  nextEventDate?: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: 'Infrastructure' | 'Academic' | 'Hostel' | 'Canteen' | 'Transport' | 'Other';
  status: 'Open' | 'In Progress' | 'Resolved';
  upvotes: number;
  date: string;
  assignedTo?: string;
}

export interface Skill {
  id: string;
  name: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  category: string;
}

export interface Opportunity {
  id: string;
  title: string;
  description: string;
  skillRequired: string;
  reward: string;
  postedBy: string;
  deadline: string;
  type: 'Freelance' | 'Internship' | 'Project' | 'Workshop';
}

export interface Event {
  id: string;
  name: string;
  time: string;
  icon: string;
  club: string;
  location: string;
}

export interface Review {
  id: string;
  collegeId?: string;
  author: string;
  year: string;
  rating: number;
  text: string;
  verified: boolean;
}

const CORE_DTE_CODES: Record<string, { dteCode: string; district?: string; university?: string }> = {
  coep: { dteCode: '6006', district: 'Pune', university: 'Autonomous / National / Deemed University' },
  vjti: { dteCode: '3012', district: 'Mumbai', university: 'University of Mumbai' },
  pict: { dteCode: '6271', district: 'Pune', university: 'Savitribai Phule Pune University (SPPU)' },
  'mit-wpu': { dteCode: '6147', district: 'Pune', university: 'Autonomous / National / Deemed University' },
  vit: { dteCode: '6273', district: 'Pune', university: 'Savitribai Phule Pune University (SPPU)' },
  walchand: { dteCode: '6007', district: 'Sangli', university: 'Shivaji University, Kolhapur' },
  rait: { dteCode: '3189', district: 'Thane', university: 'Autonomous / National / Deemed University' },
  gcoen: { dteCode: '4004', district: 'Nagpur', university: 'Rashtrasant Tukadoji Maharaj Nagpur University (RTMNU)' },
  'vnit-nagpur': { dteCode: '4001', district: 'Nagpur', university: 'Autonomous / National / Deemed University' },
  'ict-mumbai': { dteCode: '3036', district: 'Mumbai', university: 'Autonomous / National / Deemed University' },
  'spit-mumbai': { dteCode: '3215', district: 'Mumbai Suburban', university: 'University of Mumbai' },
  'djsce-mumbai': { dteCode: '3199', district: 'Mumbai Suburban', university: 'University of Mumbai' },
  'pccoe-pune': { dteCode: '6175', district: 'Pune', university: 'Savitribai Phule Pune University (SPPU)' },
  'cummins-pune': { dteCode: '6276', district: 'Pune', university: 'Savitribai Phule Pune University (SPPU)' },
  'kjsce-mumbai': { dteCode: '3181', district: 'Mumbai Suburban', university: 'Autonomous / National / Deemed University' },
  'rcoem-nagpur': { dteCode: '4115', district: 'Nagpur', university: 'Autonomous / National / Deemed University' },
  'geca-aurangabad': { dteCode: '2008', district: 'Chhatrapati Sambhajinagar', university: 'Dr. Babasaheb Ambedkar Marathwada University (Dr. BAMU)' },
  'gcoea-amravati': { dteCode: '1002', district: 'Amravati', university: 'Sant Gadge Baba Amravati University (SGBAU)' },
  'sggs-nanded': { dteCode: '2020', district: 'Nanded', university: 'Swami Ramanand Teerth Marathwada University (SRTMUN)' },
  'dypcoe-akurdi': { dteCode: '6272', district: 'Pune', university: 'Savitribai Phule Pune University (SPPU)' },
  'ycce-nagpur': { dteCode: '4167', district: 'Nagpur', university: 'Rashtrasant Tukadoji Maharaj Nagpur University (RTMNU)' },
  'kkwagh-nashik': { dteCode: '5121', district: 'Nashik', university: 'Savitribai Phule Pune University (SPPU)' },
  'tsec-mumbai': { dteCode: '3182', district: 'Mumbai Suburban', university: 'University of Mumbai' },
  'crce-mumbai': { dteCode: '3184', district: 'Mumbai Suburban', university: 'University of Mumbai' },
  'fcrit-navimumbai': { dteCode: '3194', district: 'Thane', university: 'University of Mumbai' },
  'scoe-pune': { dteCode: '6177', district: 'Pune', university: 'Savitribai Phule Pune University (SPPU)' },
  'kit-kolhapur': { dteCode: '6267', district: 'Kolhapur', university: 'Shivaji University, Kolhapur' },
  'terna-navimumbai': { dteCode: '3190', district: 'Thane', university: 'University of Mumbai' },
  'sit-lonavala': { dteCode: '6185', district: 'Pune', university: 'Savitribai Phule Pune University (SPPU)' },
  'aissms-pune': { dteCode: '6278', district: 'Pune', university: 'Savitribai Phule Pune University (SPPU)' },
};

const coreColleges: College[] = [
  {
    id: 'coep',
    name: 'COEP Technological University',
    city: 'Pune',
    type: 'Government',
    branches: ['Computer Engineering', 'Mechanical', 'Civil', 'E&TC', 'Electrical'],
    fees: 90000,
    rating: 4.8,
    realityScore: 95,
    matchPercent: 98,
    tier: 'Dream',
    placementRate: 95,
    avgPackage: 11.5,
    highestPackage: 50.5,
    campusSize: '36 acres',
    naacGrade: 'A+',
    established: 1854,
    studentCount: 4500,
    facultyCount: 300,
    image: 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'vjti',
    name: 'VJTI Mumbai',
    city: 'Mumbai',
    type: 'Government',
    branches: ['Computer Engineering', 'IT', 'Mechanical', 'Electrical'],
    fees: 85000,
    rating: 4.7,
    realityScore: 92,
    matchPercent: 95,
    tier: 'Dream',
    placementRate: 94,
    avgPackage: 12.0,
    highestPackage: 62.0,
    campusSize: '16 acres',
    naacGrade: 'A',
    established: 1887,
    studentCount: 3800,
    facultyCount: 250,
    image: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'pict',
    name: 'PICT Pune',
    city: 'Pune',
    type: 'Private',
    branches: ['Computer Engineering', 'IT', 'E&TC'],
    fees: 115000,
    rating: 4.5,
    realityScore: 88,
    matchPercent: 90,
    tier: 'Target',
    placementRate: 96,
    avgPackage: 10.5,
    highestPackage: 45.0,
    campusSize: '5 acres',
    naacGrade: 'A+',
    established: 1983,
    studentCount: 3000,
    facultyCount: 200,
    image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'mit-wpu',
    name: 'MIT-WPU Pune',
    city: 'Pune',
    type: 'Private',
    branches: ['Computer Science', 'Mechanical', 'Civil', 'Chemical', 'E&TC'],
    fees: 310000,
    rating: 4.2,
    realityScore: 80,
    matchPercent: 85,
    tier: 'Safe',
    placementRate: 85,
    avgPackage: 7.5,
    highestPackage: 44.14,
    campusSize: '65 acres',
    naacGrade: 'A',
    established: 1983,
    studentCount: 6000,
    facultyCount: 400,
    image: 'https://images.unsplash.com/photo-1592289129524-81413a6c117b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'vit',
    name: 'VIT Pune',
    city: 'Pune',
    type: 'Autonomous',
    branches: ['Computer Engineering', 'IT', 'AI & DS', 'Mechanical'],
    fees: 190000,
    rating: 4.4,
    realityScore: 85,
    matchPercent: 88,
    tier: 'Target',
    placementRate: 92,
    avgPackage: 8.5,
    highestPackage: 41.0,
    campusSize: '17 acres',
    naacGrade: 'A++',
    established: 1983,
    studentCount: 4200,
    facultyCount: 280,
    image: 'https://images.unsplash.com/photo-1565034946487-077786996e27?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'walchand',
    name: 'Walchand College of Engineering',
    city: 'Sangli',
    type: 'Autonomous',
    branches: ['Computer Science', 'IT', 'Mechanical', 'Civil', 'Electrical'],
    fees: 85000,
    rating: 4.6,
    realityScore: 90,
    tier: 'Target',
    placementRate: 90,
    avgPackage: 9.5,
    highestPackage: 39.0,
    campusSize: '90 acres',
    naacGrade: 'A',
    established: 1947,
    studentCount: 3500,
    facultyCount: 220,
    image: 'https://images.unsplash.com/photo-1606761568499-6d2451b23c66?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'rait',
    name: 'RAIT Navi Mumbai',
    city: 'Mumbai',
    type: 'Private',
    branches: ['Computer Engineering', 'IT', 'E&TC', 'Electronics'],
    fees: 160000,
    rating: 4.1,
    realityScore: 78,
    tier: 'Safe',
    placementRate: 80,
    avgPackage: 6.5,
    highestPackage: 30.0,
    campusSize: '5 acres',
    naacGrade: 'A',
    established: 1983,
    studentCount: 3200,
    facultyCount: 180,
    image: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'gcoen',
    name: 'Government College of Engineering, Nagpur',
    city: 'Nagpur',
    type: 'Government',
    branches: ['Computer Science', 'Mechanical', 'Civil', 'Electrical', 'E&TC'],
    fees: 75000,
    rating: 4.0,
    realityScore: 82,
    tier: 'Safe',
    placementRate: 75,
    avgPackage: 6.0,
    highestPackage: 25.0,
    campusSize: '12 acres',
    naacGrade: 'B+',
    established: 2016,
    studentCount: 1500,
    facultyCount: 100,
    image: 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'vnit-nagpur',
    name: 'Visvesvaraya National Institute of Technology (VNIT)',
    city: 'Nagpur',
    type: 'Government',
    branches: ['Computer Science', 'Electronics & Communication', 'Mechanical Engineering', 'Civil Engineering', 'Chemical Engineering'],
    fees: 150000,
    rating: 4.6,
    realityScore: 92,
    tier: 'Dream',
    placementRate: 88,
    avgPackage: 11.5,
    highestPackage: 64,
    campusSize: '215 acres',
    naacGrade: 'A',
    established: 1960,
    studentCount: 4500,
    facultyCount: 320,
    image: 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'ict-mumbai',
    name: 'Institute of Chemical Technology (ICT)',
    city: 'Mumbai',
    type: 'Autonomous',
    branches: ['Chemical Engineering', 'Food Technology', 'Polymer Engineering', 'Pharmaceutical Technology'],
    fees: 90000,
    rating: 4.7,
    realityScore: 95,
    tier: 'Dream',
    placementRate: 90,
    avgPackage: 10,
    highestPackage: 35,
    campusSize: '16 acres',
    naacGrade: 'A++',
    established: 1933,
    studentCount: 2200,
    facultyCount: 150,
    image: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'spit-mumbai',
    name: 'Sardar Patel Institute of Technology (SPIT)',
    city: 'Mumbai',
    type: 'Autonomous',
    branches: ['Computer Engineering', 'Information Technology', 'Computer Science & Business Systems', 'Electronics & Telecommunication'],
    fees: 170000,
    rating: 4.5,
    realityScore: 89,
    tier: 'Dream',
    placementRate: 92,
    avgPackage: 12,
    highestPackage: 44,
    campusSize: '47 acres',
    naacGrade: 'A+',
    established: 2005,
    studentCount: 1800,
    facultyCount: 120,
    image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'djsce-mumbai',
    name: 'Dwarkadas J. Sanghvi College of Engineering',
    city: 'Mumbai',
    type: 'Autonomous',
    branches: ['Computer Engineering', 'Information Technology', 'Electronics & Telecommunication', 'Mechanical Engineering', 'Data Science'],
    fees: 200000,
    rating: 4.4,
    realityScore: 86,
    tier: 'Target',
    placementRate: 89,
    avgPackage: 9.5,
    highestPackage: 40,
    campusSize: '3 acres',
    naacGrade: 'A',
    established: 1994,
    studentCount: 3200,
    facultyCount: 180,
    image: 'https://images.unsplash.com/photo-1592289129524-81413a6c117b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'pccoe-pune',
    name: 'Pimpri Chinchwad College of Engineering (PCCOE)',
    city: 'Pune',
    type: 'Autonomous',
    branches: ['Computer Engineering', 'Information Technology', 'Mechanical Engineering', 'Electronics & Telecommunication', 'Civil Engineering'],
    fees: 135000,
    rating: 4.3,
    realityScore: 84,
    tier: 'Target',
    placementRate: 85,
    avgPackage: 6.5,
    highestPackage: 32,
    campusSize: '13 acres',
    naacGrade: 'A',
    established: 1999,
    studentCount: 3800,
    facultyCount: 210,
    image: 'https://images.unsplash.com/photo-1565034946487-077786996e27?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'cummins-pune',
    name: 'MKSSS\'s Cummins College of Engineering for Women',
    city: 'Pune',
    type: 'Autonomous',
    branches: ['Computer Engineering', 'Information Technology', 'Electronics & Telecommunication', 'Mechanical Engineering', 'Instrumentation'],
    fees: 180000,
    rating: 4.4,
    realityScore: 88,
    tier: 'Target',
    placementRate: 91,
    avgPackage: 8.5,
    highestPackage: 42,
    campusSize: '4 acres',
    naacGrade: 'A',
    established: 1991,
    studentCount: 2400,
    facultyCount: 140,
    image: 'https://images.unsplash.com/photo-1606761568499-6d2451b23c66?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'kjsce-mumbai',
    name: 'K. J. Somaiya College of Engineering',
    city: 'Mumbai',
    type: 'Private',
    branches: ['Computer Engineering', 'Information Technology', 'Electronics & Telecommunication', 'Mechanical Engineering', 'Artificial Intelligence'],
    fees: 325000,
    rating: 4.3,
    realityScore: 81,
    tier: 'Target',
    placementRate: 83,
    avgPackage: 8,
    highestPackage: 25,
    campusSize: '65 acres',
    naacGrade: 'A',
    established: 1983,
    studentCount: 3500,
    facultyCount: 220,
    image: 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'rcoem-nagpur',
    name: 'Shri Ramdeobaba College of Engineering and Management',
    city: 'Nagpur',
    type: 'Autonomous',
    branches: ['Computer Science', 'Information Technology', 'Electronics Engineering', 'Mechanical Engineering', 'Civil Engineering'],
    fees: 160000,
    rating: 4.3,
    realityScore: 83,
    tier: 'Target',
    placementRate: 82,
    avgPackage: 6.2,
    highestPackage: 28,
    campusSize: '20 acres',
    naacGrade: 'A+',
    established: 1984,
    studentCount: 4100,
    facultyCount: 240,
    image: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'geca-aurangabad',
    name: 'Government College of Engineering, Aurangabad',
    city: 'Aurangabad',
    type: 'Autonomous',
    branches: ['Civil Engineering', 'Mechanical Engineering', 'Electrical Engineering', 'Electronics & Telecommunication', 'Computer Science'],
    fees: 65000,
    rating: 4.1,
    realityScore: 80,
    tier: 'Target',
    placementRate: 72,
    avgPackage: 5.5,
    highestPackage: 15,
    campusSize: '54 acres',
    naacGrade: 'A',
    established: 1960,
    studentCount: 2100,
    facultyCount: 110,
    image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'gcoea-amravati',
    name: 'Government College of Engineering, Amravati',
    city: 'Amravati',
    type: 'Autonomous',
    branches: ['Civil Engineering', 'Mechanical Engineering', 'Electrical Engineering', 'Electronics & Telecommunication', 'Computer Science', 'Information Technology'],
    fees: 62000,
    rating: 4,
    realityScore: 78,
    tier: 'Safe',
    placementRate: 68,
    avgPackage: 5,
    highestPackage: 12.5,
    campusSize: '114 acres',
    naacGrade: 'B++',
    established: 1964,
    studentCount: 2300,
    facultyCount: 115,
    image: 'https://images.unsplash.com/photo-1592289129524-81413a6c117b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'sggs-nanded',
    name: 'Shri Guru Gobind Singhji Institute of Engineering and Technology',
    city: 'Nanded',
    type: 'Autonomous',
    branches: ['Computer Science', 'Information Technology', 'Electronics', 'Production Engineering', 'Textile Technology', 'Chemical Engineering'],
    fees: 85000,
    rating: 4.2,
    realityScore: 82,
    tier: 'Target',
    placementRate: 75,
    avgPackage: 6,
    highestPackage: 18,
    campusSize: '46 acres',
    naacGrade: 'A',
    established: 1981,
    studentCount: 2800,
    facultyCount: 135,
    image: 'https://images.unsplash.com/photo-1565034946487-077786996e27?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'dypcoe-akurdi',
    name: 'D. Y. Patil College of Engineering, Akurdi',
    city: 'Pune',
    type: 'Private',
    branches: ['Computer Engineering', 'Information Technology', 'Mechanical Engineering', 'Civil Engineering', 'Robotics & Automation'],
    fees: 130000,
    rating: 4,
    realityScore: 75,
    tier: 'Safe',
    placementRate: 78,
    avgPackage: 5.2,
    highestPackage: 21,
    campusSize: '10 acres',
    naacGrade: 'A',
    established: 1984,
    studentCount: 4500,
    facultyCount: 260,
    image: 'https://images.unsplash.com/photo-1606761568499-6d2451b23c66?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'ycce-nagpur',
    name: 'Yeshwantrao Chavan College of Engineering',
    city: 'Nagpur',
    type: 'Autonomous',
    branches: ['Computer Technology', 'Information Technology', 'Electronics & Telecommunication', 'Mechanical Engineering', 'Civil Engineering'],
    fees: 145000,
    rating: 4,
    realityScore: 76,
    tier: 'Safe',
    placementRate: 75,
    avgPackage: 5.1,
    highestPackage: 16.5,
    campusSize: '14 acres',
    naacGrade: 'A',
    established: 1984,
    studentCount: 4600,
    facultyCount: 245,
    image: 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'kkwagh-nashik',
    name: 'K. K. Wagh Institute of Engineering Education & Research',
    city: 'Nashik',
    type: 'Private',
    branches: ['Computer Engineering', 'Information Technology', 'Electrical Engineering', 'Chemical Engineering', 'Mechanical Engineering'],
    fees: 125000,
    rating: 4.1,
    realityScore: 78,
    tier: 'Safe',
    placementRate: 76,
    avgPackage: 5,
    highestPackage: 18,
    campusSize: '23 acres',
    naacGrade: 'A',
    established: 1984,
    studentCount: 3800,
    facultyCount: 215,
    image: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'tsec-mumbai',
    name: 'Thadomal Shahani Engineering College',
    city: 'Mumbai',
    type: 'Private',
    branches: ['Computer Engineering', 'Information Technology', 'Artificial Intelligence & Data Science', 'Electronics & Computer Science', 'Chemical Engineering'],
    fees: 190000,
    rating: 4.2,
    realityScore: 83,
    tier: 'Target',
    placementRate: 85,
    avgPackage: 8.5,
    highestPackage: 35,
    campusSize: '2 acres',
    naacGrade: 'A',
    established: 1983,
    studentCount: 2400,
    facultyCount: 130,
    image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'crce-mumbai',
    name: 'Fr. Conceicao Rodrigues College of Engineering (Bandra)',
    city: 'Mumbai',
    type: 'Private',
    branches: ['Computer Engineering', 'Information Technology', 'Electronics & Computer Science', 'Mechanical Engineering'],
    fees: 165000,
    rating: 4.1,
    realityScore: 80,
    tier: 'Target',
    placementRate: 82,
    avgPackage: 7.5,
    highestPackage: 24,
    campusSize: '3 acres',
    naacGrade: 'B++',
    established: 1984,
    studentCount: 1600,
    facultyCount: 95,
    image: 'https://images.unsplash.com/photo-1592289129524-81413a6c117b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'fcrit-navimumbai',
    name: 'Fr. C. Rodrigues Institute of Technology (Vashi)',
    city: 'Navi Mumbai',
    type: 'Private',
    branches: ['Computer Engineering', 'Information Technology', 'Mechanical Engineering', 'Electrical Engineering', 'Electronics & Telecommunication'],
    fees: 150000,
    rating: 4.1,
    realityScore: 79,
    tier: 'Safe',
    placementRate: 80,
    avgPackage: 6.5,
    highestPackage: 18,
    campusSize: '7 acres',
    naacGrade: 'A',
    established: 1994,
    studentCount: 1800,
    facultyCount: 110,
    image: 'https://images.unsplash.com/photo-1565034946487-077786996e27?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'scoe-pune',
    name: 'Sinhgad College of Engineering (Vadgaon)',
    city: 'Pune',
    type: 'Private',
    branches: ['Computer Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Chemical Engineering', 'Biotechnology', 'Electronics & Telecommunication'],
    fees: 115000,
    rating: 3.9,
    realityScore: 71,
    tier: 'Safe',
    placementRate: 70,
    avgPackage: 4.8,
    highestPackage: 15,
    campusSize: '50 acres',
    naacGrade: 'A',
    established: 1996,
    studentCount: 5000,
    facultyCount: 280,
    image: 'https://images.unsplash.com/photo-1606761568499-6d2451b23c66?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'kit-kolhapur',
    name: 'KIT\'s College of Engineering (Kolhapur)',
    city: 'Kolhapur',
    type: 'Autonomous',
    branches: ['Computer Science', 'Mechanical Engineering', 'Civil Engineering', 'Biotechnology', 'Electronics & Telecommunication', 'Environmental Engineering'],
    fees: 105000,
    rating: 4,
    realityScore: 75,
    tier: 'Safe',
    placementRate: 74,
    avgPackage: 4.8,
    highestPackage: 12,
    campusSize: '30 acres',
    naacGrade: 'A',
    established: 1983,
    studentCount: 2600,
    facultyCount: 150,
    image: 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'terna-navimumbai',
    name: 'Terna Engineering College',
    city: 'Navi Mumbai',
    type: 'Private',
    branches: ['Computer Engineering', 'Information Technology', 'Electronics & Telecommunication', 'Mechanical Engineering', 'Mechatronics Engineering'],
    fees: 135000,
    rating: 3.8,
    realityScore: 68,
    tier: 'Safe',
    placementRate: 71,
    avgPackage: 4.5,
    highestPackage: 14,
    campusSize: '5 acres',
    naacGrade: 'A',
    established: 1991,
    studentCount: 2900,
    facultyCount: 160,
    image: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'sit-lonavala',
    name: 'Sinhgad Institute of Technology',
    city: 'Lonavala',
    type: 'Private',
    branches: ['Computer Engineering', 'Information Technology', 'Electrical Engineering', 'Mechanical Engineering', 'Electronics & Telecommunication'],
    fees: 110000,
    rating: 3.7,
    realityScore: 65,
    tier: 'Safe',
    placementRate: 65,
    avgPackage: 4.2,
    highestPackage: 12,
    campusSize: '200 acres',
    naacGrade: 'B++',
    established: 2004,
    studentCount: 2200,
    facultyCount: 130,
    image: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  },
  {
    id: 'aissms-pune',
    name: 'AISSMS College of Engineering',
    city: 'Pune',
    type: 'Private',
    branches: ['Computer Engineering', 'Chemical Engineering', 'Civil Engineering', 'Mechanical Engineering Sandwich', 'Electrical Engineering', 'Electronics & Telecommunication'],
    fees: 135000,
    rating: 4,
    realityScore: 74,
    tier: 'Safe',
    placementRate: 73,
    avgPackage: 5,
    highestPackage: 18,
    campusSize: '11 acres',
    naacGrade: 'A+',
    established: 1992,
    studentCount: 3300,
    facultyCount: 190,
    image: 'https://images.unsplash.com/photo-1592289129524-81413a6c117b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80'
  }
];

export const colleges: College[] = [
  ...coreColleges.map((c) =>
    enrichMaharashtraCollege({
      ...c,
      ...(CORE_DTE_CODES[c.id] ?? {}),
    })
  ),
  ...MAHARASHTRA_EXPANSION_COLLEGES,
];

export const clubs: Club[] = [
  {
    id: 'c1',
    name: 'Google Developer Student Club',
    category: 'Technical',
    members: 250,
    description: 'Learn, build, and grow with Google technologies.',
    icon: '💻',
    nextEvent: 'Web Dev Bootcamp',
    nextEventDate: 'Today'
  },
  {
    id: 'c2',
    name: 'Robotics Society',
    category: 'Technical',
    members: 120,
    description: 'Building robots and participating in hackathons.',
    icon: '🤖',
    nextEvent: 'Line Follower Comp',
    nextEventDate: 'Tomorrow'
  },
  {
    id: 'c3',
    name: 'Art & Photography Club',
    category: 'Cultural',
    members: 180,
    description: 'Capturing moments and expressing creativity.',
    icon: '📸',
    nextEvent: 'Campus Photowalk',
    nextEventDate: 'This Weekend'
  },
  {
    id: 'c4',
    name: 'E-Cell',
    category: 'Technical',
    members: 300,
    description: 'Fostering entrepreneurship and innovation.',
    icon: '🚀',
    nextEvent: 'Pitch Deck Workshop',
    nextEventDate: 'Next Week'
  },
  {
    id: 'c5',
    name: 'Drama Society',
    category: 'Cultural',
    members: 90,
    description: 'Acting, directing, and stage production.',
    icon: '🎭'
  },
  {
    id: 'c6',
    name: 'Sports Committee',
    category: 'Sports',
    members: 400,
    description: 'Organizing inter and intra college sports events.',
    icon: '⚽',
    nextEvent: 'Annual Sports Meet',
    nextEventDate: 'Next Month'
  },
  {
    id: 'c7',
    name: 'NSS',
    category: 'Social',
    members: 500,
    description: 'National Service Scheme - Social service initiatives.',
    icon: '🤝'
  },
  {
    id: 'c8',
    name: 'Debate Society',
    category: 'Cultural',
    members: 60,
    description: 'Master the art of argumentation and public speaking.',
    icon: '🎙️',
    nextEvent: 'Model UN Prep',
    nextEventDate: 'Today'
  }
];

export const issues: Issue[] = [
  {
    id: 'i1',
    title: 'Wi-Fi in Library is down',
    description: 'The Wi-Fi router on the 2nd floor of the library has been down since yesterday.',
    category: 'Infrastructure',
    status: 'In Progress',
    upvotes: 45,
    date: '2023-10-24',
    assignedTo: 'IT Dept'
  },
  {
    id: 'i2',
    title: 'Water cooler in CS building leaking',
    description: 'Water is leaking from the cooler near lab 204, causing a slippery floor.',
    category: 'Infrastructure',
    status: 'Open',
    upvotes: 82,
    date: '2023-10-25'
  },
  {
    id: 'i3',
    title: 'Request for extended library hours during midterms',
    description: 'Can we keep the library open until 11 PM during the midterm week?',
    category: 'Academic',
    status: 'Resolved',
    upvotes: 120,
    date: '2023-10-15',
    assignedTo: 'Librarian'
  },
  {
    id: 'i4',
    title: 'Canteen food quality dropping',
    description: 'The thali served in the main canteen has been very oily lately.',
    category: 'Canteen',
    status: 'Open',
    upvotes: 210,
    date: '2023-10-26'
  },
  {
    id: 'i5',
    title: 'Hostel A washing machines not working',
    description: '3 out of 5 washing machines in Hostel A are out of order.',
    category: 'Hostel',
    status: 'In Progress',
    upvotes: 65,
    date: '2023-10-22',
    assignedTo: 'Hostel Warden'
  },
  {
    id: 'i6',
    title: 'Bus schedule not followed',
    description: 'The 8:30 AM bus from the station is consistently 15 mins late.',
    category: 'Transport',
    status: 'Open',
    upvotes: 95,
    date: '2023-10-26'
  }
];

export const skills: Skill[] = [
  { id: 's1', name: 'React.js', level: 'Intermediate', category: 'Frontend' },
  { id: 's2', name: 'Node.js', level: 'Beginner', category: 'Backend' },
  { id: 's3', name: 'UI/UX Design', level: 'Advanced', category: 'Design' },
  { id: 's4', name: 'Python', level: 'Intermediate', category: 'Programming' },
  { id: 's5', name: 'Data Structures', level: 'Intermediate', category: 'CS Core' },
  { id: 's6', name: 'Public Speaking', level: 'Advanced', category: 'Soft Skills' }
];

export const opportunities: Opportunity[] = [
  {
    id: 'o1',
    title: 'Frontend Developer for Startup',
    description: 'Need a React developer to build a landing page for an ed-tech startup.',
    skillRequired: 'React.js',
    reward: '₹5,000',
    postedBy: 'Alumni Network',
    deadline: '2023-11-05',
    type: 'Freelance'
  },
  {
    id: 'o2',
    title: 'UI Designer for App',
    description: 'Looking for a designer to create wireframes and mockups for a campus app.',
    skillRequired: 'Figma / UI/UX',
    reward: '₹3,000',
    postedBy: 'E-Cell',
    deadline: '2023-10-30',
    type: 'Project'
  },
  {
    id: 'o3',
    title: 'Content Writer for Tech Blog',
    description: 'Write 4 articles per month on emerging tech trends.',
    skillRequired: 'Technical Writing',
    reward: '₹2,000/month',
    postedBy: 'Tech Club',
    deadline: '2023-11-10',
    type: 'Internship'
  },
  {
    id: 'o4',
    title: 'Video Editor for College Fest',
    description: 'Edit promo videos and daily recap reels for the cultural fest.',
    skillRequired: 'Premiere Pro / Final Cut',
    reward: 'Free Entry & Merch + ₹1500',
    postedBy: 'Cultural Committee',
    deadline: '2023-10-28',
    type: 'Project'
  },
  {
    id: 'o5',
    title: 'React Native Developer',
    description: 'Help build a mobile version of the student portal.',
    skillRequired: 'React Native',
    reward: '₹8,000',
    postedBy: 'IT Dept',
    deadline: '2023-11-15',
    type: 'Freelance'
  }
];

export const events: Event[] = [
  {
    id: 'e1',
    name: 'Web Dev Bootcamp Day 1',
    time: '4:00 PM',
    icon: '💻',
    club: 'GDSC',
    location: 'Lab 301'
  },
  {
    id: 'e2',
    name: 'Model UN Prep Session',
    time: '5:30 PM',
    icon: '🎙️',
    club: 'Debate Society',
    location: 'Room 210'
  },
  {
    id: 'e3',
    name: 'Dance Team Auditions',
    time: '6:00 PM',
    icon: '💃',
    club: 'Cultural Committee',
    location: 'Main Auditorium'
  },
  {
    id: 'e4',
    name: 'Intro to Machine Learning',
    time: '4:30 PM',
    icon: '🧠',
    club: 'AI Club',
    location: 'Seminar Hall B'
  },
  {
    id: 'e5',
    name: 'Basketball Team Selection',
    time: '5:00 PM',
    icon: '🏀',
    club: 'Sports Committee',
    location: 'College Court'
  },
  {
    id: 'e6',
    name: 'Resume Building Workshop',
    time: '3:00 PM',
    icon: '📄',
    club: 'Training & Placement',
    location: 'Virtual (Zoom)'
  }
];

export const reviews: Review[] = [
  {
    id: 'r1',
    collegeId: 'coep',
    author: 'Rahul S.',
    year: 'Final Year, CS',
    rating: 5,
    text: 'Excellent faculty and placement opportunities. The coding culture is very strong here. Most of my batchmates got placed in top product companies.',
    verified: true
  },
  {
    id: 'r2',
    collegeId: 'vjti',
    author: 'Priya M.',
    year: '3rd Year, IT',
    rating: 4,
    text: 'Good infrastructure, but the syllabus needs to be updated to match current industry standards. Placements are great though.',
    verified: true
  },
  {
    id: 'r3',
    collegeId: 'coep',
    author: 'Amit K.',
    year: 'Alumni, 2022',
    rating: 4.5,
    text: 'The ROI (Return on Investment) is unbeatable if you manage to secure a seat. The peer group pushes you to do better.',
    verified: true
  },
  {
    id: 'r4',
    collegeId: 'pict',
    author: 'Neha J.',
    year: '2nd Year, ENTC',
    rating: 3.5,
    text: 'Hostel facilities are average and canteen food is repetitive. Academically it is very rigorous, expect a lot of assignments.',
    verified: true
  },
  {
    id: 'r5',
    collegeId: 'vjti',
    author: 'Rohan P.',
    year: 'Final Year, Mech',
    rating: 4,
    text: 'Core placements are decent, but many opt for IT companies. The labs are well-equipped and professors are helpful.',
    verified: true
  },
  {
    id: 'r6',
    collegeId: 'spit',
    author: 'Sneha D.',
    year: '3rd Year, CS',
    rating: 5,
    text: 'Amazing college life! The cultural fest is the best in the city. Clubs and societies are very active.',
    verified: true
  },
  {
    id: 'r7',
    collegeId: 'coep',
    author: 'Vikram B.',
    year: '1st Year, Civil',
    rating: 4,
    text: 'Strict attendance policy (75% compulsory) can be annoying, but otherwise the campus is beautiful and seniors are very supportive.',
    verified: true
  },
  {
    id: 'r8',
    collegeId: 'pict',
    author: 'Anjali T.',
    year: 'Alumni, 2021',
    rating: 4.5,
    text: 'Got placed in a top MNC thanks to the T&P cell. They conducted many mock interviews and aptitude training sessions.',
    verified: true
  }
];
