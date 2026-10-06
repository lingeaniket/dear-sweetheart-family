import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import { addOrUpdateFamily, getFamilies } from '@/lib/db';
import { Family, FamilyMember, Gender } from '@/lib/types';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized. Please login to upload family trees.' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const targetFamilyId = formData.get('familyId') as string | null;
    const mode = (formData.get('mode') as string) || 'create_new'; // 'create_new' | 'replace' | 'append'

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Read the workbook with xlsx
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return NextResponse.json({ error: 'The uploaded Excel file has no sheets.' }, { status: 400 });
    }

    const sheet = workbook.Sheets[firstSheetName];
    const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet);

    if (rawRows.length === 0) {
      return NextResponse.json({ error: 'The Excel file contains no data rows.' }, { status: 400 });
    }

    // Helper to find key case-insensitively
    const getVal = (row: Record<string, any>, ...keys: string[]): string => {
      for (const k of keys) {
        if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') {
          return String(row[k]).trim();
        }
      }
      const lowerKeys = Object.keys(row).reduce((acc, currentKey) => {
        acc[currentKey.toLowerCase().replace(/[^a-z0-9]/g, '')] = row[currentKey];
        return acc;
      }, {} as Record<string, any>);

      for (const k of keys) {
        const cleanK = k.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (lowerKeys[cleanK] !== undefined && lowerKeys[cleanK] !== null && String(lowerKeys[cleanK]).trim() !== '') {
          return String(lowerKeys[cleanK]).trim();
        }
      }
      return '';
    };

    // Determine family name
    const rawFamilyName =
      getVal(rawRows[0], 'family_name', 'familyName', 'family', 'Family Name', 'Family') ||
      file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ') + ' Tree';

    const familyId =
      targetFamilyId && mode !== 'create_new'
        ? targetFamilyId
        : crypto.randomUUID();

    const existingFamilies = await getFamilies();
    const existingFamily = existingFamilies.find(f => f.id === familyId);

    const members: FamilyMember[] = [];

    rawRows.forEach((row, index) => {
      const firstName = getVal(row, 'first_name', 'firstName', 'First Name', 'Name', 'name');
      const lastName = getVal(row, 'last_name', 'lastName', 'Last Name') || '';
      if (!firstName && !lastName) return; // Skip empty row

      const rawGender = getVal(row, 'gender', 'Gender', 'Sex', 'type').toLowerCase();
      let gender: Gender = 'male';
      if (rawGender.startsWith('f') || rawGender === 'woman' || rawGender === 'girl') {
        gender = 'female';
      } else if (rawGender === 'other' || rawGender === 'non-binary') {
        gender = 'other';
      }

      const id = getVal(row, 'id', 'ID', 'member_id', 'Member ID') || crypto.randomUUID();
      const genRaw = getVal(row, 'generation', 'Generation', 'gen', 'Level');
      const generation = parseInt(genRaw, 10) || 1;

      const marathiName = getVal(row, 'marathi_name', 'marathiName', 'marathi', 'नाव', 'मराठी');
      const birthDate = getVal(row, 'birth_date', 'birthDate', 'Birth Date', 'DOB', 'dob');
      const birthPlace = getVal(row, 'birth_place', 'birthPlace', 'Birth Place', 'city', 'origin');
      const marriageDate = getVal(row, 'marriage_date', 'marriageDate', 'Marriage Date', 'wedding_date');
      const marriagePlace = getVal(row, 'marriage_place', 'marriagePlace', 'Marriage Place', 'wedding_place');
      const deathDate = getVal(row, 'death_date', 'deathDate', 'Death Date', 'DOD', 'dod');
      const deathPlace = getVal(row, 'death_place', 'deathPlace', 'Death Place');
      const isLiving = !deathDate;

      const spouseId = getVal(row, 'spouse_id', 'spouseId', 'Spouse ID', 'spouse', 'partner_id');
      const fatherId = getVal(row, 'father_id', 'fatherId', 'Father ID', 'father');
      const motherId = getVal(row, 'mother_id', 'motherId', 'Mother ID', 'mother');

      const occupation = getVal(row, 'occupation', 'Occupation', 'Job', 'profession', 'career');
      const phone = getVal(row, 'phone', 'Phone', 'Mobile', 'contact');
      const email = getVal(row, 'email', 'Email', 'Mail');
      const rawMaiden = getVal(row, 'maiden_surname', 'maidenSurname', 'maiden_name', 'maidenName', 'Maiden Name', 'माहेरचे आडनाव');
      const maidenFatherName = getVal(row, 'maiden_father_name', 'maidenFatherName', 'maiden_father', 'Maiden Father Name', 'माहेरचे वडिलांचे नाव');
      const bio = getVal(row, 'bio', 'Bio', 'Notes', 'Description', 'about');

      const rawAdopted = getVal(row, 'is_adopted', 'isAdopted', 'adopted', 'Adopted', 'relationship_type', 'kinship').toLowerCase();
      const isAdopted = rawAdopted === 'true' || rawAdopted === 'yes' || rawAdopted === '1' || rawAdopted === 'adopted';

      members.push({
        id,
        familyId,
        firstName: firstName || 'Unnamed',
        lastName,
        marathiName: marathiName || undefined,
        maidenName: rawMaiden || undefined,
        maidenSurname: rawMaiden || undefined,
        maidenFatherName: maidenFatherName || undefined,
        gender,
        generation,
        isAdopted: isAdopted || undefined,
        birthDate: birthDate || undefined,
        birthPlace: birthPlace || undefined,
        marriageDate: marriageDate || undefined,
        marriagePlace: marriagePlace || undefined,
        deathDate: deathDate || undefined,
        deathPlace: deathPlace || undefined,
        isLiving,
        spouseId: spouseId || undefined,
        fatherId: fatherId || undefined,
        motherId: motherId || undefined,
        occupation: occupation || undefined,
        phone: phone || undefined,
        email: email || undefined,
        bio: bio || undefined,
      });
    });

    if (members.length === 0) {
      return NextResponse.json({ error: 'Could not extract valid family members from the spreadsheet.' }, { status: 400 });
    }

    let finalFamily: Family;

    if (existingFamily && mode === 'append') {
      finalFamily = {
        ...existingFamily,
        members: [...existingFamily.members, ...members],
      };
    } else if (existingFamily && mode === 'replace') {
      finalFamily = {
        ...existingFamily,
        members,
      };
    } else {
      finalFamily = {
        id: familyId,
        name: rawFamilyName,
        motto: 'United by Roots, Guided by Love',
        description: `Imported family tree containing ${members.length} members.`,
        origin: members.find(m => m.birthPlace)?.birthPlace || 'Global Heritage',
        establishedYear: new Date().getFullYear(),
        badgeColor: '#ec4899',
        members,
      };
    }

    await addOrUpdateFamily(finalFamily);

    const males = members.filter(m => m.gender === 'male').length;
    const females = members.filter(m => m.gender === 'female').length;
    const maxGen = Math.max(...members.map(m => m.generation), 1);

    return NextResponse.json({
      success: true,
      message: `Successfully imported "${finalFamily.name}" with ${members.length} members!`,
      familyId: finalFamily.id,
      family: finalFamily,
      stats: {
        total: members.length,
        males,
        females,
        generations: maxGen,
      },
    });
  } catch (error: any) {
    console.error('Upload parsing error:', error);
    return NextResponse.json({ error: error.message || 'Failed to process file' }, { status: 500 });
  }
}
