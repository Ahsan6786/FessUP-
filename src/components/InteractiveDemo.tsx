
'use client';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Ghost, Heart } from 'lucide-react';
import Image from 'next/image';

const confessionsData = [
    { user: "Mystry7G5H", text: "I have a massive crush on the guy who sits in the front row in my Data Structures class. He has no idea.", likes: 12, liked: false },
    { user: "MystryK8L2", text: "Is it just me or are the canteen samosas getting smaller? This is an outrage.", likes: 45, liked: false },
    { user: "MystryP3T9", text: "Skipped my 8 AM class to finish a series. Best decision all week. 🤫", likes: 88, liked: false },
];

const collegesData = [
    { name: "MIT-WPU", logo: "/mit-wpu.png" },
    { name: "Symbiosis", logo: "/symbiosis.png" },
    { name: "Modern College", logo: "/modern-college.png?v=2" },
    { name: "SPPU", logo: "/sppu.png" },
];

const newConfessionText = "I can't believe I'm doing this... but here we go. I'm pretty sure I'm the only one who actually likes pineapple on pizza.";

const InteractiveDemo = () => {
    const [step, setStep] = useState(0);
    const [confessions, setConfessions] = useState(confessionsData);
    const [typedText, setTypedText] = useState('');
    const [showPostedConfession, setShowPostedConfession] = useState(false);

    useEffect(() => {
        const sequence = [
            // Step 0: Initial state (Feed)
            () => setStep(0),
            // Step 1: Simulate liking the first confession
            () => {
                setStep(1);
                setConfessions(prev => prev.map((c, i) => i === 0 ? { ...c, liked: true, likes: c.likes + 1 } : c));
            },
            // Step 2: Show college selection
            () => setStep(2),
            // Step 3: Show form and typing animation
            () => {
                setStep(3);
                let i = 0;
                const typingInterval = setInterval(() => {
                    setTypedText(newConfessionText.substring(0, i));
                    i++;
                    if (i > newConfessionText.length) {
                        clearInterval(typingInterval);
                        // Step 4: Show the posted confession
                        setTimeout(() => setShowPostedConfession(true), 500);
                    }
                }, 40);
                return () => clearInterval(typingInterval);
            },
            // Step 5: Reset
            () => {
                setShowPostedConfession(false);
                setTypedText('');
                setConfessions(confessionsData); // Reset likes
                setStep(0);
            }
        ];

        const timeouts = [0, 2500, 4500, 6000, 14000, 16000];
        let currentTimeout: NodeJS.Timeout;
        let cleanupTyping: (() => void) | undefined;

        const runSequence = (currentIndex: number) => {
            if (currentIndex >= sequence.length) {
                runSequence(0); // Loop
                return;
            }
            if (cleanupTyping) cleanupTyping();
            cleanupTyping = sequence[currentIndex]() as (() => void) | undefined;
            const delay = timeouts[currentIndex + 1] - timeouts[currentIndex];
            currentTimeout = setTimeout(() => runSequence(currentIndex + 1), delay);
        };

        runSequence(0);

        return () => {
            clearTimeout(currentTimeout);
            if (cleanupTyping) cleanupTyping();
        };

    }, []);

    return (
        <div className="relative w-[300px] h-[600px] sm:w-full sm:max-w-sm sm:h-[600px] mx-auto bg-gray-900 rounded-[60px] border-4 border-gray-800 shadow-2xl overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-7 bg-gray-800 rounded-b-xl z-20 flex items-center justify-center">
              <div className="w-16 h-1.5 bg-gray-700/50 rounded-full"></div>
            </div>

            {/* Screen Content */}
            <div className="h-full bg-background dark:bg-black text-foreground overflow-hidden">

                {/* Main animated container */}
                <div className={cn("absolute inset-0 transition-transform duration-700 ease-in-out", {
                    'transform-none': step <= 1,
                    '-translate-x-full': step >= 2,
                })}>
                    {/* Feed View */}
                    <div className="p-4 space-y-4 pt-10">
                        <h2 className="text-xl font-bold px-2">Campus Feed</h2>
                        {confessions.map((c, i) => (
                            <Card key={i} className="p-4 bg-card shadow-sm">
                                <div className="flex items-start gap-3">
                                    <div className="bg-muted p-2 rounded-full"><Ghost className="w-5 h-5 text-muted-foreground" /></div>
                                    <div className="flex-1">
                                        <p className="font-bold text-sm text-card-foreground">{c.user}</p>
                                        <p className="text-sm mt-1">{c.text}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground mt-3 pl-1">
                                    <Heart className={cn("w-5 h-5 transition-all", c.liked ? 'fill-red-500 text-red-500' : '')} />
                                    <span className="text-xs font-semibold">{c.likes}</span>
                                </div>
                            </Card>
                        ))}
                    </div>
                </div>

                {/* Step 2: College Selection */}
                <div className={cn(
                    "absolute inset-0 bg-background dark:bg-black p-4 transition-transform duration-700 ease-in-out pt-10",
                    step >= 2 ? 'transform-none' : 'translate-x-full'
                )}>
                    <div className={cn("transition-opacity duration-500", step === 2 ? 'opacity-100' : 'opacity-0')}>
                        <h2 className="text-2xl font-bold text-center mb-4">Select Your College</h2>
                        <div className="grid grid-cols-2 gap-3">
                            {collegesData.map((college, i) => (
                                <Button
                                    key={i}
                                    variant="outline"
                                    className="h-auto min-h-20 text-sm p-2 flex flex-col items-center justify-center gap-2 rounded-xl text-center"
                                >
                                    <Image src={college.logo} alt={`${college.name} logo`} width={32} height={32} className="rounded-md" />
                                    <span className="text-xs font-medium whitespace-normal">{college.name}</span>
                                </Button>
                            ))}
                        </div>
                    </div>

                    {/* Step 3 & 4: Posting a Confession */}
                     <div className={cn(
                        "absolute inset-0 bg-background dark:bg-black p-4 transition-opacity duration-500 space-y-4 pt-10",
                        step >= 3 ? "opacity-100" : "opacity-0 pointer-events-none"
                    )}>
                        <h2 className="text-xl font-bold">Share Your Secret</h2>
                        <div className="p-4 border rounded-xl bg-muted min-h-[150px] text-sm">
                            <p className="whitespace-pre-wrap">{typedText}<span className="animate-pulse">|</span></p>
                        </div>
                        <Button className="w-full bg-primary text-primary-foreground">Confess Anonymously</Button>
                        
                        {/* The new confession appearing */}
                         <div className={cn(
                             "transition-all duration-500 ease-in-out",
                             showPostedConfession ? "opacity-100 transform-none" : "opacity-0 -translate-y-4"
                         )}>
                             <Card className="p-4 bg-primary/10 border-primary/20">
                                <div className="flex items-start gap-3">
                                    <div className="bg-muted p-2 rounded-full"><Ghost className="w-5 h-5" /></div>
                                    <div className="flex-1">
                                        <p className="font-bold text-sm">Mystry4U2P</p>
                                        <p className="text-sm mt-1">{newConfessionText}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground mt-3 pl-1">
                                    <Heart className="w-5 h-5" />
                                    <span className="text-xs">0</span>
                                </div>
                            </Card>
                         </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default InteractiveDemo;
