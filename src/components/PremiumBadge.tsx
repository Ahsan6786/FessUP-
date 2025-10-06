
'use client';

import { Crown, Star, Sparkles, Ghost } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './ui/tooltip';

interface PremiumBadgeProps {
    badge?: string;
}

const badgeMap: Record<string, React.ReactNode> = {
    crown: <Crown className="w-4 h-4 text-yellow-400" />,
    star: <Star className="w-4 h-4 text-yellow-400" />,
    sparkles: <Sparkles className="w-4 h-4 text-yellow-400" />,
    ghost: <Ghost className="w-4 h-4 text-gray-400" />,
};

export const PremiumBadge = ({ badge }: PremiumBadgeProps) => {
    const badgeIcon = badge ? badgeMap[badge] : badgeMap.star; // Default to star if no badge set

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
