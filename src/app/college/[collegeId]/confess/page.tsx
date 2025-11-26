'use client';

import { useState, useEffect, useRef } from 'react';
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
  runTransaction,
  getDocs,
} from 'firebase/firestore';
import { useFirestore, useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  } from "@/components/ui/select"
import { ArrowLeft, Camera, Mic, Trash, X, XCircle } from 'lucide-react';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Input } from '@/components/ui/input';
import AudioPlayer from '@/components/AudioPlayer';

interface Category {
  id: string;
  name: string;
}

interface UserData {
    tokens: number;
    collegeId: string;
    premiumEndDate?: Timestamp;
    premiumBadge?: string;
}

export default function ConfessPage() {
    const params = useParams();
    const collegeId = params.collegeId as string;
    const [categories, setCategories] = useState<Category[]>([]);
    const [newConfession, setNewConfession] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('');
    const [areCategoriesLoading, setAreCategoriesLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [userData, setUserData] = useState<UserData | null>(null);

    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [isRecording, setIsRecording] = useState(false);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
    const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const [recordingTime, setRecordingTime] = useState(0);
    const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);

    const { toast } = useToast();
    const firestore = useFirestore();
    const { user, isUserLoading } = useUser();
    const router = useRouter();

    const isPremium = userData?.premiumEndDate && userData.premiumEndDate.toDate() > new Date();

    useEffect(() => {
        if (isUserLoading || !firestore) return;

        if (!user) {
            router.push('/login');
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
                        description: `You can only post confessions to your registered college.`,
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

        return () => {
            unsubscribeUser();
            unsubscribeCategories();
        };
    }, [user, isUserLoading, firestore, collegeId, router, toast, selectedCategory]);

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
                stream.getTracks().forEach(track => track.stop());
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
                const confessionData: any = {
                    text: newConfession,
                    createdAt: serverTimestamp(),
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
    
          toast({ title: 'Published!', description: `Your confession is now live! ${confessionCost} tokens were used.` });
          new Audio('/duck.mp3').play();
          router.push(`/college/${collegeId}`);
          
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
    
    const noCategoriesExist = !areCategoriesLoading && categories.length === 0;

    return (
        <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <form onSubmit={handleSubmit}>
                <div className="flex justify-between items-center mb-4">
                    <h1 className="text-3xl font-bold">Share Your Secret</h1>
                    <Button type="button" variant="ghost" size="icon" onClick={() => router.back()}>
                        <X />
                    </Button>
                </div>
                <p className="text-muted-foreground mb-6">Your confession will be posted anonymously. A text confession costs 5 tokens, and a photo confession costs 10 tokens.</p>
                
                <div className="grid gap-6">
                    <div className="space-y-2">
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

                    <div className="space-y-2">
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

                     <div className="space-y-4">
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

                <div className="mt-8 flex justify-end gap-2">
                    <Button type="button" variant="secondary" className="rounded-full" onClick={() => router.back()}>Cancel</Button>
                    <Button type="submit" disabled={isSubmitting || noCategoriesExist || (userData?.tokens ?? 0) < (photoFile ? 10 : 5)} className="rounded-full">
                      {isSubmitting ? 'Submitting...' : 'Confess Anonymously'}
                    </Button>
                </div>
            </form>
             <p className="text-center text-xs text-muted-foreground mt-8 opacity-50 font-bold tracking-widest uppercase">FessUp!</p>
        </div>
    )
}
