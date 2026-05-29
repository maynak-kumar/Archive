'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  CheckCircle, XCircle, AlertTriangle, Clock, Receipt, 
  User, Building, Calendar, MessageSquare, ArrowUpRight
} from 'lucide-react';
import { formatCurrency, formatDate, getStatusColor } from '@/lib/utils-app';

interface Approval {
  id: string;
  merchantName: string;
  amount: number;
  category: string;
  status: string;
  transactionDate: string;
  flaggedReason: string | null;
  aiConfidence: number | null;
  aiSuggestion: string | null;
  notes: string | null;
  userName: string;
  userEmail: string;
  departmentName: string | null;
  walletBalance: number | null;
}

export default function ApprovalsPage() {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchApprovals();
  }, []);

  const fetchApprovals = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/approvals');
      if (res.ok) {
        const data = await res.json();
        setApprovals(data.approvals);
      }
    } catch (error) {
      console.error('Failed to fetch approvals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (transactionId: string, action: 'approve' | 'reject') => {
    setProcessing(transactionId);
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId, action, comments: comments[transactionId] || '' })
      });
      if (res.ok) {
        setApprovals(prev => prev.filter(a => a.id !== transactionId));
      }
    } catch (error) {
      console.error('Action failed:', error);
    } finally {
      setProcessing(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Approvals</h1>
        <p className="text-gray-500 mt-1">Review and approve pending transactions</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{approvals.filter(a => a.status === 'pending').length}</p>
              <p className="text-sm text-gray-500">Pending</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{approvals.filter(a => a.status === 'flagged').length}</p>
              <p className="text-sm text-gray-500">Flagged</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-teal-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{approvals.length}</p>
              <p className="text-sm text-gray-500">Total to Review</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="border-0 shadow-sm">
              <CardContent className="p-6">
                <Skeleton className="h-32 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : approvals.length === 0 ? (
        <Card className="border-0 shadow-sm">
          <CardContent className="p-12 text-center">
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-1">All caught up!</h3>
            <p className="text-gray-500">No pending approvals at the moment</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {approvals.map((approval) => (
            <Card key={approval.id} className={`border-0 shadow-sm ${approval.status === 'flagged' ? 'border-l-4 border-l-red-500' : ''}`}>
              <CardContent className="p-6">
                <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                        approval.status === 'flagged' ? 'bg-red-100' : 'bg-amber-100'
                      }`}>
                        {approval.status === 'flagged' ? (
                          <AlertTriangle className="w-6 h-6 text-red-600" />
                        ) : (
                          <Clock className="w-6 h-6 text-amber-600" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-semibold text-gray-900">{approval.merchantName}</h3>
                          <Badge className={getStatusColor(approval.status)}>{approval.status}</Badge>
                        </div>
                        <p className="text-sm text-gray-500">{approval.category} • {formatDate(approval.transactionDate)}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div className="flex items-center gap-2 text-sm">
                        <User className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-600">{approval.userName}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Building className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-600">{approval.departmentName || 'Unassigned'}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-600">{formatDate(approval.transactionDate)}</span>
                      </div>
                      {approval.aiConfidence && (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-gray-400">AI Confidence:</span>
                          <span className={`font-medium ${approval.aiConfidence > 0.8 ? 'text-green-600' : 'text-amber-600'}`}>
                            {(approval.aiConfidence * 100).toFixed(0)}%
                          </span>
                        </div>
                      )}
                    </div>

                    {approval.flaggedReason && (
                      <div className="p-3 bg-red-50 border border-red-100 rounded-lg mb-4">
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-red-800">Policy Violation</p>
                            <p className="text-sm text-red-600">{approval.flaggedReason}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {approval.aiSuggestion && (
                      <div className="p-3 bg-teal-50 border border-teal-100 rounded-lg mb-4">
                        <div className="flex items-start gap-2">
                          <MessageSquare className="w-4 h-4 text-teal-600 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-teal-800">AI Suggestion</p>
                            <p className="text-sm text-teal-700">{approval.aiSuggestion}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <Textarea
                      placeholder="Add comments (optional)..."
                      value={comments[approval.id] || ''}
                      onChange={(e) => setComments(prev => ({ ...prev, [approval.id]: e.target.value }))}
                      className="text-sm"
                    />
                  </div>

                  <div className="flex flex-col items-center gap-4 lg:min-w-[200px]">
                    <div className="text-center">
                      <p className="text-3xl font-bold text-gray-900">{formatCurrency(approval.amount)}</p>
                      <p className="text-sm text-gray-500">Transaction Amount</p>
                    </div>
                    <div className="flex gap-2 w-full">
                      <Button
                        onClick={() => handleAction(approval.id, 'approve')}
                        disabled={processing === approval.id}
                        className="flex-1 bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        onClick={() => handleAction(approval.id, 'reject')}
                        disabled={processing === approval.id}
                        variant="outline"
                        className="flex-1 border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Reject
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
