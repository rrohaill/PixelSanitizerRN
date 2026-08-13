# 🛡️ Pixel Sanitizer (React Native)

<p align="center">
  <img src="./assets/icon.png" width="120" height="120" alt="Pixel Sanitizer Logo" style="border-radius: 24px;" />
</p>

<p align="center">
  <strong>Protect your privacy before sharing photos online. Strip hidden EXIF metadata & GPS location tags instantly on-device.</strong>
</p>

<p align="center">
  <a href="https://expo.dev"><img src="https://img.shields.io/badge/Expo-SDK%2057-000000?style=for-the-badge&logo=expo&logoColor=white" alt="Expo SDK 57"></a>
  <a href="https://reactnative.dev"><img src="https://img.shields.io/badge/React%20Native-0.86-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React Native"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge" alt="License MIT"></a>
</p>

---

## 🌟 Overview

**Pixel Sanitizer** is a cross-platform mobile application built with **React Native** and **Expo SDK 57** (migrated from the native Android app). 

Every digital photo taken on a smartphone or camera contains hidden **EXIF (Exchangeable Image File Format) metadata** — including your exact **GPS coordinates**, device brand/model, serial numbers, camera settings, and timestamps. When you upload photos to social media or share them online, this private data can be exposed.

Pixel Sanitizer inspects, categorizes, and strips sensitive EXIF data from your photos in **one tap** — with **100% local on-device processing**.

---

## ✨ Key Features

- 🧹 **One-Tap EXIF Removal**: Completely strip GPS coordinates, camera details, timestamps, and device signatures.
- 📍 **GPS Location Scrubbing**: Highlight and purge precise latitude, longitude, and altitude tags.
- 🔍 **Interactive Metadata Explorer**: Search, filter, and inspect EXIF tags categorized by *File*, *Camera*, *Location*, *Date & Time*, and *Technical*.
- 🤖 **Photo Authenticity Signals**: Heuristic assessment detecting camera-origin consistency, software editing markers, or potential AI generation indicators.
- 💾 **Clean Photo Saving & Sharing**: Save sanitized photos directly to your device gallery or share them via system share dialogs.
- 📄 **Metadata Export**: Export extracted EXIF metadata in formatted **JSON** or **Plaintext** files.
- 🔒 **100% On-Device & Private**: Zero external servers, zero telemetry, zero image uploads. Your photos never leave your device.

---

## 📸 Screenshots

| Animated Splash Screen | Photo Inspection & Sanitization |
| :---: | :---: |
| <img src="https://raw.githubusercontent.com/rrohaill/PixelSanitizerRN/master/assets/icon.png" width="280" /> | <img src="https://raw.githubusercontent.com/rrohaill/PixelSanitizerRN/master/assets/icon.png" width="280" /> |

---

## 🛠️ Technology Stack

- **Framework**: [React Native 0.86](https://reactnative.dev) + [Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/)
- **Language**: [TypeScript 6.0](https://www.typescriptlang.org/)
- **Styling & UI**: Custom dark design system with `expo-linear-gradient`
- **Icons**: `lucide-react-native`
- **EXIF Processing**: `piexifjs`, `expo-image-manipulator`, `expo-file-system`
- **Media & Storage**: `expo-image-picker`, `expo-media-library`, `expo-sharing`

---

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed on your machine:
- **Node.js**: v18.x or higher
- **npm** or **yarn** / **pnpm**
- **Expo Go** app on your physical device OR **Android Studio / Xcode** for emulators.

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/rrohaill/PixelSanitizerRN.git
   cd PixelSanitizerRN
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the Expo development server**:
   ```bash
   npx expo start
   ```

### Running on Devices

- **Android Emulator**:
  ```bash
  npm run android
  # or
  npx expo start --android
  ```

- **iOS Simulator** (macOS only):
  ```bash
  npm run ios
  # or
  npx expo start --ios
  ```

- **Native Development Build** (includes native modules):
  ```bash
  npx expo run:android
  ```

---

## 📂 Project Structure

```
PixelSanitizerRN/
├── App.tsx                       # App entry point & splash state router
├── app.json                      # Expo configuration & plugins
├── package.json                  # Dependencies & scripts
├── tsconfig.json                 # TypeScript compiler options
├── assets/                       # App icons, splash image & branding
└── src/
    ├── components/               # Reusable UI components
    │   └── AdMobBanner.tsx
    ├── screens/                  # Main screen views
    │   ├── SplashScreen.tsx       # Animated splash screen matching Android native
    │   └── PhotoSanitizerScreen.tsx # Photo selection, EXIF removal & explorer UI
    ├── theme/                    # Color palette & design tokens
    │   └── colors.ts
    ├── types/                    # TypeScript interfaces & types
    └── utils/                    # EXIF extraction & stripping logic
        └── metadataUtils.ts
```

---

## 🛡️ Privacy & Security Guarantee

Pixel Sanitizer was built with a **privacy-first architecture**:
- **No Cloud Services**: All metadata parsing and image manipulation run strictly inside local device memory.
- **No Tracking**: No analytics, telemetry, or user tracking SDKs are attached.
- **No Data Retention**: Processed image buffers are released immediately after saving or sharing.

---

## 📄 License

This project is open-source software licensed under the [MIT License](./LICENSE).

---

<p align="center">
  Made with ❤️ by <a href="https://github.com/rrohaill">Rohail Ahmad</a>
</p>
