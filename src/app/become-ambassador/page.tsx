
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Wallet, Zap, Star, BarChart3, Rocket, Users, Target, ClipboardList, Send, UserCheck, Headphones } from 'lucide-react';
import Link from 'next/link';
import { useCollegeSelection } from '@/app/layout';
import Image from 'next/image';

export default function BecomeAmbassadorPage() {
    const { setIsOpen: setCollegeSelectionOpen, setSignupType } = useCollegeSelection();

    const handleApplyClick = () => {
        setSignupType('ambassador');
        setCollegeSelectionOpen(true);
    };
  
    const milestones = [
        { members: 250, reward: "₹2000 Instant Cash", icon: <Wallet className="w-8 h-8 text-green-400" />, description: "Direct cash reward for growing the community." },
        { members: 500, reward: "₹5000 Instant Cash", icon: <Wallet className="w-8 h-8 text-blue-400" />, description: "Big cash reward for your amazing growth." },
        { members: 1000, reward: "₹12000 Instant Cash", icon: <Wallet className="w-8 h-8 text-purple-400" />, description: "Huge cash reward to celebrate your impact." }
    ];

  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <header className="text-center mb-12">
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tighter bg-gradient-to-r from-primary to-blue-500 text-transparent bg-clip-text">
          FessUp! Ambassador Program
        </h1>
        <p className="max-w-2xl mx-auto mt-4 text-lg text-muted-foreground">
          Lead your campus. Earn exclusive rewards. Become a part of the FessUp! revolution.
        </p>
      </header>

      <div className="grid gap-12">
        {/* Why Become an Ambassador */}
        <section>
          <h2 className="text-3xl font-bold text-center mb-8">Why Become a FessUp! Ambassador?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="text-center hover:border-primary transition-all">
              <CardHeader>
                <div className="mx-auto bg-primary/10 text-primary p-3 rounded-full w-fit">
                  <Users className="w-8 h-8" />
                </div>
                <CardTitle>Lead Your Community</CardTitle>
              </CardHeader>
              <CardContent>
                <p>Help students discover a safe, anonymous space to share confessions and secrets.</p>
              </CardContent>
            </Card>
            <Card className="text-center hover:border-secondary transition-all">
                <CardHeader>
                    <div className="mx-auto bg-secondary/10 text-secondary p-3 rounded-full w-fit">
                        <Zap className="w-8 h-8" />
                    </div>
                    <CardTitle>Unlimited Tokens Access</CardTitle>
                </CardHeader>
                <CardContent>
                    <p>Get unlimited tokens to engage, post, and promote content on FessUp!</p>
                </CardContent>
            </Card>
            <Card className="text-center hover:border-yellow-500 transition-all">
              <CardHeader>
                <div className="mx-auto bg-yellow-500/10 text-yellow-500 p-3 rounded-full w-fit">
                  <Star className="w-8 h-8" />
                </div>
                <CardTitle>Exclusive Rewards</CardTitle>
              </CardHeader>
              <CardContent>
                <p>Earn gifts, cash rewards, and recognition as you grow your campus community.</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Milestones & Rewards */}
        <section>
            <h2 className="text-3xl font-bold text-center mb-8">Ambassador Milestones & Rewards</h2>
            <div className="relative max-w-4xl mx-auto">
                {/* Dotted line */}
                <div className="absolute top-1/2 left-0 w-full h-0.5 border-t-2 border-dashed border-border -translate-y-1/2"></div>
                
                <div className="relative flex justify-between">
                    {milestones.map((milestone, index) => (
                    <div key={index} className="flex flex-col items-center w-1/3">
                        <div className="z-10 bg-background p-2 rounded-full border-2 border-dashed border-primary">
                            <div className="bg-primary/10 p-4 rounded-full flex items-center justify-center h-16 w-16">
                                {milestone.icon}
                            </div>
                        </div>
                        <div className="text-center mt-4">
                            <p className="text-2xl font-bold text-primary">{milestone.members}</p>
                            <p className="text-sm text-muted-foreground">Members</p>
                            <p className="font-semibold mt-2">{milestone.reward}</p>
                            <p className="text-xs text-muted-foreground px-2">{milestone.description}</p>
                        </div>
                    </div>
                    ))}
                </div>
            </div>
             <div className="text-center mt-8 space-y-4">
                 <div className="inline-block bg-gradient-to-r from-primary to-blue-500 text-primary-foreground font-bold py-2 px-4 rounded-full">
                    Unlimited Tokens - Always Active
                </div>
                <p className="text-muted-foreground mt-2">Post, comment, and engage without any token restrictions—forever.</p>
                <div className="inline-block bg-gradient-to-r from-green-500 to-teal-500 text-primary-foreground font-bold py-2 px-4 rounded-full">
                    First Payout: ₹100
                </div>
                <p className="text-muted-foreground mt-2">Get 10 people to join premium membership and withdraw your first ₹100 reward!</p>
            </div>
        </section>

        {/* How it Works & Perks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Rocket /> How It Works</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p><strong>1. Sign Up:</strong> Apply through our platform. Once approved, you’ll get a unique referral code.</p>
                    <p><strong>2. Invite Students:</strong> Share your code with classmates and friends. Every new signup counts.</p>
                    <p><strong>3. Track Your Progress:</strong> Your dashboard shows referred users, tokens earned, and rewards unlocked.</p>
                    <p><strong>4. Unlock Perks:</strong> Reach referral milestones and claim exciting gifts instantly!</p>
                </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><BarChart3 /> Additional Ambassador Perks</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p><strong>Early Access:</strong> Be the first to try new FessUp! updates and tools.</p>
                    <p><strong>Special Recognition:</strong> Premium badge and shoutouts for top-performing ambassadors.</p>
                    <p><strong>Exclusive Dashboard:</strong> Track referrals, monitor token usage, and see performance analytics.</p>
                </CardContent>
            </Card>
        </div>


        {/* Who can apply */}
        <section>
          <h2 className="text-3xl font-bold text-center mb-8">Who Can Apply?</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto">
             <div className="flex flex-col items-center text-center p-4">
                <div className="bg-primary/10 text-primary p-3 rounded-full w-fit mb-4">
                    <Target className="w-8 h-8" />
                </div>
                <p>College students passionate about building community.</p>
             </div>
             <div className="flex flex-col items-center text-center p-4">
                <div className="bg-primary/10 text-primary p-3 rounded-full w-fit mb-4">
                    <Send className="w-8 h-8" />
                </div>
                <p>Enthusiastic, social, and motivated to grow FessUp! on campus.</p>
             </div>
             <div className="flex flex-col items-center text-center p-4">
                <div className="bg-primary/10 text-primary p-3 rounded-full w-fit mb-4">
                    <ClipboardList className="w-8 h-8" />
                </div>
                <p>Anyone who wants to earn perks while helping students connect.</p>
             </div>
             <div className="flex flex-col items-center text-center p-4">
                <div className="bg-primary/10 text-primary p-3 rounded-full w-fit mb-4">
                    <UserCheck className="w-8 h-8" />
                </div>
                <p>Be one of the first 10 applicants from your college to get selected.</p>
             </div>
          </div>
        </section>


        {/* CTA */}
        <section className="text-center">
            <Card className="max-w-2xl mx-auto bg-gradient-to-r from-primary via-purple-500 to-indigo-500 text-primary-foreground p-8">
                <CardTitle className="text-3xl">Join the FessUp! Ambassador Program Today!</CardTitle>
                <CardDescription className="text-primary-foreground/80 my-4">
                    Become a leader, get unlimited tokens, and unlock amazing rewards. Start referring. Earn. Celebrate. Repeat.
                </CardDescription>
                <Button size="lg" variant="secondary" onClick={handleApplyClick} className="font-bold text-lg">
                    Apply Now
                </Button>
            </Card>
        </section>

      </div>
    </div>
  );
}
