import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  where, 
  onSnapshot,
  getDocs,
  writeBatch,
  serverTimestamp
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Category } from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const COLLECTION_NAME = 'categories';

export const categoryService = {
  subscribeToCategories: (userId: string, callback: (categories: Category[]) => void) => {
    const q = query(
      collection(db, COLLECTION_NAME),
      where('userId', '==', userId)
    );

    return onSnapshot(q, (snapshot) => {
      const categories = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Category[];
      callback(categories);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
    });
  },

  addCategory: async (category: Omit<Category, 'id' | 'userId'>) => {
    const userId = auth.currentUser?.uid;
    if (!userId) throw new Error('User not authenticated');

    const newCategory = {
      ...category,
      userId,
      createdAt: serverTimestamp(),
    };

    try {
      const docRef = await addDoc(collection(db, COLLECTION_NAME), newCategory);
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, COLLECTION_NAME);
    }
  },

  deleteCategory: async (id: string) => {
    try {
      const docRef = doc(db, COLLECTION_NAME, id);
      await deleteDoc(docRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${COLLECTION_NAME}/${id}`);
    }
  },

  seedDefaultCategories: async (userId: string) => {
    const defaults = [
      { name: 'Asesorías', type: 'income', color: '#3b82f6' },
      { name: 'Páginas Web', type: 'income', color: '#10b981' },
      { name: 'Análisis Financiero', type: 'income', color: '#f59e0b' },
      { name: 'Marketing Digital', type: 'income', color: '#8b5cf6' },
      { name: 'Desarrollo App', type: 'income', color: '#06b6d4' },
      { name: 'Diseño UI/UX', type: 'income', color: '#ec4899' },
      { name: 'Supermercado', type: 'expense', color: '#10b981' },
      { name: 'Cafetería', type: 'expense', color: '#f59e0b' },
      { name: 'Peluquería', type: 'expense', color: '#ec4899' },
      { name: 'Transporte', type: 'expense', color: '#3b82f6' },
      { name: 'Entretenimiento', type: 'expense', color: '#8b5cf6' },
      { name: 'Adecuaciones', type: 'expense', color: '#64748b' },
      { name: 'Publicidad', type: 'expense', color: '#f43f5e' },
      { name: 'Software/SaaS', type: 'expense', color: '#0ea5e9' },
      { name: 'Oficina/Coworking', type: 'expense', color: '#f97316' },
      { name: 'Servicios Públicos', type: 'expense', color: '#ef4444' },
    ];

    try {
      const q = query(collection(db, COLLECTION_NAME), where('userId', '==', userId));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        const batch = writeBatch(db);
        defaults.forEach((cat) => {
          const newDocRef = doc(collection(db, COLLECTION_NAME));
          batch.set(newDocRef, {
            ...cat,
            userId,
            createdAt: serverTimestamp()
          });
        });
        await batch.commit();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error seeding categories:', error);
      return false;
    }
  },

  forceSeedDefaultCategories: async (userId: string) => {
    const defaults = [
      { name: 'Asesorías', type: 'income', color: '#3b82f6' },
      { name: 'Páginas Web', type: 'income', color: '#10b981' },
      { name: 'Análisis Financiero', type: 'income', color: '#f59e0b' },
      { name: 'Marketing Digital', type: 'income', color: '#8b5cf6' },
      { name: 'Desarrollo App', type: 'income', color: '#06b6d4' },
      { name: 'Diseño UI/UX', type: 'income', color: '#ec4899' },
      { name: 'Supermercado', type: 'expense', color: '#10b981' },
      { name: 'Cafetería', type: 'expense', color: '#f59e0b' },
      { name: 'Peluquería', type: 'expense', color: '#ec4899' },
      { name: 'Transporte', type: 'expense', color: '#3b82f6' },
      { name: 'Entretenimiento', type: 'expense', color: '#8b5cf6' },
      { name: 'Adecuaciones', type: 'expense', color: '#64748b' },
      { name: 'Publicidad', type: 'expense', color: '#f43f5e' },
      { name: 'Software/SaaS', type: 'expense', color: '#0ea5e9' },
      { name: 'Oficina/Coworking', type: 'expense', color: '#f97316' },
      { name: 'Servicios Públicos', type: 'expense', color: '#ef4444' },
    ];

    try {
      const q = query(collection(db, COLLECTION_NAME), where('userId', '==', userId));
      const snapshot = await getDocs(q);
      const existingNames = snapshot.docs.map(doc => doc.data().name);
      
      const toAdd = defaults.filter(cat => !existingNames.includes(cat.name));
      
      if (toAdd.length > 0) {
        const batch = writeBatch(db);
        toAdd.forEach((cat) => {
          const newDocRef = doc(collection(db, COLLECTION_NAME));
          batch.set(newDocRef, {
            ...cat,
            userId,
            createdAt: serverTimestamp()
          });
        });
        await batch.commit();
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error force seeding categories:', error);
      return false;
    }
  }
};
