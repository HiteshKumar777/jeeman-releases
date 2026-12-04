# jeeman-releases

Public **installer binaries only** for Jeeman in-app updates.

- Desktop: `Jeeman-POS-Setup-<version>.exe`
- Mobile: `Jeeman-<version>.apk`

**No application source code** belongs in this repository.

---

## One place for the version

Edit **`VERSION`** only (example: `1.12.1`).

- December releases: `1.12.1`, `1.12.2`, …
- Next month (January): `1.1.1`, …

CI reads that file, stamps it into both apps for the build, and creates the GitHub Release tag `v1.12.1`.

You still update Firestore `appConfig/releases` yourself after the release (copy the asset URLs from the release page).

---

## One-time GitHub setup (required)

In this repo: **Settings → Secrets and variables → Actions → New repository secret**

| Secret | What to paste |
|--------|----------------|
| `SOURCE_REPO_TOKEN` | Fine-grained PAT with **Contents: Read** on private repos `HiteshKumar777/Jeeman` and `HiteshKumar777/Jeeman-mobile` (or a classic PAT with `repo` scope). |
| `FIREBASE_CLIENT_JSON` | Full file contents of `Jeeman/config/firebase-client.json` |
| `GOOGLE_SERVICES_JSON` | Full file contents of `Jeeman-mobile/android/app/google-services.json` |
| `EMAIL_SENDER_CONFIG` | *(Optional)* Full contents of `Jeeman/email-sender-config.json` so Forgot Password works in the `.exe` |

Without the Firebase / Google secrets, CI fails on purpose (do not ship builds missing cloud config).

---

## How to cut a release

1. Commit and push an updated `VERSION` on `main` (e.g. `1.12.1`).
2. Open **Actions → Release → Run workflow**.
   - Optional: release notes, or a non-`main` ref for desktop/mobile if you need a hotfix branch.
3. Wait for Windows + Android builds and the **GitHub Release** with both files attached.
4. Open the release → copy asset URLs → update Firestore `appConfig/releases`:

```
desktop.version = 1.12.1
desktop.url     = https://github.com/HiteshKumar777/jeeman-releases/releases/download/v1.12.1/Jeeman-POS-Setup-1.12.1.exe
android.version = 1.12.1
android.url     = https://github.com/HiteshKumar777/jeeman-releases/releases/download/v1.12.1/Jeeman-1.12.1.apk
```

5. Keep only **current + previous** releases if you want less clutter.

CI refuses to publish if tag `vX.Y.Z` already exists — bump `VERSION` first.

---

## Local helpers

Apply the same version stamp locally (does **not** publish):

```bash
node scripts/apply-version.js \
  --version-file VERSION \
  --desktop ../Jeeman \
  --mobile ../Jeeman-mobile
```

Android `versionCode` is `major*1000000 + minor*1000 + patch` (e.g. `1.12.1` → `1012001`).

---

## How updates work (product)

1. Customer apps read Firestore `appConfig/releases`.
2. Download URLs point at this repo’s release assets (https).
3. License / activation still gates who can run the POS — this repo only hosts installers.
