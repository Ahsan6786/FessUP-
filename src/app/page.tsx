
import { Header } from '@/components/header';
import { ConfessionsView } from '@/components/confessions-view';

export default function Home() {
  return (
    <>
      <Header />
      <main className="container mx-auto px-4 py-8">
        <ConfessionsView />
      </main>
    </>
  );
}
