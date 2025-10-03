
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Ghost } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] text-center px-4">
      <div className="max-w-2xl">
        <Ghost className="mx-auto h-16 w-16 text-primary" />
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight mt-4">
          Welcome to MITWPU Confessions
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          A safe and anonymous space to share your thoughts, secrets, and stories with the MIT-WPU community. Your identity is always protected.
        </p>
        <div className="mt-8 flex justify-center gap-4">
          <Button asChild size="lg">
            <Link href="/login">Login</Link>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link href="/signup">Sign Up</Link>
          </Button>
        </div>
      </div>
       <footer className="absolute bottom-4 text-sm text-muted-foreground">
          Built with ❤️ for the students of MIT-WPU.
      </footer>
    </div>
  );
}
