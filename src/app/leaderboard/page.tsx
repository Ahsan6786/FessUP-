
'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Crown, Medal, Trophy, BarChart, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { colleges } from '@/lib/colleges';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

interface CollegeLeaderboard {
    id: string;
    collegeName: string;
    totalPosts: number;
}

const getCollegeLogo = (collegeId: string) => {
    return colleges.find(c => c.id === collegeId)?.logo || '/logo.png';
};

const getRankClasses = (rank: number) => {
    switch (rank) {
        case 0: return {
            card: "bg-gradient-to-br from-yellow-400/80 to-orange-400/80 p-4 rounded-xl flex items-center gap-4 border-2 border-amber-300 shadow-lg transform scale-105",
            rankText: "text-xl sm:text-2xl font-black text-white drop-shadow-md",
            nameText: "text-white font-bold text-base sm:text-lg drop-shadow",
            icon: <Crown className="w-6 h-6 sm:w-8 sm:h-8 text-white animate-pulse drop-shadow-lg" />,
            scoreText: "text-white font-bold text-lg sm:text-2xl"
        };
        case 1: return {
            card: "bg-card dark:bg-slate-800/80 p-4 rounded-xl flex items-center gap-4 border-2 border-gray-400/50 dark:border-slate-700 shadow-md",
            rankText: "text-lg sm:text-xl font-bold text-gray-500 dark:text-gray-400",
            nameText: "text-card-foreground font-semibold text-sm sm:text-base",
            icon: <Medal className="w-5 h-5 sm:w-6 sm:h-6 text-gray-400" />,
            scoreText: "text-primary font-semibold text-base sm:text-xl"
        };
        case 2: return {
            card: "bg-card dark:bg-slate-800/80 p-4 rounded-xl flex items-center gap-4 border-2 border-orange-500/50 dark:border-slate-700 shadow-md",
            rankText: "text-lg sm:text-xl font-bold text-orange-600 dark:text-orange-500",
            nameText: "text-card-foreground font-semibold text-sm sm:text-base",
            icon: <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-orange-500" />,
            scoreText: "text-primary font-semibold text-base sm:text-xl"
        };
        default: return {
            card: "bg-card dark:bg-slate-800/80 p-3 rounded-xl flex items-center gap-3 sm:gap-4 border border-border/50 shadow-sm",
            rankText: "text-base sm:text-lg font-bold text-muted-foreground",
            nameText: "text-card-foreground text-sm sm:text-base",
            icon: null,
            scoreText: "text-primary font-medium text-sm sm:text-lg"
        };
    }
};

export default function LeaderboardPage() {
    const firestore = useFirestore();
    const router = useRouter();
    const [leaderboardData, setLeaderboardData] = useState<CollegeLeaderboard[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchLeaderboard = async () => {
            if (!firestore) return;

            try {
                const collegePromises = colleges.map(async (college) => {
                    const confessionsRef = collection(firestore, 'colleges', college.id, 'confessions');
                    const querySnapshot = await getDocs(query(confessionsRef));
                    return {
                        id: college.id,
                        collegeName: college.name,
                        totalPosts: querySnapshot.size,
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
            <header className="flex items-center justify-between mb-10">
                 <Button variant="ghost" size="icon" onClick={() => router.back()} className="flex-shrink-0">
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div className="flex-1 text-center">
                    <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tighter text-primary">College Leaderboard</h1>
                    <p className="text-muted-foreground mt-2 text-sm sm:text-lg font-medium">See which campuses are spilling the most tea! <span className="text-xl sm:text-2xl">💅</span></p>
                </div>
                <div className="w-10 flex-shrink-0"></div>
            </header>
            
            <div className="max-w-2xl mx-auto">
                {isLoading ? (
                    <div className="space-y-3">
                        {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}
                    </div>
                ) : leaderboardData.length > 0 ? (
                    <div className="space-y-3">
                        {leaderboardData.map((college, index) => {
                            const rankStyle = getRankClasses(index);
                            return (
                            <div key={college.id} className={rankStyle.card}>
                                <div className={cn("font-bold w-10 text-center flex-shrink-0", rankStyle.rankText)}>
                                    #{index + 1}
                                </div>
                                <Image 
                                    src={getCollegeLogo(college.id)} 
                                    alt={`${college.collegeName} logo`}
                                    width={40}
                                    height={40}
                                    className="rounded-md flex-shrink-0 h-10 w-10 sm:h-12 sm:w-12 bg-white p-1 border-2 border-white"
                                />
                                <div className="flex-1 min-w-0">
                                    <p className={cn("font-semibold", rankStyle.nameText)}>{college.collegeName}</p>
                                </div>
                                <div className="text-right flex-shrink-0 ml-auto pl-2 flex items-center gap-2">
                                     {rankStyle.icon}
                                    <p className={cn("font-bold", rankStyle.scoreText)}>{college.totalPosts}</p>
                                </div>
                            </div>
                        )})}
                    </div>
                ) : (
                    <div className="text-center py-12 text-muted-foreground border-2 border-dashed rounded-lg">
                        <p>Leaderboard data is not available yet. Check back soon!</p>
                    </div>
                )}
            </div>
        </div>
    );
}
