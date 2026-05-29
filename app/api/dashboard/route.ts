import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const db = await getDb();
    const companyId = user.company_id;
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const lastMonthFirst = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0];
    const lastMonthLast = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0];

    const totalSpendResult = db.exec(
      `SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE company_id = ? AND transaction_date >= ?`,
      [companyId, firstOfMonth]
    );
    const totalSpendThisMonth = totalSpendResult[0]?.values[0]?.[0] as number || 0;

    const lastMonthSpendResult = db.exec(
      `SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE company_id = ? AND transaction_date >= ? AND transaction_date <= ?`,
      [companyId, lastMonthFirst, lastMonthLast]
    );
    const totalSpendLastMonth = lastMonthSpendResult[0]?.values[0]?.[0] as number || 0;

    const spendChange = totalSpendLastMonth > 0 
      ? ((totalSpendThisMonth - totalSpendLastMonth) / totalSpendLastMonth) * 100 
      : 0;

    const transactionCountResult = db.exec(
      `SELECT COUNT(*) as count FROM transactions WHERE company_id = ? AND transaction_date >= ?`,
      [companyId, firstOfMonth]
    );
    const transactionCount = transactionCountResult[0]?.values[0]?.[0] as number || 0;

    const pendingApprovalsResult = db.exec(
      `SELECT COUNT(*) as count FROM transactions WHERE company_id = ? AND status = 'pending'`,
      [companyId]
    );
    const pendingApprovals = pendingApprovalsResult[0]?.values[0]?.[0] as number || 0;

    const violationsResult = db.exec(
      `SELECT COUNT(*) as count FROM transactions WHERE company_id = ? AND status = 'flagged' AND transaction_date >= ?`,
      [companyId, firstOfMonth]
    );
    const policyViolations = violationsResult[0]?.values[0]?.[0] as number || 0;

    const dailySpendResult = db.exec(
      `SELECT transaction_date, SUM(amount) as daily_total 
       FROM transactions 
       WHERE company_id = ? AND transaction_date >= ?
       GROUP BY transaction_date 
       ORDER BY transaction_date`,
      [companyId, thirtyDaysAgo]
    );
    const dailySpend = dailySpendResult[0]?.values.map(row => ({
      date: row[0] as string,
      amount: row[1] as number
    })) || [];

    const categorySpendResult = db.exec(
      `SELECT category, SUM(amount) as total 
       FROM transactions 
       WHERE company_id = ? AND transaction_date >= ?
       GROUP BY category`,
      [companyId, firstOfMonth]
    );
    const categorySpend = categorySpendResult[0]?.values.map(row => ({
      category: row[0] as string,
      amount: row[1] as number
    })) || [];

    const topEmployeesResult = db.exec(
      `SELECT u.name, SUM(t.amount) as total 
       FROM transactions t
       JOIN users u ON t.user_id = u.id
       WHERE t.company_id = ? AND t.transaction_date >= ?
       GROUP BY t.user_id
       ORDER BY total DESC
       LIMIT 10`,
      [companyId, firstOfMonth]
    );
    const topEmployees = topEmployeesResult[0]?.values.map(row => ({
      name: row[0] as string,
      amount: row[1] as number
    })) || [];

    const recentTransactionsResult = db.exec(
      `SELECT t.id, t.merchant_name, t.amount, t.category, t.status, t.transaction_date, u.name as user_name
       FROM transactions t
       JOIN users u ON t.user_id = u.id
       WHERE t.company_id = ?
       ORDER BY t.created_at DESC
       LIMIT 10`,
      [companyId]
    );
    const recentTransactions = recentTransactionsResult[0]?.values.map(row => ({
      id: row[0] as string,
      merchantName: row[1] as string,
      amount: row[2] as number,
      category: row[3] as string,
      status: row[4] as string,
      transactionDate: row[5] as string,
      userName: row[6] as string
    })) || [];

    const flaggedTransactionsResult = db.exec(
      `SELECT t.id, t.merchant_name, t.amount, t.category, t.flagged_reason, t.transaction_date, u.name as user_name
       FROM transactions t
       JOIN users u ON t.user_id = u.id
       WHERE t.company_id = ? AND t.status = 'flagged'
       ORDER BY t.created_at DESC
       LIMIT 10`,
      [companyId]
    );
    const flaggedTransactions = flaggedTransactionsResult[0]?.values.map(row => ({
      id: row[0] as string,
      merchantName: row[1] as string,
      amount: row[2] as number,
      category: row[3] as string,
      flaggedReason: row[4] as string,
      transactionDate: row[5] as string,
      userName: row[6] as string
    })) || [];

    return NextResponse.json({
      metrics: {
        totalSpendThisMonth,
        totalSpendLastMonth,
        spendChange,
        transactionCount,
        pendingApprovals,
        policyViolations
      },
      dailySpend,
      categorySpend,
      topEmployees,
      recentTransactions,
      flaggedTransactions
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
