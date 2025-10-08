import React, { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import SignupClientPage from './signup-client';

export default function SignupPage() {
    return (
        <Suspense fallback={<div className="container flex flex-col items-center justify-center py-12"><Skeleton className="h-[500px] w-full max-w-sm" /></div>}>
            <SignupClientPage />
        </Suspense>
    );
}
