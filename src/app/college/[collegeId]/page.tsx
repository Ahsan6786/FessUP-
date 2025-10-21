
'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import {
  collection,
  serverTimestamp,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
  addDoc,
  doc,
  getDoc,
  writeBatch,
  increment,
  deleteDoc,
  runTransaction,
  getDocs,
  where,
  setDoc,
} from 'firebase/firestore';
import { useFirestore, useUser } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Plus, Heart, Bookmark, UserPlus, Coins, Filter, Mail, MessageCircle, Shield, Camera, XCircle, X, Gem, Mic, Trash, Play, Pause, Eye, Ghost } from 'lucide-react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import type { Comment as CommentType } from '@/lib/types';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import AudioPlayer from '@/components/AudioPlayer';
import { PremiumBadge } from '@/components/PremiumBadge';


interface Confession {
  id: string;
  text: string;
  createdAt: Timestamp;
  authorId: string;
  categoryId: string;
  status?: string;
  likeCount?: number;
  commentCount?: number;
  reportCount?: number;
  viewCount?: number;
  photoURL?: string;
  audioURL?: string;
  isPremium?: boolean;
  premiumBadge?: string;
}

interface Category {
  id: string;
  name: string;
}

interface UserLike {
    id: string;
}

interface UserData {
    tokens: number;
    collegeId: string;
    premiumEndDate?: Timestamp;
    premiumBadge?: string;
}

interface Friend {
  id: string;
}

const reportReasons = [
    { id: 'hate_speech', label: 'Hate Speech' },
    { id: 'harassment', label: 'Harassment' },
    { id: 'spam', label: 'Spam or Misleading' },
    { id: 'impersonation', label: 'Impersonation' },
    { id: 'doxxing', label: 'Posting Private Information (Doxxing)' },
    { id: 'targeted_bullying', label: 'Targeted Bullying' },
    { id: 'other', label: 'Other' },
];

export default function CollegeConfessionsPage() {
  const params = useParams();
  const collegeId = params.collegeId as string;
  const [confessions, setConfessions] = useState<Confession[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [newConfession, setNewConfession] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [areCategoriesLoading, setAreCategoriesLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');
  const [userBookmarks, setUserBookmarks] = useState<string[]>([]);
  const [userLikes, setUserLikes] = useState<string[]>([]);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [pendingRequests, setPendingRequests] = useState<string[]>([]);
  const [isCommentDialogOpen, setIsCommentDialogOpen] = useState(false);
  const [selectedConfession, setSelectedConfession] = useState<Confession | null>(null);
  const [comments, setComments] = useState<CommentType[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [likeAudio, setLikeAudio] = useState<HTMLAudioElement | null>(null);
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [activePlayingAudio, setActivePlayingAudio] = useState<string | null>(null);
  const confessionRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const viewedConfessions = useRef(new Set<string>());


  const { toast } = useToast();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  const isPremium = useMemo(() => {
    if (!userData || !userData.premiumEndDate) return false;
    return userData.premiumEndDate.toDate() > new Date();
  }, [userData]);


  const categoryThemes = useMemo(() => {
    const themes: Record<string, string> = {};
    const relationshipCat = categories.find(cat => cat.name === 'Relationship');
    const academicsCat = categories.find(cat => cat.name === 'Academics');
    const teachersCat = categories.find(cat => cat.name === 'Teachers');
    
    if (relationshipCat) themes[relationshipCat.id] = 'love-birds-theme';
    if (academicsCat) themes[academicsCat.id] = 'academics-theme';
    if (teachersCat) themes[teachersCat.id] = 'teachers-theme';
    
    return themes;
  }, [categories]);

  const handleView = useCallback(async (confessionId: string) => {
    if (!user || !firestore || viewedConfessions.current.has(confessionId)) {
        return;
    }

    viewedConfessions.current.add(confessionId);

    const confessionRef = doc(firestore, 'colleges', collegeId, 'confessions', confessionId);
    const viewRef = doc(confessionRef, 'views', user.uid);

    try {
        await runTransaction(firestore, async (transaction) => {
            const viewDoc = await transaction.get(viewRef);
            if (viewDoc.exists()) {
                return; // User has already viewed this.
            }
            transaction.set(viewRef, { viewedAt: serverTimestamp() });
            transaction.update(confessionRef, { viewCount: increment(1) });
        });
    } catch (error) {
        // This can fail silently if rules deny, which is okay.
        // It's a non-critical feature.
        console.error("View count increment failed:", error);
    }
  }, [user, firestore, collegeId]);

  useEffect(() => {
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    const confessionId = entry.target.getAttribute('data-confession-id');
                    if (confessionId) {
                        handleView(confessionId);
                    }
                }
            });
        },
        { threshold: 0.75 } // Trigger when 75% of the item is visible
    );

    const currentRefs = confessionRefs.current;
    currentRefs.forEach((ref) => observer.observe(ref));

    return () => {
        currentRefs.forEach((ref) => observer.unobserve(ref));
    };
  }, [confessions, handleView]);

  useEffect(() => {
    const themeClass = categoryThemes[activeCategory];
    
    // Remove all possible theme classes first
    Object.values(categoryThemes).forEach(className => {
      document.documentElement.classList.remove(className);
    });

    // Add the active theme class if it exists
    if (themeClass) {
      document.documentElement.classList.add(themeClass);
    }
    
    // Cleanup on component unmount or when activeTab changes
    return () => {
      if (themeClass) {
        document.documentElement.classList.remove(themeClass);
      }
    }
  }, [activeCategory, categoryThemes]);

    useEffect(() => {
        // Preload audio on component mount
        const audio = new Audio('/like.mp3');
        audio.preload = 'auto';
        setLikeAudio(audio);
    }, []);

  useEffect(() => {
    if (isUserLoading || !firestore) return;

    if (!user) {
        return;
    }

    const userDocRef = doc(firestore, 'users', user.uid);
    const unsubscribeUser = onSnapshot(userDocRef, (docSnap) => {
        if (docSnap.exists()) {
            const fetchedUserData = docSnap.data() as UserData;
            setUserData(fetchedUserData);
            if (fetchedUserData.collegeId && fetchedUserData.collegeId !== collegeId) {
                toast({
                    title: 'Redirecting...',
                    description: `You can only view confessions for your registered college.`,
                });
                router.push(`/college/${fetchedUserData.collegeId}`);
            }
        } else {
            router.push('/');
        }
    },
    (error) => {
        const contextualError = new FirestorePermissionError({
            operation: 'get',
            path: userDocRef.path,
        });
        errorEmitter.emit('permission-error', contextualError);
    });

    return () => {
        unsubscribeUser();
    };
  }, [user, isUserLoading, firestore, collegeId, router, toast]);

  useEffect(() => {
    if (!firestore) return;

    setAreCategoriesLoading(true);
    const categoriesQuery = query(collection(firestore, 'categories'), orderBy('name', 'asc'));
    const unsubscribeCategories = onSnapshot(categoriesQuery,
      (snapshot) => {
        const categoriesData: Category[] = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
        setCategories(categoriesData);
        if (categoriesData.length > 0 && !selectedCategory) {
            setSelectedCategory(categoriesData[0].id);
        }
        setAreCategoriesLoading(false);
      },
      (error) => {
        const contextualError = new FirestorePermissionError({ operation: 'list', path: 'categories' });
        errorEmitter.emit('permission-error', contextualError);
        setAreCategoriesLoading(false);
      }
    );

    if (!collegeId) return;
    setIsLoading(true);
    const confessionsQuery = query(collection(firestore, 'colleges', collegeId, 'confessions'), orderBy('createdAt', 'desc'));
    const unsubscribeConfessions = onSnapshot(
      confessionsQuery,
      (querySnapshot) => {
        const confessionsData: Confession[] = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Confession));
        setConfessions(confessionsData.filter(c => c.status === 'approved'));
        setIsLoading(false);
      },
      (error) => {
        const contextualError = new FirestorePermissionError({ operation: 'list', path: `colleges/${collegeId}/confessions` });
        errorEmitter.emit('permission-error', contextualError);
        setIsLoading(false);
      }
    );

    let unsubscribeBookmarks: () => void = () => {};
    let unsubscribeLikes: () => void = () => {};
    let unsubscribeFriends: () => void = () => {};
    let unsubscribeComments: () => void = () => {};


    if (user) {
        const bookmarksQuery = collection(firestore, 'users', user.uid, 'bookmarks');
        unsubscribeBookmarks = onSnapshot(bookmarksQuery, (snapshot) => {
            const bookmarksData = snapshot.docs.map(doc => doc.data().confessionId);
            setUserBookmarks(bookmarksData);
        },
        (error) => {
             const contextualError = new FirestorePermissionError({ operation: 'list', path: `users/${user.uid}/bookmarks` });
             errorEmitter.emit('permission-error', contextualError);
        });

        const likesQuery = collection(firestore, 'users', user.uid, 'likes');
        unsubscribeLikes = onSnapshot(likesQuery, (snapshot) => {
            const likesData = snapshot.docs.map(doc => doc.id);
            setUserLikes(likesData);
        },
        (error) => {
            const contextualError = new FirestorePermissionError({ operation: 'list', path: `users/${user.uid}/likes` });
            errorEmitter.emit('permission-error', contextualError);
        });
        
        const friendsQuery = collection(firestore, 'users', user.uid, 'friends');
        unsubscribeFriends = onSnapshot(friendsQuery, (snapshot) => {
            const friendsData = snapshot.docs.map(doc => ({ id: doc.id }));
            setFriends(friendsData);
        }, (error) => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({ operation: 'list', path: `users/${user.uid}/friends`}));
        });
    }

    if (selectedConfession && firestore) {
        const commentsQuery = query(collection(firestore, 'colleges', collegeId, 'confessions', selectedConfession.id, 'comments'), orderBy('createdAt', 'asc'));
        unsubscribeComments = onSnapshot(commentsQuery, (snapshot) => {
            const commentsData = comments.map(doc => ({ id: doc.id, ...doc.data() } as CommentType));
            setComments(commentsData);
        }, (error) => {
            const contextualError = new FirestorePermissionError({ operation: 'list', path: `colleges/${collegeId}/confessions/${selectedConfession.id}/comments` });
            errorEmitter.emit('permission-error', contextualError);
        });
    }


    return () => {
      unsubscribeCategories();
      unsubscribeConfessions();
      unsubscribeBookmarks();
      unsubscribeLikes();
      unsubscribeFriends();
      unsubscribeComments();
    };
  }, [firestore, collegeId, user, selectedCategory, selectedConfession]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
        if (file.size > 1 * 1024 * 1024) { // 1MB limit
            toast({
                title: "Image Too Large",
                description: "Please select an image smaller than 1MB.",
                variant: "destructive",
            });
            return;
        }
        setPhotoFile(file);
        const reader = new FileReader();
        reader.onloadend = () => {
            setPhotoPreview(reader.result as string);
        };
        reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
      setPhotoFile(null);
      setPhotoPreview(null);
      if(fileInputRef.current) {
          fileInputRef.current.value = '';
      }
  }

  const startRecording = async () => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        const audioChunks: Blob[] = [];

        recorder.ondataavailable = (event) => {
            audioChunks.push(event.data);
        };

        recorder.onstop = () => {
            const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
            setAudioBlob(audioBlob);
            const audioUrl = URL.createObjectURL(audioBlob);
            setAudioPreviewUrl(audioUrl);
            stream.getTracks().forEach(track => track.stop()); // Stop the mic access
        };

        recorder.start();
        setIsRecording(true);
        setRecordingTime(0);
        recordingTimerRef.current = setInterval(() => {
            setRecordingTime(prev => prev + 1);
        }, 1000);

    } catch (err) {
        toast({ title: 'Microphone access denied', description: 'Please allow microphone access to record audio.', variant: 'destructive' });
    }
  };

  const stopRecording = () => {
      if (mediaRecorderRef.current && isRecording) {
          mediaRecorderRef.current.stop();
          setIsRecording(false);
          if (recordingTimerRef.current) {
            clearInterval(recordingTimerRef.current);
          }
      }
  };
  
  const removeAudio = () => {
      setAudioBlob(null);
      setAudioPreviewUrl(null);
      setRecordingTime(0);
  };
  

  const handleSendFriendRequest = async (receiverId: string) => {
    if (!user || !firestore) {
      toast({ title: 'Please log in', description: 'You need to be logged in to add friends.', variant: 'destructive' });
      return;
    }
    
    // Optimistic UI update
    setPendingRequests(prev => [...prev, receiverId]);

    const requestRef = doc(firestore, 'users', receiverId, 'friendRequests', user.uid);
    
    try {
        const requestData = {
            senderId: user.uid,
            status: 'pending',
            createdAt: serverTimestamp(),
        };

        await setDoc(requestRef, requestData);
        toast({ title: 'Friend Request Sent!', description: 'Your request has been sent to the user.' });
    } catch(e) {
        // Revert optimistic update on error
        setPendingRequests(prev => prev.filter(id => id !== receiverId));
        errorEmitter.emit('permission-error', new FirestorePermissionError({ operation: 'create', path: `users/${receiverId}/friendRequests/${user.uid}`, requestResourceData: { status: 'pending' } }));
    }
  };

  const handleStartChat = async (friendId: string) => {
    if (!user || !firestore) return;
    const chatQuery = query(
      collection(firestore, 'chats'),
      where('participantIds', 'in', [[user.uid, friendId], [friendId, user.uid]])
    );

    try {
        const querySnapshot = await getDocs(chatQuery);
        if (!querySnapshot.empty) {
            const chatId = querySnapshot.docs[0].id;
            router.push(`/chats/${chatId}`);
        } else {
            const newChatRef = doc(collection(firestore, 'chats'));
            const chatData = {
                participantIds: [user.uid, friendId],
                lastMessageAt: serverTimestamp(),
            };
            await setDoc(newChatRef, chatData);
            router.push(`/chats/${newChatRef.id}`);
        }
    } catch (e) {
        errorEmitter.emit('permission-error', new FirestorePermissionError({ operation: 'write', path: 'chats' }));
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !firestore || !collegeId) {
      toast({ title: 'Not logged in', description: 'You must be logged in to post a confession.', variant: 'destructive' });
      return;
    }

    const confessionCost = photoFile ? 10 : 5;

    if ((userData?.tokens ?? 0) < confessionCost) {
        toast({ title: 'Insufficient Tokens', description: `You need at least ${confessionCost} tokens to post this confession.`, variant: 'destructive' });
        return;
    }
    if (newConfession.trim().length < 10 && !photoFile && !audioBlob) {
      toast({ title: 'Too short!', description: 'Confession must be at least 10 characters long, or include media.', variant: 'destructive' });
      return;
    }
    if (!selectedCategory) {
      toast({ title: 'No category selected', description: 'Please select a category for your confession.', variant: 'destructive' });
      return;
    }

    setIsSubmitting(true);

    const userDocRef = doc(firestore, 'users', user.uid);
    
    let audioDataUrl: string | null = null;
    if (audioBlob) {
        const reader = new FileReader();
        audioDataUrl = await new Promise((resolve) => {
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(audioBlob);
        });
    }

    try {
        await runTransaction(firestore, async (transaction) => {
            const userDoc = await transaction.get(userDocRef);
            if (!userDoc.exists() || userDoc.data().tokens < confessionCost) {
                throw new Error("Insufficient tokens.");
            }

            const confessionRef = doc(collection(firestore, 'colleges', collegeId, 'confessions'));
            const confessionData: Partial<Confession> = {
                text: newConfession,
                createdAt: serverTimestamp() as Timestamp,
                authorId: user.uid,
                categoryId: selectedCategory,
                status: 'approved',
                likeCount: 0,
                commentCount: 0,
                reportCount: 0,
                viewCount: 0,
                isPremium: isPremium,
            };
            if(isPremium && userData?.premiumBadge) {
                confessionData.premiumBadge = userData.premiumBadge;
            }
            if(photoPreview) {
                confessionData.photoURL = photoPreview;
            }
            if (audioDataUrl) {
                confessionData.audioURL = audioDataUrl;
            }

            transaction.set(confessionRef, confessionData);

            transaction.update(userDocRef, { 
                tokens: increment(-confessionCost),
                totalTokensSpent: increment(confessionCost),
            });
        });

      setNewConfession('');
      setSelectedCategory('');
      removePhoto();
      removeAudio();
      setIsFormOpen(false);
      toast({ title: 'Published!', description: `Your confession is now live! ${confessionCost} tokens were used.` });
      new Audio('/duck.mp3').play();
      
    } catch(error) {
        console.error(error);
        const contextualError = new FirestorePermissionError({
            operation: 'write',
            path: `colleges/${collegeId}/confessions`,
            requestResourceData: { text: newConfession },
        });
        errorEmitter.emit('permission-error', contextualError);
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleLike = async (confessionId: string) => {
    if (!user || !firestore || !collegeId) {
      toast({ title: 'Please log in', description: 'You need to be logged in to like a confession.', variant: 'destructive' });
      return;
    }

    const likeRef = doc(firestore, 'users', user.uid, 'likes', confessionId);
    const confessionRef = doc(firestore, 'colleges', collegeId, 'confessions', confessionId);
    const isLiked = userLikes.includes(confessionId);

    // Optimistic UI update
    setUserLikes(prev => isLiked ? prev.filter(id => id !== confessionId) : [...prev, confessionId]);
    setConfessions(prev => prev.map(c => 
        c.id === confessionId 
            ? { ...c, likeCount: (c.likeCount || 0) + (isLiked ? -1 : 1) } 
            : c
    ));
    
    if (!isLiked && likeAudio) {
        likeAudio.currentTime = 0; // Rewind to start
        likeAudio.play();
    }

    try {
        await runTransaction(firestore, async (transaction) => {
            const likeSnap = await transaction.get(likeRef);
            const confessionSnap = await transaction.get(confessionRef);

            if (!confessionSnap.exists()) {
                throw "Confession does not exist!";
            }

            // Server-side like count logic
            if (likeSnap.exists()) {
                 if (!isLiked) return; // Already unliked locally, something is off
                transaction.delete(likeRef);
                transaction.update(confessionRef, { likeCount: increment(-1) });
            } else {
                if (isLiked) return; // Already liked locally, something is off
                transaction.set(likeRef, { confessionId, collegeId, createdAt: serverTimestamp() });
                transaction.update(confessionRef, { likeCount: increment(1) });
            }
        });
    } catch (error) {
        // Revert optimistic UI update on error
        setUserLikes(prev => isLiked ? [...prev, confessionId] : prev.filter(id => id !== confessionId));
        setConfessions(prev => prev.map(c => 
            c.id === confessionId 
                ? { ...c, likeCount: (c.likeCount || 0) + (isLiked ? 1 : -1) } 
                : c
        ));

        const contextualError = new FirestorePermissionError({
            operation: 'write',
            path: `users/${user.uid}/likes/${confessionId}`,
        });
        errorEmitter.emit('permission-error', contextualError);
        toast({ title: 'Error', description: 'Could not update like.', variant: 'destructive' });
    }
  };


  const handleBookmark = async (confession: Confession) => {
    if (!user || !firestore) {
        toast({ title: 'Please log in', description: 'You need to be logged in to bookmark a confession.', variant: 'destructive' });
        return;
    }
    
    const bookmarksQuery = query(collection(firestore, 'users', user.uid, 'bookmarks'), where('confessionId', '==', confession.id));
    
    try {
        const bookmarksSnapshot = await getDocs(bookmarksQuery);
        const existingBookmarkDoc = bookmarksSnapshot.docs[0];

        if (existingBookmarkDoc) {
            await deleteDoc(existingBookmarkDoc.ref);
            toast({ title: 'Bookmark removed' });
        } else {
            await addDoc(collection(firestore, 'users', user.uid, 'bookmarks'), {
                confessionId: confession.id,
                collegeId: collegeId,
                createdAt: serverTimestamp()
            });
            toast({ title: 'Bookmarked!' });
        }
    } catch (error) {
        const contextualError = new FirestorePermissionError({
            operation: 'write',
            path: `users/${user.uid}/bookmarks`,
        });
        errorEmitter.emit('permission-error', contextualError);
    }
  };

  const handleOpenComments = (confession: Confession) => {
    setSelectedConfession(confession);
    setIsCommentDialogOpen(true);
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!user || !firestore || !selectedConfession || newComment.trim() === '') return;
      setIsSubmittingComment(true);

      const confessionRef = doc(firestore, 'colleges', collegeId, 'confessions', selectedConfession.id);
      const commentsColRef = collection(confessionRef, 'comments');
      
      const commentData = {
          text: newComment,
          authorId: user.uid,
          createdAt: serverTimestamp(),
      };

      try {
        const batch = writeBatch(firestore);
        batch.set(doc(commentsColRef), commentData);
        batch.update(confessionRef, { commentCount: increment(1) });
        await batch.commit();

        setNewComment('');
      } catch (error) {
           const contextualError = new FirestorePermissionError({
            operation: 'write',
            path: confessionRef.path,
        });
        errorEmitter.emit('permission-error', contextualError);
      } finally {
        setIsSubmittingComment(false);
      }
  }

  const handleOpenReportDialog = (confession: Confession) => {
      setSelectedConfession(confession);
      setReportReason('');
      setIsReportDialogOpen(true);
  }

  const handleAddPhotoClick = () => {
    if (isPremium) {
      fileInputRef.current?.click();
    } else {
      router.push('/premium');
    }
  };

  const handleRecordAudioClick = () => {
    if (isPremium) {
        startRecording();
    } else {
        router.push('/premium');
    }
  };

  const handleSubmitReport = async () => {
    if (!user || !firestore || !selectedConfession || !reportReason) {
        toast({ title: 'Please select a reason for reporting.', variant: 'destructive' });
        return;
    }

    setIsSubmittingReport(true);
    const confessionRef = doc(firestore, 'colleges', collegeId, 'confessions', selectedConfession.id);
    const reportRef = doc(collection(confessionRef, 'reports'), user.uid);

    try {
        await runTransaction(firestore, async (transaction) => {
            const confessionDoc = await transaction.get(confessionRef);
            const reportDoc = await transaction.get(reportRef);

            if (!confessionDoc.exists()) {
                throw new Error("This confession has been deleted.");
            }
            if (reportDoc.exists()) {
                throw new Error("You have already reported this confession.");
            }

            transaction.set(reportRef, {
                reason: reportReason,
                reporterId: user.uid,
                createdAt: serverTimestamp(),
            });

            const newReportCount = (confessionDoc.data()?.reportCount || 0) + 1;
            if (newReportCount >= 5) {
                transaction.delete(confessionRef);
            } else {
                transaction.update(confessionRef, { reportCount: increment(1) });
            }
        });

        toast({ title: 'Confession Reported', description: 'Thank you for helping keep the community safe.' });
        setIsReportDialogOpen(false);

    } catch (error: any) {
        if (error.message.includes('already reported')) {
            toast({ title: 'Already Reported', description: error.message, variant: 'destructive' });
        } else if (error.message.includes('deleted')) {
            toast({ title: 'Confession Gone', description: error.message, variant: 'destructive' });
        } else {
             const contextualError = new FirestorePermissionError({
                operation: 'write',
                path: confessionRef.path,
            });
            errorEmitter.emit('permission-error', contextualError);
        }
        setIsReportDialogOpen(false);
    } finally {
        setIsSubmittingReport(false);
    }
  };

  const getMystryId = (authorId: string) => `Mystry${parseInt(authorId.substring(0, 5), 36)}`;

  const getCategoryName = (categoryId: string) => {
    const category = categories.find(cat => cat.id === categoryId);
    if (category?.name === 'Relationship') {
        return 'Love birds';
    }
    return category?.name || 'General';
  }

  const filteredConfessions = useMemo(() => {
    if (activeCategory === 'all') {
      return confessions;
    }
    return confessions.filter(c => c.categoryId === activeCategory);
  }, [activeCategory, confessions]);

  const noCategoriesExist = !areCategoriesLoading && categories.length === 0;

  return (
    <div className="w-full px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className='w-full sm:w-auto sm:max-w-xs'>
            {areCategoriesLoading ? (
                 <Skeleton className="h-10 w-full" />
            ) : (
                <Select value={activeCategory} onValueChange={setActiveCategory}>
                    <SelectTrigger className="w-full rounded-full">
                         <div className="flex items-center gap-2">
                            <Filter className="h-4 w-4 text-muted-foreground"/>
                            <SelectValue placeholder="Filter by category" />
                        </div>
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {categories.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name === 'Relationship' ? 'Love birds' : category.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            )}
        </div>
        {isUserLoading ? (
            <Skeleton className="h-10 w-40 rounded-full" />
        ) : user ? (
            <Button className="rounded-full w-full sm:w-auto" onClick={() => setIsFormOpen(true)}>
                <Plus className="mr-2 h-4 w-4" /> New Confession
            </Button>
        ) : (
            <Button asChild>
              <Link href="/login">Login to Post</Link>
            </Button>
        )}
      </div>

       {isFormOpen && (
        <div 
            className="fixed inset-0 z-50 bg-black/80 animate-in fade-in-0"
            onClick={() => setIsFormOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="fixed bottom-0 left-0 right-0 w-full bg-card border-t rounded-t-2xl shadow-2xl p-4 sm:p-6 animate-in slide-in-from-bottom-full duration-300 max-h-[90vh] overflow-y-auto sm:max-w-lg sm:mx-auto sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-2xl"
          >
             <form onSubmit={handleSubmit}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold">Share Your Secret</h2>
                    <Button type="button" variant="ghost" size="icon" onClick={() => setIsFormOpen(false)}>
                        <X />
                    </Button>
                </div>
                <p className="text-muted-foreground mb-6">Your confession will be posted anonymously. A text confession costs 5 tokens, and a photo confession costs 10 tokens.</p>
                <div className="grid gap-6">
                    <div className="space-y-2 animate-in fade-in-0 slide-in-from-bottom-2 duration-300" style={{animationDelay: '100ms'}}>
                      <Label htmlFor="category">Category</Label>
                      <Select onValueChange={setSelectedCategory} value={selectedCategory} disabled={noCategoriesExist || areCategoriesLoading}>
                        <SelectTrigger id="category" className="rounded-xl">
                          <SelectValue placeholder={areCategoriesLoading ? "Loading categories..." : (noCategoriesExist ? "No categories available" : "Select a category")} />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              {category.name === 'Relationship' ? 'Love birds' : category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {noCategoriesExist && (
                        <p className="text-xs text-muted-foreground">No categories found.</p>
                      )}
                    </div>
                    <div className="space-y-2 animate-in fade-in-0 slide-in-from-bottom-2 duration-300" style={{animationDelay: '200ms'}}>
                       <Label htmlFor="confession-text">Confession</Label>
                      <Textarea
                        id="confession-text"
                        value={newConfession}
                        onChange={(e) => setNewConfession(e.target.value)}
                        placeholder="I need to confess that..."
                        rows={6}
                        className="rounded-xl"
                      />
                    </div>
                     <div className="space-y-4 animate-in fade-in-0 slide-in-from-bottom-2 duration-300" style={{animationDelay: '300ms'}}>
                        <Label>Attachments</Label>
                        <div className="flex gap-4">
                            <div className="flex-1 space-y-2">
                                <Button type="button" variant="outline" onClick={handleAddPhotoClick} className="w-full flex items-center gap-2">
                                    <Camera />
                                    {isPremium ? 'Add Photo' : 'Unlock with Premium'}
                                </Button>
                                <Input 
                                    id="photo"
                                    type="file"
                                    accept="image/png, image/jpeg, image/gif"
                                    ref={fileInputRef}
                                    onChange={handleFileChange}
                                    className="hidden"
                                />
                                {photoPreview && isPremium && (
                                    <div className="relative w-fit">
                                        <Image src={photoPreview} alt="Preview" width={100} height={100} className="rounded-md object-cover h-24 w-24" />
                                        <Button variant="destructive" size="icon" className="absolute -top-2 -right-2 h-6 w-6 rounded-full" onClick={removePhoto}>
                                            <XCircle className="h-4 w-4" />
                                        </Button>
                                    </div>
                                )}
                            </div>
                            <div className="flex-1 space-y-2">
                                {!isRecording && !audioBlob && (
                                    <Button type="button" variant="outline" onClick={handleRecordAudioClick} className="w-full flex items-center gap-2">
                                        <Mic /> 
                                        {isPremium ? 'Record Audio' : 'Unlock with Premium'}
                                    </Button>
                                )}
                                {isRecording && (
                                    <div className="flex flex-col items-center gap-2">
                                        <Button type="button" variant="destructive" onClick={stopRecording} className="w-full">
                                            Stop ({new Date(recordingTime * 1000).toISOString().substr(14, 5)})
                                        </Button>
                                        <p className="text-xs text-muted-foreground animate-pulse">Recording...</p>
                                    </div>
                                )}
                                {audioPreviewUrl && (
                                    <div className="flex items-center gap-2">
                                        <AudioPlayer src={audioPreviewUrl} />
                                        <Button type="button" variant="ghost" size="icon" onClick={removeAudio}>
                                            <Trash className="w-4 h-4 text-destructive" />
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </div>
                        <p className="text-xs text-muted-foreground">Max 1MB for photos. Audio has no time limit.</p>
                    </div>
                </div>
                <div className="mt-8 flex justify-end gap-2 animate-in fade-in-0 slide-in-from-bottom-2 duration-300" style={{animationDelay: '400ms'}}>
                    <Button type="button" variant="secondary" className="rounded-full" onClick={() => setIsFormOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={isSubmitting || noCategoriesExist || (userData?.tokens ?? 0) < (photoFile ? 10 : 5)} className="rounded-full">
                      {isSubmitting ? 'Submitting...' : 'Confess Anonymously'}
                    </Button>
                </div>
             </form>
             <p className="text-center text-xs text-muted-foreground mt-4 opacity-50 font-bold tracking-widest uppercase">FessUp!</p>
          </div>
        </div>
      )}

      {!user && !isUserLoading && (
         <Card className="mb-8 text-center">
            <CardHeader>
                <CardTitle>Want to post a confession?</CardTitle>
                <CardDescription>You need to be logged in to share your own secrets.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Button asChild>
                  <Link href="/login">Login to Post</Link>
                </Button>
            </CardContent>
          </Card>
      )}
      
      <div className="space-y-8 mt-6">
         {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-40 w-full rounded-xl" />
              <Skeleton className="h-40 w-full rounded-xl" />
              <Skeleton className="h-40 w-full rounded-xl" />
            </div>
          ) : filteredConfessions.length > 0 ? (
            filteredConfessions.map((confession, index) => {
              const isOwnPost = user?.uid === confession.authorId;
              const isFriend = friends.some(f => f.id === confession.authorId);
              const isPending = pendingRequests.includes(confession.authorId);

              return (
                <div
                    key={confession.id}
                    ref={el => el ? confessionRefs.current.set(confession.id, el) : confessionRefs.current.delete(confession.id)}
                    data-confession-id={confession.id}
                    className={cn(
                        "bg-card rounded-2xl shadow-md hover:shadow-xl transition-shadow duration-300 p-0.5",
                        confession.isPremium 
                            ? "bg-gradient-to-br from-yellow-300/50 via-yellow-500/50 to-orange-400/50" 
                            : "bg-gradient-to-br from-primary/20 to-secondary/20"
                    )}
                >
                    <div className={cn(
                        "rounded-[15px] h-full w-full",
                        index % 2 === 0 ? 'bg-card' : 'bg-muted/50 dark:bg-muted/50'
                    )}>
                        {/* Card Header */}
                        <div className="p-6 flex justify-between items-start">
                            <div className="flex items-center gap-3">
                                <div className="bg-muted rounded-full p-2">
                                    <Ghost className="w-5 h-5 text-muted-foreground"/>
                                </div>
                                <div>
                                    <p className="font-bold text-xs text-card-foreground">{getMystryId(confession.authorId)}</p>
                                    <p className="text-xs text-muted-foreground">
                                    {confession.createdAt
                                        ? formatDistanceToNow(confession.createdAt.toDate(), { addSuffix: true })
                                        : 'just now'}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {confession.isPremium && <PremiumBadge badge={confession.premiumBadge} />}
                                <Badge variant="secondary" className="hidden">{getCategoryName(confession.categoryId)}</Badge>
                            </div>
                        </div>

                        {/* Card Content */}
                        <div className="px-6 pb-6">
                            {confession.photoURL && (
                                <div className="mb-4 flex justify-center bg-muted/20 rounded-lg overflow-hidden">
                                    <div className="relative h-auto md:h-96">
                                        <Image src={confession.photoURL} alt="Confession photo" width={400} height={300} className="object-contain h-full w-auto rounded-lg" />
                                    </div>
                                </div>
                            )}
                            {confession.audioURL && (
                                <div className="mb-4">
                                    <AudioPlayer src={confession.audioURL} />
                                </div>
                            )}
                            {confession.text && (
                                <p className="text-card-foreground/90 whitespace-pre-wrap text-lg mb-6">
                                {confession.text}
                                </p>
                            )}
                        </div>

                        {/* Card Footer Actions */}
                        <div className="border-t mt-2 px-6 py-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-muted-foreground">
                             <Button variant="ghost" size="sm" className="flex items-center gap-1.5" onClick={() => handleLike(confession.id)}>
                                <Heart className={`w-5 h-5 ${userLikes.includes(confession.id) ? 'fill-current text-destructive' : ''}`} />
                                <span className="text-sm">{confession.likeCount || 0}</span>
                            </Button>
                            <Button variant="ghost" size="sm" className="flex items-center gap-1.5" onClick={() => handleOpenComments(confession)}>
                                <MessageCircle className="w-5 h-5" />
                                <span className="text-sm">{confession.commentCount || 0}</span>
                            </Button>
                            <div className="flex items-center gap-1.5 px-2 text-sm">
                                <Eye className="w-5 h-5" />
                                <span>{confession.viewCount || 0}</span>
                            </div>
                            {!isOwnPost && (
                            isFriend ? (
                                <Button variant="ghost" size="sm" className="flex items-center gap-1.5" onClick={() => handleStartChat(confession.authorId)}>
                                    <Mail className="w-5 h-5" />
                                    <span>Chat</span>
                                </Button>
                            ) : (
                                <Button variant="ghost" size="sm" className="flex items-center gap-1.5" onClick={() => handleSendFriendRequest(confession.authorId)} disabled={isPending}>
                                    <UserPlus className="w-5 h-5" />
                                    <span>{isPending ? 'Request Sent' : 'Add Friend'}</span>
                                </Button>
                            )
                            )}
                            <div className="flex-grow"></div>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleBookmark(confession)}>
                                <Bookmark className={`w-5 h-5 ${userBookmarks.includes(confession.id) ? 'fill-current text-primary' : ''}`} />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive/70 hover:text-destructive h-8 w-8" onClick={() => handleOpenReportDialog(confession)}>
                                <Shield className="w-5 h-5" />
                            </Button>
                        </div>
                    </div>
                </div>
              )
            })
          ) : (
            <div className="text-center py-16 border-2 border-dashed rounded-lg">
              <h2 className="mt-4 text-xl font-semibold">No Confessions Yet</h2>
              <p className="mt-2 text-muted-foreground">
                Be the first to share a secret in this category!
              </p>
            </div>
          )}
      </div>

       <Dialog open={isCommentDialogOpen} onOpenChange={setIsCommentDialogOpen}>
            <DialogContent className="sm:max-w-lg flex flex-col p-0 max-h-[85vh]">
                {selectedConfession && (
                    <>
                        <DialogHeader className="p-6 pb-2">
                            <DialogTitle>Comments</DialogTitle>
                             <Card className="mt-2 text-sm text-muted-foreground break-words whitespace-pre-wrap p-4">
                               {selectedConfession.text}
                             </Card>
                        </DialogHeader>
                        <ScrollArea className="flex-1 px-6">
                            <div className="space-y-4">
                            {comments.length > 0 ? comments.map(comment => (
                                <div key={comment.id} className="text-sm">
                                    <p className="p-3 bg-muted rounded-lg break-words">{comment.text}</p>
                                    <p className="text-xs text-muted-foreground mt-1 pl-1">
                                        {comment.createdAt ? formatDistanceToNow(comment.createdAt.toDate(), { addSuffix: true }) : 'just now'}
                                    </p>
                                </div>
                            )) : (
                                <p className="text-center text-muted-foreground py-8">No comments yet. Be the first!</p>
                            )}
                            </div>
                        </ScrollArea>
                        <DialogFooter className="p-6 pt-2 border-t">
                            <form onSubmit={handleSubmitComment} className="w-full flex items-center gap-2">
                                <Input 
                                    placeholder="Add a comment..."
                                    value={newComment}
                                    onChange={(e) => setNewComment(e.target.value)}
                                    disabled={isSubmittingComment}
                                />
                                <Button type="submit" disabled={isSubmittingComment || newComment.trim() === ''}>
                                    {isSubmittingComment ? '...' : 'Send'}
                                </Button>
                            </form>
                        </DialogFooter>
                    </>
                )}
            </DialogContent>
        </Dialog>
        
        <Dialog open={isReportDialogOpen} onOpenChange={setIsReportDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Report Confession</DialogTitle>
                    <DialogDescription>
                        Please select a reason for reporting this confession. Your report is anonymous.
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    <RadioGroup value={reportReason} onValueChange={setReportReason}>
                        <div className="space-y-2">
                            {reportReasons.map(reason => (
                                <div key={reason.id} className="flex items-center space-x-2">
                                    <RadioGroupItem value={reason.id} id={reason.id} />
                                    <Label htmlFor={reason.id}>{reason.label}</Label>
                                </div>
                            ))}
                        </div>
                    </RadioGroup>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                    </DialogClose>
                    <Button
                        variant="destructive"
                        onClick={handleSubmitReport}
                        disabled={isSubmittingReport || !reportReason}
                    >
                        {isSubmittingReport ? "Submitting..." : "Submit Report"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

    </div>
  );
}
