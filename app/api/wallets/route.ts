import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, saveDb } from '@/lib/db';
import { generateId } from '@/lib/utils-app';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();
    const result = db.exec(
      `SELECT w.*, u.name as user_name, d.name as department_name
       FROM wallets w
       LEFT JOIN users u ON w.user_id = u.id
       LEFT JOIN departments d ON w.department_id = d.id
       WHERE w.company_id = ?
       ORDER BY w.created_at DESC`,
      [user.company_id]
    );

    const wallets = result[0]?.values.map(row => ({
      id: row[0] as string,
      userId: row[1] as string | null,
      departmentId: row[2] as string | null,
      companyId: row[3] as string,
      balance: row[4] as number,
      dailyLimit: row[5] as number,
      monthlyLimit: row[6] as number,
      status: row[7] as string,
      createdAt: row[8] as string,
      userName: row[9] as string | null,
      departmentName: row[10] as string | null
    })) || [];

    return NextResponse.json({ wallets });
  } catch (error) {
    console.error('Get wallets error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'super_admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = await request.json();
    const { walletId, action, amount, dailyLimit, monthlyLimit } = body;

    const db = await getDb();

    if (action === 'topup') {
      db.run(`UPDATE wallets SET balance = balance + ? WHERE id = ?`, [amount, walletId]);
      saveDb();
      return NextResponse.json({ message: 'Wallet topped up successfully' });
    }

    if (action === 'freeze') {
      db.run(`UPDATE wallets SET status = 'frozen' WHERE id = ?`, [walletId]);
      saveDb();
      return NextResponse.json({ message: 'Wallet frozen successfully' });
    }

    if (action === 'activate') {
      db.run(`UPDATE wallets SET status = 'active' WHERE id = ?`, [walletId]);
      saveDb();
      return NextResponse.json({ message: 'Wallet activated successfully' });
    }

    if (action === 'updateLimits') {
      db.run(
        `UPDATE wallets SET daily_limit = ?, monthly_limit = ? WHERE id = ?`,
        [dailyLimit, monthlyLimit, walletId]
      );
      saveDb();
      return NextResponse.json({ message: 'Limits updated successfully' });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('Update wallet error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
