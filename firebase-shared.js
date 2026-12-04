// Konfigurasi Firebase & Daftar UID Role Terpusat (Single Source of Truth)
// Sinkron dengan firestore.rules

export const firebaseConfig = {
    apiKey: "AIzaSyCT2JQgsl7APNAqRGz_J5kxlZ73UBJBmts",
    authDomain: "ff-ft-1c86d.firebaseapp.com",
    projectId: "ff-ft-1c86d",
    storageBucket: "ff-ft-1c86d.firebasestorage.app",
    messagingSenderId: "79295926648",
    appId: "1:79295926648:web:10e02eb1efa666a15bb88d",
    measurementId: "G-QL8NDHBEN9"
};

export const OWNER_EMAILS = new Set(['owner.rasyhz@rasyhz.com']);
export const OWNER_UIDS = new Set(['ZWeQZa473DOOaO0zcE5fzCPmYjD2']);
export const ADMIN_UIDS = new Set([
    'n2RnFDvlDbTTyPfKViryqU2sRxB3', // farel@rasyhz.com
    '5Fg0OzcdXXQyGU5oOt6PCxVcuhs1', // ayi@rasyhz.com
    'bs73EOYTdXchr77IPym1fA8JcRJ2', // admin1@rasyhz.com
    'ZtAykjKV0DQJHEeqWdtfA61R8Vv1'  // admin1.rasyhz@gmail.com
]);
