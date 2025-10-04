
'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useRouter, useParams } from 'next/navigation';
import { PhoneOff, VideoOff, MicOff, Video, Mic } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useUser, useFirestore } from '@/firebase';
import {
  doc,
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  getDoc,
  writeBatch,
  query,
  getDocs
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';


const servers = {
  iceServers: [
    {
      urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'],
    },
  ],
  iceCandidatePoolSize: 10,
};

export default function VideoChatPage() {
  const [hasCameraPermission, setHasCameraPermission] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const chatId = params.chatId as string;
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();


  // Unified cleanup function
  const cleanup = useCallback(() => {
    console.log("Running cleanup...");
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.ontrack = null;
      peerConnectionRef.current.onicecandidate = null;
      peerConnectionRef.current.onconnectionstatechange = null;
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
  }, []);

  const handleEndCall = useCallback(async () => {
    cleanup();
    if (firestore && chatId) {
        // Optional: Clean up signaling collections in Firestore on call end
        const chatDocRef = doc(firestore, 'chats', chatId);
        const offerCandidatesRef = collection(chatDocRef, 'offerCandidates');
        const answerCandidatesRef = collection(chatDocRef, 'answerCandidates');
        
        try {
            const batch = writeBatch(firestore);
            const [offerSnapshot, answerSnapshot] = await Promise.all([
                getDocs(query(offerCandidatesRef)),
                getDocs(query(answerCandidatesRef)),
            ]);
            offerSnapshot.forEach(doc => batch.delete(doc.ref));
            answerSnapshot.forEach(doc => batch.delete(doc.ref));
            batch.update(chatDocRef, { offer: null, answer: null });
            await batch.commit();
        } catch (error) {
            console.error("Error cleaning up signaling data:", error);
        }
    }
    router.push(`/chats/${chatId}`);
  }, [cleanup, router, chatId, firestore]);

  // Setup local media stream
  useEffect(() => {
    const setupLocalMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
        localStreamRef.current = stream;
        setHasCameraPermission(true);
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Camera Access Denied',
          description: 'Please enable camera and microphone permissions in your browser settings.',
        });
      }
    };

    setupLocalMedia();

    // Return a cleanup function that runs when the component unmounts
    return () => {
      cleanup();
    };
  }, [toast, cleanup]);

  // Main WebRTC Logic
  useEffect(() => {
    if (isUserLoading || !user || !firestore || !localStreamRef.current) {
        return;
    };

    const pc = new RTCPeerConnection(servers);
    peerConnectionRef.current = pc;

    // Add local stream tracks to the peer connection
    localStreamRef.current.getTracks().forEach(track => {
      pc.addTrack(track, localStreamRef.current!);
    });

    // Set up remote stream handling
    pc.ontrack = (event) => {
      if (remoteVideoRef.current) {
        if (!remoteVideoRef.current.srcObject) {
          remoteVideoRef.current.srcObject = new MediaStream();
        }
        (remoteVideoRef.current.srcObject as MediaStream).addTrack(event.track);
      }
    };
    
    // Monitor connection state
    pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'closed' || pc.connectionState === 'failed') {
            handleEndCall();
        }
    };

    const chatDocRef = doc(firestore, 'chats', chatId);
    const offerCandidatesRef = collection(chatDocRef, 'offerCandidates');
    const answerCandidatesRef = collection(chatDocRef, 'answerCandidates');
    let isCaller = false;

    // Main signaling logic
    const initializeSignaling = async () => {
      // Determine if user is caller or answerer
      const chatSnap = await getDoc(chatDocRef);
      if (!chatSnap.exists()) {
        toast({ title: "Chat doesn't exist", variant: 'destructive' });
        return;
      }
      
      const chatData = chatSnap.data();
      const participants = chatData.participantIds;
      // Let's define the caller as the first participant in the array
      // This is a simple but consistent way to determine roles.
      if (participants[0] === user.uid) {
        isCaller = true;
      }
      
      if (isCaller) {
        // --- Caller Logic ---
        
        // Clean up any previous signaling data
        const batch = writeBatch(firestore);
        const [offerSnapshot, answerSnapshot] = await Promise.all([
            getDocs(offerCandidatesRef),
            getDocs(answerCandidatesRef)
        ]);
        offerSnapshot.forEach(doc => batch.delete(doc.ref));
        answerSnapshot.forEach(doc => batch.delete(doc.ref));
        await batch.commit();
        
        // Create offer
        pc.onicecandidate = event => {
          if (event.candidate) {
            addDoc(offerCandidatesRef, event.candidate.toJSON());
          }
        };

        const offerDescription = await pc.createOffer();
        await pc.setLocalDescription(offerDescription);

        const offerPayload = { sdp: offerDescription.sdp, type: offerDescription.type };
        await updateDoc(chatDocRef, { offer: offerPayload, answer: null });

        // Listen for answer
        onSnapshot(chatDocRef, (snapshot) => {
          const data = snapshot.data();
          if (!pc.currentRemoteDescription && data?.answer) {
            const answerDescription = new RTCSessionDescription(data.answer);
            pc.setRemoteDescription(answerDescription);
          }
        });

        // Listen for answerer's ICE candidates
        onSnapshot(answerCandidatesRef, (snapshot) => {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const candidate = new RTCIceCandidate(change.doc.data());
              pc.addIceCandidate(candidate);
            }
          });
        });

      } else {
        // --- Answerer Logic ---
        pc.onicecandidate = event => {
          if (event.candidate) {
            addDoc(answerCandidatesRef, event.candidate.toJSON());
          }
        };

        // Listen for offer
        onSnapshot(chatDocRef, async (snapshot) => {
          const data = snapshot.data();
          if (data?.offer && !pc.currentRemoteDescription) {
            const offerDescription = new RTCSessionDescription(data.offer);
            await pc.setRemoteDescription(offerDescription);

            const answerDescription = await pc.createAnswer();
            await pc.setLocalDescription(answerDescription);

            const answerPayload = { type: answerDescription.type, sdp: answerDescription.sdp };
            await updateDoc(chatDocRef, { answer: answerPayload });
          }
        });

        // Listen for caller's ICE candidates
        onSnapshot(offerCandidatesRef, (snapshot) => {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
                const candidate = new RTCIceCandidate(change.doc.data());
                pc.addIceCandidate(candidate);
            }
          });
        });
      }
    };
    
    initializeSignaling();

    // The main useEffect should not return a cleanup function here,
    // as it can cause issues with the async initialization.
    // Cleanup is handled by the component unmount effect.
  }, [isUserLoading, user, firestore, chatId, toast, handleEndCall]);


  const toggleMute = () => {
      if(localStreamRef.current){
          localStreamRef.current.getAudioTracks().forEach(track => {
              track.enabled = !track.enabled;
              setIsMuted(!track.enabled);
          });
      }
  }

  const toggleCamera = () => {
      if(localStreamRef.current){
          localStreamRef.current.getVideoTracks().forEach(track => {
              track.enabled = !track.enabled;
              setIsCameraOff(!track.enabled);
          });
      }
  }


  return (
    <div className="container mx-auto max-w-none px-0 md:px-4 py-0 md:py-8 h-screen flex flex-col bg-black text-white">
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 relative">
        
        <div className="bg-gray-900 rounded-lg flex items-center justify-center relative w-full h-full">
            <video ref={remoteVideoRef} className="w-full h-full object-cover rounded-md" autoPlay playsInline />
            <p className="absolute text-muted-foreground">Waiting for other user...</p>
        </div>

        <div className="bg-gray-800 rounded-lg absolute bottom-4 right-4 w-40 h-60 md:w-48 md:h-72 z-10 border-2 border-primary shadow-lg">
            <video ref={localVideoRef} className="w-full h-full object-cover rounded-md" autoPlay muted playsInline />
            {!hasCameraPermission && (
                <div className="absolute inset-0 flex items-center justify-center p-2 text-center">
                    <Alert variant="destructive" className="text-xs">
                        <AlertTitle>Camera Off</AlertTitle>
                        <AlertDescription>
                           Enable camera access.
                        </AlertDescription>
                    </Alert>
                </div>
            )}
        </div>
      </div>

      <div className="flex justify-center py-4 gap-4">
        <Button
            variant={isMuted ? 'secondary' : 'outline'}
            size="lg"
            className="rounded-full w-16 h-16"
            onClick={toggleMute}
        >
            {isMuted ? <MicOff /> : <Mic />}
        </Button>
        <Button
            variant="destructive"
            size="lg"
            className="rounded-full w-20 h-16"
            onClick={handleEndCall}
        >
            <PhoneOff />
        </Button>
         <Button
            variant={isCameraOff ? 'secondary' : 'outline'}
            size="lg"
            className="rounded-full w-16 h-16"
            onClick={toggleCamera}
        >
            {isCameraOff ? <VideoOff /> : <Video />}
        </Button>
      </div>
    </div>
  );
}
 