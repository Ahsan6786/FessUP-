
'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Crown, BarChart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { colleges } from '@/lib/colleges';
import Image from 'next/image';

interface CollegeLeaderboard {
    id: string;
    collegeName: string;
    totalPosts: number;
}

const getCollegeLogo = (collegeId: string) => {
    return colleges.find(c => c.id === collegeId)?.logo || '/logo.png';
};

const getRankColor = (rank: number) => {
    switch (rank) {
        case 0: return "text-yellow-400"; // Gold
        case 1: return "text-gray-400";   // Silver
        case 2: return "text-yellow-600"; // Bronze
        default: return "text-muted-foreground";
    }
};

export default function LeaderboardPage() {
    const firestore = useFirestore();
    const [leaderboardData, setLeaderboardData] = useState<CollegeLeaderboard[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchLeaderboard = async () => {
            if (!firestore) return;

            try {
                const collegePromises = colleges.map(async (college) => {
                    const confessionsRef = collection(firestore, 'colleges', college.id, 'confessions');
                    // We can use the countFromServer aggregation for efficiency
                    const querySnapshot = await getDocs(query(confessionsRef));
                    return {
                        id: college.id,
                        collegeName: college.name,
                        totalPosts: querySnapshot.size, // More efficient
                    };
                });

                const allCollegesData = await Promise.all(collegePromises);

                allCollegesData.sort((a, b) => b.totalPosts - a.totalPosts);
                
                setLeaderboardData(allCollegesData.slice(0, 10));
            } catch (error) {
                console.error("Error fetching leaderboard data:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchLeaderboard();
    }, [firestore]);


    return (
        <div className="px-4 py-8 sm:px-6 lg:px-8">
            <header className="text-center mb-10">
                <h1 className="text-4xl font-extrabold tracking-tighter text-primary">College Leaderboard</h1>
                <p className="text-muted-foreground mt-2">See which campuses are spilling the most tea! 💅</p>
            </header>
            
            <Card className="max-w-2xl mx-auto">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Crown className="text-yellow-400" />
                        Top 10 Most Active Colleges
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="space-y-4">
                            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
                        </div>
                    ) : leaderboardData.length > 0 ? (
                        <ol className="space-y-4">
                            {leaderboardData.map((college, index) => (
                                <li key={college.id}>
                                    <Card className="p-2 sm:p-4 transition-all hover:bg-muted/50 hover:shadow-md">
                                        <div className="flex items-center gap-3 sm:gap-4">
                                            <div className={cn("font-bold w-8 text-center flex-shrink-0", getRankColor(index))}>
                                                {index < 3 ? <Crown className="w-6 h-6 mx-auto" /> : <span className="text-base sm:text-lg">#{index + 1}</span>}
                                            </div>
                                            <Image 
                                                src={getCollegeLogo(college.id)} 
                                                alt={`${college.collegeName} logo`}
                                                width={40}
                                                height={40}
                                                className="rounded-md flex-shrink-0 h-10 w-10"
                                            />
                                            <div className="flex-1 min-w-0">
                                                <p className="font-semibold text-sm sm:text-base text-card-foreground truncate">{college.collegeName}</p>
                                            </div>
                                            <div className="text-right flex-shrink-0 ml-auto pl-2">
                                                <p className="text-base sm:text-xl font-bold text-primary">{college.totalPosts}</p>
                                                <p className="text-xs text-muted-foreground flex items-center gap-1 justify-end"><BarChart className="w-3 h-3"/> Posts</p>
                                            </div>
                                        </div>
                                    </Card>
                                </li>
                            ))}
                        </ol>
                    ) : (
                        <div className="text-center py-12 text-muted-foreground">
                            <p>Leaderboard data is not available yet. Check back soon!</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
