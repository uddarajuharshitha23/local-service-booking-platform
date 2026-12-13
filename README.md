# Local Service Booking Platform

A responsive service-booking application built with HTML, CSS, JavaScript, Express, Firebase Authentication, Firebase Admin SDK, and Cloud Firestore. Normal users register and sign in using a username and password; they do not need an email address. Demo passwords are bcrypt-hashed in Firestore and sessions use short-lived backend-signed tokens. Administrator sign-in is separate and only works for Firebase Authentication users granted the `admin` custom claim.

## Configure Firebase

1. In Firebase Console, create or select the project and add a Web app. The public Web app settings for `localservices-11346` are configured in `frontend/js/firebase.js`. Never put Admin credentials in frontend files.
2. In Authentication → Sign-in method, enable **Email/Password** for the separately provisioned administrator account. Normal demo users do not use Firebase Authentication or need email addresses. Ensure `localhost` is an authorized domain.
3. In Project settings → Service accounts, download a Firebase Admin service-account JSON. Keep it private; do not paste it into chat, frontend code, or source control.
4. Copy `.env.example` to the project root as `.env`. Set `FIREBASE_SERVICE_ACCOUNT_JSON` to the complete one-line JSON, keep `FIREBASE_PROJECT_ID` equal to the service account project, and set `DEMO_JWT_SECRET` to a random secret of at least 32 bytes. `.env` is ignored by Git.
5. Firestore collections are created as needed. The backend uses the Admin SDK; browser clients are denied direct database access by `firestore.rules`.

## Set up an administrator

Administrator provisioning is a privileged operation. Only a trusted project operator with access to the private Admin SDK `.env` should run it.

1. In Firebase Console → Authentication → Users, create a dedicated administrator account using the Email/Password provider. Prefer a project-owned admin mailbox; do not use demo usernames for this.
2. Copy the new Firebase Auth user's UID.
3. From the project root, run:

   ```powershell
   npm run set-admin -- YOUR_FIREBASE_AUTH_UID
   ```

4. Open the Locally login page and choose **Admin sign in** (or open `admin.html`, which redirects to the admin login form). Sign in with that provisioned Firebase email/password account.

The script sets the Firebase `admin: true` custom claim and synchronizes a sanitized profile in Firestore. An ordinary username/password demo account cannot be promoted or pass admin API checks. Never put admin passwords in source code or `.env`.

## Deploy Firestore rules safely

The checked-in rules deny all direct client reads and writes. The trusted backend uses Firebase Admin SDK, which bypasses client rules. The root `firebase.json` maps the rules file for deployment.

Install and authenticate the Firebase CLI as a project operator, then deploy only the rules:

```powershell
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules --project localservices-11346
```

Confirm the published rules in Firebase Console → Firestore Database → Rules. Do not loosen these rules to let the browser bypass the backend.

## Run locally

Install Node.js 22 or newer. From the project root in the VS Code terminal:

```powershell
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). Express serves the frontend and API from the same origin. If using Live Server on port 5500, add that origin to `CLIENT_ORIGIN` in `.env`.

## Test the app

1. Register with a full name, username, and password. Normal accounts do not require email.
2. Browse services. To seed the demonstration electrician, plumber, and tutor listings, run `npm run seed:services`.
3. Sign in, book an available service, and verify it appears in My bookings. Users can only view their own bookings; eligible bookings may be cancelled.
4. Follow the administrator setup above to access dashboard totals, user listings, booking status management, and service management.

Check `http://localhost:3000/api/health` for server configuration status. Do not publish its environment values or the service-account JSON.

## API

| Method | Route | Access |
| --- | --- | --- |
| POST | `/api/auth/demo/register` | Public; creates a username account |
| POST | `/api/auth/demo/login` | Public; returns a short-lived signed token |
| POST | `/api/auth/register`, `/api/auth/login` | Valid Firebase ID token |
| GET | `/api/services`, `/api/services/:id` | Public |
| POST, PUT, DELETE | `/api/services[/:id]` | Firebase admin custom claim |
| POST | `/api/bookings` | Signed-in user |
| GET | `/api/bookings/my` | Signed-in user's own bookings |
| GET | `/api/bookings` | Firebase admin custom claim |
| PUT | `/api/bookings/:id/status` | Firebase admin custom claim |
| DELETE | `/api/bookings/:id` | Owner or admin; pending/confirmed only |
| GET | `/api/admin/summary`, `/api/admin/users` | Firebase admin custom claim |
| GET | `/api/health` | Public server/configuration check |
