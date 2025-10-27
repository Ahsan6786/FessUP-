
'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth, useUser, useFirestore, useStorage } from '@/firebase';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword, updateProfile } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Camera } from 'lucide-react';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import type { User as AppUser } from '@/lib/types';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

export default function SettingsPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoadingPassword, setIsLoadingPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [name, setName] = useState('');
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [userData, setUserData] = useState<AppUser | null>(null);

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const auth = useAuth();
  const { user } = useUser();
  const firestore = useFirestore();
  const storage = useStorage();
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    if (user && firestore) {
      const userDocRef = doc(firestore, 'users', user.uid);
      const unsubscribe = onSnapshot(userDocRef, (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as AppUser;
          setUserData(data);
          setName(data.name || '');
          setPhotoPreview(data.photoURL || null);
        }
      });
      return () => unsubscribe();
    }
  }, [user, firestore]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if(file) {
        setPhotoFile(file);
        const reader = new FileReader();
        reader.onloadend = () => {
            setPhotoPreview(reader.result as string);
        }
        reader.readAsDataURL(file);
    }
  }

  const handleUploadPhoto = async () => {
    if (!photoFile || !user || !storage) return;

    setIsUploading(true);
    const storageRef = ref(storage, `profilePictures/${user.uid}/${photoFile.name}`);

    try {
        await uploadBytes(storageRef, photoFile);
        const downloadURL = await getDownloadURL(storageRef);

        const userDocRef = doc(firestore, 'users', user.uid);
        await updateDoc(userDocRef, { photoURL: downloadURL });
        if(auth?.currentUser) {
            await updateProfile(auth.currentUser, { photoURL: downloadURL });
        }

        toast({ title: 'Profile Photo Updated!', description: 'Your new photo is now live.'});
        setPhotoFile(null);
    } catch (error: any) {
        toast({ title: 'Upload Failed', description: error.message, variant: 'destructive' });
    } finally {
        setIsUploading(false);
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !auth) {
      toast({
        title: 'Not Authenticated',
        description: 'You must be logged in to change your password.',
        variant: 'destructive',
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({
        title: 'Passwords do not match',
        description: 'Please ensure the new password and confirmation match.',
        variant: 'destructive',
      });
      return;
    }

    if (newPassword.length < 6) {
        toast({
            title: 'Password too short',
            description: 'Your new password must be at least 6 characters long.',
            variant: 'destructive',
        });
        return;
    }

    setIsLoadingPassword(true);

    try {
      if (user.email) {
        const credential = EmailAuthProvider.credential(user.email, currentPassword);
        
        await reauthenticateWithCredential(user, credential);
        
        await updatePassword(user, newPassword);

        toast({
          title: 'Password Changed Successfully',
          description: 'Your password has been updated.',
        });
        
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        throw new Error("User email not found. Cannot change password.");
      }
    } catch (error: any) {
      let errorMessage = error.message;
      if (error.code === 'auth/wrong-password') {
        errorMessage = 'The current password you entered is incorrect.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many attempts. Please try again later.';
      }
      toast({
        title: 'Password Change Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoadingPassword(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !firestore || !name.trim()) {
        toast({ title: 'Name cannot be empty.', variant: 'destructive'});
        return;
    }

    setIsLoadingProfile(true);
    const userDocRef = doc(firestore, 'users', user.uid);
    const updatePayload = { name: name.trim() };

    try {
        await updateDoc(userDocRef, updatePayload);
        toast({ title: 'Profile Updated!', description: 'Your name has been successfully updated.'});
    } catch(error) {
        const permissionError = new FirestorePermissionError({
            path: userDocRef.path,
            operation: 'update',
            requestResourceData: updatePayload,
        });
        errorEmitter.emit('permission-error', permissionError);
    } finally {
        setIsLoadingProfile(false);
    }
  }

  const getFallbackInitial = () => {
    if(userData?.name) return userData.name.charAt(0).toUpperCase();
    if(userData?.email) return userData.email.charAt(0).toUpperCase();
    return 'U';
  }

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <h1 className="text-3xl font-bold">Settings</h1>
      
      <Card className="max-w-xl mx-auto">
        <CardHeader>
          <CardTitle>Profile Information</CardTitle>
          <CardDescription>Update your display name and profile picture.</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="space-y-6">
                <div className="flex flex-col items-center space-y-4">
                    <div className="relative">
                        <Avatar className="w-32 h-32 text-4xl">
                            <AvatarImage src={photoPreview || undefined} />
                            <AvatarFallback>{getFallbackInitial()}</AvatarFallback>
                        </Avatar>
                        <Button
                            variant="outline"
                            size="icon"
                            className="absolute bottom-1 right-1 rounded-full"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <Camera className="w-5 h-5" />
                        </Button>
                        <Input 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            accept="image/png, image/jpeg"
                            onChange={handlePhotoChange}
                        />
                    </div>
                    {photoFile && (
                        <div className="flex flex-col items-center gap-2">
                             <p className="text-sm text-muted-foreground">New photo selected. Click save to upload.</p>
                            <Button onClick={handleUploadPhoto} disabled={isUploading}>
                                {isUploading ? 'Uploading...' : 'Save Photo'}
                            </Button>
                        </div>
                    )}
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">Display Name</Label>
                        <Input 
                            id="name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your display name"
                            disabled={isLoadingProfile}
                        />
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoadingProfile}>
                    {isLoadingProfile ? 'Saving...' : 'Save Name'}
                    </Button>
                </form>
            </div>
        </CardContent>
      </Card>

      <Card className="max-w-xl mx-auto">
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
          <CardDescription>Update your account password here. Make sure it's a strong one!</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="current-password">Current Password</Label>
              <div className="relative">
                <Input
                  id="current-password"
                  type={showCurrentPassword ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  disabled={isLoadingPassword}
                />
                <Button 
                    type="button" 
                    variant="ghost" 
                    size="icon" 
                    className="absolute inset-y-0 right-0 h-full px-3"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                >
                    {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>
              <div className="relative">
                <Input
                  id="new-password"
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  disabled={isLoadingPassword}
                />
                <Button 
                    type="button" 
                    variant="ghost" 
                    size="icon" 
                    className="absolute inset-y-0 right-0 h-full px-3"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <div className="relative">
                 <Input
                  id="confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={isLoadingPassword}
                />
                 <Button 
                    type="button" 
                    variant="ghost"
                    size="icon" 
                    className="absolute inset-y-0 right-0 h-full px-3"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={isLoadingPassword}>
              {isLoadingPassword ? 'Updating Password...' : 'Change Password'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

    