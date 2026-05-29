import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb, saveDb } from '@/lib/db';
import { categorizeTransaction, checkPolicyViolations } from '@/lib/ai-service';
import { generateId } from '@/lib/utils-app';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const category = searchParams.get('category');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const search = searchParams.get('search');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    const db = await getDb();
    let query = `SELECT t.*, u.name as user_name, w.balance as wallet_balance
                 FROM transactions t
                 JOIN users u ON t.user_id = u.id
                 LEFT JOIN wallets w ON t.wallet_id = w.id
                 WHERE t.company_id = ?`;
    const params: (string | number)[] = [user.company_id];

    if (status) {
      query += ` AND t.status = ?`;
      params.push(status);
    }
    if (category) {
      query += ` AND t.category = ?`;
      params.push(category);
    }
    if (startDate) {
      query += ` AND t.transaction_date >= ?`;
      params.push(startDate);
    }
    if (endDate) {
      query += ` AND t.transaction_date <= ?`;
      params.push(endDate);
    }
    if (search) {
      query += ` AND (t.merchant_name LIKE ? OR CAST(t.amount AS TEXT) LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY t.created_at DESC LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    const result = db.exec(query, params);
    const transactions = result[0]?.values.map(row => ({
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
      walletBalance: row[16] as number | null
    })) || [];

    const countResult = db.exec(
      `SELECT COUNT(*) FROM transactions WHERE company_id = ?`,
      [user.company_id]
    );
    const total = countResult[0]?.values[0]?.[0] as number || 0;

    return NextResponse.json({ transactions, total, limit, offset });
  } catch (error) {
    console.error('Get transactions error:', error);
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
    const { merchantName, amount, category, transactionDate, notes, receiptUrl } = body;

    if (!merchantName || !amount || !transactionDate) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const db = await getDb();

    const walletResult = db.exec(
      `SELECT id, balance FROM wallets WHERE user_id = ?`,
      [user.id]
    );
    const wallet = walletResult[0]?.values[0];
    if (!wallet) {
      return NextResponse.json({ error: 'Wallet not found' }, { status: 404 });
    }
    const walletId = wallet[0] as string;
    const currentBalance = wallet[1] as number;

    if (currentBalance < amount) {
      return NextResponse.json({ error: 'Insufficient wallet balance' }, { status: 400 });
    }

    const aiCategoryResult = await categorizeTransaction(merchantName, amount, transactionDate);
    const finalCategory = category || aiCategoryResult.category;

    const policiesResult = db.exec(
      `SELECT id, name, type, threshold, category, time_restriction, merchant_blacklist FROM policies WHERE company_id = ?`,
      [user.company_id]
    );
    const policies = policiesResult[0]?.values.map(row => ({
      id: row[0] as string,
      name: row[1] as string,
      type: row[2] as string,
      threshold: row[3] as number | null,
      category: row[4] as string | null,
      time_restriction: row[5] as string | null,
      merchant_blacklist: row[6] as string | null
    })) || [];

    const violations = await checkPolicyViolations(merchantName, amount, finalCategory, transactionDate, policies);

    const status = violations.length > 0 ? 'flagged' : 'pending';
    const flaggedReason = violations.length > 0 
      ? violations.map(v => v.violation).join('; ')
      : null;

    const transactionId = generateId('txn');

    db.run(
      `INSERT INTO transactions (id, wallet_id, user_id, company_id, merchant_name, amount, category, status, receipt_url, notes, transaction_date, flagged_reason, ai_confidence)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [transactionId, walletId, user.id, user.company_id, merchantName, amount, finalCategory, status, receiptUrl, notes, transactionDate, flaggedReason, aiCategoryResult.confidence]
    );

    if (violations.length > 0) {
      const managerResult = db.exec(
        `SELECT id FROM users WHERE department_id = ? AND role = 'manager'`,
        [user.department_id]
      );
      const managerId = managerResult[0]?.values[0]?.[0] as string;
      
      if (managerId) {
        const notificationId = generateId('notif');
        db.run(
          `INSERT INTO notifications (id, user_id, title, message) VALUES (?, ?, ?, ?)`,
          [notificationId, managerId, 'Expense Flagged', `New expense of ₹${amount} at ${merchantName} has been flagged for review.`]
        );
      }
    }

    saveDb();

    return NextResponse.json({
      transaction: {
        id: transactionId,
        merchantName,
        amount,
        category: finalCategory,
        status,
        flaggedReason,
        aiConfidence: aiCategoryResult.confidence
      },
      violations,
      message: status === 'flagged' ? 'Transaction flagged for review' : 'Transaction submitted for approval'
    });
  } catch (error) {
    console.error('Create transaction error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
