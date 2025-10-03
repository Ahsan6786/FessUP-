
'use client';

import { useMemo } from 'react';
import { useCategories, useConfessions } from '@/hooks/use-firestore';
import { ConfessionCard } from './confession-card';
import { Skeleton } from './ui/skeleton';
import type { Category, Confession } from '@/lib/types';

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

export function ConfessionsView() {
    const { data: categories, isLoading: categoriesLoading } = useCategories();
    const { data: confessions, isLoading: confessionsLoading } = useConfessions();

    const groupedConfessions = useMemo(() => {
        if (!categories || !confessions) return {};

        const grouped: Record<string, { category: Category, confessions: Confession[] }> = {};

        for (const category of categories) {
            grouped[category.id] = {
                category,
                confessions: []
            };
        }

        for (const confession of confessions) {
            if (grouped[confession.categoryId]) {
                grouped[confession.categoryId].confessions.push(confession);
            }
        }
        
        return Object.fromEntries(
            Object.entries(grouped).filter(([_, value]) => value.confessions.length > 0)
        );
    }, [categories, confessions]);

    const isLoading = categoriesLoading || confessionsLoading;

    if (isLoading) {
        return <ConfessionsSkeleton />;
    }

    const categoriesWithConfessions = Object.values(groupedConfessions);

    if (categoriesWithConfessions.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center text-center py-20">
                <div className="text-5xl mb-4" role="img" aria-label="Shushing face emoji">🤫</div>
                <h2 className="text-2xl font-bold">It's Quiet in Here...</h2>
                <p className="text-muted-foreground mt-2">No confessions have been approved yet. <br /> Why not be the first to share?</p>
            </div>
        )
    }

    return (
        <div className="space-y-12">
            {categoriesWithConfessions.map(({ category, confessions }) => (
                <section key={category.id} aria-labelledby={`category-title-${category.id}`}>
                    <h2 id={`category-title-${category.id}`} className="text-3xl font-bold tracking-tight mb-6 pb-2 border-b-2 border-primary/20 text-foreground">
                        {category.name}
                    </h2>
                    <div className="columns-1 md:columns-2 lg:columns-3 gap-6 space-y-6">
                        {confessions.map(confession => (
                            <ConfessionCard key={confession.id} confession={confession} />
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
}
