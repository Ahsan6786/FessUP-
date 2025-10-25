
'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useRouter, useParams } from 'next/navigation';
import { PhoneOff, VideoOff, MicOff, Video, Mic, Timer } from 'lucide-react';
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
  getDocs,
  deleteDoc,
  DocumentData,
  serverTimestamp,
  setDoc,
  limit,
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
  const [isConnecting, setIsConnecting] = useState(true);
  const [callDuration, setCallDuration] = useState(0);

  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const callDocRef = useRef<DocumentData | null>(null);
  const callTimerRef = useRef<NodeJS.Timeout | null>(null);
  const signalingUnsubscribes = useRef<(() => void)[]>([]);
  
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const chatId = params.chatId as string;
  const { user } = useUser();
  const firestore = useFirestore();

  const cleanup = useCallback(async (shouldNavigate = false) => {
    console.log("Running cleanup...");

    signalingUnsubscribes.current.forEach(unsub => unsub());
    signalingUnsubscribes.current = [];

    if (callTimerRef.current) {
        clearInterval(callTimerRef.current);
        callTimerRef.current = null;
    }

    if (peerConnectionRef.current) {
        peerConnectionRef.current.ontrack = null;
        peerConnectionRef.current.onicecandidate = null;
        peerConnectionRef.current.onconnectionstatechange = null;
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
    }

    if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
        localStreamRef.current = null;
    }

    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    
    if (shouldNavigate) {
        router.push(`/chats/${chatId}`);
    }
  }, [router, chatId]);


  const handleEndCall = useCallback(async () => {
    if (!firestore || !chatId || !user?.uid) return;

    const chatDocRef = doc(firestore, 'chats', chatId);
    const hangupRef = doc(collection(chatDocRef, 'video-call-events'));
    try {
        // Send hangup signal
        await setDoc(hangupRef, { type: 'hangup', from: user.uid, at: serverTimestamp() });
        
        // Update the call record if it exists
        if (callDocRef.current) {
            const callRef = doc(chatDocRef, 'video-calls', callDocRef.current.id);
            await updateDoc(callRef, {
                endTime: serverTimestamp(),
                duration: callDuration
            });
        }
    } catch(e) {
        // fail silently, other user will disconnect anyway
    } finally {
        await cleanup(true);
    }
  }, [cleanup, chatId, firestore, user?.uid, callDuration]);

  // Main useEffect for call setup
  useEffect(() => {
    let isComponentMounted = true;
    if (!user || !firestore) return;

    const setupMediaAndStartSignaling = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (!isComponentMounted) {
            stream.getTracks().forEach(track => track.stop());
            return;
        };
        if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
        }
        localStreamRef.current = stream;
        setHasCameraPermission(true);

        await initializeWebRTC();

      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
            variant: 'destructive',
            title: 'Media Access Denied',
            description: 'Please enable camera permissions to continue.',
        });
        cleanup(true);
      }
    };

    const initializeWebRTC = async () => {
        if (!localStreamRef.current || !firestore || !user) return;
        
        const pc = new RTCPeerConnection(servers);
        peerConnectionRef.current = pc;

        localStreamRef.current.getTracks().forEach(track => {
            pc.addTrack(track, localStreamRef.current!);
        });
        
        const chatDocRef = doc(firestore, 'chats', chatId);
        const offerCol = collection(chatDocRef, 'offer');
        const answerCol = collection(chatDocRef, 'answer');
        const candidatesCol = collection(chatDocRef, 'candidates');

        // Clear previous signaling data
        const batch = writeBatch(firestore);
        const [offerSnap, answerSnap, candidatesSnap] = await Promise.all([
            getDocs(offerCol), getDocs(answerCol), getDocs(candidatesCol)
        ]);
        offerSnap.forEach(d => batch.delete(d.ref));
        answerSnap.forEach(d => batch.delete(d.ref));
        candidatesSnap.forEach(d => batch.delete(d.ref));
        await batch.commit();

        pc.onicecandidate = event => {
            if (event.candidate) {
                addDoc(candidatesCol, { ...event.candidate.toJSON(), from: user.uid });
            }
        };

        pc.ontrack = event => {
            if (remoteVideoRef.current && event.streams[0]) {
                remoteVideoRef.current.srcObject = event.streams[0];
            }
        };

        pc.onconnectionstatechange = () => {
            if (pc.connectionState === 'connected') {
                setIsConnecting(false);
                callTimerRef.current = setInterval(() => setCallDuration(prev => prev + 1), 1000);
            } else if (['disconnected', 'closed', 'failed'].includes(pc.connectionState)) {
                handleEndCall();
            }
        };

        const hangupCol = collection(chatDocRef, 'video-call-events');
        const hangupUnsub = onSnapshot(query(hangupCol), (snapshot) => {
            snapshot.docChanges().forEach((change) => {
                if (change.type === 'added' && change.doc.data().from !== user.uid) {
                    toast({ title: 'Call Ended', description: 'The other user has left.' });
                    cleanup(true);
                }
            });
        });
        signalingUnsubscribes.current.push(hangupUnsub);
        
        // Role determination
        const offerSnapshot = await getDocs(query(offerCol, limit(1)));
        if (offerSnapshot.empty) {
            // I am the caller
            callDocRef.current = doc(collection(chatDocRef, 'video-calls'));
            await setDoc(callDocRef.current, { startTime: serverTimestamp() });
            
            const offerDescription = await pc.createOffer();
            await pc.setLocalDescription(offerDescription);
            await addDoc(offerCol, { sdp: offerDescription.sdp, type: offerDescription.type });

            // Listen for answer
            const answerUnsub = onSnapshot(query(answerCol), (snapshot) => {
                snapshot.docChanges().forEach((change) => {
                    if (change.type === 'added' && !pc.currentRemoteDescription) {
                        pc.setRemoteDescription(new RTCSessionDescription(change.doc.data()));
                    }
                });
            });
            signalingUnsubscribes.current.push(answerUnsub);
        } else {
            // I am the callee
            const offerDoc = offerSnapshot.docs[0];
            callDocRef.current = offerDoc; // This is not quite right but we'll get call record later.
            
            await pc.setRemoteDescription(new RTCSessionDescription(offerDoc.data()));
            const answerDescription = await pc.createAnswer();
            await pc.setLocalDescription(answerDescription);
            await addDoc(answerCol, { sdp: answerDescription.sdp, type: answerDescription.type });
        }
        
        // Listen for candidates from the other user
        const candidatesUnsub = onSnapshot(query(candidatesCol, where('from', '!=', user.uid)), (snapshot) => {
            snapshot.docChanges().forEach((change) => {
                if (change.type === 'added') {
                    pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
                }
            });
        });
        signalingUnsubscribes.current.push(candidatesUnsub);
    };

    setupMediaAndStartSignaling();

    return () => {
      isComponentMounted = false;
      cleanup(false); // Do not navigate, just cleanup resources
    };
  }, [user, firestore, chatId, toast, handleEndCall, cleanup]);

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
  
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  }


  return (
    <div className="container mx-auto max-w-none px-0 md:px-4 py-0 md:py-8 h-screen flex flex-col bg-black text-white">
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 relative">
            
            <div className="bg-gray-900 rounded-lg flex items-center justify-center relative w-full h-full">
                <video ref={remoteVideoRef} className="w-full h-full object-cover rounded-md" autoPlay playsInline />
                 <div className="absolute top-4 left-4 z-20">
                    {!isConnecting && (
                        <div className="flex items-center gap-2 bg-black/50 text-white px-3 py-1.5 rounded-full">
                            <Timer className="w-5 h-5 text-primary" />
                            <span className="font-mono font-semibold">{formatDuration(callDuration)}</span>
                        </div>
                    )}
                </div>
                {isConnecting && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                    <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div>
                    <p className="text-muted-foreground animate-pulse text-lg">Connecting...</p>
                </div>
                )}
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
