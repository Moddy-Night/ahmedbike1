export const firebaseConfig = {
    apiKey: "AIzaSyCs6l2eNFUpNk4dznTByapWEnr4Xd38HaE",
    authDomain: "velowflow.firebaseapp.com",
    projectId: "velowflow",
    storageBucket: "velowflow.firebasestorage.app",
    messagingSenderId: "284672227994",
    appId: "1:284672227994:web:b9ddc17e2232ab90b5bd23",
    measurementId: "G-14CXSL0Y9Y"
};

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
export const auth = firebase.auth();
export const db = firebase.firestore();

// Enable offline persistence
db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
    console.error("Firebase Persistence Error:", err);
});
