/*
 * Configuración pública de Firebase para La Porra del Jávea.
 *
 * Estas claves NO son secretas: la seguridad la aplican las reglas de
 * Firestore (firestore.rules) y Firebase Authentication. Nunca escribas aquí
 * claves privadas de servicio ni contraseñas.
 */
window.PORRA_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyBAd48aYqk81T1pqh2VVl_b8ZzJmfoz7_U',
  authDomain: 'la-porra-del-javea.firebaseapp.com',
  projectId: 'la-porra-del-javea',
  storageBucket: 'la-porra-del-javea.firebasestorage.app',
  messagingSenderId: '749732482976',
  appId: '1:749732482976:web:987ee63f3a756b2a9d9ec5',
  // Solo se usa para mostrar el enlace de administración en la interfaz.
  // La comprobación real está en firestore.rules.
  adminEmail: 'luisromerovalentin@gmail.com',
  // En local, añade ?emulator=1 a la URL para usar los emuladores de Firebase.
  useEmulators: false,
};
