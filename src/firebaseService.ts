import { auth, db, googleProvider, signInWithPopup, signOut, onAuthStateChanged, doc, getDoc, setDoc, collection, addDoc, query, orderBy, onSnapshot, where, getDocFromServer, Timestamp, getDocs, limit, updateDoc, deleteDoc } from './firebase';
import { User, Lead, CreatorApplication, Payment, CampaignBrief, Notification, Chat, Message, Block, AdTemplate, Booking, Favorite, Task, Pitch, VideoReview } from './types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    tenantId?: string | null;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if(error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration. ");
    }
  }
}

export const signIn = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    
    // Check if user exists in Firestore
    const path = `users/${user.uid}`;
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        const newUser: User = {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || '',
          photoURL: user.photoURL || '',
          role: 'client'
        };
        await setDoc(doc(db, 'users', user.uid), newUser);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return user;
  } catch (error) {
    console.error('Sign in error:', error);
    throw error;
  }
};

export const logout = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Logout error:', error);
    throw error;
  }
};

export const submitLead = async (leadData: Omit<Lead, 'id' | 'createdAt' | 'status'>) => {
  const path = 'leads';
  try {
    const lead: Omit<Lead, 'id'> = {
      ...leadData,
      createdAt: Timestamp.now(),
      status: 'new'
    };
    const docRef = await addDoc(collection(db, path), lead);

    // Notify admins
    await notifyAdmins(
      'New Lead Received',
      `${leadData.businessName} has submitted a new lead.`,
      '/admin-dashboard'
    );

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const submitCreatorApplication = async (appData: Omit<CreatorApplication, 'id' | 'createdAt' | 'status'>) => {
  const path = 'creatorApplications';
  try {
    const application: Omit<CreatorApplication, 'id'> = {
      ...appData,
      uid: auth.currentUser?.uid,
      createdAt: Timestamp.now(),
      status: 'pending'
    };
    const docRef = await addDoc(collection(db, path), application);

    // Notify admins
    await notifyAdmins(
      'New Creator Application',
      `${appData.name} has applied to be a creator.`,
      '/admin-dashboard'
    );

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const getCreatorApplications = (uid: string, callback: (apps: CreatorApplication[]) => void) => {
  const path = 'creatorApplications';
  const q = query(collection(db, path), where('uid', '==', uid));
  return onSnapshot(q, (snapshot) => {
    const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CreatorApplication));
    callback(apps);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const getCreatorPayments = (uid: string, callback: (payments: Payment[]) => void) => {
  const path = 'payments';
  const q = query(collection(db, path), where('uid', '==', uid));
  return onSnapshot(q, (snapshot) => {
    const payments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Payment));
    callback(payments);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const createCampaignBrief = async (briefData: Omit<CampaignBrief, 'id' | 'createdAt' | 'status'>) => {
  const path = 'campaignBriefs';
  try {
    const brief: Omit<CampaignBrief, 'id'> = {
      ...briefData,
      createdAt: Timestamp.now(),
      status: 'active'
    };
    const docRef = await addDoc(collection(db, path), brief);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const getCampaignBriefs = (callback: (briefs: CampaignBrief[]) => void) => {
  const path = 'campaignBriefs';
  const q = query(collection(db, path), where('status', '==', 'active'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const briefs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CampaignBrief));
    callback(briefs);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const getClientCampaignBriefs = (clientId: string, callback: (briefs: CampaignBrief[]) => void) => {
  const path = 'campaignBriefs';
  const q = query(collection(db, path), where('clientId', '==', clientId), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const briefs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CampaignBrief));
    callback(briefs);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

// Admin Functions
export const getAllUsers = (callback: (users: User[]) => void) => {
  const path = 'users';
  const q = query(collection(db, path));
  return onSnapshot(q, (snapshot) => {
    const users = snapshot.docs.map(doc => ({ ...doc.data() } as User));
    callback(users);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const updateUserRole = async (uid: string, role: 'client' | 'creator' | 'admin') => {
  const path = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    const userDoc = await getDoc(userRef);
    if (userDoc.exists()) {
      await setDoc(userRef, { ...userDoc.data(), role }, { merge: true });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const getAllLeads = (callback: (leads: Lead[]) => void) => {
  const path = 'leads';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const leads = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Lead));
    callback(leads);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const updateLeadStatus = async (leadId: string, status: Lead['status']) => {
  const path = `leads/${leadId}`;
  try {
    const leadRef = doc(db, 'leads', leadId);
    await setDoc(leadRef, { status }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const getAllCreatorApplications = (callback: (apps: CreatorApplication[]) => void) => {
  const path = 'creatorApplications';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CreatorApplication));
    callback(apps);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const updateApplicationStatus = async (appId: string, status: CreatorApplication['status']) => {
  const path = `creatorApplications/${appId}`;
  try {
    const appRef = doc(db, 'creatorApplications', appId);
    const appDoc = await getDoc(appRef);
    await setDoc(appRef, { status }, { merge: true });

    if (appDoc.exists()) {
      const appData = appDoc.data() as CreatorApplication;
      if (appData.uid) {
        await createNotification({
          uid: appData.uid,
          title: 'Application Update',
          message: `Your application status has been updated to: ${status}`,
          type: status === 'accepted' ? 'success' : status === 'rejected' ? 'error' : 'info',
          read: false,
          createdAt: Timestamp.now(),
          link: '/creator-dashboard'
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const applyToBrief = async (briefId: string, userData: User) => {
  const path = 'creatorApplications';
  try {
    const application: Omit<CreatorApplication, 'id'> = {
      uid: auth.currentUser?.uid,
      briefId,
      name: userData.displayName || 'Anonymous',
      email: userData.email,
      phone: userData.phone || 'N/A',
      portfolioUrl: userData.portfolioUrl || 'https://localugc.com/portfolio',
      socialHandle: userData.socialHandle || '@ugccreator',
      experience: userData.bio || 'Applied via dashboard brief.',
      city: userData.city || 'Remote',
      createdAt: Timestamp.now(),
      status: 'pending'
    };
    const docRef = await addDoc(collection(db, path), application);

    // Notify client
    const briefRef = doc(db, 'campaignBriefs', briefId);
    const briefDoc = await getDoc(briefRef);
    if (briefDoc.exists()) {
      const briefData = briefDoc.data() as CampaignBrief;
      await createNotification({
        uid: briefData.clientId,
        title: 'New Application',
        message: `${userData.displayName} has applied to your brief: ${briefData.title}`,
        type: 'info',
        read: false,
        createdAt: Timestamp.now(),
        link: '/dashboard'
      });
    }

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const updateUser = async (uid: string, data: Partial<User>) => {
  const path = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    await updateDoc(userRef, data);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const seedDatabase = async () => {
  try {
    // 1. Seed Ad Templates
    const templatesPath = 'adTemplates';
    const templates: Omit<AdTemplate, 'id'>[] = [
      { name: 'UGC Video Review', description: '60-second high-quality video review of your product.', price: 150, platform: 'TikTok', type: 'Video' },
      { name: 'Instagram Reel Feature', description: 'Dynamic Reel showcasing your local business.', price: 120, platform: 'Instagram', type: 'Reel' },
      { name: 'Product Photography', description: '5 high-resolution photos for your social media.', price: 80, platform: 'Instagram', type: 'Post' },
      { name: 'YouTube Shoutout', description: '30-second shoutout in a local vlog.', price: 200, platform: 'YouTube', type: 'Video' }
    ];

    for (const t of templates) {
      const q = query(collection(db, templatesPath), where('name', '==', t.name));
      const snap = await getDocs(q);
      if (snap.empty) {
        await addDoc(collection(db, templatesPath), t);
      }
    }

    // 2. Seed some initial creators (system creators)
    const creators = [
      { uid: 'sys_creator_1', email: 'sarah@example.com', displayName: 'Sarah Jenkins', photoURL: 'https://picsum.photos/seed/sarah/200', role: 'creator', category: 'Lifestyle', popularity: 15400, city: 'Austin', bio: 'Passionate about local food and hidden gems.', rating: 4.9 },
      { uid: 'sys_creator_2', email: 'mike@example.com', displayName: 'Mike Chen', photoURL: 'https://picsum.photos/seed/mike/200', role: 'creator', category: 'Tech', popularity: 8200, city: 'Seattle', bio: 'Tech reviewer and gadget enthusiast.', rating: 4.7 },
      { uid: 'sys_creator_3', email: 'elena@example.com', displayName: 'Elena Rodriguez', photoURL: 'https://picsum.photos/seed/elena/200', role: 'creator', category: 'Fashion', popularity: 22100, city: 'Miami', bio: 'Fashion blogger with a focus on sustainable brands.', rating: 4.8 }
    ];

    for (const c of creators) {
      const userDoc = await getDoc(doc(db, 'users', c.uid));
      if (!userDoc.exists()) {
        await setDoc(doc(db, 'users', c.uid), c);
      }
    }

    // 3. Seed some active briefs
    const briefsPath = 'campaignBriefs';
    const sampleBriefs: Omit<CampaignBrief, 'id'>[] = [
      { 
        clientId: 'sys_client_1', 
        title: 'New Coffee Shop Launch', 
        description: 'We are opening a new specialty coffee shop and need 3 creators to visit and post about it.', 
        requirements: 'Must have at least 5k followers and be based in Austin.', 
        budget: 500, 
        status: 'active', 
        createdAt: Timestamp.now(), 
        deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        type: 'Video'
      },
      { 
        clientId: 'sys_client_2', 
        title: 'Eco-Friendly Skincare Review', 
        description: 'Looking for creators to test our new organic face serum.', 
        requirements: 'Experience in skincare reviews preferred.', 
        budget: 300, 
        status: 'active', 
        createdAt: Timestamp.now(), 
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        type: 'Reel'
      }
    ];

    for (const b of sampleBriefs) {
      const q = query(collection(db, briefsPath), where('title', '==', b.title));
      const snap = await getDocs(q);
      if (snap.empty) {
        await addDoc(collection(db, briefsPath), b);
      }
    }

    // 4. Seed some businesses (clients)
    const businesses = [
      { uid: 'sys_client_1', email: 'coffee@example.com', displayName: 'The Daily Grind', photoURL: 'https://picsum.photos/seed/coffee/200', role: 'client', city: 'Austin', bio: 'Best specialty coffee in town.' },
      { uid: 'sys_client_2', email: 'skincare@example.com', displayName: 'Pure Glow Skincare', photoURL: 'https://picsum.photos/seed/skincare/200', role: 'client', city: 'Seattle', bio: 'Organic and eco-friendly skincare products.' },
      { uid: 'sys_client_3', email: 'burger@example.com', displayName: 'Big Bite Burgers', photoURL: 'https://picsum.photos/seed/burger/200', role: 'client', city: 'Miami', bio: 'Juicy burgers and hand-cut fries.' }
    ];

    for (const b of businesses) {
      const userDoc = await getDoc(doc(db, 'users', b.uid));
      if (!userDoc.exists()) {
        await setDoc(doc(db, 'users', b.uid), b);
      }
    }

    // 5. Seed some video reviews
    const reviewsPath = 'videoReviews';
    const sampleReviews: Omit<VideoReview, 'id'>[] = [
      {
        businessId: 'sys_client_1',
        creatorId: 'sys_creator_1',
        videoUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        thumbnailUrl: 'https://picsum.photos/seed/review1/400/225',
        rating: 5,
        comment: 'Absolutely loved the atmosphere and the latte was perfect!',
        createdAt: Timestamp.now()
      },
      {
        businessId: 'sys_client_2',
        creatorId: 'sys_creator_2',
        videoUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
        thumbnailUrl: 'https://picsum.photos/seed/review2/400/225',
        rating: 4,
        comment: 'The serum feels great on my skin. Highly recommend for sensitive skin.',
        createdAt: Timestamp.now()
      },
      {
        businessId: 'sys_client_3',
        creatorId: 'sys_creator_3',
        videoUrl: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        thumbnailUrl: 'https://picsum.photos/seed/review3/400/225',
        rating: 5,
        comment: 'Best burger I have had in Miami! The truffle fries are a must-try.',
        createdAt: Timestamp.now()
      }
    ];

    for (const r of sampleReviews) {
      const q = query(collection(db, reviewsPath), where('comment', '==', r.comment));
      const snap = await getDocs(q);
      if (snap.empty) {
        await addDoc(collection(db, reviewsPath), r);
      }
    }

    console.log('Database seeded successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
};

export const createPayment = async (paymentData: Omit<Payment, 'id' | 'createdAt'>) => {
  const path = 'payments';
  try {
    const payment: Omit<Payment, 'id'> = {
      ...paymentData,
      createdAt: Timestamp.now()
    };
    const docRef = await addDoc(collection(db, path), payment);

    // Notify creator
    await createNotification({
      uid: paymentData.uid,
      title: 'Payment Received',
      message: `You have received a payment of ${paymentData.amount} ${paymentData.currency}`,
      type: 'success',
      read: false,
      createdAt: Timestamp.now(),
      link: '/creator-dashboard'
    });

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const getBriefApplications = (briefId: string, callback: (apps: CreatorApplication[]) => void) => {
  const path = 'creatorApplications';
  const q = query(collection(db, path), where('briefId', '==', briefId));
  return onSnapshot(q, (snapshot) => {
    const apps = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CreatorApplication));
    callback(apps);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const getAllCampaignBriefs = (callback: (briefs: CampaignBrief[]) => void) => {
  const path = 'campaignBriefs';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const briefs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CampaignBrief));
    callback(briefs);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const updateCampaignBriefStatus = async (briefId: string, status: CampaignBrief['status']) => {
  const path = `campaignBriefs/${briefId}`;
  try {
    const briefRef = doc(db, 'campaignBriefs', briefId);
    await setDoc(briefRef, { status }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const getUser = async (uid: string): Promise<User | null> => {
  const path = `users/${uid}`;
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      return { uid: userDoc.id, ...userDoc.data() } as User;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
};

export const subscribeToUser = (uid: string, callback: (user: User | null) => void) => {
  const path = `users/${uid}`;
  return onSnapshot(doc(db, 'users', uid), (doc) => {
    if (doc.exists()) {
      callback(doc.data() as User);
    } else {
      callback(null);
    }
  }, (error) => handleFirestoreError(error, OperationType.GET, path));
};

// Notification Functions
export const createNotification = async (notificationData: Omit<Notification, 'id'>) => {
  const path = 'notifications';
  try {
    const notification = {
      ...notificationData,
      createdAt: Timestamp.now()
    };
    const docRef = await addDoc(collection(db, path), notification);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const getNotifications = (uid: string, callback: (notifications: Notification[]) => void) => {
  const path = 'notifications';
  const q = query(
    collection(db, path), 
    where('uid', '==', uid), 
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snapshot) => {
    const notifications = snapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt 
      } as Notification;
    });
    callback(notifications);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const markNotificationAsRead = async (notificationId: string) => {
  const path = `notifications/${notificationId}`;
  try {
    const notificationRef = doc(db, 'notifications', notificationId);
    await setDoc(notificationRef, { read: true }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const notifyAdmins = async (title: string, message: string, link?: string) => {
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), where('role', '==', 'admin'));
    const snapshot = await getDocs(q);
    const adminIds = snapshot.docs.map(doc => doc.id);
    
    // Also include the default admin if not in the list
    const defaultAdminEmail = "willcruzdesigner@gmail.com";
    // We don't have the UID for the email directly without searching, 
    // but the query should catch them if they've logged in.

    const notificationPromises = adminIds.map(uid => createNotification({
      uid,
      title,
      message,
      type: 'info',
      read: false,
      createdAt: Timestamp.now(),
      link
    }));

    await Promise.all(notificationPromises);
  } catch (error) {
    console.error('Error notifying admins:', error);
  }
};

// Chat Functions
export const getOrCreateChat = async (participantIds: string[], briefId?: string) => {
  if (participantIds.length !== 2) {
    throw new Error('Only 1-on-1 chats are supported.');
  }
  const path = 'chats';
  try {
    // Check for existing chat between these participants
    const q = query(
      collection(db, path),
      where('participants', 'array-contains', participantIds[0])
    );
    const snapshot = await getDocs(q);
    const existingChat = snapshot.docs.find(doc => {
      const data = doc.data() as Chat;
      return data.participants.length === 2 && data.participants.includes(participantIds[1]);
    });

    if (existingChat) {
      return existingChat.id;
    }

    // Create new chat
    const newChat: Omit<Chat, 'id'> = {
      participants: participantIds,
      lastMessageAt: new Date().toISOString(),
      briefId
    };
    const docRef = await addDoc(collection(db, path), {
      ...newChat,
      lastMessageAt: Timestamp.now()
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const sendMessage = async (chatId: string, senderId: string, text: string) => {
  const path = `chats/${chatId}/messages`;
  try {
    const message: Omit<Message, 'id'> = {
      chatId,
      senderId,
      text,
      createdAt: Timestamp.now(),
      read: false
    };
    
    // Add message
    await addDoc(collection(db, 'chats', chatId, 'messages'), {
      ...message,
      createdAt: Timestamp.now()
    });

    // Update chat last message
    const chatRef = doc(db, 'chats', chatId);
    await updateDoc(chatRef, {
      lastMessage: text,
      lastMessageAt: Timestamp.now()
    });

    // Notify recipient
    const chatDoc = await getDoc(chatRef);
    if (chatDoc.exists()) {
      const chatData = chatDoc.data() as Chat;
      const recipientId = chatData.participants.find(id => id !== senderId);
      if (recipientId) {
        await createNotification({
          uid: recipientId,
          title: 'New Message',
          message: text.length > 50 ? text.substring(0, 47) + '...' : text,
          type: 'info',
          read: false,
          createdAt: Timestamp.now(),
          link: `/messages?chatId=${chatId}`
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
};

export const getUserChats = (uid: string, callback: (chats: Chat[]) => void) => {
  const path = 'chats';
  const q = query(
    collection(db, path),
    where('participants', 'array-contains', uid),
    orderBy('lastMessageAt', 'desc')
  );
  return onSnapshot(q, (snapshot) => {
    const chats = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Chat));
    callback(chats);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const getChatMessages = (chatId: string, callback: (messages: Message[]) => void) => {
  const path = `chats/${chatId}/messages`;
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(q, (snapshot) => {
    const messages = snapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt
      } as Message;
    });
    callback(messages);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const markMessageAsRead = async (chatId: string, messageId: string) => {
  const path = `chats/${chatId}/messages/${messageId}`;
  try {
    const messageRef = doc(db, 'chats', chatId, 'messages', messageId);
    await updateDoc(messageRef, { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const blockUser = async (blockerId: string, blockedId: string) => {
  const path = `blocks/${blockerId}_${blockedId}`;
  try {
    const blockRef = doc(db, 'blocks', `${blockerId}_${blockedId}`);
    await setDoc(blockRef, {
      blockerId,
      blockedId,
      createdAt: Timestamp.now()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const unblockUser = async (blockerId: string, blockedId: string) => {
  const path = `blocks/${blockerId}_${blockedId}`;
  try {
    const blockRef = doc(db, 'blocks', `${blockerId}_${blockedId}`);
    await deleteDoc(blockRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
};

export const isUserBlocked = async (blockerId: string, blockedId: string) => {
  const path = `blocks/${blockerId}_${blockedId}`;
  try {
    const blockRef = doc(db, 'blocks', `${blockerId}_${blockedId}`);
    const blockDoc = await getDoc(blockRef);
    return blockDoc.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return false;
  }
};

export const getBlockedUsers = (blockerId: string, callback: (blockedIds: string[]) => void) => {
  const path = 'blocks';
  const q = query(collection(db, path), where('blockerId', '==', blockerId));
  return onSnapshot(q, (snapshot) => {
    const blockedIds = snapshot.docs.map(doc => (doc.data() as Block).blockedId);
    callback(blockedIds);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const checkAmIBlocked = (blockerId: string, blockedId: string, callback: (isBlocked: boolean) => void) => {
  const path = `blocks/${blockerId}_${blockedId}`;
  return onSnapshot(doc(db, 'blocks', `${blockerId}_${blockedId}`), (doc) => {
    callback(doc.exists());
  }, (error) => handleFirestoreError(error, OperationType.GET, path));
};

export const getAllAdTemplates = (callback: (templates: AdTemplate[]) => void) => {
  const path = 'adTemplates';
  return onSnapshot(collection(db, path), (snapshot) => {
    const templates = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AdTemplate));
    callback(templates);
  });
};

export const createAdTemplate = async (template: Omit<AdTemplate, 'id'>) => {
  const path = 'adTemplates';
  try {
    const docRef = await addDoc(collection(db, path), template);
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const createBooking = async (booking: Omit<Booking, 'id'>) => {
  const path = 'bookings';
  try {
    // Check for existing confirmed or pending bookings that overlap with the requested time
    // For simplicity, we assume each booking takes 1 hour
    const scheduledDate = new Date(booking.scheduledDate);
    const startOfSlot = new Date(scheduledDate.getTime() - 59 * 60 * 1000); // 59 mins before
    const endOfSlot = new Date(scheduledDate.getTime() + 59 * 60 * 1000); // 59 mins after

    const q = query(
      collection(db, path), 
      where('creatorId', '==', booking.creatorId),
      where('scheduledDate', '>=', Timestamp.fromDate(startOfSlot)),
      where('scheduledDate', '<=', Timestamp.fromDate(endOfSlot))
    );
    
    const existingBookings = await getDocs(q);
    const hasConflict = existingBookings.docs.some(doc => {
      const data = doc.data();
      return data.status === 'confirmed' || data.status === 'pending';
    });

    if (hasConflict) {
      throw new Error('This date is already booked for this creator.');
    }

    const docRef = await addDoc(collection(db, path), {
      ...booking,
      createdAt: Timestamp.now(),
      scheduledDate: Timestamp.fromDate(new Date(booking.scheduledDate))
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    throw error;
  }
};

export const getCreatorBookings = (creatorId: string, callback: (bookings: Booking[]) => void) => {
  const path = 'bookings';
  const q = query(collection(db, path), where('creatorId', '==', creatorId));
  return onSnapshot(q, (snapshot) => {
    const bookings = snapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        ...data,
        scheduledDate: data.scheduledDate?.toDate?.()?.toISOString() || data.scheduledDate,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt
      } as Booking;
    });
    callback(bookings);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

// Video Review Functions
export const getBusinesses = async () => {
  const path = 'users';
  const q = query(collection(db, path), where('role', '==', 'client'));
  try {
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ ...doc.data() } as User));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
};

export const createVideoReview = async (reviewData: Omit<VideoReview, 'id' | 'createdAt'>) => {
  const path = 'videoReviews';
  try {
    const review: Omit<VideoReview, 'id'> = {
      ...reviewData,
      createdAt: Timestamp.now()
    };
    const docRef = await addDoc(collection(db, path), review);
    
    // Notify business
    await createNotification({
      uid: reviewData.businessId,
      title: 'New Video Review',
      message: `A creator has posted a new video review for your business!`,
      type: 'success',
      read: false,
      createdAt: Timestamp.now(),
      link: `/business-marketplace`
    });

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const getVideoReviewsForBusiness = (businessId: string, callback: (reviews: VideoReview[]) => void) => {
  const path = 'videoReviews';
  const q = query(collection(db, path), where('businessId', '==', businessId), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const reviews = snapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt
      } as VideoReview;
    });
    callback(reviews);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const getRecentVideoReviews = (callback: (reviews: VideoReview[]) => void, limitCount: number = 10) => {
  const path = 'videoReviews';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(limitCount));
  return onSnapshot(q, (snapshot) => {
    const reviews = snapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt
      } as VideoReview;
    });
    callback(reviews);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

// Task Functions
export const createTask = async (taskData: Omit<Task, 'id' | 'createdAt' | 'status'>) => {
  const path = 'tasks';
  try {
    const task: Omit<Task, 'id'> = {
      ...taskData,
      status: 'pending',
      createdAt: Timestamp.now()
    };
    const docRef = await addDoc(collection(db, path), task);

    // Notify creator
    await createNotification({
      uid: taskData.creatorId,
      title: 'New Task Assigned',
      message: `You have been assigned a new task: ${taskData.title}`,
      type: 'info',
      read: false,
      createdAt: Timestamp.now(),
      link: '/creator-dashboard'
    });

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const getClientTasks = (clientId: string, callback: (tasks: Task[]) => void) => {
  const path = 'tasks';
  const q = query(collection(db, path), where('clientId', '==', clientId), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const tasks = snapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt
      } as Task;
    });
    callback(tasks);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const getCreatorTasks = (creatorId: string, callback: (tasks: Task[]) => void) => {
  const path = 'tasks';
  const q = query(collection(db, path), where('creatorId', '==', creatorId), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const tasks = snapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt
      } as Task;
    });
    callback(tasks);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const updateTaskStatus = async (taskId: string, status: Task['status']) => {
  const path = `tasks/${taskId}`;
  try {
    const taskRef = doc(db, 'tasks', taskId);
    await updateDoc(taskRef, { status });

    // Notify client
    const taskDoc = await getDoc(taskRef);
    if (taskDoc.exists()) {
      const taskData = taskDoc.data() as Task;
      await createNotification({
        uid: taskData.clientId,
        title: 'Task Status Updated',
        message: `The task "${taskData.title}" is now ${status}`,
        type: 'info',
        read: false,
        createdAt: Timestamp.now(),
        link: '/dashboard'
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const getClientBookings = (clientId: string, callback: (bookings: Booking[]) => void) => {
  const path = 'bookings';
  const q = query(collection(db, path), where('clientId', '==', clientId));
  return onSnapshot(q, (snapshot) => {
    const bookings = snapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        ...data,
        scheduledDate: data.scheduledDate?.toDate?.()?.toISOString() || data.scheduledDate,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt
      } as Booking;
    });
    callback(bookings);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const getCreators = (callback: (creators: User[]) => void) => {
  const path = 'users';
  const q = query(collection(db, path), where('role', '==', 'creator'));
  return onSnapshot(q, (snapshot) => {
    const creators = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as User));
    callback(creators);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const getBookingsByDateRange = (startDate: Date, endDate: Date, callback: (bookings: Booking[]) => void) => {
  const path = 'bookings';
  const q = query(
    collection(db, path),
    where('scheduledDate', '>=', Timestamp.fromDate(startDate)),
    where('scheduledDate', '<=', Timestamp.fromDate(endDate)),
    where('status', 'in', ['confirmed', 'pending'])
  );
  return onSnapshot(q, (snapshot) => {
    const bookings = snapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        ...data,
        scheduledDate: data.scheduledDate?.toDate?.()?.toISOString() || data.scheduledDate,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt
      } as Booking;
    });
    callback(bookings);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const toggleFavorite = async (userId: string, creatorId: string) => {
  const path = 'favorites';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), where('creatorId', '==', creatorId));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      // Remove favorite
      const docId = querySnapshot.docs[0].id;
      await deleteDoc(doc(db, path, docId));
      return false; // Not favorited anymore
    } else {
      // Add favorite
      await addDoc(collection(db, path), {
        userId,
        creatorId,
        createdAt: Timestamp.now()
      });
      return true; // Favorited
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    throw error;
  }
};

export const getUserFavorites = (userId: string, callback: (favorites: Favorite[]) => void) => {
  const path = 'favorites';
  const q = query(collection(db, path), where('userId', '==', userId));
  return onSnapshot(q, (snapshot) => {
    const favorites = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Favorite));
    callback(favorites);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const createPitch = async (pitchData: Omit<Pitch, 'id' | 'createdAt' | 'status'>) => {
  const path = 'pitches';
  try {
    const pitch: Omit<Pitch, 'id'> = {
      ...pitchData,
      createdAt: Timestamp.now(),
      status: 'pending'
    };
    const docRef = await addDoc(collection(db, path), pitch);

    // Notify client
    await createNotification({
      uid: pitchData.clientId,
      title: 'New Pitch Received',
      message: `A creator has sent you a new pitch: ${pitchData.title}`,
      type: 'info',
      read: false,
      createdAt: Timestamp.now(),
      link: '/dashboard'
    });

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
};

export const getClientPitches = (clientId: string, callback: (pitches: Pitch[]) => void) => {
  const path = 'pitches';
  const q = query(collection(db, path), where('clientId', '==', clientId), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const pitches = snapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt
      } as Pitch;
    });
    callback(pitches);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const getCreatorPitches = (creatorId: string, callback: (pitches: Pitch[]) => void) => {
  const path = 'pitches';
  const q = query(collection(db, path), where('creatorId', '==', creatorId), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot) => {
    const pitches = snapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt
      } as Pitch;
    });
    callback(pitches);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

export const updatePitchStatus = async (pitchId: string, status: Pitch['status']) => {
  const path = `pitches/${pitchId}`;
  try {
    const pitchRef = doc(db, 'pitches', pitchId);
    const pitchDoc = await getDoc(pitchRef);
    await updateDoc(pitchRef, { status });

    if (pitchDoc.exists()) {
      const pitchData = pitchDoc.data() as Pitch;
      await createNotification({
        uid: pitchData.creatorId,
        title: 'Pitch Update',
        message: `Your pitch "${pitchData.title}" has been ${status}.`,
        type: status === 'accepted' ? 'success' : status === 'rejected' ? 'error' : 'info',
        read: false,
        createdAt: Timestamp.now(),
        link: '/creator-dashboard'
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
};

export const getClients = (callback: (clients: User[]) => void) => {
  const path = 'users';
  const q = query(collection(db, path), where('role', '==', 'client'));
  return onSnapshot(q, (snapshot) => {
    const clients = snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as User));
    callback(clients);
  }, (error) => handleFirestoreError(error, OperationType.LIST, path));
};

