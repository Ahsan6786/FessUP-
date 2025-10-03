
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import type { Confession } from "@/lib/types";
import { formatDistanceToNow } from 'date-fns';
import { Clock } from 'lucide-react';

export function ConfessionCard({ confession }: { confession: Confession }) {
    const timeAgo = confession.createdAt?.toDate ? formatDistanceToNow(confession.createdAt.toDate(), { addSuffix: true }) : 'a moment ago';

    return (
        <Card className="w-full break-inside-avoid-column overflow-hidden shadow-md hover:shadow-xl transition-shadow duration-300 bg-card">
            <CardContent className="p-6">
                <p className="text-card-foreground/90 whitespace-pre-wrap">{confession.text}</p>
            </CardContent>
            <CardFooter className="bg-muted/50 px-6 py-3">
                <div className="flex items-center text-xs text-muted-foreground">
                    <Clock className="mr-1.5 h-3 w-3" />
                    <span>{timeAgo}</span>
                </div>
            </CardFooter>
        </Card>
    );
}
