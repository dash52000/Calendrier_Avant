import {
  FirebaseApp,
  getApps,
  initializeApp,
} from 'firebase/app';
import {
  Auth,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {DRIVE_OAUTH_FIREBASE_CONFIG} from '../config/driveOAuthConfig';

const DRIVE_APP_NAME = 'drive-oauth';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive';

// Jeton OAuth conservé strictement en mémoire vive (jamais en localStorage/sessionStorage)
let inMemoryAccessToken: string | null = null;

function getDriveAuth(): Auth {
  const existingApp: FirebaseApp | undefined = getApps().find(
    (app) => app.name === DRIVE_APP_NAME
  );
  const driveApp =
    existingApp ?? initializeApp(DRIVE_OAUTH_FIREBASE_CONFIG, DRIVE_APP_NAME);
  return getAuth(driveApp);
}

export interface DriveUserSession {
  email: string | null;
  displayName: string | null;
  hasToken: boolean;
}

export function getCachedDriveAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function subscribeDriveAuthSession(
  onChange: (session: DriveUserSession | null) => void
): () => void {
  try {
    const auth = getDriveAuth();
    return onAuthStateChanged(auth, (user: User | null) => {
      if (!user) {
        inMemoryAccessToken = null;
        onChange(null);
        return;
      }
      onChange({
        email: user.email,
        displayName: user.displayName,
        hasToken: Boolean(inMemoryAccessToken),
      });
    });
  } catch {
    return () => {};
  }
}

export async function signInToGoogleDrive(): Promise<{
  session: DriveUserSession;
  accessToken: string;
}> {
  const auth = getDriveAuth();
  const provider = new GoogleAuthProvider();
  provider.addScope(DRIVE_SCOPE);
  provider.setCustomParameters({prompt: 'consent'});

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken;

  if (!token) {
    throw new Error(
      "Impossible d'obtenir l'autorisation Google Drive. Réessayez en autorisant l'accès au Drive."
    );
  }

  inMemoryAccessToken = token;
  return {
    accessToken: token,
    session: {
      email: result.user.email,
      displayName: result.user.displayName,
      hasToken: true,
    },
  };
}

export async function signOutGoogleDrive(): Promise<void> {
  inMemoryAccessToken = null;
  try {
    const auth = getDriveAuth();
    await signOut(auth);
  } catch {
    // ignore signout cleanup failure
  }
}
