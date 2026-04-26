// On importe les outils Firebase depuis les serveurs de Google
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getDatabase, ref, set } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

// Ta configuration exacte
const firebaseConfig = {
  apiKey: "AIzaSyDI_vhhUQzdAD0jUSf1gxP_ucP5PKIeQoI",
  authDomain: "robot-microbit.firebaseapp.com",
  databaseURL: "https://robot-microbit-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "robot-microbit"
};

// On allume Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// Quand le visiteur clique sur le bouton "Démarrer"
document.getElementById('startBtn').addEventListener('click', () => {
    
    // On écrit "true" dans le chemin "demande_tour" de la base de données
    set(ref(db, 'demande_tour'), Date.now())
    .then(() => {
        // Petit message pour rassurer le visiteur
        document.getElementById('message').innerText = "Signal envoyé au robot ! 🚀";
        
        // On efface le message après 3 secondes
        setTimeout(() => { document.getElementById('message').innerText = ""; }, 3000);
    })
    .catch((error) => {
        console.error("Erreur Firebase :", error);
    });
});