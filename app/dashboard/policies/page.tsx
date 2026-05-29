'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Shield, Plus, AlertTriangle, Clock, Ban, Calendar, DollarSign, Tag } from 'lucide-react';

interface Policy {
  id: string;
  name: string;
  type: string;
  threshold: number | null;
  category: string | null;
  merchantBlacklist: string | null;
  timeRestriction: string | null;
  createdAt: string;
}

const policyTypeLabels: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  amount_threshold: { label: 'Amount Limit', icon: DollarSign, color: 'bg-blue-100 text-blue-700' },
  category_limit: { label: 'Category Limit', icon: Tag, color: 'bg-purple-100 text-purple-700' },
  time_restriction: { label: 'Time Restriction', icon: Clock, color: 'bg-amber-100 text-amber-700' },
  weekend_flag: { label: 'Weekend Flag', icon: Calendar, color: 'bg-teal-100 text-teal-700' },
  merchant_blacklist: { label: 'Blacklist', icon: Ban, color: 'bg-red-100 text-red-700' }
};

export default function PoliciesPage() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '', type: '', threshold: '', category: '', merchantBlacklist: '', timeRestriction: ''
  });

  useEffect(() => { fetchPolicies(); }, []);

  const fetchPolicies = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/policies');
      if (res.ok) {
        const data = await res.json();
        setPolicies(data.policies);
      }
    } catch (error) {
      console.error('Failed to fetch policies:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name, type: formData.type,
          threshold: formData.threshold ? parseFloat(formData.threshold) : null,
          category: formData.category || null, merchantBlacklist: formData.merchantBlacklist || null,
          timeRestriction: formData.timeRestriction || null
        })
      });
      if (res.ok) {
        setDialogOpen(false);
        setFormData({ name: '', type: '', threshold: '', category: '', merchantBlacklist: '', timeRestriction: '' });
        fetchPolicies();
      }
    } catch (error) {
      console.error('Create policy failed:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Spending Policies</h1>
          <p className="text-gray-500 mt-1">Configure expense rules and restrictions</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-teal-600 hover:bg-teal-700">
              <Plus className="w-4 h-4" />Add Policy
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader><DialogTitle>Create New Policy</DialogTitle></DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Policy Name</Label>
                <Input id="name" placeholder="e.g., Single Transaction Limit" value={formData.name} onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Policy Type</Label>
                <Select value={formData.type} onValueChange={(v) => setFormData(prev => ({ ...prev, type: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="amount_threshold">Amount Limit</SelectItem>
                    <SelectItem value="category_limit">Category Limit</SelectItem>
                    <SelectItem value="time_restriction">Time Restriction</SelectItem>
                    <SelectItem value="weekend_flag">Weekend Flag</SelectItem>
                    <SelectItem value="merchant_blacklist">Merchant Blacklist</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {formData.type === 'amount_threshold' || formData.type === 'category_limit' ? (
                <div className="space-y-2">
                  <Label htmlFor="threshold">Threshold (₹)</Label>
                  <Input id="threshold" type="number" placeholder="e.g., 10000" value={formData.threshold} onChange={(e) => setFormData(prev => ({ ...prev, threshold: e.target.value }))} />
                </div>
              ) : null}
              {formData.type === 'category_limit' ? (
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select value={formData.category} onValueChange={(v) => setFormData(prev => ({ ...prev, category: v }))}>
                    <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Meals">Meals</SelectItem><SelectItem value="Travel">Travel</SelectItem><SelectItem value="Accommodation">Accommodation</SelectItem><SelectItem value="Software">Software</SelectItem><SelectItem value="Office Supplies">Office Supplies</SelectItem><SelectItem value="Marketing">Marketing</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
              {formData.type === 'time_restriction' ? (
                <div className="space-y-2">
                  <Label htmlFor="timeRestriction">Time Window (e.g., 23:00-06:00)</Label>
                  <Input id="timeRestriction" placeholder="23:00-06:00" value={formData.timeRestriction} onChange={(e) => setFormData(prev => ({ ...prev, timeRestriction: e.target.value }))} />
                </div>
              ) : null}
              {formData.type === 'merchant_blacklist' ? (
                <div className="space-y-2">
                  <Label htmlFor="merchantBlacklist">Blocked Merchants (comma-separated)</Label>
                  <Input id="merchantBlacklist" placeholder="Casino, Liquor Store, Poker" value={formData.merchantBlacklist} onChange={(e) => setFormData(prev => ({ ...prev, merchantBlacklist: e.target.value }))} />
                </div>
              ) : null}
              <Button type="submit" className="w-full bg-teal-600 hover:bg-teal-700">Create Policy</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm"><CardContent className="p-4 flex items-center gap-4"><div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center"><Shield className="w-5 h-5 text-teal-600" /></div><div><p className="text-2xl font-bold text-gray-900">{policies.length}</p><p className="text-sm text-gray-500">Total Policies</p></div></CardContent></Card>
        <Card className="border-0 shadow-sm"><CardContent className="p-4 flex items-center gap-4"><div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center"><AlertTriangle className="w-5 h-5 text-amber-600" /></div><div><p className="text-2xl font-bold text-gray-900">{policies.filter(p => p.type === 'amount_threshold' || p.type === 'category_limit').length}</p><p className="text-sm text-gray-500">Limit Policies</p></div></CardContent></Card>
        <Card className="border-0 shadow-sm"><CardContent className="p-4 flex items-center gap-4"><div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center"><Ban className="w-5 h-5 text-red-600" /></div><div><p className="text-2xl font-bold text-gray-900">{policies.filter(p => p.type === 'merchant_blacklist').length}</p><p className="text-sm text-gray-500">Blacklists</p></div></CardContent></Card>
      </div>

      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          {loading ? (<div className="p-6 space-y-4">{[...Array(3)].map((_, i) => (<Skeleton key={i} className="h-20 w-full" />))}</div>) : policies.length === 0 ? (
            <div className="p-12 text-center"><Shield className="w-12 h-12 text-gray-300 mx-auto mb-4" /><h3 className="text-lg font-medium text-gray-900 mb-1">No policies configured</h3><p className="text-gray-500">Create your first spending policy to get started</p></div>
          ) : (
            <div className="divide-y divide-gray-100">
              {policies.map((policy) => {
                const typeInfo = policyTypeLabels[policy.type] || { label: policy.type, icon: Shield, color: 'bg-gray-100 text-gray-700' };
                const TypeIcon = typeInfo.icon;
                return (
                  <div key={policy.id} className="p-4 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${typeInfo.color}`}><TypeIcon className="w-5 h-5" /></div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{policy.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">{typeInfo.label}</Badge>
                            {policy.threshold && <span className="text-xs text-gray-500">₹{policy.threshold.toLocaleString()}</span>}
                            {policy.category && <span className="text-xs text-gray-500">{policy.category}</span>}
                            {policy.timeRestriction && <span className="text-xs text-gray-500">{policy.timeRestriction}</span>}
                            {policy.merchantBlacklist && <span className="text-xs text-gray-500">{policy.merchantBlacklist}</span>}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
