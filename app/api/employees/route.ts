import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, saveDb } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const department = searchParams.get('department');
    const status = searchParams.get('status');

    const db = await getDb();
    let query = `SELECT u.id, u.name, u.email, u.role, u.department_id, d.name as department_name,
                 w.id as wallet_id, w.balance, w.daily_limit, w.monthly_limit, w.status as wallet_status,
                 COALESCE(SUM(t.amount), 0) as total_spent
                 FROM users u
                 LEFT JOIN departments d ON u.department_id = d.id
                 LEFT JOIN wallets w ON w.user_id = u.id
                 LEFT JOIN transactions t ON t.user_id = u.id AND t.transaction_date >= date('now', '-30 days')
                 WHERE u.company_id = ? AND u.role != 'super_admin'`;
    const params: string[] = [user.company_id];

    if (department) {
      query += ` AND u.department_id = ?`;
      params.push(department);
    }
    if (status) {
      query += ` AND w.status = ?`;
      params.push(status);
    }

    query += ` GROUP BY u.id ORDER BY u.name`;

    const result = db.exec(query, params);
    const employees = result[0]?.values.map(row => ({
      id: row[0] as string,
      name: row[1] as string,
      email: row[2] as string,
      role: row[3] as string,
      departmentId: row[4] as string | null,
      departmentName: row[5] as string | null,
      walletId: row[6] as string | null,
      balance: row[7] as number,
      dailyLimit: row[8] as number,
      monthlyLimit: row[9] as number,
      walletStatus: row[10] as string,
      totalSpent: row[11] as number
    })) || [];

    return NextResponse.json({ employees });
  } catch (error) {
    console.error('Get employees error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
