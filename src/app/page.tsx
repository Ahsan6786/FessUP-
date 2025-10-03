
'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Ghost } from 'lucide-react';
import Link from 'next/link';
import { useFirestore } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';

const colleges = [
  { id: 'mit-wpu', name: 'MIT-WPU' },
  { id: 'symbiosis', name: 'Symbiosis' },
  { id: 'modern', name: 'Modern College' },
  { id: 'bharatiya-vidyapeeth', name: 'Bharatiya Vidyapeeth' },
];

export default function CollegeSelectionPage() {
  const router = useRouter();
  const firestore = useFirestore();

  const handleCollegeSelect = async (collegeId: string, collegeName: string) => {
    if (!firestore) return;

    try {
      // Create the college document if it doesn't exist.
      // Using {merge: true} is a safe way to do this without overwriting existing data.
      const collegeRef = doc(firestore, 'colleges', collegeId);
      await setDoc(collegeRef, { name: collegeName }, { merge: true });

      localStorage.setItem('selectedCollege', collegeId);
      router.push(`/college/${collegeId}`);
    } catch (error) {
      console.error("Error setting up college document:", error);
      // Optionally, show a toast notification to the user
    }
  };


  return (
    <div className="container mx-auto flex min-h-[calc(100vh-80px)] items-center justify-center">
      <Card className="w-full max-w-md text-center shadow-xl">
        <CardHeader>
          <Ghost className="mx-auto h-12 w-12 text-primary" />
          <CardTitle className="mt-4 text-3xl font-bold">Welcome!</CardTitle>
          <CardDescription className="text-md pt-2">
            Please select your college to enter the confession board.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {colleges.map((college) => (
              <Button
                key={college.id}
                variant="outline"
                size="lg"
                onClick={() => handleCollegeSelect(college.id, college.name)}
                className="h-14 text-lg"
              >
                {college.name}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
