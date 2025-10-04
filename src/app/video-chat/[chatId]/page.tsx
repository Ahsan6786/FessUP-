
'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useRouter, useParams } from 'next/navigation';
import { PhoneOff } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useUser } from '@/firebase';

export default function VideoChatPage() {
  const [hasCameraPermission, setHasCameraPermission] = useState(false);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const chatId = params.chatId as string;
  const { user, isUserLoading } = useUser();

  useEffect(() => {
    if (isUserLoading) return;
    if (!user) {
        router.push('/login');
        return;
    }
    
    const getCameraPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        setHasCameraPermission(true);

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Camera Access Denied',
          description: 'Please enable camera permissions in your browser settings to use this feature.',
        });
      }
    };

    getCameraPermission();
  }, [toast, user, isUserLoading, router]);

  const handleEndCall = () => {
    // Stop local video stream
    if (localVideoRef.current && localVideoRef.current.srcObject) {
      const stream = localVideoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    // Navigate back to the text chat
    router.push(`/chats/${chatId}`);
  };

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8 h-screen flex flex-col bg-black text-white">
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 relative">
        {/* Remote Video */}
        <div className="bg-gray-900 rounded-lg flex items-center justify-center">
            <video ref={remoteVideoRef} className="w-full h-full object-cover rounded-md" autoPlay />
            <p className="absolute text-muted-foreground">Waiting for other user...</p>
        </div>

        {/* Local Video */}
        <div className="bg-gray-800 rounded-lg relative">
            <video ref={localVideoRef} className="w-full h-full object-cover rounded-md" autoPlay muted />
            {!hasCameraPermission && (
                <div className="absolute inset-0 flex items-center justify-center p-4">
                    <Alert variant="destructive">
                        <AlertTitle>Camera Access Required</AlertTitle>
                        <AlertDescription>
                            Please allow camera access to use this feature. Check your browser's settings.
                        </AlertDescription>
                    </Alert>
                </div>
            )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex justify-center py-4">
        <Button
          variant="destructive"
          size="lg"
          className="rounded-full"
          onClick={handleEndCall}
        >
          <PhoneOff className="mr-2 h-6 w-6" /> End Call
        </Button>
      </div>
    </div>
  );
}
