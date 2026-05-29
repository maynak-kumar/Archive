import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const department = searchParams.get('department');
    const category = searchParams.get('category');
    const format = searchParams.get('format') || 'json';

    const db = await getDb();
    let query = `SELECT t.*, u.name as user_name, d.name as department_name
                 FROM transactions t
                 JOIN users u ON t.user_id = u.id
                 LEFT JOIN departments d ON u.department_id = d.id
                 WHERE t.company_id = ?`;
    const params: (string | number)[] = [user.company_id];

    if (startDate) {
      query += ` AND t.transaction_date >= ?`;
      params.push(startDate);
    }
    if (endDate) {
      query += ` AND t.transaction_date <= ?`;
      params.push(endDate);
    }
    if (department) {
      query += ` AND u.department_id = ?`;
      params.push(department);
    }
    if (category) {
      query += ` AND t.category = ?`;
      params.push(category);
    }

    query += ` ORDER BY t.transaction_date DESC`;

    const result = db.exec(query, params);
    const transactions = result[0]?.values.map(row => ({
      date: row[10] as string,
      merchantName: row[4] as string,
      amount: row[5] as number,
      category: row[6] as string,
      status: row[7] as string,
      userName: row[15] as string,
      departmentName: row[16] as string || 'Unassigned'
    })) || [];

    const summary = {
      totalAmount: transactions.reduce((sum, t) => sum + t.amount, 0),
      transactionCount: transactions.length,
      approvedCount: transactions.filter(t => t.status === 'approved').length,
      pendingCount: transactions.filter(t => t.status === 'pending').length,
      flaggedCount: transactions.filter(t => t.status === 'flagged').length,
      byCategory: {} as Record<string, number>,
      byDepartment: {} as Record<string, number>
    };

    transactions.forEach(t => {
      summary.byCategory[t.category] = (summary.byCategory[t.category] || 0) + t.amount;
      summary.byDepartment[t.departmentName] = (summary.byDepartment[t.departmentName] || 0) + t.amount;
    });

    if (format === 'csv') {
      const csvHeader = 'Date,Merchant,Amount,Category,Status,Employee,Department\n';
      const csvRows = transactions.map(t => 
        `${t.date},${t.merchantName},${t.amount},${t.category},${t.status},${t.userName},${t.departmentName}`
      ).join('\n');
      
      return new NextResponse(csvHeader + csvRows, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': 'attachment; filename=expense-report.csv'
        }
      });
    }

    return NextResponse.json({ transactions, summary });
  } catch (error) {
    console.error('Generate report error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
