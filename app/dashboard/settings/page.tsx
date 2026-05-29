'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { User, Bell, Shield, CreditCard, Users, Save } from 'lucide-react';

interface UserData {
  id: string;
  name: string;
  email: string;
  role: string;
  companyId: string;
}

export default function SettingsPage() {
  const [user, setUser] = useState<UserData | null>(null);
  const [profile, setProfile] = useState({ name: '', email: '' });
  const [notifications, setNotifications] = useState({ email: true, push: true, approvals: true, weekly: false });

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setProfile({ name: data.user.name, email: data.user.email });
        }
      } catch (error) {
        console.error('Failed to fetch user:', error);
      }
    };
    fetchUser();
  }, []);

  const handleSaveProfile = async () => {
    // Profile update would go here
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 mt-1">Manage your account and preferences</p>
      </div>

      <Tabs defaultValue="profile" className="w-full">
        <TabsList>
          <TabsTrigger value="profile" className="gap-2"><User className="w-4 h-4" />Profile</TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2"><Bell className="w-4 h-4" />Notifications</TabsTrigger>
          <TabsTrigger value="security" className="gap-2"><Shield className="w-4 h-4" />Security</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card className="border-0 shadow-sm max-w-2xl">
            <CardHeader><CardTitle>Profile Information</CardTitle><CardDescription>Update your personal details</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" value={profile.name} onChange={(e) => setProfile(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={profile.email} onChange={(e) => setProfile(prev => ({ ...prev, email: e.target.value }))} disabled />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Input value={user?.role?.replace('_', ' ')} disabled className="capitalize" />
              </div>
              <Button onClick={handleSaveProfile} className="bg-teal-600 hover:bg-teal-700 gap-2"><Save className="w-4 h-4" />Save Changes</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications">
          <Card className="border-0 shadow-sm max-w-2xl">
            <CardHeader><CardTitle>Notification Preferences</CardTitle><CardDescription>Choose how you want to be notified</CardDescription></CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div><p className="font-medium text-gray-900">Email Notifications</p><p className="text-sm text-gray-500">Receive updates via email</p></div>
                <Switch checked={notifications.email} onCheckedChange={(v) => setNotifications(prev => ({ ...prev, email: v }))} />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div><p className="font-medium text-gray-900">Push Notifications</p><p className="text-sm text-gray-500">Receive push notifications in browser</p></div>
                <Switch checked={notifications.push} onCheckedChange={(v) => setNotifications(prev => ({ ...prev, push: v }))} />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div><p className="font-medium text-gray-900">Approval Alerts</p><p className="text-sm text-gray-500">Get notified when expenses need approval</p></div>
                <Switch checked={notifications.approvals} onCheckedChange={(v) => setNotifications(prev => ({ ...prev, approvals: v }))} />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div><p className="font-medium text-gray-900">Weekly Summary</p><p className="text-sm text-gray-500">Receive weekly spending summary</p></div>
                <Switch checked={notifications.weekly} onCheckedChange={(v) => setNotifications(prev => ({ ...prev, weekly: v }))} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card className="border-0 shadow-sm max-w-2xl">
            <CardHeader><CardTitle>Security Settings</CardTitle><CardDescription>Manage your account security</CardDescription></CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div>
                  <p className="font-medium text-gray-900 mb-2">Change Password</p>
                  <div className="space-y-3">
                    <Input type="password" placeholder="Current password" />
                    <Input type="password" placeholder="New password" />
                    <Input type="password" placeholder="Confirm new password" />
                    <Button className="bg-teal-600 hover:bg-teal-700">Update Password</Button>
                  </div>
                </div>
                <Separator />
                <div>
                  <p className="font-medium text-gray-900 mb-2">Two-Factor Authentication</p>
                  <p className="text-sm text-gray-500 mb-3">Add an extra layer of security to your account</p>
                  <Button variant="outline">Enable 2FA</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
