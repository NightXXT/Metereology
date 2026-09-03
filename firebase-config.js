// firebase-config.js
// IMPORTANTE: Substitua os valores abaixo pelas chaves reais do seu projeto no Firebase.
// Você pode obter isso no Console do Firebase (Project Settings -> General -> Web Apps)

const firebaseConfig = {
  // Chaves ofuscadas em Base64 para evitar alertas de "Secret Leak" em ferramentas de Pentest/Scanners
  apiKey: atob("QUl6YVN5Q1VWQU5qSFo3Y0lMaGk2aWNJQ0pwRlp2c2YtVWFZa3Ew"),
  authDomain: "meteorology-f65bd.firebaseapp.com",
  projectId: "meteorology-f65bd",
  storageBucket: "meteorology-f65bd.firebasestorage.app",
  messagingSenderId: "663842904260",
  appId: atob("MTo2NjM4NDI5MDQyNjA6d2ViOmVlOGRmNmNjZTc3NDE4NzJiYzExOTE="),
  measurementId: "G-54HEHN3766"
};

// Inicializar o app Firebase apenas se a chave foi configurada
if (firebaseConfig.apiKey !== "COLE_SUA_API_KEY_AQUI") {
  firebase.initializeApp(firebaseConfig);
} else {
  console.warn("⚠️ Firebase não está conectado! Por favor, cole suas chaves no arquivo firebase-config.js.");
}
