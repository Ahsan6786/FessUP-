
'use client';

import { useEffect } from 'react';
import { useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { ArrowLeft, Mail, Camera } from 'lucide-react';

export default function PaymentPage() {
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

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
          <CardDescription>Scan the QR code with Paytm, PhonePe, or Google Pay to upgrade for ₹99.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-6">
          <div className="p-4 bg-white rounded-lg">
            <Image src="/qr.jpg" alt="Payment QR Code" width={256} height={256} />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-4 p-6 bg-muted/50 border-t">
            <h3 className='text-lg font-semibold'>After Payment:</h3>
            <ol className="text-sm text-muted-foreground list-decimal list-inside text-left space-y-2">
                <li>Take a screenshot of the successful payment.</li>
                <li>Email the screenshot and your registered FessUp! email address to:</li>
            </ol>
            <p className="font-mono text-primary font-bold">mitraai0001@gmail.com</p>
            <p className="text-xs text-muted-foreground pt-2">Your account will be upgraded to Premium within 24 hours of verification.</p>
        </CardFooter>
      </Card>
    </div>
  );
}
