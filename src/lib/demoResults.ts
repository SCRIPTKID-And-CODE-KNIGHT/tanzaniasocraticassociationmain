import { Candidate } from '@/lib/broadsheet';

/** Isolated fictional preview data. Never inserted into the results database. */
export const DEMO_RESULTS_ENABLED = true;

export interface DemoSchool {
  id: string;
  school_name: string;
  region: string;
  district: string;
  registration_number: string;
  candidates: Candidate[];
}

export const demoSchools: DemoSchool[] = [
  { id: 'demo-geita-1', school_name: 'Lakeview Demonstration School', region: 'Geita', district: 'Geita', registration_number: 'DEMO001', candidates: [
    { no: '1', name: 'DEMO CANDIDATE ONE', sex: 'F', geo1: 86, geo2: 82, total: 168, average: 84, grade: 'A' },
    { no: '2', name: 'DEMO CANDIDATE TWO', sex: 'M', geo1: 76, geo2: 74, total: 150, average: 75, grade: 'B' },
    { no: '3', name: 'DEMO CANDIDATE THREE', sex: 'F', geo1: 66, geo2: 64, total: 130, average: 65, grade: 'C' },
  ] },
  { id: 'demo-geita-2', school_name: 'Highland Demonstration School', region: 'Geita', district: 'Chato', registration_number: 'DEMO002', candidates: [
    { no: '1', name: 'DEMO CANDIDATE FOUR', sex: 'M', geo1: 72, geo2: 68, total: 140, average: 70, grade: 'B' },
    { no: '2', name: 'DEMO CANDIDATE FIVE', sex: 'F', geo1: 58, geo2: 52, total: 110, average: 55, grade: 'D' },
  ] },
  { id: 'demo-mwanza', school_name: 'Riverside Demonstration School', region: 'Mwanza', district: 'Ilemela', registration_number: 'DEMO003', candidates: [
    { no: '1', name: 'DEMO CANDIDATE SIX', sex: 'F', geo1: 90, geo2: 86, total: 176, average: 88, grade: 'A' },
    { no: '2', name: 'DEMO CANDIDATE SEVEN', sex: 'M', geo1: 44, geo2: 46, total: 90, average: 45, grade: 'E' },
  ] },
  { id: 'demo-arusha', school_name: 'Maple Demonstration School', region: 'Arusha', district: 'Arusha', registration_number: 'DEMO004', candidates: [
    { no: '1', name: 'DEMO CANDIDATE EIGHT', sex: 'M', geo1: 62, geo2: 66, total: 128, average: 64, grade: 'C' },
    { no: '2', name: 'DEMO CANDIDATE NINE', sex: 'F', geo1: null, geo2: null, total: null, average: null, grade: 'ABS' },
  ] },
];