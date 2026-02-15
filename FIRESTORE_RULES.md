// Firestore Security Rules untuk Aplikasi IT Log
// Copy rules ini ke Firebase Console -> Firestore -> Rules tab

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Izinkan read/write untuk authenticated users
    match /work_logs/{document=**} {
      allow read: if request.auth != null;
      allow create: if request.auth != null && 
        request.resource.data.userId != null &&
        request.resource.data.userName != null &&
        request.resource.data.date != null &&
        request.resource.data.description != null;
      allow update: if request.auth != null;
      allow delete: if request.auth != null && request.auth.uid == resource.data.userId;
    }
  }
}
