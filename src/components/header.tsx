
import { MessageSquare } from 'lucide-react';
import { ConfessButton } from './confess-button';

export function Header() {
  return (
    <header className="sticky top-0 z-10 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            MITWPU Confessions
          </h1>
        </div>
        <ConfessButton />
      </div>
    </header>
  );
}
