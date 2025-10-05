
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
  getDocs,
  deleteDoc,
  DocumentData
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
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  
  const { toast } = useToast();
  const router = useRouter();
  const params = useParams();
  const chatId = params.chatId as string;
  const { user } = useUser();
  const firestore = useFirestore();

  const cleanup = useCallback(async (shouldNavigate = false) => {
    console.log("Running cleanup...");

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
    if (firestore && chatId) {
        const chatDocRef = doc(firestore, 'chats', chatId);
        const offerCandidatesRef = collection(chatDocRef, 'offer');
        const answerCandidatesRef = collection(chatDocRef, 'answer');
        const candidatesRef = collection(chatDocRef, 'candidates');
        
        try {
            const batch = writeBatch(firestore);
            const [offerSnapshot, answerSnapshot, candidatesSnapshot] = await Promise.all([
                getDocs(query(offerCandidatesRef)),
                getDocs(query(answerCandidatesRef)),
                getDocs(query(candidatesRef)),
            ]);
            offerSnapshot.forEach(doc => batch.delete(doc.ref));
            answerSnapshot.forEach(doc => batch.delete(doc.ref));
            candidatesSnapshot.forEach(doc => batch.delete(doc.ref));
            await batch.commit();
        } catch (error) {
            console.error("Error cleaning up signaling data:", error);
        }
    }
    await cleanup(true);
  }, [cleanup, chatId, firestore]);

  useEffect(() => {
    const setupMediaAndStartSignaling = async () => {
        if (!user || !firestore) return;
        
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
            }
            localStreamRef.current = stream;
            setHasCameraPermission(true);

            // Now that media is ready, initialize WebRTC
            initializeWebRTC();

        } catch (error) {
            console.error('Error accessing camera:', error);
            setHasCameraPermission(false);
            toast({
                variant: 'destructive',
                title: 'Media Access Denied',
                description: 'Please enable camera and microphone permissions in your browser settings.',
            });
        }
    };
    
    const initializeWebRTC = () => {
        if (!localStreamRef.current || !firestore || !user) return;

        const pc = new RTCPeerConnection(servers);
        peerConnectionRef.current = pc;

        localStreamRef.current.getTracks().forEach(track => {
            pc.addTrack(track, localStreamRef.current!);
        });

        pc.ontrack = (event) => {
            if (remoteVideoRef.current) {
                if (!remoteVideoRef.current.srcObject) {
                    remoteVideoRef.current.srcObject = new MediaStream();
                }
                (remoteVideoRef.current.srcObject as MediaStream).addTrack(event.track);
                setIsConnecting(false);
            }
        };

        pc.onconnectionstatechange = () => {
            if (pc.connectionState === 'disconnected' || pc.connectionState === 'closed' || pc.connectionState === 'failed') {
                handleEndCall();
            }
             if (pc.connectionState === 'connected') {
                setIsConnecting(false);
            }
        };
        
        const chatDocRef = doc(firestore, 'chats', chatId);
        const offerCollection = collection(chatDocRef, 'offer');
        const answerCollection = collection(chatDocRef, 'answer');
        const candidatesCollection = collection(chatDocRef, 'candidates');

        // Caller logic
        const createOffer = async () => {
            pc.onicecandidate = async (event) => {
                if (event.candidate) {
                    addDoc(candidatesCollection, { ...event.candidate.toJSON(), from: user.uid }).catch(e => {
                        errorEmitter.emit('permission-error', new FirestorePermissionError({ operation: 'create', path: `chats/${chatId}/candidates`, requestResourceData: event.candidate.toJSON() }));
                    });
                }
            };

            const offerDescription = await pc.createOffer();
            await pc.setLocalDescription(offerDescription);
            addDoc(offerCollection, { sdp: offerDescription.sdp, type: offerDescription.type }).catch(e => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({ operation: 'create', path: `chats/${chatId}/offer`, requestResourceData: { sdp: offerDescription.sdp, type: offerDescription.type } }));
            });

            // Listen for the answer
            onSnapshot(query(answerCollection), (snapshot) => {
                snapshot.docChanges().forEach((change) => {
                    if (change.type === 'added' && !pc.currentRemoteDescription) {
                        pc.setRemoteDescription(new RTCSessionDescription(change.doc.data()));
                    }
                });
            });

            // Listen for remote ICE candidates
            onSnapshot(query(candidatesCollection), (snapshot) => {
                snapshot.docChanges().forEach((change) => {
                    if (change.type === 'added' && change.doc.data().from !== user.uid) {
                        pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
                    }
                });
            });
        };

        // Callee logic
        const createAnswer = async (offerDoc: DocumentData) => {
            await pc.setRemoteDescription(new RTCSessionDescription(offerDoc.data()));
            
            pc.onicecandidate = async (event) => {
                if (event.candidate) {
                    addDoc(candidatesCollection, { ...event.candidate.toJSON(), from: user.uid }).catch(e => {
                        errorEmitter.emit('permission-error', new FirestorePermissionError({ operation: 'create', path: `chats/${chatId}/candidates`, requestResourceData: event.candidate.toJSON() }));
                    });
                }
            };
            
            const answerDescription = await pc.createAnswer();
            await pc.setLocalDescription(answerDescription);
            addDoc(answerCollection, { sdp: answerDescription.sdp, type: answerDescription.type }).catch(e => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({ operation: 'create', path: `chats/${chatId}/answer`, requestResourceData: { sdp: answerDescription.sdp, type: answerDescription.type } }));
            });

            // Listen for remote ICE candidates
            onSnapshot(query(candidatesCollection), (snapshot) => {
                snapshot.docChanges().forEach((change) => {
                    if (change.type === 'added' && change.doc.data().from !== user.uid) {
                        pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
                    }
                });
            });
        };

        // Determine role
        getDocs(query(offerCollection)).then((offerSnapshot) => {
            if (offerSnapshot.empty) {
                createOffer(); // Becomes the caller
            } else {
                createAnswer(offerSnapshot.docs[0]); // Becomes the callee
            }
        }).catch(e => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({ operation: 'list', path: `chats/${chatId}/offer` }));
        });
    };

    setupMediaAndStartSignaling();

    return () => {
        cleanup();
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


  return (
    <div className="container mx-auto max-w-none px-0 md:px-4 py-0 md:py-8 h-screen flex flex-col bg-black text-white">
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 relative">
        
        <div className="bg-gray-900 rounded-lg flex items-center justify-center relative w-full h-full">
            <video ref={remoteVideoRef} className="w-full h-full object-cover rounded-md" autoPlay playsInline />
            {isConnecting && (
              <div className="absolute inset-0 flex items-center justify-center">
                  <p className="text-muted-foreground animate-pulse">Connecting...</p>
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
