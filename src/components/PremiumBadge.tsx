
'use client';

import { Crown, Star, Sparkles, Ghost, Gem, Heart, Flame, Shield } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

interface PremiumBadgeProps {
    badge?: string;
}

const badgeMap: Record<string, React.ReactNode> = {
    crown: <Crown className="w-4 h-4 text-yellow-400" />,
    star: <Star className="w-4 h-4 text-yellow-400" />,
    sparkles: <Sparkles className="w-4 h-4 text-yellow-400" />,
    ghost: <Ghost className="w-4 h-4 text-gray-400" />,
    gem: <Gem className="w-4 h-4 text-yellow-400" />,
    flame: <Flame className="w-4 h-4 text-orange-400" />,
    heart: <Heart className="w-4 h-4 text-red-400" />,
    shield: <Shield className="w-4 h-4 text-blue-400" />,
};

export const PremiumBadge = ({ badge }: PremiumBadgeProps) => {
    // Default to 'gem' icon if no badge is specified or if the badge is not in the map
    const badgeIcon = badge && badgeMap[badge] ? badgeMap[badge] : <Gem className="w-4 h-4 text-yellow-400" />;

    if (!badgeIcon) return null;

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger>
                    {badgeIcon}
                </TooltipTrigger>
                <TooltipContent>
                    <p>Premium Member</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
};
