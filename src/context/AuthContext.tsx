import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';

export interface SavedOrderItem {
  flavourId: number;
  name: string;
  pigmentCode: string;
  qty: number;
  unitPricePence: number;
  lineTotalPence: number;
}

export interface SavedOrder {
  id: string;
  ownerId: string;
  orderNumber: string;
  boxSize: 6 | 12 | 18;
  items: SavedOrderItem[];
  subtotalPence: number;
  deliveryPence: number;
  totalPence: number;
  recipientName: string;
  recipientAddress: string;
  deliveryDateLabel: string;
  deliveryWindowLabel: string;
  giftNote: string;
  status: 'saved' | 'preparing' | 'dispatched';
  createdAtMs: number;
}

export interface SaveOrderInput {
  boxSize: 6 | 12 | 18;
  items: SavedOrderItem[];
  subtotalPence: number;
  deliveryPence: number;
  totalPence: number;
  recipientName: string;
  recipientAddress: string;
  deliveryDateLabel: string;
  deliveryWindowLabel: string;
  giftNote: string;
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  orders: SavedOrder[];
  ordersLoading: boolean;
  ordersError: string | null;
  signInWithGoogle: () => Promise<User | null>;
  logOut: () => Promise<void>;
  refreshOrders: () => Promise<void>;
  saveOrder: (input: SaveOrderInput) => Promise<SavedOrder | null>;
  deleteOrder: (orderId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function upsertUserProfile(user: User) {
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const displayName = (user.displayName || user.email?.split('@')[0] || 'Studio Painter').slice(0, 120);
  const email = (user.email || 'unknown@example.com').slice(0, 200);
  const photoURL = user.photoURL ? user.photoURL.slice(0, 500) : undefined;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const payload: Record<string, unknown> = {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      };
      if (photoURL) payload.photoURL = photoURL;
      await setDoc(ref, payload);
    } else {
      const updatePayload: Record<string, unknown> = {
        displayName,
        email,
        lastLoginAt: serverTimestamp(),
      };
      if (photoURL) updatePayload.photoURL = photoURL;
      await updateDoc(ref, updatePayload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [orders, setOrders] = useState<SavedOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  const loadOrdersForUser = useCallback(async (uid: string) => {
    setOrdersLoading(true);
    setOrdersError(null);
    const colPath = `users/${uid}/orders`;
    try {
      const q = query(
        collection(db, 'users', uid, 'orders'),
        where('ownerId', '==', uid),
        limit(50)
      );
      const snap = await getDocs(q);
      const list: SavedOrder[] = snap.docs.map((d) => {
        const data = d.data();
        const created =
          data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
        return {
          id: d.id,
          ownerId: String(data.ownerId ?? uid),
          orderNumber: String(data.orderNumber ?? 'ALD-0000'),
          boxSize: (data.boxSize === 12 || data.boxSize === 18 ? data.boxSize : 6) as 6 | 12 | 18,
          items: Array.isArray(data.items) ? (data.items as SavedOrderItem[]) : [],
          subtotalPence: Number(data.subtotalPence ?? 0),
          deliveryPence: Number(data.deliveryPence ?? 0),
          totalPence: Number(data.totalPence ?? 0),
          recipientName: String(data.recipientName ?? ''),
          recipientAddress: String(data.recipientAddress ?? ''),
          deliveryDateLabel: String(data.deliveryDateLabel ?? ''),
          deliveryWindowLabel: String(data.deliveryWindowLabel ?? ''),
          giftNote: String(data.giftNote ?? ''),
          status:
            data.status === 'preparing' || data.status === 'dispatched' ? data.status : 'saved',
          createdAtMs: created,
        };
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      setOrders(list);
    } catch (err) {
      setOrdersError('Could not load saved orders right now.');
      console.error('Order history fetch failed:', err);
      try {
        handleFirestoreError(err, OperationType.LIST, colPath);
      } catch {
        // Already logged structured error info
      }
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await upsertUserProfile(nextUser);
        } catch {
          // Profile sync error already logged by handleFirestoreError
        }
        await loadOrdersForUser(nextUser.uid);
      } else {
        setOrders([]);
        setOrdersError(null);
      }
    });
    return unsubscribe;
  }, [loadOrdersForUser]);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await signInWithPopup(auth, googleProvider);
      return res.user;
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(null);
      } else {
        setAuthError('Sign-in could not complete. Please allow pop-ups and try again.');
      }
      return null;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const logOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      setOrders([]);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    if (!user) return;
    await loadOrdersForUser(user.uid);
  }, [user, loadOrdersForUser]);

  const saveOrder = useCallback(
    async (input: SaveOrderInput): Promise<SavedOrder | null> => {
      const current = auth.currentUser;
      if (!current) return null;

      // Ensure parent user doc exists before creating order (matches rules exists() check)
      await upsertUserProfile(current);

      const orderNumber = `ALD-${String(Math.floor(1000 + Math.random() * 9000))}`;
      const colPath = `users/${current.uid}/orders`;
      const payload = {
        ownerId: current.uid,
        orderNumber,
        boxSize: input.boxSize,
        items: input.items.slice(0, 18),
        subtotalPence: Math.round(input.subtotalPence),
        deliveryPence: Math.round(input.deliveryPence),
        totalPence: Math.round(input.subtotalPence + input.deliveryPence),
        recipientName: input.recipientName.slice(0, 120),
        recipientAddress: input.recipientAddress.slice(0, 260),
        deliveryDateLabel: input.deliveryDateLabel.slice(0, 80),
        deliveryWindowLabel: input.deliveryWindowLabel.slice(0, 80),
        giftNote: input.giftNote.slice(0, 120),
        status: 'saved' as const,
        createdAt: serverTimestamp(),
      };

      try {
        const docRef = await addDoc(collection(db, 'users', current.uid, 'orders'), payload);
        const saved: SavedOrder = {
          id: docRef.id,
          ownerId: current.uid,
          orderNumber,
          boxSize: input.boxSize,
          items: input.items,
          subtotalPence: payload.subtotalPence,
          deliveryPence: payload.deliveryPence,
          totalPence: payload.totalPence,
          recipientName: payload.recipientName,
          recipientAddress: payload.recipientAddress,
          deliveryDateLabel: payload.deliveryDateLabel,
          deliveryWindowLabel: payload.deliveryWindowLabel,
          giftNote: payload.giftNote,
          status: 'saved',
          createdAtMs: Date.now(),
        };
        setOrders((prev) => [saved, ...prev]);
        return saved;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, colPath);
      }
    },
    []
  );

  const deleteOrder = useCallback(async (orderId: string) => {
    const current = auth.currentUser;
    if (!current) return;
    const docPath = `users/${current.uid}/orders/${orderId}`;
    setOrdersError(null);
    try {
      await deleteDoc(doc(db, 'users', current.uid, 'orders', orderId));
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
    } catch (err) {
      setOrdersError('Could not remove saved order right now.');
      try {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      } catch {
        // Logged structured Firestore error details
      }
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        authBusy,
        authError,
        orders,
        ordersLoading,
        ordersError,
        signInWithGoogle,
        logOut,
        refreshOrders,
        saveOrder,
        deleteOrder,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
