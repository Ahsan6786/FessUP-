
import { Header } from '@/components/header';
import { ConfessionsView } from '@/components/confessions-view';
import { Suspense } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

function ConfessionsSkeleton() {
  return (
    <div className="space-y-12">
      {[1, 2].map((i) => (
        <section key={i}>
          <Skeleton className="h-10 w-1/4 mb-6 bg-muted" />
          <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
            {[...Array(3)].map((_, j) => (
              <Skeleton key={j} className="h-40 w-full bg-muted" />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Header />
      <main className="container mx-auto px-4 py-8">
        <Suspense fallback={<ConfessionsSkeleton />}>
          <ConfessionsView />
        </Suspense>
      </main>
    </>
  );
}
