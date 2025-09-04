# Project Rules for PDF-to-RAG Chatbot

This document outlines internal rules for maintaining and improving the project.

---

## 1. Development Principles
- Keep the app **simple, secure, and user-friendly**.
- Use **Next.js + Tailwind CSS** for frontend, **Supabase** for backend, and **AI platform SDK** for embeddings/generation.
- Follow the PRD (Product Requirements Document) as the single source of truth.

---

## 2. Database Rules
- All user data must be linked to `auth.users.id`.
- Enforce **Row Level Security (RLS)** on all user-related tables (`documents`, `chat_history`).
- Store embeddings in `pgvector` with consistent dimensions.
- Never expose API keys in client-side code.

---

## 3. Storage Rules
- All PDFs must go into a dedicated bucket (`pdf-files`).
- Define storage policies:
  - Users can only access their own files.
  - Admins may view/manage all files if required.
- File path naming convention: `user-uploads/{user_id}/{timestamp}-{filename}`.

---

## 4. Authentication & Roles
- Only **email/password** authentication is supported for MVP.
- Roles:
  - **user** → Can upload/view/query own PDFs.
  - **admin** → Can manage roles and oversee usage.
- Role changes must only be done via the admin dashboard.

---

## 5. Error Handling
- File processing errors → Mark document `status = error`.
- Failed embeddings/generation → Log to error table for debugging.
- Do not expose raw system errors to end users (use friendly error messages).

---

## 6. Security
- Always use HTTPS in production.
- Rotate AI API keys regularly.
- Enable Supabase RLS before going live.
- Regularly audit database policies and storage rules.

---

## 7. Future-Proofing
- Plan for social logins and team-based document sharing in v3.0.
- Build foundation for premium features (larger file sizes, advanced analytics).
- Keep documentation updated in `/docs` folder.

---

✅ Following these rules ensures the project remains maintainable, secure, and scalable.
