'use client';

import { useState, useEffect } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { doc, updateDoc, increment } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { ArrowLeft } from 'lucide-react';

export default function PaymentPage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  const handleConfirmPayment = async () => {
    if (!user || !firestore) return;

    setIsProcessing(true);
    const userDocRef = doc(firestore, 'users', user.uid);
    try {
      // This simulates a successful payment confirmation
      await updateDoc(userDocRef, {
        isPremium: true,
        tokens: increment(100),
        totalTokensEarned: increment(100),
      });
      toast({
        title: 'Upgrade Successful!',
        description: 'Welcome to Premium! 100 tokens have been added.',
      });
      router.push('/premium');
    } catch (error) {
      const contextualError = new FirestorePermissionError({
        operation: 'update',
        path: userDocRef.path,
        requestResourceData: { isPremium: true, tokens: increment(100) },
      });
      errorEmitter.emit('permission-error', contextualError);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-background p-4">
       <Image
        src="https://images.unsplash.com/photo-1553095066-5014bc7b7f2d?q=80&w=2787&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
        alt="background"
        fill
        className="object-cover -z-10 opacity-30"
       />
       <div className="absolute top-4 left-4">
        <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
        </Button>
       </div>
      <Card className="max-w-md w-full text-center shadow-2xl">
        <CardHeader>
          <CardTitle className="text-2xl font-bold">Complete Your Purchase</CardTitle>
          <CardDescription>Scan the QR code below with your payment app to upgrade to Premium for ₹99.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-6">
          <div className="p-4 bg-white rounded-lg">
            <Image src="/qr.jpg" alt="Payment QR Code" width={256} height={256} />
          </div>
          <Button
            size="lg"
            className="w-full font-bold text-lg"
            onClick={handleConfirmPayment}
            disabled={isProcessing}
          >
            {isProcessing ? 'Processing...' : 'Confirm Payment'}
          </Button>
          <p className="text-xs text-muted-foreground">
            After payment, click the confirm button. This is a mock-up; no real payment will be processed.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
