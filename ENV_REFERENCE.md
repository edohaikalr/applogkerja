# Environment Variables Reference

File `.env.local` berisi konfigurasi sensitive yang tidak boleh di-commit ke git.

## Setup

1. Copy `.env.example` ke `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

2. Edit `.env.local` dan isi value di bawah:

## Variables

### VITE_FIREBASE_CONFIG
**Tipe**: JSON string  
**Deskripsi**: Firebase configuration dari Firebase Console  
**Cara dapat**:
- Buka [Firebase Console](https://console.firebase.google.com/)
- Pilih project
- Klik ⚙️ > Project Settings
- Scroll ke bagian "Your apps"
- Klik Web icon `</>`
- Copy config JSON dan paste di sini sebagai string

**Contoh**:
```env
VITE_FIREBASE_CONFIG='{"apiKey":"AIzaSy...","authDomain":"app.firebaseapp.com","projectId":"app",...}'
```

### VITE_APP_ID
**Tipe**: String  
**Default**: `default-app-id`  
**Deskripsi**: ID aplikasi untuk referensi internal  
**Catatan**: Tidak perlu diubah untuk development

### VITE_GEMINI_API_KEY
**Tipe**: String  
**Deskripsi**: API key untuk Google Gemini AI  
**Cara dapat**:
- Buka [Google AI Studio](https://ai.google.dev/)
- Klik "Get API Key"
- Buat atau pilih API key yang sudah ada
- Copy dan paste di sini

**Contoh**:
```env
VITE_GEMINI_API_KEY=AIzaSy_xxxxxxxxxxxxxxx
```

**Catatan**:
- Pastikan Generative Language API sudah enabled di Google Cloud
- Jangan share API key di public repository

### VITE_INITIAL_AUTH_TOKEN
**Tipe**: String (optional)  
**Deskripsi**: Custom token untuk Firebase authentication (opsional)  
**Default**: Kosong (akan menggunakan Anonymous auth)  
**Catatan**: Hanya untuk setup advanced dengan custom auth

## Restart

Setelah mengubah `.env.local`, **harus restart dev server**:
```bash
# Hentikan dev server (Ctrl+C)
npm run dev
```

Environment variables dibaca saat server start, jadi perubahan tidak langsung ter-reload.

## Security

⚠️ **PENTING**:
- Jangan commit `.env.local` ke git (sudah di `.gitignore`)
- Gunakan `.env.example` sebagai template
- Jangan share API keys atau Firebase config
- Rotate API keys secara berkala

---

Lihat [SETUP_GUIDE.md](./SETUP_GUIDE.md) untuk panduan setup lengkap.
