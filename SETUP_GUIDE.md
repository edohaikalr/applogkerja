# 🔧 Setup Guide - IT Log System

Panduan lengkap untuk setup aplikasi IT Log System dengan Firebase.

## Prerequisites

- Node.js v16+
- npm atau yarn
- Google Account (untuk Firebase Console)

## Step 1: Setup Firebase Project

### 1.1 Buat Firebase Project
1. Buka [Firebase Console](https://console.firebase.google.com/)
2. Klik **"Add project"** atau **"Create a project"**
3. Isi nama project: `it-log-system` (atau nama lainnya)
4. Ikuti wizard setup

### 1.2 Aktifkan Authentication
1. Di Firebase Console, pilih project yang baru dibuat
2. Masuk ke **Authentication** menu (sidebar kiri)
3. Klik **"Get Started"**
4. Pilih **"Anonymous"** dan aktifkan
5. Klik **"Save"**

### 1.3 Setup Firestore Database
1. Di Firebase Console, masuk ke **Firestore Database** menu
2. Klik **"Create Database"**
3. Pilih region: **asia-southeast1** (Indonesia)
4. Pilih mode: **Start in test mode** (untuk development)
5. Klik **"Create"**
6. Database akan siap dalam beberapa detik

### 1.4 Setup Firestore Rules
1. Di Firestore Database, buka tab **"Rules"**
2. Ganti content dengan rules dari file `FIRESTORE_RULES.md` di project ini
3. Klik **"Publish"**

## Step 2: Dapatkan Firebase Config

1. Di Firebase Console, klik ⚙️ **Settings** di samping project name
2. Pilih **"Project settings"**
3. Scroll ke bagian **"Your apps"** 
4. Klik **Web icon** `</>` untuk menambah web app
5. Isi nama app: `it-log-web`
6. Klik **"Register app"**
7. Copy config JSON (berbentuk seperti ini):
```javascript
{
  "apiKey": "AIzaSy...",
  "authDomain": "project.firebaseapp.com",
  "projectId": "project-id",
  "storageBucket": "project.appspot.com",
  "messagingSenderId": "123456789",
  "appId": "1:123456789:web:abcdef..."
}
```

## Step 3: Update Environment Variables

1. Edit file `.env.local` di project folder
2. Ganti `VITE_FIREBASE_CONFIG` dengan config JSON:
```env
VITE_FIREBASE_CONFIG='{"apiKey":"AIzaSy...","authDomain":"project.firebaseapp.com",...}'
VITE_APP_ID=default-app-id
VITE_INITIAL_AUTH_TOKEN=
```

## Step 4: Setup Firebase Storage (untuk Foto Bukti)

1. Di Firebase Console, buka **Storage** pada project Anda.
2. Klik **"Get Started"** dan pilih lokasi region yang sama dengan project.
3. Untuk development, Anda dapat menggunakan aturan sementara (test mode). Namun untuk testing foto upload dari aplikasi, pastikan rules mengizinkan akses oleh user anonim atau sesuaikan auth Anda.

Contoh rules sederhana untuk testing (Hanya sementara):
```
rules_version = '2';
service firebase.storage {
   match /b/{bucket}/o {
      match /{allPaths=**} {
         allow read, write: if request.auth != null;
      }
   }
}
```

4. Setelah Storage diaktifkan, aplikasi akan mengunggah foto ke folder `work_logs/` dan menyimpan `photoUrl` (download URL) di dokumen Firestore.

Catatan: Pastikan Authentication Anonymous sudah diaktifkan (lihat Step 1.2) agar upload dari lingkungan development bisa berjalan tanpa user sign-in.

## Step 5: Restart Development Server

1. Buka terminal di project folder
2. Hentikan dev server (Ctrl+C jika sedang running)
3. Jalankan ulang:
```bash
npm run dev
```

## Step 6: Test Aplikasi

### Test Login
1. Buka http://localhost:5173
2. Login dengan akun demo:
   - Username: `admin`
   - Password: `123`

### Test Input Log
1. Klik **"Input Log Harian"** di sidebar
2. Isi form dengan data:
   - Tanggal: hari ini
   - Waktu: 08:00 - 09:00
   - Lokasi: Gedung A
   - Kategori: Maintenance
   - Deskripsi: "Test input log"
   - Status: On Process
3. Klik **"Simpan Laporan"**
4. Jika berhasil, akan muncul pesan "✅ Log pekerjaan berhasil disimpan!"

### Test AI Assistant
1. Klik **"AI Assistant"** di sidebar
2. Pastikan `VITE_GEMINI_API_KEY` sudah diisi
3. Ketik pertanyaan, misal: "Cara troubleshoot koneksi internet?"
4. AI akan merespons dengan jawaban dari Gemini

## Troubleshooting

### Error: "Firebase belum dikonfigurasi"
- ✅ Pastikan `VITE_FIREBASE_CONFIG` di `.env.local` sudah benar
- ✅ Restart dev server setelah mengubah `.env.local`

### Error: "Tidak memiliki izin"
- ✅ Cek Firestore Rules sudah dipublish dengan benar
- ✅ Pastikan Authentication Anonymous sudah aktif

### Error: "Database belum siap"
- ✅ Pastikan Firestore Database sudah dibuat di Firebase Console
- ✅ Tunggu beberapa saat untuk database siap

### AI Assistant tidak merespons
- ✅ Pastikan `VITE_GEMINI_API_KEY` sudah diisi
- ✅ Cek koneksi internet
- ✅ Periksa di browser console untuk error detail

### Data tidak muncul di Dashboard
- ✅ Pastikan sudah input minimal 1 log pekerjaan
- ✅ Refresh page (F5)
- ✅ Cek browser console untuk error Firestore

## Database Structure

Data disimpan di Firestore dengan struktur:

```
Firestore Collections:
└── work_logs/
    ├── doc1
    │   ├── userId: "admin_01"
    │   ├── userName: "Super Admin"
    │   ├── date: "2026-02-15"
    │   ├── startTime: "08:00"
    │   ├── endTime: "09:00"
    │   ├── category: "Maintenance"
    │   ├── location: "Gedung A"
    │   ├── description: "..."
    │   ├── status: "On Process"
    │   ├── hasPhoto: false
    │   └── createdAt: timestamp
    └── doc2
        └── ...
```

## Next Steps (Production)

Sebelum deploy ke production:

1. **Update Firestore Rules** - Ganti test mode dengan production rules yang lebih ketat
2. **Setup Authentication** - Ganti Anonymous auth dengan email/password atau SSO
3. **Setup Backup** - Enable automatic backups di Firebase
4. **Monitor Costs** - Set budget alert di Firebase Console
5. **Enable HTTPS** - Pastikan aplikasi di-deploy dengan HTTPS
6. **Update CORS** - Konfigurasi CORS di Firebase hosting

## Support

Jika ada masalah:
1. Buka browser DevTools (F12)
2. Lihat tab Console untuk error messages
3. Copy error message dan cari di Stack Overflow atau Firebase docs

---

**Happy Logging! 🚀**
