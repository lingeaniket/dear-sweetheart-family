import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

export async function GET() {
  const sampleData = [
    {
      id: 'MEM-001',
      family_name: 'The Windsor & Sterling Tree',
      first_name: 'Alexander',
      last_name: 'Windsor',
      marathi_name: 'अलेक्झांडर विंडसर',
      maiden_name: '',
      maiden_surname: '',
      maiden_father_name: '',
      gender: 'male',
      generation: 1,
      is_adopted: 'no',
      birth_date: '1940-05-12',
      birth_place: 'London, UK',
      marriage_date: '1965-06-18',
      marriage_place: 'York, UK',
      death_date: '2015-08-20',
      death_place: 'London, UK',
      spouse_id: 'MEM-002',
      father_id: '',
      mother_id: '',
      occupation: 'Architectural Historian',
      phone: '+44 20 7123 4567',
      email: 'alexander@windsor.org',
      bio: 'Cherished founder and architectural scholar.',
    },
    {
      id: 'MEM-002',
      family_name: 'The Windsor & Sterling Tree',
      first_name: 'Beatrice',
      last_name: 'Windsor',
      marathi_name: 'बीट्रिस विंडसर',
      maiden_name: 'Sterling',
      maiden_surname: 'Sterling',
      maiden_father_name: 'Arthur',
      gender: 'female',
      generation: 1,
      is_adopted: 'no',
      birth_date: '1944-11-28',
      birth_place: 'York, UK',
      marriage_date: '1965-06-18',
      marriage_place: 'York, UK',
      death_date: '',
      death_place: '',
      spouse_id: 'MEM-001',
      father_id: '',
      mother_id: '',
      occupation: 'Pianist & Music Teacher',
      phone: '+44 20 7123 4568',
      email: 'beatrice@windsor.org',
      bio: 'Beloved matriarch and classical pianist.',
    },
    {
      id: 'MEM-003',
      family_name: 'The Windsor & Sterling Tree',
      first_name: 'Charles',
      last_name: 'Windsor',
      marathi_name: 'चार्ल्स विंडसर',
      maiden_name: '',
      gender: 'male',
      generation: 2,
      is_adopted: 'no',
      birth_date: '1970-03-15',
      birth_place: 'London, UK',
      marriage_date: '1996-09-22',
      marriage_place: 'Oxford, UK',
      death_date: '',
      death_place: '',
      spouse_id: 'MEM-004',
      father_id: 'MEM-001',
      mother_id: 'MEM-002',
      occupation: 'Surgeon',
      phone: '+44 7700 900111',
      email: 'charles.w@health.co.uk',
      bio: 'Orthopedic specialist and avid rower.',
    },
    {
      id: 'MEM-004',
      family_name: 'The Windsor & Sterling Tree',
      first_name: 'Diana',
      last_name: 'Windsor',
      marathi_name: 'डायना विंडसर',
      maiden_name: 'Spencer',
      gender: 'female',
      generation: 2,
      is_adopted: 'no',
      birth_date: '1973-07-01',
      birth_place: 'Oxford, UK',
      marriage_date: '1996-09-22',
      marriage_place: 'Oxford, UK',
      death_date: '',
      death_place: '',
      spouse_id: 'MEM-003',
      father_id: '',
      mother_id: '',
      occupation: 'Curator & Writer',
      phone: '+44 7700 900112',
      email: 'diana.w@museum.org',
      bio: 'Art exhibition curator and humanitarian.',
    },
    {
      id: 'MEM-005',
      family_name: 'The Windsor & Sterling Tree',
      first_name: 'William',
      last_name: 'Windsor',
      marathi_name: 'विल्यम विंडसर',
      maiden_name: '',
      gender: 'male',
      generation: 3,
      is_adopted: 'no',
      birth_date: '1998-06-21',
      birth_place: 'London, UK',
      marriage_date: '2024-05-15',
      marriage_place: 'Reading, UK',
      death_date: '',
      death_place: '',
      spouse_id: 'MEM-006',
      father_id: 'MEM-003',
      mother_id: 'MEM-004',
      occupation: 'Software Engineer',
      phone: '+44 7700 900222',
      email: 'will.windsor@tech.io',
      bio: 'Fullstack developer and outdoor trekker.',
    },
    {
      id: 'MEM-006',
      family_name: 'The Windsor & Sterling Tree',
      first_name: 'Catherine',
      last_name: 'Windsor',
      marathi_name: 'कॅथरीन विंडसर',
      maiden_name: 'Middleton',
      gender: 'female',
      generation: 3,
      is_adopted: 'no',
      birth_date: '1999-01-09',
      birth_place: 'Reading, UK',
      marriage_date: '2024-05-15',
      marriage_place: 'Reading, UK',
      death_date: '',
      death_place: '',
      spouse_id: 'MEM-005',
      father_id: '',
      mother_id: '',
      occupation: 'Biotechnologist',
      phone: '+44 7700 900223',
      email: 'catherine.m@bioresearch.org',
      bio: 'Gene therapy researcher and tennis player.',
    },
    {
      id: 'MEM-007',
      family_name: 'The Windsor & Sterling Tree',
      first_name: 'George',
      last_name: 'Windsor',
      marathi_name: 'जॉर्ज विंडसर',
      maiden_name: '',
      gender: 'male',
      generation: 4,
      is_adopted: 'no',
      birth_date: '2025-02-14',
      birth_place: 'London, UK',
      death_date: '',
      death_place: '',
      spouse_id: '',
      father_id: 'MEM-005',
      mother_id: 'MEM-006',
      occupation: 'Toddler & Future Scholar',
      bio: 'Youngest joy of the family lineage.',
    },
    {
      id: 'MEM-008',
      family_name: 'The Windsor & Sterling Tree',
      first_name: 'Sophia',
      last_name: 'Windsor',
      maiden_name: '',
      gender: 'female',
      generation: 3,
      is_adopted: 'yes',
      birth_date: '2005-04-16',
      birth_place: 'Edinburgh, UK',
      death_date: '',
      spouse_id: '',
      father_id: 'MEM-003',
      mother_id: 'MEM-004',
      occupation: 'Art Student & Violinist',
      phone: '+44 7700 900555',
      email: 'sophia.w@arts.org',
      bio: 'Adopted daughter of Charles and Diana, welcomed with immense love.',
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'FamilyTree');

  // Set column widths
  worksheet['!cols'] = [
    { wch: 12 }, // id
    { wch: 26 }, // family_name
    { wch: 14 }, // first_name
    { wch: 14 }, // last_name
    { wch: 22 }, // marathi_name
    { wch: 14 }, // maiden_name
    { wch: 16 }, // maiden_surname
    { wch: 18 }, // maiden_father_name
    { wch: 10 }, // gender
    { wch: 12 }, // generation
    { wch: 12 }, // is_adopted
    { wch: 14 }, // birth_date
    { wch: 18 }, // birth_place
    { wch: 14 }, // marriage_date
    { wch: 18 }, // marriage_place
    { wch: 14 }, // death_date
    { wch: 18 }, // death_place
    { wch: 12 }, // spouse_id
    { wch: 12 }, // father_id
    { wch: 12 }, // mother_id
    { wch: 24 }, // occupation
    { wch: 18 }, // phone
    { wch: 24 }, // email
    { wch: 35 }, // bio
  ];

  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': 'attachment; filename="sweetheart_family_tree_template.xlsx"',
    },
  });
}
