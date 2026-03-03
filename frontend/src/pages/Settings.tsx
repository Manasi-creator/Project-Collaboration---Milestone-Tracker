import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient } from '@/services/apiClient';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
// Theme toggle / appearance removed from this page

export default function Settings() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  
  const [username, setUsername] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [usernameError, setUsernameError] = useState('');

  useEffect(() => {
    if (user) {
      setUsername(user.username);
    }
  }, [user]);

  const validateUsername = async (newUsername: string) => {
    if (!newUsername || newUsername === user?.username) {
      setUsernameError('');
      return true;
    }

    if (newUsername.length < 3) {
      setUsernameError('Username must be at least 3 characters long');
      return false;
    }

    // Check if username matches email format and validate
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (emailRegex.test(newUsername)) {
      setUsernameError('Username cannot be an email address');
      return false;
    }

    setUsernameError('');
    return true;
  };

  const handleUsernameChange = async (value: string) => {
    setUsername(value);
    await validateUsername(value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Validate inputs
      if (username && username !== user?.username) {
        const isValid = await validateUsername(username);
        if (!isValid) {
          setIsLoading(false);
          return;
        }
      }

      if (oldPassword || newPassword || confirmPassword) {
        if (!oldPassword || !newPassword || !confirmPassword) {
          toast({
            title: 'Validation Error',
            description: 'Please fill in all password fields to change password.',
            variant: 'destructive',
          });
          setIsLoading(false);
          return;
        }

        if (newPassword !== confirmPassword) {
          toast({
            title: 'Validation Error',
            description: 'New password and confirm password do not match.',
            variant: 'destructive',
          });
          setIsLoading(false);
          return;
        }

        if (newPassword.length < 6) {
          toast({
            title: 'Validation Error',
            description: 'New password must be at least 6 characters long.',
            variant: 'destructive',
          });
          setIsLoading(false);
          return;
        }
      }

      // Prepare update payload
      const updateData: any = {};
      if (username && username !== user?.username) {
        updateData.Username = username;
      }
      if (oldPassword && newPassword) {
        updateData.OldPassword = oldPassword;
        updateData.NewPassword = newPassword;
      }

      if (Object.keys(updateData).length === 0) {
        toast({
          title: 'No Changes',
          description: 'Please make changes before saving.',
        });
        setIsLoading(false);
        return;
      }

      // Call API
      const response = await apiClient.put('/users/profile', updateData);

      toast({
        title: 'Success',
        description: response.data.message || 'Profile updated successfully!',
      });

      // Update local storage and context
      if (response.data.user) {
        const updatedUser = {
          ...user!,
          username: response.data.user.username,
        };
        localStorage.setItem('userProfile', JSON.stringify(updatedUser));
        
        // If password was changed, force re-login
        if (oldPassword && newPassword) {
          toast({
            title: 'Password Changed',
            description: 'Please sign in with your new password.',
          });
          setTimeout(() => {
            logout();
          }, 2000);
        } else {
          // Reload page to update user context
          window.location.reload();
        }
      }

      // Clear form
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');

    } catch (error: any) {
      console.error('Error updating profile:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to update profile. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account settings and preferences</p>
      </div>

      <div className="grid gap-6">
        {/* Profile Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Profile Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Email (Read-only) */}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="bg-muted"
                />
                <p className="text-sm text-muted-foreground">Email cannot be changed</p>
              </div>

              {/* Username */}
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => handleUsernameChange(e.target.value)}
                  placeholder="Enter your username"
                />
                {usernameError && (
                  <p className="text-sm text-destructive">{usernameError}</p>
                )}
              </div>

              {/* Password Change */}
              <div className="space-y-4">
                <div>
                  <Label className="text-base font-semibold">Change Password</Label>
                  <p className="text-sm text-muted-foreground mt-1">Leave blank if you don't want to change your password</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="oldPassword">Old Password</Label>
                  <Input
                    id="oldPassword"
                    type="password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    placeholder="Enter your current password"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter your new password"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm your new password"
                  />
                </div>
              </div>

              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? 'Saving...' : 'Save Changes'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Appearance settings removed — theme is controlled globally in the app */}
      </div>
    </div>
  );
}

