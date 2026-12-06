# Sudoku

An offline Sudoku game for Android with six difficulty levels: Easy, Medium,
Hard, Expert, Master, and Grand Master.

## Play the game

Open the project in Android Studio, let Gradle sync, and run the `app`
configuration on an Android device or emulator (Android 7.0 / API 24 or newer).
The game is bundled with the app and does not need an internet connection.

## Test the puzzle generator

Install Node.js, then run:

```sh
npm test
```

## Prepare a Google Play release

1. Choose a unique permanent application ID in `app/build.gradle`.
2. In Android Studio, create a signed Android App Bundle (`.aab`) using
   **Build > Generate Signed Bundle / APK > Android App Bundle**. Keep the
   signing key and its passwords private and backed up; do not commit them.
3. Create a Google Play Console developer account, complete its setup, and
   create an app listing with the name, description, screenshots, and required
   privacy/data-safety declarations.
4. Upload the signed bundle to an internal testing track, test it on devices,
   then follow Play Console's review and production-release steps.

Play Console account access, signing credentials, store-listing materials,
and release approval are controlled by the app owner; this repository does
not upload or publish the app.
