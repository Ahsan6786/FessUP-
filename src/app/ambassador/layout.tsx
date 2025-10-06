
import React from 'react';
import AmbassadorHeader from '@/components/AmbassadorHeader';

export default function AmbassadorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col min-h-screen">
      <AmbassadorHeader />
      <main className="flex-1">{children}</main>
    </div>
  );
}
