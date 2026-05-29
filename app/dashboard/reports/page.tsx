'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Download, FileText, TrendingUp, TrendingDown, Receipt, PieChart, BarChart3 } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils-app';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart as RechartsPie, Pie, Cell } from 'recharts';

const COLORS = ['#0d9488', '#14b8a6', '#2dd4bf', '#5eead4', '#99f6e4', '#ccfbf1'];

interface ReportData {
  transactions: Array<{ date: string; merchantName: string; amount: number; category: string; status: string; userName: string; departmentName: string }>;
  summary: {
    totalAmount: number;
    transactionCount: number;
    approvedCount: number;
    pendingCount: number;
    flaggedCount: number;
    byCategory: Record<string, number>;
    byDepartment: Record<string, number>;
  };
}

export default function ReportsPage() {
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [department, setDepartment] = useState('all');
  const [category, setCategory] = useState('all');

  useEffect(() => { fetchReport(); }, [startDate, endDate, department, category]);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      if (department !== 'all') params.append('department', department);
      if (category !== 'all') params.append('category', category);

      const res = await fetch(`/api/reports?${params.toString()}`);
      if (res.ok) {
        const result = await res.json();
        setData(result);
      }
    } catch (error) {
      console.error('Failed to fetch report:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = async () => {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (department) params.append('department', department);
    if (category) params.append('category', category);
    params.append('format', 'csv');

    window.open(`/api/reports?${params.toString()}`, '_blank');
  };

  const categoryData = data ? Object.entries(data.summary.byCategory).map(([name, value]) => ({ name, value })) : [];
  const departmentData = data ? Object.entries(data.summary.byDepartment).map(([name, value]) => ({ name, value })) : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
          <p className="text-gray-500 mt-1">Generate expense reports and analytics</p>
        </div>
        <Button variant="outline" className="gap-2" onClick={exportCSV}>
          <Download className="w-4 h-4" />Export CSV
        </Button>
      </div>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start Date</Label>
              <Input id="startDate" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End Date</Label>
              <Input id="endDate" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Department</Label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger><SelectValue placeholder="All" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  <SelectItem value="dept_eng_001">Engineering</SelectItem>
                  <SelectItem value="dept_mkt_001">Marketing</SelectItem>
                  <SelectItem value="dept_ops_001">Operations</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue placeholder="All" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="Travel">Travel</SelectItem><SelectItem value="Meals">Meals</SelectItem><SelectItem value="Accommodation">Accommodation</SelectItem><SelectItem value="Software">Software</SelectItem><SelectItem value="Office Supplies">Office Supplies</SelectItem><SelectItem value="Marketing">Marketing</SelectItem><SelectItem value="Utilities">Utilities</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button variant="outline" className="w-full" onClick={() => { setStartDate(''); setEndDate(''); setDepartment('all'); setCategory('all'); }}>Clear Filters</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">{[...Array(4)].map((_, i) => (<Skeleton key={i} className="h-32 w-full" />))}</div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="border-0 shadow-sm"><CardContent className="p-4"><div className="flex items-center gap-4"><div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center"><FileText className="w-5 h-5 text-teal-600" /></div><div><p className="text-2xl font-bold text-gray-900">{formatCurrency(data.summary.totalAmount)}</p><p className="text-sm text-gray-500">Total Spend</p></div></div></CardContent></Card>
            <Card className="border-0 shadow-sm"><CardContent className="p-4"><div className="flex items-center gap-4"><div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center"><Receipt className="w-5 h-5 text-blue-600" /></div><div><p className="text-2xl font-bold text-gray-900">{data.summary.transactionCount}</p><p className="text-sm text-gray-500">Transactions</p></div></div></CardContent></Card>
            <Card className="border-0 shadow-sm"><CardContent className="p-4"><div className="flex items-center gap-4"><div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center"><TrendingUp className="w-5 h-5 text-green-600" /></div><div><p className="text-2xl font-bold text-gray-900">{data.summary.approvedCount}</p><p className="text-sm text-gray-500">Approved</p></div></div></CardContent></Card>
            <Card className="border-0 shadow-sm"><CardContent className="p-4"><div className="flex items-center gap-4"><div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center"><TrendingDown className="w-5 h-5 text-red-600" /></div><div><p className="text-2xl font-bold text-gray-900">{data.summary.flaggedCount}</p><p className="text-sm text-gray-500">Flagged</p></div></div></CardContent></Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-0 shadow-sm"><CardHeader><CardTitle>Spend by Category</CardTitle></CardHeader><CardContent><div className="h-64"><ResponsiveContainer width="100%" height="100%"><RechartsPie><Pie data={categoryData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({name})=>name}>{categoryData.map((_, i) => (<Cell key={i} fill={COLORS[i % COLORS.length]} />))}</Pie><Tooltip formatter={(v) => formatCurrency(v as number)} /></RechartsPie></ResponsiveContainer></div></CardContent></Card>
            <Card className="border-0 shadow-sm"><CardHeader><CardTitle>Spend by Department</CardTitle></CardHeader><CardContent><div className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={departmentData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" tick={{fontSize:12}} /><YAxis tick={{fontSize:12}} tickFormatter={(v) => `₹${(v/1000).toFixed(0)}k`} /><Tooltip formatter={(v) => formatCurrency(v as number)} /><Bar dataKey="value" fill="#0d9488" /></BarChart></ResponsiveContainer></div></CardContent></Card>
          </div>

          <Card className="border-0 shadow-sm">
            <CardHeader><CardTitle>Transaction Details</CardTitle></CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead><tr className="border-b border-gray-100"><th className="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3">Date</th><th className="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3">Merchant</th><th className="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3">Category</th><th className="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3">Employee</th><th className="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3">Department</th><th className="text-right text-xs font-medium text-gray-500 uppercase px-4 py-3">Amount</th></tr></thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.transactions.slice(0, 20).map((txn, i) => (
                      <tr key={i} className="hover:bg-gray-50"><td className="px-4 py-3 text-sm text-gray-600">{formatDate(txn.date)}</td><td className="px-4 py-3 text-sm font-medium text-gray-900">{txn.merchantName}</td><td className="px-4 py-3 text-sm text-gray-600">{txn.category}</td><td className="px-4 py-3 text-sm text-gray-600">{txn.userName}</td><td className="px-4 py-3 text-sm text-gray-600">{txn.departmentName}</td><td className="px-4 py-3 text-sm font-medium text-gray-900 text-right">{formatCurrency(txn.amount)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
