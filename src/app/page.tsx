
'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Flame, Heart, Lock, School, Zap, MessageCircle, Moon, Sun, Users, Ghost, ArrowUp } from 'lucide-react';
import { useCollegeSelection } from '@/app/layout';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { useTheme } from "next-themes";
import Link from 'next/link';
import { colleges } from '@/lib/colleges';


const Typewriter = ({ words }: { words: string[] }) => {
  const [index, setIndex] = useState(0);
  const [subIndex, setSubIndex] = useState(0);
  const [blink, setBlink] = useState(true);
  const [reverse, setReverse] = useState(false);

  useEffect(() => {
    if (subIndex === words[index].length + 1 && !reverse) {
      setTimeout(() => setReverse(true), 1000);
      return;
    }

    if (subIndex === 0 && reverse) {
      setReverse(false);
      setIndex((prev) => (prev + 1) % words.length);
      return;
    }

    const timeout = setTimeout(() => {
      setSubIndex((prev) => prev + (reverse ? -1 : 1));
    }, 50);

    return () => clearTimeout(timeout);
  }, [subIndex, index, reverse, words]);

  useEffect(() => {
    const blinkTimeout = setTimeout(() => {
      setBlink((prev) => !prev);
    }, 500);
    return () => clearTimeout(blinkTimeout);
  }, [blink]);

  return (
    <span className="bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 text-gradient dark:from-pink-400 dark:via-purple-400 dark:to-indigo-400">
      {`${words[index].substring(0, subIndex)}${blink ? '|' : ' '}`}
    </span>
  );
};


const LandingNav = () => {
    const { setIsOpen: setCollegeSelectionOpen } = useCollegeSelection();
    const { setTheme, theme } = useTheme();
    const [hasMounted, setHasMounted] = useState(false);

    useEffect(() => {
      setHasMounted(true);
    }, []);
  
    if (!hasMounted) {
      return null;
    }

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 bg-background/70 backdrop-blur-md">
            <div className="flex justify-between items-center w-full px-4 sm:px-6 lg:px-8 py-4">
                <div className="flex items-center">
                    <Image src="/logo.png" alt="FessUp! Logo" width={40} height={40} />
                    <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-wider">FessUp!</h1>
                </div>
                <div className="flex items-center gap-1 sm:gap-2">
                     <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                        aria-label="Toggle theme"
                        className="text-foreground hover:bg-accent hover:text-accent-foreground"
                        >
                        <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                        <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                    </Button>
                    <Button asChild variant="ghost" className="text-foreground hover:bg-accent hover:text-accent-foreground text-sm sm:text-base">
                        <Link href="/login">Login</Link>
                    </Button>
                    <Button size="sm" className="bg-gradient-to-r from-pink-500 to-purple-600 text-white font-bold transition-all duration-300 hover:shadow-lg hover:shadow-pink-500/50 rounded-full sm:size-auto sm:px-4 sm:py-2 text-sm sm:text-base" onClick={() => setCollegeSelectionOpen(true)}>
                        Join Now
                    </Button>
                    <div className="hidden sm:flex items-center gap-2">
                        <span className="text-muted-foreground">|</span>
                        <Button asChild variant="link" className="text-foreground hover:bg-accent hover:text-accent-foreground text-sm">
                            <Link href="/login?admin=true">Admin Login</Link>
                        </Button>
                    </div>
                </div>
            </div>
        </nav>
    )
}

export default function LandingPage() {
  const { setIsOpen: setCollegeSelectionOpen } = useCollegeSelection();
  const [showScrollToTop, setShowScrollToTop] = useState(false);


  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowScrollToTop(true);
      } else {
        setShowScrollToTop(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const featuredCollegeIds = ['mit-wpu', 'symbiosis', 'bharatiya-vidyapeeth', 'modern-college'];
  const featuredCollegeLogos = colleges
    .filter(college => featuredCollegeIds.includes(college.id))
    .map(college => college.logo);

  return (
    <div className="bg-background text-foreground font-body overflow-x-hidden">
        <LandingNav />
        
        {/* Hero Section */}
        <section className="min-h-screen flex flex-col items-center justify-center text-center pt-20 relative overflow-hidden">
            <div className="absolute inset-0 bg-grid-black/[0.05] dark:bg-grid-white/[0.05] [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)]"></div>
             <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-transparent via-transparent to-background z-10"></div>
            <div className="container mx-auto px-4 z-20">
                <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter font-heading mb-4 animate-fade-in-down">
                    Spill, Flirt, Confess. 🔥
                </h1>
                <p className="text-lg md:text-2xl text-foreground/80 font-heading mb-6 animate-fade-in-up delay-200">
                    Your campus’ anonymous playground.
                </p>
                <div className="h-10 text-xl md:text-2xl font-semibold mb-8 font-heading animate-fade-in-up delay-300">
                    <Typewriter words={["Confess your crush 😳", "Spill your secrets 😈", "Share your chaos 🔥"]} />
                </div>
                <div className="flex gap-4 justify-center animate-fade-in-up delay-400">
                    <Button size="lg" className="bg-primary text-primary-foreground font-bold text-lg px-8 py-6 rounded-full transition-all duration-300 hover:scale-105 hover:neon-glow-primary" onClick={() => setCollegeSelectionOpen(true)}>
                        Start Fessing Up 💋
                    </Button>
                </div>
            </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-16 sm:py-20">
            <div className="container mx-auto px-4 text-center">
                <h2 className="text-3xl sm:text-4xl font-bold font-heading mb-12">What Makes FessUp! Hot 🔥</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    {[
                        { icon: <Lock />, title: "Totally Anonymous", text: "Say it loud, say it proud — no one knows it’s you 😏" },
                        { icon: <Flame />, title: "Campus Only", text: "Spill the tea in your college circle, not the whole world." },
                        { icon: <Heart />, title: "Reacts That Hit", text: "Flames, hearts, and gasps — the only validation you need." },
                        { icon: <Zap />, title: "Raw. Real. Fun.", text: "Because fake filters belong on Instagram, not here." }
                    ].map((feature, i) => (
                        <Card key={i} className="bg-card border rounded-2xl p-6 text-center hover:border-primary hover:scale-105 transition-all duration-300 shadow-sm hover:shadow-lg">
                            <div className="flex justify-center mb-4 text-primary">{React.cloneElement(feature.icon, { size: 32 })}</div>
                            <h3 className="text-xl font-bold font-heading mb-2">{feature.title}</h3>
                            <p className="text-foreground/70">{feature.text}</p>
                        </Card>
                    ))}
                </div>
            </div>
        </section>

        {/* About Section */}
        <section id="about" className="py-16 sm:py-20 bg-muted/30">
            <div className="container mx-auto px-4">
                <div className="grid md:grid-cols-2 gap-12 items-center">
                    <div className="relative">
                         <div className="absolute -inset-2 bg-gradient-to-r from-pink-500 to-purple-600 rounded-xl opacity-20 blur-2xl"></div>
                        <Image src="/logo.png" alt="FessUp! Logo" width={500} height={500} className="relative rounded-2xl" />
                    </div>
                    <div>
                        <h2 className="text-3xl sm:text-4xl font-bold font-heading mb-4">
                            For Students, <span className="bg-gradient-to-r from-pink-500 to-purple-600 text-gradient">By Students.</span>
                        </h2>
                        <p className="text-lg text-foreground/80 mb-6">
                            College is a wild ride of crushes, late-night study sessions, and unforgettable moments. FessUp! was born from the idea that every student deserves a space to share these experiences without filters or fear. We're a small team of students and recent grads who believe in the power of authentic, anonymous expression.
                        </p>
                        <div className="space-y-4">
                            <div className="flex items-start gap-4">
                                <div className="p-2 bg-primary/10 text-primary rounded-full"><Users size={24} /></div>
                                <div>
                                    <h4 className="font-bold font-heading">A True Community</h4>
                                    <p className="text-foreground/70">Connect with your campus on a new level. This is your space to laugh, vent, and relate.</p>
                                </div>
                            </div>
                             <div className="flex items-start gap-4">
                                <div className="p-2 bg-secondary/20 text-secondary rounded-full"><Ghost size={24} /></div>
                                <div>
                                    <h4 className="font-bold font-heading">Your Voice, Your Rules</h4>
                                    <p className="text-foreground/70">Anonymity empowers honesty. Share what's really on your mind, judgment-free.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        {/* How It Works Section */}
        <section id="how_it_works" className="py-16 sm:py-20 bg-muted/50">
            <div className="container mx-auto px-4 text-center">
                <h2 className="text-3xl sm:text-4xl font-bold font-heading mb-12">How to FessUp 💬</h2>
                <div className="relative flex flex-col md:flex-row justify-center items-center gap-8 md:gap-16">
                    <div className="hidden md:block absolute top-1/2 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-purple-500 to-transparent -translate-y-1/2"></div>
                    {[
                        { icon: <School />, title: "Pick Your College" },
                        { icon: <MessageCircle />, title: "Drop a Confession" },
                        { icon: <Heart />, title: "React, Relate, Repeat" },
                    ].map((step, i) => (
                        <div key={i} className="flex flex-col items-center gap-4 z-10">
                            <div className="bg-secondary text-secondary-foreground rounded-full p-5 border-4 border-background">
                                {React.cloneElement(step.icon, { size: 40 })}
                            </div>
                            <h3 className="text-xl font-bold font-heading">{`Step ${i+1}`}</h3>
                            <p className="text-foreground/80">{step.title}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>

        {/* Sample Feed Section */}
        <section id="feed" className="py-16 sm:py-20">
            <div className="container mx-auto px-4 text-center">
                <h2 className="text-3xl sm:text-4xl font-bold font-heading mb-12">The Campus Is Talking 👀</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                        "I think my TA has better vibes than my ex 😩",
                        "He smiled at me in the canteen again. I’m down bad.",
                        "FessUp! made my boring lectures 10x spicier 💅"
                    ].map((item, i) => (
                        <Card key={i} className="bg-gradient-to-br from-pink-500/10 to-purple-500/10 border p-6 rounded-xl">
                            <CardContent className="p-0">
                                <p className="text-lg italic">"{item}"</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </section>

        {/* Colleges Section */}
        <section className="py-16 sm:py-20">
            <div className="container mx-auto px-4 text-center">
                <h2 className="text-3xl sm:text-4xl font-bold font-heading mb-12">Colleges That Can’t Stop Fessing 💅</h2>
                <div className="flex flex-wrap justify-center items-center gap-8">
                     {featuredCollegeLogos.map((logo, i) => (
                        <Image key={i} src={logo} alt="College Logo" width={120} height={40} className="transition-all duration-300" />
                     ))}
                </div>
                <p className="mt-8 text-foreground/60">More campuses joining every week 🚀</p>
            </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 sm:py-20">
            <div className="container mx-auto px-4 text-center">
                 <div className="bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 rounded-2xl p-8 sm:p-12 relative overflow-hidden">
                    <h2 className="text-3xl sm:text-4xl font-bold font-heading text-white mb-4">Got Something to Confess? 👀</h2>
                    <p className="text-base sm:text-lg text-white/80 mb-8">Join FessUp! — the boldest confession space for college students in India.</p>
                    <Button size="lg" className="bg-white text-black font-bold text-lg px-8 py-6 rounded-full transition-all duration-300 hover:scale-105 animate-pulse-slow" onClick={() => setCollegeSelectionOpen(true)}>
                        Join the Hype 💋
                    </Button>
                </div>
            </div>
        </section>

        {/* Big Logo Section */}
        <section className="py-16 sm:py-20">
            <div className="container mx-auto px-4 flex flex-col items-center text-center">
                <h2 className="text-3xl sm:text-4xl font-bold font-heading mb-8">The Icon of Anonymity</h2>
                <Image src="/logo.png" alt="FessUp! Large Logo" width={200} height={200} className="transition-transform duration-300 hover:scale-110" />
            </div>
        </section>

        {/* Footer */}
        <footer className="py-8 border-t border-border">
            <div className="container mx-auto px-4 text-center text-foreground/60">
                <p>Made with 🔥 by college kids who had too many secrets.</p>
                <div className="flex justify-center gap-4 mt-4">
                    <Link href="/" className="hover:text-primary">About</Link>
                    <Link href="/privacy" className="hover:text-primary">Privacy</Link>
                    <Link href="/terms" className="hover:text-primary">Terms</Link>
                </div>
            </div>
        </footer>

        {showScrollToTop && (
            <Button
            onClick={scrollToTop}
            className="fixed bottom-8 right-8 z-50 rounded-full"
            size="icon"
            variant="default"
            >
            <ArrowUp className="h-6 w-6" />
            </Button>
        )}
    </div>
  );
}

    