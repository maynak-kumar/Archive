import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, saveDb } from '@/lib/db';
import { generateId } from '@/lib/utils-app';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();
    const result = db.exec(
      `SELECT * FROM policies WHERE company_id = ? ORDER BY created_at DESC`,
      [user.company_id]
    );

    const policies = result[0]?.values.map(row => ({
      id: row[0] as string,
      companyId: row[1] as string,
      name: row[2] as string,
      type: row[3] as string,
      threshold: row[4] as number | null,
      category: row[5] as string | null,
      merchantBlacklist: row[6] as string | null,
      timeRestriction: row[7] as string | null,
      createdAt: row[8] as string
    })) || [];

    return NextResponse.json({ policies });
  } catch (error) {
    console.error('Get policies error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'super_admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = await request.json();
    const { name, type, threshold, category, merchantBlacklist, timeRestriction } = body;

    const db = await getDb();
    const policyId = generateId('pol');

    db.run(
      `INSERT INTO policies (id, company_id, name, type, threshold, category, merchant_blacklist, time_restriction)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [policyId, user.company_id, name, type, threshold, category, merchantBlacklist, timeRestriction]
    );

    saveDb();

    return NextResponse.json({ message: 'Policy created successfully', id: policyId });
  } catch (error) {
    console.error('Create policy error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
