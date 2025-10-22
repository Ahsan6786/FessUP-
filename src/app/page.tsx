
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
import InteractiveDemo from '@/components/InteractiveDemo';
import AppleScrollAnimation from '@/components/AppleScrollAnimation';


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
    <span className="bg-gradient-to-r from-primary via-purple-500 to-indigo-500 text-gradient dark:from-primary dark:via-purple-400 dark:to-indigo-400">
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
        <nav className="fixed top-0 left-0 w-full z-50 bg-background/70 dark:bg-black/70 backdrop-blur-md">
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
                    <div className="relative flex items-center">
                        <div className="hidden sm:flex absolute -left-24 top-1/2 -translate-y-1/2 items-center gap-1 animate-point-right">
                           <span className="text-xs font-semibold text-primary">Click here!</span>
                           <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8l4 4m0 0l-4 4m4-4H3"></path></svg>
                        </div>
                        <Button size="sm" className="bg-gradient-to-r from-primary to-purple-600 text-white font-bold transition-all duration-300 hover:shadow-lg hover:shadow-primary/50 rounded-full sm:size-auto sm:px-4 sm:py-2 text-sm sm:text-base neon-glow-primary animate-pulse-slow" onClick={() => setCollegeSelectionOpen(true)}>
                            Join Now
                        </Button>
                    </div>
                </div>
            </div>
        </nav>
    )
}

const Marquee = ({ children, className }: { children: React.ReactNode, className?: string }) => {
    return (
        <div className={cn("relative flex w-full overflow-hidden", className)}>
            <div className="flex w-max animate-marquee-left motion-reduce:animate-none">
                {children}
            </div>
            <div
                className="absolute top-0 flex w-max animate-marquee-left2 motion-reduce:animate-none"
                aria-hidden="true"
            >
                {children}
            </div>
        </div>
    );
};

export default function LandingPage() {
  const { setIsOpen: setCollegeSelectionOpen } = useCollegeSelection();
  const [showScrollToTop, setShowScrollToTop] = useState(false);

  const features = [
    { icon: <Lock />, title: "Full Anonymous", text: "Dil khol ke bolo — koi nahi jaanega tum kaun ho 😏" },
    { icon: <Flame />, title: "Only Your College", text: "Campus ki chai, campus mein hi. Full private scene." },
    { icon: <Heart />, title: "Asli Reactions", text: "Flames, hearts, gasps — bas yahi validation chahiye." },
    { icon: <Zap />, title: "No Filter, Just Fun.", text: "Kyunki fake filters Instagram pe hote hain, yahan nahi." }
  ];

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

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        });
      },
      {
        rootMargin: '0px 0px -100px 0px',
      }
    );

    const elements = document.querySelectorAll('.fade-in-scroll');
    elements.forEach((el) => observer.observe(el));

    return () => elements.forEach((el) => observer.unobserve(el));
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const featuredCollegeIds = ['mit-wpu', 'symbiosis', 'bharatiya-vidyapeeth', 'modern-college', 'sppu', 'lnct-university-bhopal', 'iit-bombay', 'nit-trichy', 'iit-delhi'];
  const featuredColleges = colleges
    .filter(college => featuredCollegeIds.includes(college.id));

  return (
    <div className="bg-background dark:bg-black text-foreground font-body">
        <LandingNav />
        
        {/* Hero Section */}
        <section className="flex flex-col items-center justify-center text-center pt-32 pb-16 md:pt-40 md:pb-24 relative min-h-screen">
             <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-b from-transparent via-transparent to-background dark:to-black z-10"></div>
            <div className="container mx-auto px-4 z-20">
                <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter font-heading mb-4 animate-fade-in-down">
                   Spill the Chai, Not Your ID. 🔥
                </h1>
                <p className="text-lg md:text-2xl text-foreground/80 font-heading mb-6 animate-fade-in-up delay-200">
                    Your campus ka secret adda.
                </p>
                <div className="h-10 text-xl md:text-2xl font-semibold mb-8 font-heading animate-fade-in-up delay-300">
                    <Typewriter words={["Apne crush ko confess kar 😳", "Spill your secrets 😈", "Share your college chaos 🔥"]} />
                </div>
                <div className="flex gap-4 justify-center animate-fade-in-up delay-400">
                    <Button size="lg" className="bg-primary text-primary-foreground font-bold text-lg px-8 py-6 rounded-full transition-all duration-300 hover:scale-105 hover:neon-glow-primary" onClick={() => setCollegeSelectionOpen(true)}>
                        Chalo, Fess Up Karein! 💋
                    </Button>
                </div>
            </div>
        </section>

        {/* Features Section */}
        <AppleScrollAnimation>
            <Card className="text-center w-full max-w-md mx-auto p-8 rounded-2xl bg-transparent border-none shadow-none flex items-center justify-center">
                <Image src="/logo.png" alt="FessUp! Logo" width={200} height={200} className="transition-transform duration-300 hover:scale-110" />
            </Card>
            {features.map((feature, i) => (
                <Card key={i} className="text-center w-full max-w-md mx-auto p-8 rounded-2xl bg-card border shadow-xl">
                    <div className="mx-auto bg-gradient-to-br from-primary/20 to-purple-500/20 text-primary w-20 h-20 rounded-full flex items-center justify-center mb-6">
                        {React.cloneElement(feature.icon, { size: 40 })}
                    </div>
                    <h3 className="text-2xl font-bold font-heading mb-3">{feature.title}</h3>
                    <p className="text-foreground/70 text-base">{feature.text}</p>
                </Card>
            ))}
        </AppleScrollAnimation>

        {/* How It Works Section */}
        <section id="how_it_works" className="fade-in-scroll">
            <div className="container mx-auto px-4 text-center">
                <h2 className="text-3xl sm:text-4xl font-bold font-heading mb-12">Tutorial</h2>
                <InteractiveDemo />
            </div>
        </section>

        {/* Sample Feed Section */}
        <section id="feed" className="py-16 sm:py-20 fade-in-scroll">
            <div className="container mx-auto px-4 text-center">
                <h2 className="text-3xl sm:text-4xl font-bold font-heading mb-12">Campus Mein Batein Chal Rahi Hain... 👀</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                        "I think my TA is cuter than my ex 😩",
                        "Canteen wale bhaiya ne aaj smile kiya. Main toh gayi.",
                        "FessUp! ne boring lectures ko 10x masaledaar bana diya hai 💅"
                    ].map((item, i) => (
                        <Card key={i} className="bg-gradient-to-br from-primary/10 to-purple-500/10 border p-6 rounded-xl">
                            <CardContent className="p-0">
                                <p className="text-lg italic">"{item}"</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </section>

        {/* Colleges Section */}
        <section className="py-16 sm:py-20 fade-in-scroll relative">
             <div className="absolute inset-0 z-0 bg-gradient-to-b from-transparent via-background/50 to-transparent"></div>
             <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-background to-transparent z-10"></div>
             <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-background to-transparent z-10"></div>
            <div className="container mx-auto px-4 text-center relative z-10">
                <h2 className="text-3xl sm:text-4xl font-bold font-heading mb-12">Colleges Jo Fess Up Kar Rahe Hain 💅</h2>
                <Marquee>
                    {featuredColleges.map((college) => (
                        <div key={college.id} className="mx-8 flex items-center justify-center gap-4">
                            <Image
                                src={college.logo}
                                alt={college.name}
                                width={60}
                                height={60}
                                className="flex-shrink-0"
                            />
                            <span className="text-lg font-semibold text-muted-foreground">{college.name}</span>
                        </div>
                    ))}
                </Marquee>
                <p className="mt-8 text-foreground/60">Aur bhi colleges har hafte jud rahe hain 🚀</p>
            </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 sm:py-20 fade-in-scroll">
            <div className="container mx-auto px-4 text-center">
                 <div className="bg-gradient-to-r from-primary via-purple-500 to-indigo-500 rounded-2xl p-8 sm:p-12 relative overflow-hidden">
                    <h2 className="text-3xl sm:text-4xl font-bold font-heading text-white mb-4">Kuch Kehna Hai? 👀</h2>
                    <p className="text-base sm:text-lg text-white/80 mb-8">Join FessUp! — India's boldest confession space for college students.</p>
                    <Button size="lg" className="bg-white text-black font-bold text-lg px-8 py-6 rounded-full transition-all duration-300 hover:scale-105 animate-pulse-slow" onClick={() => setCollegeSelectionOpen(true)}>
                        Join the Hype 💋
                    </Button>
                </div>
            </div>
        </section>

        {/* Big Logo Section */}
        <section className="py-16 sm:py-20 fade-in-scroll">
            <div className="container mx-auto px-4 flex flex-col items-center text-center">
                <h2 className="text-3xl sm:text-4xl font-bold font-heading mb-8">The Icon of Anonymity</h2>
                <Image src="/logo.png" alt="FessUp! Large Logo" width={200} height={200} className="transition-transform duration-300 hover:scale-110" />
            </div>
        </section>

        {/* Footer */}
        <footer className="py-8 border-t border-border fade-in-scroll">
            <div className="container mx-auto px-4 text-center text-foreground/60">
                <p>Made with 🔥 by college kids with too many secrets.</p>
                <div className="flex justify-center gap-4 mt-4">
                    <Link href="/privacy" className="hover:text-primary">Privacy</Link>
                    <Link href="/terms" className="hover:text-primary">Terms</Link>
                    <Link href="/become-ambassador" className="hover:text-primary">Become an Ambassador</Link>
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
