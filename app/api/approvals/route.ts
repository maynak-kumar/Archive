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
    let query = `SELECT t.*, u.name as user_name, u.email as user_email, d.name as department_name,
                 w.balance as wallet_balance
                 FROM transactions t
                 JOIN users u ON t.user_id = u.id
                 LEFT JOIN departments d ON u.department_id = d.id
                 LEFT JOIN wallets w ON t.wallet_id = w.id
                 WHERE t.company_id = ? AND t.status IN ('pending', 'flagged')`;
    const params: string[] = [user.company_id];

    if (user.role === 'manager') {
      query = `SELECT t.*, u.name as user_name, u.email as user_email, d.name as department_name,
               w.balance as wallet_balance
               FROM transactions t
               JOIN users u ON t.user_id = u.id
               LEFT JOIN departments d ON u.department_id = d.id
               LEFT JOIN wallets w ON t.wallet_id = w.id
               WHERE t.company_id = ? AND t.status IN ('pending', 'flagged')
               AND u.department_id = ?`;
      params.push(user.department_id || '');
    }

    query += ` ORDER BY t.created_at DESC`;

    const result = db.exec(query, params);
    const approvals = result[0]?.values.map(row => ({
      id: row[0] as string,
      walletId: row[1] as string,
      userId: row[2] as string,
      companyId: row[3] as string,
      merchantName: row[4] as string,
      amount: row[5] as number,
      category: row[6] as string,
      status: row[7] as string,
      receiptUrl: row[8] as string | null,
      notes: row[9] as string | null,
      transactionDate: row[10] as string,
      flaggedReason: row[11] as string | null,
      aiConfidence: row[12] as number | null,
      aiSuggestion: row[13] as string | null,
      createdAt: row[14] as string,
      userName: row[15] as string,
      userEmail: row[16] as string,
      departmentName: row[17] as string | null,
      walletBalance: row[18] as number | null
    })) || [];

    return NextResponse.json({ approvals });
  } catch (error) {
    console.error('Get approvals error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { transactionId, action, comments } = body;

    const db = await getDb();
    const newStatus = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'flagged';

    db.run(`UPDATE transactions SET status = ? WHERE id = ?`, [newStatus, transactionId]);

    const approvalId = generateId('apr');
    db.run(
      `INSERT INTO approvals (id, transaction_id, approver_id, status, comments) VALUES (?, ?, ?, ?, ?)`,
      [approvalId, transactionId, user.id, action, comments]
    );

    const transactionResult = db.exec(`SELECT user_id, amount, merchant_name FROM transactions WHERE id = ?`, [transactionId]);
    const transaction = transactionResult[0]?.values[0];
    
    if (transaction && action === 'approve') {
      const employeeId = transaction[0] as string;
      const notificationId = generateId('notif');
      db.run(
        `INSERT INTO notifications (id, user_id, title, message) VALUES (?, ?, ?, ?)`,
        [notificationId, employeeId, 'Expense Approved', `Your expense of ₹${transaction[1]} at ${transaction[2]} has been approved.`]
      );
    }

    saveDb();

    return NextResponse.json({ message: `Transaction ${action}d successfully` });
  } catch (error) {
    console.error('Process approval error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
