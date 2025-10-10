'use client';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Ghost, Heart } from 'lucide-react';
import Image from 'next/image';

const confessions = [
    { user: "Mystry7G5H", text: "I have a massive crush on the guy who sits in the front row in my Data Structures class. He has no idea.", likes: 12 },
    { user: "MystryK8L2", text: "Is it just me or are the canteen samosas getting smaller? This is an outrage.", likes: 45 },
    { user: "MystryP3T9", text: "Skipped my 8 AM class to finish a series. Best decision all week. 🤫", likes: 88 },
];

const colleges = [
    { name: "MIT-WPU", logo: "/mit-wpu.png" },
    { name: "Symbiosis", logo: "/symbiosis.png" },
    { name: "Modern College", logo: "/modern-college.png?v=2" },
    { name: "SPPU", logo: "/sppu.png" },
];

const InteractiveDemo = () => {
    const [step, setStep] = useState(0);
    const [showConfession, setShowConfession] = useState(false);
    const [typedText, setTypedText] = useState('');

    const confessionText = "I can't believe I'm doing this... but here we go. I'm pretty sure I'm the only one who actually likes pineapple on pizza.";

    useEffect(() => {
        const sequence = [
            // Step 0: Initial state (Feed)
            () => setStep(0),
            // Step 1: Scroll and show "Join Now"
            () => setStep(1),
            // Step 2: Show college selection
            () => setStep(2),
            // Step 3: Show form and typing animation
            () => {
                setStep(3);
                let i = 0;
                const typingInterval = setInterval(() => {
                    setTypedText(confessionText.substring(0, i));
                    i++;
                    if (i > confessionText.length) {
                        clearInterval(typingInterval);
                        // Step 4: Show the posted confession
                        setTimeout(() => setShowConfession(true), 1000);
                    }
                }, 50);
            },
            // Loop
            () => {
                setShowConfession(false);
                setTypedText('');
                setStep(0);
            }
        ];

        const timeouts = [0, 3000, 5000, 7000, 14000];
        let timeoutId: NodeJS.Timeout;

        const runSequence = (currentIndex: number) => {
            if (currentIndex >= sequence.length) {
                currentIndex = 0; // Loop
            }
            sequence[currentIndex]();
            timeoutId = setTimeout(() => runSequence(currentIndex + 1), timeouts[currentIndex+1] - timeouts[currentIndex]);
        };

        runSequence(0);

        return () => clearTimeout(timeoutId);

    }, []);

    return (
        <div className="relative w-full max-w-sm mx-auto h-[600px] bg-gray-900 rounded-[40px] border-8 border-gray-800 shadow-2xl overflow-hidden">
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-20 h-5 bg-gray-800 rounded-b-lg"></div>

            {/* Screen Content */}
            <div className="h-full bg-background dark:bg-black text-foreground overflow-y-auto">

                {/* Step 0 & 1: Feed View */}
                <div className={cn("transition-opacity duration-500", step >= 0 && step < 2 ? "opacity-100" : "opacity-0")}>
                    <div className="p-4 space-y-4">
                        <h2 className="text-xl font-bold">Campus Feed</h2>
                        {confessions.map((c, i) => (
                            <Card key={i} className="p-4">
                                <div className="flex items-start gap-2">
                                    <div className="bg-muted p-2 rounded-full"><Ghost className="w-4 h-4" /></div>
                                    <div>
                                        <p className="font-bold text-sm">{c.user}</p>
                                        <p className="text-sm mt-1">{c.text}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground mt-2">
                                    <Heart className="w-4 h-4" />
                                    <span className="text-xs">{c.likes}</span>
                                </div>
                            </Card>
                        ))}
                    </div>
                    {/* Floating "Join Now" button for step 1 */}
                    <div className={cn(
                        "absolute bottom-8 left-1/2 -translate-x-1/2 transition-all duration-500",
                        step === 1 ? "opacity-100 scale-110" : "opacity-0 scale-90"
                    )}>
                        <Button className="bg-primary text-primary-foreground shadow-lg animate-pulse">Join Now</Button>
                    </div>
                </div>

                {/* Step 2: College Selection */}
                <div className={cn(
                    "absolute inset-0 bg-background dark:bg-black p-4 transition-opacity duration-500",
                    step === 2 ? "opacity-100" : "opacity-0 pointer-events-none"
                )}>
                    <h2 className="text-xl font-bold text-center mb-4">Select Your College</h2>
                    <div className="grid grid-cols-2 gap-2">
                        {colleges.map((college, i) => (
                             <Button
                                key={i}
                                variant="outline"
                                className="h-auto min-h-16 text-sm p-2 flex items-center justify-start gap-2 rounded-lg text-left"
                            >
                                <Image src={college.logo} alt={`${college.name} logo`} width={24} height={24} className="rounded-sm flex-shrink-0" />
                                <span className="text-xs font-medium whitespace-normal">{college.name}</span>
                            </Button>
                        ))}
                    </div>
                </div>

                {/* Step 3 & 4: Posting a Confession */}
                <div className={cn(
                    "absolute inset-0 bg-background dark:bg-black p-4 transition-opacity duration-500 space-y-4",
                    step >= 3 ? "opacity-100" : "opacity-0 pointer-events-none"
                )}>
                    <h2 className="text-xl font-bold">Share Your Secret</h2>
                    <div className="p-4 border rounded-lg bg-muted min-h-[150px]">
                        <p className="whitespace-pre-wrap">{typedText}<span className="animate-pulse">|</span></p>
                    </div>
                    <Button className="w-full bg-primary text-primary-foreground">Confess Anonymously</Button>
                    
                    {/* The new confession appearing */}
                     <div className={cn(
                         "transition-all duration-500 ease-in-out",
                         showConfession ? "opacity-100 transform-none" : "opacity-0 -translate-y-4"
                     )}>
                         <Card className="p-4 bg-primary/10">
                            <div className="flex items-start gap-2">
                                <div className="bg-muted p-2 rounded-full"><Ghost className="w-4 h-4" /></div>
                                <div>
                                    <p className="font-bold text-sm">Mystry4U2P</p>
                                    <p className="text-sm mt-1">{confessionText}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 text-muted-foreground mt-2">
                                <Heart className="w-4 h-4" />
                                <span className="text-xs">0</span>
                            </div>
                        </Card>
                     </div>
                </div>
            </div>
        </div>
    );
};

export default InteractiveDemo;
