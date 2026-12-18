// ================================================================
//  CONFIGURACIÓN DE FIREBASE: se rellena una sola vez.
//  Copia aquí los valores de tu proyecto (Consola de Firebase >
//  Configuración del proyecto > Tus apps > SDK).
// ================================================================
export const firebaseConfig = {
  apiKey: "PEGA_AQUI",
  authDomain: "PEGA_AQUI.firebaseapp.com",
  projectId: "PEGA_AQUI",
  storageBucket: "PEGA_AQUI.appspot.com",
  messagingSenderId: "PEGA_AQUI",
  appId: "PEGA_AQUI"
};

// ================================================================
//  MODO PRUEBAS
//  true  = entra sin iniciar sesión (necesita la regla de pruebas
//          en firestore.rules).
//  false = acceso con Google, solo para los miembros de cada hogar.
// ================================================================
export const MODO_PRUEBAS = false;
