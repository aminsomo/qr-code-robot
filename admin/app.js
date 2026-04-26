// === 1. IMPORTATIONS FIREBASE ===
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { getDatabase, onValue, ref, set } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

// Ta configuration Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDI_vhhUQzdAD0jUSf1gxP_ucP5PKIeQoI",
  authDomain: "robot-microbit.firebaseapp.com",
  databaseURL: "https://robot-microbit-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "robot-microbit"
};

// Initialisation
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

// === 2. CONSTANTES ET VARIABLES ===
const UART_SERVICE_UUID = "6e400001-b5a3-f393-e0a9-e50e24dcca9e"; 
const UART_TX_CHARACTERISTIC_UUID = "6e400003-b5a3-f393-e0a9-e50e24dcca9e"; // Canal 0003 pour écrire
let txCharacteristic; 

const loginSection = document.getElementById('loginSection');
const adminSection = document.getElementById('adminSection');
const statusDisplay = document.getElementById('status');

// === 3. GESTION DE L'AUTHENTIFICATION ===

// Action du bouton "Se connecter"
document.getElementById('loginBtn').addEventListener('click', () => {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    signInWithEmailAndPassword(auth, email, password)
        .catch((error) => {
            document.getElementById('loginError').innerText = "Identifiants incorrects";
        });
});

// Action du bouton "Déconnexion"
document.getElementById('logoutBtn').addEventListener('click', () => {
    signOut(auth);
});

// Surveiller si l'admin est connecté ou non
onAuthStateChanged(auth, (user) => {
    if (user) {
        // Connecté : on bascule l'affichage
        loginSection.classList.add('hidden');
        adminSection.classList.remove('hidden');
    } else {
        // Déconnecté : retour au formulaire
        loginSection.classList.remove('hidden');
        adminSection.classList.add('hidden');
        // On coupe le Bluetooth par sécurité si on se déconnecte
        if (txCharacteristic) {
            txCharacteristic.service.device.gatt.disconnect();
            txCharacteristic = null;
            statusDisplay.innerText = "Statut : Déconnecté";
        }
    }
});

// === 4. LOGIQUE BLUETOOTH ===

document.getElementById('connectBtn').addEventListener('click', async () => {
    try {
        statusDisplay.innerText = "Statut : Recherche du robot...";
        
        const device = await navigator.bluetooth.requestDevice({
            filters: [{ namePrefix: 'BBC micro:bit' }],
            optionalServices: [UART_SERVICE_UUID]
        });

        const server = await device.gatt.connect();
        const service = await server.getPrimaryService(UART_SERVICE_UUID);
        txCharacteristic = await service.getCharacteristic(UART_TX_CHARACTERISTIC_UUID);

        statusDisplay.innerText = "Statut : Connecté au robot !";
        statusDisplay.style.color = "#2ecc71";
        document.getElementById('goBtn').disabled = false;
        
    } catch (error) {
        console.error(error);
        statusDisplay.innerText = "Statut : Erreur de connexion";
        statusDisplay.style.color = "#e74c3c";
    }
});

// Fonction utilitaire pour envoyer le message Bluetooth
async function envoyerGoAuRobot() {
    if (txCharacteristic) {
        const message = "GO\n"; 
        const encoder = new TextEncoder();
        await txCharacteristic.writeValue(encoder.encode(message));
        console.log("Signal envoyé au Micro:bit");
    }
}

// Bouton de test manuel
document.getElementById('goBtn').addEventListener('click', envoyerGoAuRobot);

// === 5. ÉCOUTE DE LA BASE DE DONNÉES (Lien avec le QR Code) ===

const tourRef = ref(db, 'demande_tour');

onValue(tourRef, async (snapshot) => {
    const timestamp = snapshot.val(); 
    
    // Si on reçoit une valeur > 0 ET qu'on est connecté au robot
    if (timestamp > 0 && txCharacteristic) {
        
        statusDisplay.innerText = "Statut : Ordre reçu du Web !";
        
        // On lance le robot
        await envoyerGoAuRobot();
        
        // On remet la base à 0 pour attendre le prochain clic
        set(tourRef, 0);
        
        setTimeout(() => {
            statusDisplay.innerText = "Statut : Connecté au robot !";
        }, 3000);
    }
});