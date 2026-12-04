const fs = require('fs');
const path = require('path');

/** @type {import('expo/config').ExpoConfig} */
const appJson = require('./app.json').expo;

const googleServicesPath = path.join(__dirname, 'google-services.json');
const hasGoogleServices = fs.existsSync(googleServicesPath);

/** @type {import('expo/config').ExpoConfig} */
const config = {
  ...appJson,
  android: {
    ...appJson.android,
    // Без реального файла prebuild не падает; push в APK нужны после копирования из Firebase
    ...(hasGoogleServices ? { googleServicesFile: './google-services.json' } : {}),
  },
};

if (!hasGoogleServices) {
  delete config.android.googleServicesFile;
}

module.exports = { expo: config };
