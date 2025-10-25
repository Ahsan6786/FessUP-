
'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { PhoneOff, VideoOff, MicOff, Video, Mic, SkipForward, Loader2, ArrowLeft } from 'lucide-react';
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
  serverTimestamp,
  setDoc,
  limit,
  where,
  orderBy,
  runTransaction,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import type { RandomChatQueueEntry } from '@/lib/types';
import { cn } from '@/lib/utils';


const servers = {
  iceServers: [
    {
      urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'],
    },
  ],
  iceCandidatePoolSize: 10,
};

type PageStatus = 'idle' | 'searching' | 'connecting' | 'connected' | 'error' | 'not_found';

export default function OmeglePage() {
  const [hasCameraPermission, setHasCameraPermission] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [pageStatus, setPageStatus] = useState<PageStatus>('idle');
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const queueEntryRef = useRef<any>(null);
  const currentChatId = useRef<string | null>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const { toast } = useToast();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const cleanupRTC = useCallback(() => {
    console.log("Cleaning up RTC resources...");
    if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
        searchTimeoutRef.current = null;
    }
    if (peerConnectionRef.current) {
        peerConnectionRef.current.ontrack = null;
        peerConnectionRef.current.onicecandidate = null;
        peerConnectionRef.current.onconnectionstatechange = null;
        peerConnectionRef.current.close();
        peerConnectionRef.current = null;
    }
    if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = null;
    }
  }, []);

  const cleanupFirestore = useCallback(async (chatId: string | null) => {
    if (!firestore || !chatId) return;
    console.log(`Cleaning up Firestore for chat: ${chatId}`);
    try {
        const chatDocRef = doc(firestore, 'random_chats', chatId);
        
        // Delete subcollections first
        const subcollections = ['offer', 'answer', 'candidates', 'video-call-events'];
        for (const sub of subcollections) {
            const subcollectionQuery = query(collection(chatDocRef, sub));
            const snapshot = await getDocs(subcollectionQuery);
            const batch = writeBatch(firestore);
            snapshot.docs.forEach(d => batch.delete(d.ref));
            await batch.commit();
        }

        // Delete the chat document itself
        await deleteDoc(chatDocRef);
    } catch (error) {
        console.error("Error cleaning up Firestore:", error);
    }
  }, [firestore]);


  const startSearch = useCallback(async () => {
    if (!user || !firestore) return;
    console.log("Starting search...");
    setPageStatus('searching');
    cleanupRTC();
    if (currentChatId.current) {
        await cleanupFirestore(currentChatId.current);
        currentChatId.current = null;
    }

    try {
        await runTransaction(firestore, async (transaction) => {
            const queueCollectionRef = collection(firestore, "random_chat_queue");
            const queueSnapshot = await getDocs(queueCollectionRef);
            
            const waitingUsers = queueSnapshot.docs
              .map(doc => ({ id: doc.id, ...doc.data() } as RandomChatQueueEntry))
              .filter(u => u.status === 'waiting' && u.userId !== user.uid)
              .sort((a, b) => a.createdAt.toMillis() - b.createdAt.toMillis());

            const partnerDoc = waitingUsers.length > 0 ? queueSnapshot.docs.find(d => d.id === waitingUsers[0].id) : null;
            
            if (partnerDoc) {
                // Found a partner, let's try to match
                const partnerId = partnerDoc.id;
                const newChatId = doc(collection(firestore, 'random_chats')).id;
                const selfQueueRef = doc(firestore, 'random_chat_queue', user.uid);
                
                // Match found, update both queue entries
                transaction.update(partnerDoc.ref, { status: 'matched', chatId: newChatId, matchedUserId: user.uid, matchedAt: serverTimestamp() });
                // Create an entry for the current user and mark it as matched
                transaction.set(selfQueueRef, { userId: user.uid, status: 'matched', chatId: newChatId, matchedUserId: partnerId, createdAt: serverTimestamp(), matchedAt: serverTimestamp() });
                
                // Set refs for the current user
                queueEntryRef.current = selfQueueRef;
                currentChatId.current = newChatId;
                
                // This will be executed after the transaction commits successfully
                return { matched: true, isCaller: true };
            } else {
                // No partner found, add self to queue
                const selfQueueRef = doc(firestore, 'random_chat_queue', user.uid);
                transaction.set(selfQueueRef, {
                    userId: user.uid,
                    status: 'waiting',
                    createdAt: serverTimestamp()
                });
                queueEntryRef.current = selfQueueRef;
                return { matched: false };
            }
        }).then(({ matched, isCaller }) => {
            if (matched) {
                setPageStatus('connecting');
                initializeWebRTC(isCaller as boolean); // This user is the caller
            } else {
                 console.log("No partner found, waiting for someone to connect.");
                 searchTimeoutRef.current = setTimeout(() => {
                    if (pageStatus === 'searching') {
                        console.log("Search timed out.");
                        setPageStatus('not_found');
                        if (queueEntryRef.current) {
                            deleteDoc(queueEntryRef.current);
                            queueEntryRef.current = null;
                        }
                    }
                }, 120000); // 2 minutes
            }
        });

    } catch (error) {
        console.error("Error during matching transaction:", error);
        toast({ title: "Matching Error", description: (error as Error).message || "Could not find a partner. Please try again.", variant: "destructive" });
        setPageStatus('idle');
    }
  }, [user, firestore, toast, cleanupRTC, cleanupFirestore, pageStatus]);


  const handleSkip = useCallback(async () => {
    console.log("Skip initiated");
    if (currentChatId.current && firestore && user) {
        // Send hangup to partner
        const hangupRef = doc(collection(firestore, 'random_chats', currentChatId.current, 'video-call-events'));
        await setDoc(hangupRef, { type: 'hangup', from: user.uid, at: serverTimestamp() });
    }
    if (queueEntryRef.current) {
        deleteDoc(queueEntryRef.current);
        queueEntryRef.current = null;
    }
    // This will trigger a new search
    startSearch();
  }, [firestore, user, startSearch]);


  // Main effect for setting up media and listeners
  useEffect(() => {
    if (isUserLoading) return;
    if (!user || !firestore) {
      router.push('/login');
      return;
    }

    const setupMedia = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
            }
            localStreamRef.current = stream;
            setHasCameraPermission(true);
        } catch (error) {
            console.error('Error accessing media devices:', error);
            setHasCameraPermission(false);
            setPageStatus('error');
            toast({
                variant: 'destructive',
                title: 'Media Access Denied',
                description: 'Please enable camera and microphone permissions to use this feature.',
            });
        }
    };
    
    setupMedia();

    const queueDocRef = doc(firestore, 'random_chat_queue', user.uid);
    const unsubscribeQueue = onSnapshot(queueDocRef, (snap) => {
        if(snap.exists()){
            const data = snap.data() as RandomChatQueueEntry;
            if(data.status === 'matched' && data.chatId && data.chatId !== currentChatId.current) {
                console.log("Matched by another user. Chat ID:", data.chatId);
                currentChatId.current = data.chatId;
                queueEntryRef.current = snap.ref;
                setPageStatus('connecting');
                initializeWebRTC(false); // We are the callee
            }
        }
    });

    // Cleanup on unmount
    return () => {
        unsubscribeQueue();
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => track.stop());
        }
        cleanupRTC();
        if(queueEntryRef.current) {
            deleteDoc(queueEntryRef.current);
        }
        if(currentChatId.current){
            cleanupFirestore(currentChatId.current);
        }
    };
  }, [user, firestore, isUserLoading, router, toast, cleanupRTC, cleanupFirestore]);
  

  const initializeWebRTC = useCallback((isCaller: boolean) => {
      if (!localStreamRef.current || !firestore || !user || !currentChatId.current) return;
      
      cleanupRTC(); // Clean up previous connection
      console.log(`Initializing WebRTC as ${isCaller ? 'caller' : 'callee'} for chat ${currentChatId.current}`);
      setPageStatus('connecting');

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
          }
      };

      pc.onconnectionstatechange = () => {
          console.log("Connection state:", pc.connectionState);
          if (pc.connectionState === 'connected') {
              if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
                searchTimeoutRef.current = null;
              }
              setPageStatus('connected');
          } else if (['disconnected', 'closed', 'failed'].includes(pc.connectionState)) {
              handleSkip(); // Or a more specific "partner disconnected" state
          }
      };
      
      const chatDocRef = doc(firestore, 'random_chats', currentChatId.current);
      const offerCol = collection(chatDocRef, 'offer');
      const answerCol = collection(chatDocRef, 'answer');
      const candidatesCol = collection(chatDocRef, 'candidates');
      const eventsCol = collection(chatDocRef, 'video-call-events');
      
      const unsubscribeHangup = onSnapshot(query(eventsCol), (snapshot) => {
            snapshot.docChanges().forEach((change) => {
                if (change.type === 'added' && change.doc.data().from !== user.uid) {
                    toast({ title: 'Call Ended', description: 'The other user has left.' });
                    handleSkip();
                }
            });
      });

      pc.onicecandidate = event => {
          if (event.candidate) {
              addDoc(candidatesCol, { ...event.candidate.toJSON(), from: user.uid });
          }
      };
      
      if (isCaller) { // Logic for the user who initiated the match
          createOffer(pc, offerCol, answerCol, candidatesCol);
      } else { // Logic for the user who was matched
          answerOffer(pc, offerCol, answerCol, candidatesCol);
      }

      return () => {
          unsubscribeHangup();
      };

  }, [firestore, user, cleanupRTC, handleSkip, toast]);

   const createOffer = async (pc: RTCPeerConnection, offerCol: any, answerCol: any, candidatesCol: any) => {
        console.log("Creating offer...");
        const offerDescription = await pc.createOffer();
        await pc.setLocalDescription(offerDescription);
        await addDoc(offerCol, { sdp: offerDescription.sdp, type: offerDescription.type });

        onSnapshot(query(answerCol), snapshot => {
            snapshot.docChanges().forEach(change => {
                if (change.type === 'added' && !pc.currentRemoteDescription) {
                    pc.setRemoteDescription(new RTCSessionDescription(change.doc.data()));
                }
            });
        });

        onSnapshot(query(candidatesCol, where('from', '!=', user?.uid)), snapshot => {
            snapshot.docChanges().forEach(change => {
                if (change.type === 'added') {
                    pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
                }
            });
        });
    };

    const answerOffer = async (pc: RTCPeerConnection, offerCol: any, answerCol: any, candidatesCol: any) => {
        console.log("Answering offer...");
        const offerQuery = query(offerCol, limit(1));
        const unsubscribeOffer = onSnapshot(offerQuery, async snapshot => {
            if (!snapshot.empty) {
                const offerDoc = snapshot.docs[0];
                await pc.setRemoteDescription(new RTCSessionDescription(offerDoc.data()));
                
                const answerDescription = await pc.createAnswer();
                await pc.setLocalDescription(answerDescription);
                await addDoc(answerCol, { sdp: answerDescription.sdp, type: answerDescription.type });
                
                unsubscribeOffer(); // Stop listening once we've answered

                onSnapshot(query(candidatesCol, where('from', '!=', user?.uid)), snapshot => {
                    snapshot.docChanges().forEach(change => {
                        if (change.type === 'added') {
                            pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
                        }
                    });
                });
            }
        });
    };
    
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

  if (isUserLoading) {
      return <div className="flex h-screen w-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>
  }

  if (pageStatus === 'error') {
      return (
        <div className="flex h-screen w-full items-center justify-center p-4">
            <Alert variant="destructive">
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>
                Could not access camera and microphone. Please check your browser permissions and try again.
              </AlertDescription>
            </Alert>
        </div>
      );
  }

  const isVideoHidden = pageStatus !== 'connected';

  return (
    <div className="h-screen w-full flex flex-col bg-black text-white">
        <header className="absolute top-0 left-0 right-0 z-20 flex items-center p-4 bg-gradient-to-b from-black/50 to-transparent">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
                <ArrowLeft />
            </Button>
        </header>

        <div className="flex-1 relative">
            {/* Remote Video */}
            <div className="w-full h-full bg-gray-900 flex items-center justify-center">
                 <video ref={remoteVideoRef} className={cn("w-full h-full object-cover", isVideoHidden && 'hidden')} autoPlay playsInline />
                 {pageStatus === 'searching' && (
                    <div className="text-center">
                        <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
                        <p className="mt-4 text-lg">Searching for a partner...</p>
                    </div>
                 )}
                 {pageStatus === 'connecting' && (
                    <div className="text-center">
                        <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
                        <p className="mt-4 text-lg">Connecting...</p>
                    </div>
                 )}
                 {pageStatus === 'idle' && (
                    <div className="text-center">
                        <h1 className="text-3xl font-bold">Ready to Chat?</h1>
                        <p className="text-muted-foreground mt-2">Click "Start" to find a random chat partner.</p>
                    </div>
                 )}
                 {pageStatus === 'not_found' && (
                    <div className="text-center">
                        <h1 className="text-2xl font-bold">No one was found</h1>
                        <p className="text-muted-foreground mt-2">Try searching again.</p>
                    </div>
                 )}
            </div>
            
            {/* Local Video */}
            <div className="bg-gray-800 rounded-lg absolute bottom-20 md:bottom-4 right-4 w-40 h-60 md:w-48 md:h-72 z-10 border-2 border-primary shadow-lg overflow-hidden">
                <video ref={localVideoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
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
        
        <div className="flex justify-center py-4 gap-4 bg-black">
            {pageStatus === 'idle' || pageStatus === 'not_found' ? (
                <Button size="lg" className="rounded-full font-bold" onClick={startSearch}>Start</Button>
            ) : (
                <>
                    <Button variant={isMuted ? 'secondary' : 'outline'} size="lg" className="rounded-full w-16 h-16" onClick={toggleMute}>
                        {isMuted ? <MicOff /> : <Mic />}
                    </Button>
                    <Button variant="destructive" size="lg" className="rounded-full w-20 h-16" onClick={handleSkip}>
                        <SkipForward />
                    </Button>
                    <Button variant={isCameraOff ? 'secondary' : 'outline'} size="lg" className="rounded-full w-16 h-16" onClick={toggleCamera}>
                        {isCameraOff ? <VideoOff /> : <Video />}
                    </Button>
                </>
            )}
        </div>
    </div>
  );
}
