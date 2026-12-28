# Release UNQUIT

Use the existing Firebase project **unquit-d8894**. A Firebase web configuration identifies the client. Publishing rules requires separate project permissions.

## 1. Configure Firebase

1. Open [Firebase Console](https://console.firebase.google.com/project/unquit-d8894/overview). Under Project settings → General → Your apps, use the existing web app's projectId, appId and apiKey for the three VITE_FIREBASE variables in `.env.example`.
2. In Authentication → Sign-in method, confirm Anonymous is enabled. Confirm Cloud Firestore has the default database. Keep the existing database and data.
3. Compare the published rules with `firestore.rules`. With a project administrator account, run the following from the repository root. Alternatively paste the file into Firestore Database → Rules and publish. Do not use test-mode rules.

```sh
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules --project unquit-d8894
```

The rules gate membership and immutable reward events. Test them locally with the Firestore emulator on 127.0.0.1 port 39461 using project `demo-unquit` and the included rules. In another terminal run `node rules-test.cjs`.

## 2. Configure Vercel

Import [Nitin-keshri97/UNQUIT](https://github.com/Nitin-keshri97/UNQUIT) into a personal Vercel project. Select Vite, root directory `.`, Node 24.x, install command `npm ci`, build command `npm run build`, and output `dist`. Deploy the whole project so Vercel builds `api/coach.ts` alongside the static app. The rewrite in `vercel.json` preserves the API and asset paths.

In Settings → Environment Variables, add the three Firebase values above and set `GROQ_MODEL` to `openai/gpt-oss-20b`. Add `GROQ_API_KEY` as a sensitive server-side variable using a key from [Groq Console](https://console.groq.com/keys). Copy the value privately from the configured local environment. Never put it in Git, a browser variable or a screenshot. Select Production and only the preview environments that need access. Redeploy after changing values.

Use Hobby only for a personal, noncommercial demonstration under the [Hobby terms](https://vercel.com/docs/plans/hobby). The server limits requests per warm instance. Use provider quotas to bound usage.

## 3. Verify the release

- In a signed-out private window, open the production URL without a Vercel access prompt. Onboard and refresh `/world`. Confirm the phone-width shell, PWA manifest, service worker and offline reload after the first online visit.
- In Authentication → Settings → Authorized domains, add the exact production hostname if required by the project's auth settings. Check any Firebase web key referrer restrictions. Anonymous sign-in needs no redirect login screen.
- Choose a check-in outside demo mode. Verify POST `/api/coach` returns HTTP 200 and an approved message index and action. Check the Groq label. A local fallback alone does not establish connectivity.
- For local production checks, start `npx vite preview --host 127.0.0.1 --port 4183`. Set APP_URL to the base URL with trailing slash, LIVE_COACH=1 and OFFLINE=1 in the test shell, then run `npm run browser`. These flags exercise a real Groq request and the cached app.
- With APP_URL set to an authorized test deployment, run `node squad-test.cjs`. This creates two anonymous users and test events in the configured database. Check invite joining, reactions, one daily reward after two workouts, refresh and leaving. Shared events remain after leaving.
- After verifying the public app without owner credentials, add its URL to the README and checklist. Commit the edits and regenerate the ZIP with `git archive --format=zip --output=UNQUIT-source.zip HEAD`.
