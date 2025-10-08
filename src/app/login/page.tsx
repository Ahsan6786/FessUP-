
import React, { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import LoginClientPage from './login-client';

export default function LoginPage() {
    return (
        <Suspense fallback={<div className="container flex flex-col items-center justify-center py-12"><Skeleton className="h-[500px] w-full max-w-sm" /></div>}>
            <LoginClientPage />
        </Suspense>
    );
}
