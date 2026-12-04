import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ensureGradleWrapperTimeout,
  gradleEnv,
  resolveAndroidSdk,
  resolveJavaHome,
  writeLocalProperties,
} from './android-env.mjs';

const mobileRoot = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const androidDir = join(mobileRoot, 'android');
const isWin = process.platform === 'win32';
const gradlew = join(androidDir, isWin ? 'gradlew.bat' : 'gradlew');

if (!existsSync(gradlew)) {
  console.error('Нет android/gradlew — сначала: pnpm prebuild (или prebuild:clean)');
  process.exit(1);
}

const javaHome = resolveJavaHome();
if (!javaHome) {
  console.error(
    [
      'Не найден JDK 17 (JAVA_HOME указывает на несуществующий путь или не задан).',
      `Текущий JAVA_HOME=${process.env.JAVA_HOME ?? '(пусто)'}`,
      'На Linux: node ./scripts/ensure-linux-android-toolchain.mjs',
      'Затем: export JAVA_HOME="$HOME/.local/jdk-17"',
    ].join('\n'),
  );
  process.exit(1);
}

const sdkDir = resolveAndroidSdk();
if (!sdkDir) {
  console.error(
    [
      'Не найден Android SDK (ANDROID_HOME / ~/Android/Sdk).',
      'На Linux: node ./scripts/ensure-linux-android-toolchain.mjs',
      'Затем: export ANDROID_HOME="$HOME/Android/Sdk"',
    ].join('\n'),
  );
  process.exit(1);
}

writeLocalProperties(androidDir, sdkDir);
ensureGradleWrapperTimeout(androidDir);

console.log(`JAVA_HOME=${javaHome}`);
console.log(`ANDROID_HOME=${sdkDir}`);

const result = spawnSync(gradlew, ['assembleRelease'], {
  cwd: androidDir,
  stdio: 'inherit',
  shell: isWin,
  env: gradleEnv(javaHome, sdkDir),
});

process.exit(result.status ?? 1);
