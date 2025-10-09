
'use client';

import { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Crown, BarChart, Medal, Trophy } from 'lucide-react';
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

const getRankClasses = (rank: number) => {
    switch (rank) {
        case 0: return {
            bg: "bg-gradient-to-r from-yellow-400/30 to-yellow-500/10",
            border: "border-yellow-400/50",
            text: "text-yellow-400",
            icon: <Crown className="w-6 h-6" />,
        };
        case 1: return {
            bg: "bg-gradient-to-r from-gray-400/30 to-gray-500/10",
            border: "border-gray-400/50",
            text: "text-gray-400",
            icon: <Medal className="w-6 h-6" />,
        };
        case 2: return {
            bg: "bg-gradient-to-r from-yellow-600/30 to-orange-600/10",
            border: "border-yellow-600/50",
            text: "text-yellow-600",
            icon: <Trophy className="w-6 h-6" />,
        };
        default: return {
            bg: "bg-card",
            border: "border-transparent",
            text: "text-muted-foreground",
            icon: <span className="text-lg font-bold">#{rank + 1}</span>,
        };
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
            <header className="text-center mb-10">
                <h1 className="text-4xl font-extrabold tracking-tighter text-primary">College Leaderboard</h1>
                <p className="text-muted-foreground mt-2">See which campuses are spilling the most tea! 💅</p>
            </header>
            
            <Card className="max-w-2xl mx-auto shadow-lg">
                <CardHeader>
                    <CardTitle className="text-2xl flex items-center justify-center gap-2">
                        <Crown className="text-yellow-400" />
                        Top 10 Most Active Colleges
                    </CardTitle>
                    <CardDescription className="text-center">Based on the total number of confessions posted.</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="space-y-2">
                            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
                        </div>
                    ) : leaderboardData.length > 0 ? (
                        <ol className="space-y-2">
                            {leaderboardData.map((college, index) => {
                                const rankStyle = getRankClasses(index);
                                return (
                                <li key={college.id}>
                                    <div className={cn("flex items-center gap-4 p-3 rounded-lg border transition-all hover:shadow-md", rankStyle.bg, rankStyle.border)}>
                                        <div className={cn("font-bold w-10 text-center flex-shrink-0 flex items-center justify-center", rankStyle.text)}>
                                            {rankStyle.icon}
                                        </div>
                                        <Image 
                                            src={getCollegeLogo(college.id)} 
                                            alt={`${college.collegeName} logo`}
                                            width={40}
                                            height={40}
                                            className="rounded-md flex-shrink-0 h-10 w-10 bg-white p-1"
                                        />
                                        <div className="flex-1 min-w-0">
                                            <p className="font-semibold text-sm sm:text-base text-card-foreground truncate">{college.collegeName}</p>
                                        </div>
                                        <div className="text-right flex-shrink-0 ml-auto pl-2">
                                            <p className="text-lg sm:text-xl font-bold text-primary">{college.totalPosts}</p>
                                            <p className="text-xs text-muted-foreground flex items-center gap-1 justify-end"><BarChart className="w-3 h-3"/> Posts</p>
                                        </div>
                                    </div>
                                </li>
                            )})}
                        </ol>
                    ) : (
                        <div className="text-center py-12 text-muted-foreground border-2 border-dashed rounded-lg">
                            <p>Leaderboard data is not available yet. Check back soon!</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
