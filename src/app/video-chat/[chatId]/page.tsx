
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
  deleteDoc,
  getDocs,
  getDoc,
  query,
  where,
} from 'firebase/firestore';

const servers = {
  iceServers: [
    {
      urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'],
    },
  ],
  iceCandidatePoolSize: 10,
};

export default function VideoChatPage() {
  const [hasCameraPermission, setHasCameraPermission] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const chatId = params.chatId as string;
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const setupStreams = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setHasCameraPermission(true);
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error('Error accessing camera:', error);
      setHasCameraPermission(false);
      toast({
        variant: 'destructive',
        title: 'Camera Access Denied',
        description: 'Please enable camera and microphone permissions in your browser settings.',
      });
    }
  }, [toast]);
  
  const cleanup = useCallback(() => {
    // Stop all tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (remoteStreamRef.current) {
        remoteStreamRef.current.getTracks().forEach(track => track.stop());
    }
    // Close the peer connection
    if (peerConnectionRef.current) {
      peerConnectionRef.current.ontrack = null;
      peerConnectionRef.current.onicecandidate = null;
      peerConnectionRef.current.onconnectionstatechange = null;
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    // Clear video elements
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    
    // Clean up firestore listeners and documents (optional, depends on desired behavior)
    // For this app, we'll leave the signaling data for debugging, but in prod you might clean it up.

  }, []);

  const handleEndCall = useCallback(() => {
    cleanup();
    router.push(`/chats/${chatId}`);
  }, [cleanup, router, chatId]);

  useEffect(() => {
    setupStreams();
    return () => {
        cleanup();
    }
  }, [setupStreams, cleanup]);


  useEffect(() => {
    if (isUserLoading || !user || !firestore || !localStreamRef.current) return;
    
    const pc = new RTCPeerConnection(servers);
    peerConnectionRef.current = pc;
    
    // Add local tracks to the peer connection
    localStreamRef.current.getTracks().forEach(track => {
      pc.addTrack(track, localStreamRef.current!);
    });

    // Handle remote tracks
    remoteStreamRef.current = new MediaStream();
    pc.ontrack = event => {
        event.streams[0].getTracks().forEach(track => {
            remoteStreamRef.current!.addTrack(track);
        });
        if(remoteVideoRef.current){
            remoteVideoRef.current.srcObject = remoteStreamRef.current;
        }
    };

    pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'closed' || pc.connectionState === 'failed') {
            handleEndCall();
        }
    };
    
    const chatDocRef = doc(firestore, 'chats', chatId);
    const offerCandidatesRef = collection(chatDocRef, 'offerCandidates');
    const answerCandidatesRef = collection(chatDocRef, 'answerCandidates');

    // Get ICE candidates for caller, save to db
    pc.onicecandidate = event => {
        event.candidate && addDoc(offerCandidatesRef, event.candidate.toJSON());
    };
    
    // Create offer
    const createOffer = async () => {
        await deletePreviousSignalingData(); // Clean up old signaling data
        const offerDescription = await pc.createOffer();
        await pc.setLocalDescription(offerDescription);
        
        const offer = {
            sdp: offerDescription.sdp,
            type: offerDescription.type,
        };
        
        await updateDoc(chatDocRef, { offer });
    }

    // Listen for remote answer
    const unsubscribe = onSnapshot(chatDocRef, async (snapshot) => {
        const data = snapshot.data();
        if (!pc.currentRemoteDescription && data?.answer) {
            const answerDescription = new RTCSessionDescription(data.answer);
            await pc.setRemoteDescription(answerDescription);
        }

        // When answered, add ICE candidates to peer connection
        const answerCandidatesUnsubscribe = onSnapshot(answerCandidatesRef, (snapshot) => {
            snapshot.docChanges().forEach(change => {
                if (change.type === 'added') {
                    const candidate = new RTCIceCandidate(change.doc.data());
                    pc.addIceCandidate(candidate);
                }
            })
        });
    });

    // Check if we should be the one to create the offer
    getDoc(chatDocRef).then(docSnap => {
        if (docSnap.exists() && !docSnap.data().offer) {
            createOffer();
        }
    })

    return () => {
        unsubscribe();
    }
    
  }, [isUserLoading, user, firestore, chatId, localStreamRef.current, handleEndCall]);


  // Effect for answering a call
  useEffect(() => {
    if (isUserLoading || !user || !firestore || !localStreamRef.current) return;

    const pc = new RTCPeerConnection(servers);
    peerConnectionRef.current = pc;
    
    localStreamRef.current.getTracks().forEach(track => {
        pc.addTrack(track, localStreamRef.current!);
    });

    remoteStreamRef.current = new MediaStream();
    pc.ontrack = event => {
        event.streams[0].getTracks().forEach(track => {
            remoteStreamRef.current!.addTrack(track);
        });
        if(remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = remoteStreamRef.current;
        }
    };
    
    pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'closed' || pc.connectionState === 'failed') {
            handleEndCall();
        }
    };

    const chatDocRef = doc(firestore, 'chats', chatId);
    const offerCandidatesRef = collection(chatDocRef, 'offerCandidates');
    const answerCandidatesRef = collection(chatDocRef, 'answerCandidates');

    pc.onicecandidate = event => {
        event.candidate && addDoc(answerCandidatesRef, event.candidate.toJSON());
    };

    const answerCall = async () => {
        const docSnap = await getDoc(chatDocRef);
        if (docSnap.exists() && docSnap.data().offer) {
            const offerDescription = docSnap.data().offer;
            await pc.setRemoteDescription(new RTCSessionDescription(offerDescription));

            const answerDescription = await pc.createAnswer();
            await pc.setLocalDescription(answerDescription);

            const answer = { type: answerDescription.type, sdp: answerDescription.sdp };
            await updateDoc(chatDocRef, { answer });
            
            // Listen to offer candidates
            onSnapshot(offerCandidatesRef, (snapshot) => {
                snapshot.docChanges().forEach((change) => {
                    if (change.type === 'added') {
                        let data = change.doc.data();
                        pc.addIceCandidate(new RTCIceCandidate(data));
                    }
                });
            });
        }
    }

    const unsubscribe = onSnapshot(chatDocRef, (snapshot) => {
        const data = snapshot.data();
        if (data?.offer && !data.answer) {
             answerCall();
        }
    });

    return () => {
        unsubscribe();
    }
  }, [isUserLoading, user, firestore, chatId, localStreamRef.current, handleEndCall]);


  const deletePreviousSignalingData = async () => {
    if (!firestore) return;
    const chatDocRef = doc(firestore, 'chats', chatId);
    // Delete offer, answer, and candidates
    await updateDoc(chatDocRef, { offer: null, answer: null });

    const offerCandidatesQuery = query(collection(chatDocRef, 'offerCandidates'));
    const offerCandidatesSnapshot = await getDocs(offerCandidatesQuery);
    offerCandidatesSnapshot.forEach(async (doc) => {
      await deleteDoc(doc.ref);
    });
    
    const answerCandidatesQuery = query(collection(chatDocRef, 'answerCandidates'));
    const answerCandidatesSnapshot = await getDocs(answerCandidatesQuery);
    answerCandidatesSnapshot.forEach(async (doc) => {
        await deleteDoc(doc.ref);
    });
  }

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
