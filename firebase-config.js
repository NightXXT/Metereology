// firebase-config.js
// IMPORTANTE: Substitua os valores abaixo pelas chaves reais do seu projeto no Firebase.
// Você pode obter isso no Console do Firebase (Project Settings -> General -> Web Apps)

const firebaseConfig = {
  apiKey: "AIzaSyCUVANjHZ7cILhi6icICJpFZvsf-UaYkq0",
  authDomain: "meteorology-f65bd.firebaseapp.com",
  projectId: "meteorology-f65bd",
  storageBucket: "meteorology-f65bd.firebasestorage.app",
  messagingSenderId: "663842904260",
  appId: "1:663842904260:web:ee8df6cce7741872bc1191",
  measurementId: "G-54HEHN3766"
};

// Inicializar o app Firebase apenas se a chave foi configurada
if (firebaseConfig.apiKey !== "COLE_SUA_API_KEY_AQUI") {
  firebase.initializeApp(firebaseConfig);
} else {
  console.warn("⚠️ Firebase não está conectado! Por favor, cole suas chaves no arquivo firebase-config.js.");
}
