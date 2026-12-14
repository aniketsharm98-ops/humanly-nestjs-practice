# Fanmire Android MVP test checklist

Status definitions: **PASS** means the listed behavior was exercised; **FAIL** means a reproducible failure occurred; **NOT TESTED** means there is not enough evidence to claim it works.

## Automated and build verification

| Area | Status | Evidence |
|---|---|---|
| TypeScript type check | PASS | `npx tsc --noEmit` completed without errors. |
| Jest suite | PASS | 6 suites / 23 tests passed, including profile editor, gallery image selection, post creation, and Settings navigation. |
| App root mount | PASS | React test renderer confirmed the app root renders; this is not a navigation test. |
| Generic button callback | PASS | Component test invoked the button handler. |
| Text input callback and password visibility | PASS | Component test changed the value and toggled secure-entry visibility. |
| Authentication validation | PASS | Unit tests cover invalid/valid login and sign-up inputs, required fields, email format, password length and confirmation. |
| Authentication service | PASS | Unit tests cover valid/invalid demo login and account registration. Logout UI/service flow was not exercised. |
| Post service | PASS | Unit tests cover create, edit, delete, like/unlike, and save/unsave in the app data model. |
| Comment service | PASS | Unit test covers adding a comment to the target post. |
| Follow service | PASS | Unit test covers following a creator and notification preference behavior. |
| Community service | PASS | Unit tests cover join/leave and create in the app data model. |
| Membership service | PASS | Unit test covers joining and cancelling a demo plan. |
| Notification service | PASS | Unit tests cover creating a notification and marking only the current user's notifications read. |
| Search service | PASS | Unit tests cover creator, community, and post queries. |
| Form validation | PASS | Unit tests cover comment, post, profile, community, login, sign-up, reset, and password-change validation. |
| Storage module round-trip | PASS | AsyncStorage mock test verifies a saved preference is restored by a subsequent load. This is not a device process-restart test of changed data. |
| Android debug build | PASS | `gradlew assembleDebug` completed successfully; the updated APK installed on the connected POCO. |
| Android release build | PASS | `gradlew assembleRelease` completed successfully, including release JS bundling and signing validation. |
| Release APK signature | PASS | `apksigner verify --verbose` confirmed a valid v2 signature; no signing secrets were displayed. |
| Release APK bundle | PASS | APK contains `assets/index.android.bundle` (1,119,352 bytes). |
| Release package metadata | PASS | APK reports package `com.fanmiremobile`, app label `Fanmire`, version `1.0` (code `1`). |
| Android Metro bundle | PASS | Android JavaScript bundle completed successfully. |
| Lint | PASS with warnings | ESLint exited successfully with no errors; 74 style/inline-style warnings remain in the checked files. |
| Android installation | PASS | Updated debug APK installed with `adb install -r`, preserving the existing app data. |
| App launch and Home rendering | PASS | App launched on the connected 1080 x 2400 POCO and displayed the Home feed. |
| Profile screen and editor | PASS | On-device navigation opened Profile and Edit Profile; optional photo controls and save/close flow rendered correctly. |
| Profile Settings gear and shortcut | PASS (Jest) | Navigation test taps both controls and confirms each opens Settings. Latest source was not re-tested on-device. |
| Gallery photo selection | PASS (preview only) | Android Photo Picker opened for profile and cover controls; a local photo returned to the profile editor preview. The selected test photo was not saved to the account. |
| Branded confirmation dialog | PASS (exit dialog) | Hardware back displayed the styled exit dialog; selecting Stay dismissed it without exiting. Other confirmation dialogs are not device-tested. |
| Runtime crash check | PASS (smoke only) | Profile, editor, Photo Picker return/cancel, confirmation dialog, and relaunch completed without a visible crash. |
| Relaunch after force-stop | PASS (existing profile data) | After force-stop/relaunch, the existing account profile was still displayed. No changed profile photo was persisted during this test. |
| Whitespace / patch check | PASS | `git diff --check` reported no whitespace errors. |
| IDE diagnostics | PASS | No editor problems were reported. |

## Screen and interaction coverage

| Screen / behavior | Status | Notes |
|---|---|---|
| Welcome / sign-up / login / forgot password screens | NOT TESTED | Validation and auth service logic are covered independently; screen wiring and error presentation need manual interaction. |
| Home feed, pull-to-refresh, pagination | NOT TESTED | Home rendered, but refresh and pagination gestures were not exercised. |
| Explore search and category filters | NOT TESTED | Search service is covered; screen inputs and filter interaction are not. |
| Creator profile, follow/unfollow | NOT TESTED | Follow service is covered; creator screens and follow controls were not device-tested. |
| Profile editing and gallery controls | PASS (targeted) | Editor and gallery flows were exercised on-device; save validation and profile field persistence are also covered by Jest. The gallery test photo was previewed but not saved. |
| Full-width profile cover after layout fix | NOT TESTED (visual) | Removed the hero's competing aspect ratio and made it stretch; the POCO was locked before the updated layout could be visually checked. |
| Logo/wordmark safe area after fix | NOT TESTED (visual) | Wordmark now shrinks to fit and the adaptive launcher foreground is inset; latest rendering needs an unlocked-device visual check. |
| Communities list, details, search, join/leave, creation/admin controls | NOT TESTED | Core community service operations are covered; screens and owner controls are not. |
| Notifications list, unread badge, mark read | NOT TESTED | Notification service behavior is covered; screen and badge updates are not. |
| Membership plan screens, status, cancellation/history | NOT TESTED | Membership service behavior is covered; screen wiring is not. |
| Profile saved posts, communities, memberships, and settings | NOT TESTED | Profile main screen was opened; these individual cards and routes were not exercised. |
| Theme switching, notification/privacy preferences | NOT TESTED | Preference UI and visual theme changes were not exercised. |
| Post creation with gallery image | PASS (Jest) | UI test selected a mocked `content://` gallery asset, published it, and verified saved data/feed behavior. Not tested on-device in this run. |
| Post edit/delete, comments modal, share sheet | NOT TESTED | Related service operations are covered; these UI workflows and Android sharing are not. |
| Every visible button, modal, and navigation transition | NOT TESTED | ADB tapping worked for the targeted profile and dialog flows; the full application has not been exhaustively tapped screen-by-screen. |
| UI overflow and layout across screen sizes | NOT TESTED | Only the Home screen was visually observed on one 1080 x 2400 device. |
| Offline behavior | NOT TESTED | No controlled offline transition or retry/error UI test was performed. |
| Persisting an edited gallery photo across restart | NOT TESTED | The chosen image was deliberately not saved to avoid changing the account's existing profile picture. |
| Real backend, email delivery, push notifications, image upload, or payment | NOT TESTED | These external integrations are not connected in this local demo MVP. |

## Device test limitation

ADB touch input worked during the earlier profile/gallery test, which covered the Profile tab, Edit Profile, profile/cover Photo Picker launch and cancellation, local image preview, the exit confirmation dialog, and a force-stop/relaunch. The POCO was locked when the latest cover/logo adjustments were made, so those visual changes were validated by code review and build only, not a fresh device screenshot. The test image was not saved to preserve the account's existing profile picture. Other screens and interactions still require additional manual/device testing; service tests are not end-to-end coverage.

The previously tested debug APK remains on the POCO. The latest signed release APK was not installed over it because the installed debug APK and release APK have different signing identities; uninstalling the app could erase local account data. The latest signed release artifact and embedded bundle were verified locally.
