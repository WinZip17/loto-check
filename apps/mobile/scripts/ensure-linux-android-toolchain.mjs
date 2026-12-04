import { spawnSync } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { javaBin } from './android-env.mjs';

const JDK_HOME = join(homedir(), '.local', 'jdk-17');
const SDK_ROOT = join(homedir(), 'Android', 'Sdk');
const CMDLINE_ZIP = 'https://dl.google.com/android/repository/commandlinetools-linux-13114758_latest.zip';
const TEMURIN_URL =
  'https://api.adoptium.net/v3/binary/latest/17/ga/linux/x64/jdk/hotspot/normal/eclipse?project=jdk';

const SDK_PACKAGES = [
  'platform-tools',
  'platforms;android-36',
  'build-tools;36.0.0',
  'ndk;27.1.12297006',
  'cmake;3.22.1',
];

async function download(url, dest) {
  console.log(`↓ ${url}`);
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok || !res.body) {
    throw new Error(`Скачивание не удалось: ${url} (${res.status})`);
  }
  await pipeline(Readable.fromWeb(res.body), createWriteStream(dest));
}

function run(cmd, args, opts = {}) {
  const result = spawnSync(cmd, args, { stdio: 'inherit', ...opts });
  if ((result.status ?? 1) !== 0) {
    throw new Error(`${cmd} ${args.join(' ')} → ${result.status}`);
  }
}

function ensureJdk(javaHomeOverride) {
  if (existsSync(javaBin(JDK_HOME))) {
    console.log(`JDK 17 уже есть: ${JDK_HOME}`);
    return JDK_HOME;
  }
  if (javaHomeOverride && existsSync(javaBin(javaHomeOverride))) {
    return javaHomeOverride;
  }
  return null;
}

async function installJdk() {
  mkdirSync(join(homedir(), '.local'), { recursive: true });
  const tarPath = join(tmpdir(), 'temurin-17.tar.gz');
  const extractDir = join(tmpdir(), `temurin-17-extract-${process.pid}`);
  rmSync(extractDir, { recursive: true, force: true });
  mkdirSync(extractDir, { recursive: true });

  await download(TEMURIN_URL, tarPath);
  run('tar', ['-xzf', tarPath, '-C', extractDir]);

  const kids = readdirSync(extractDir).filter((name) => name.startsWith('jdk-'));
  if (kids.length !== 1) {
    throw new Error(`Неожиданное содержимое архива JDK: ${kids.join(', ')}`);
  }
  const unpacked = join(extractDir, kids[0]);
  rmSync(JDK_HOME, { recursive: true, force: true });
  run('mv', [unpacked, JDK_HOME]);
  rmSync(extractDir, { recursive: true, force: true });
  rmSync(tarPath, { force: true });
  console.log(`JDK 17 установлен: ${JDK_HOME}`);
  return JDK_HOME;
}

function chmodSdkmanager() {
  const binDir = join(SDK_ROOT, 'cmdline-tools', 'latest', 'bin');
  if (!existsSync(binDir)) return;
  run('chmod', ['+x', join(binDir, 'sdkmanager'), join(binDir, 'avdmanager')]);
}

function sdkmanagerBin() {
  const latest = join(SDK_ROOT, 'cmdline-tools', 'latest', 'bin', 'sdkmanager');
  return existsSync(latest) ? latest : null;
}

async function installCmdlineTools() {
  if (sdkmanagerBin()) {
    console.log('cmdline-tools уже есть');
    return;
  }
  mkdirSync(SDK_ROOT, { recursive: true });
  const zipPath = join(tmpdir(), 'android-cmdline-tools.zip');
  const unpack = join(tmpdir(), `cmdline-tools-${process.pid}`);
  rmSync(unpack, { recursive: true, force: true });
  mkdirSync(unpack, { recursive: true });
  await download(CMDLINE_ZIP, zipPath);
  run('python3', ['-c', 'import shutil,sys; shutil.unpack_archive(sys.argv[1], sys.argv[2])', zipPath, unpack]);
  const dest = join(SDK_ROOT, 'cmdline-tools', 'latest');
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(join(SDK_ROOT, 'cmdline-tools'), { recursive: true });
  run('mv', [join(unpack, 'cmdline-tools'), dest]);
  chmodSdkmanager();
  rmSync(unpack, { recursive: true, force: true });
  rmSync(zipPath, { force: true });
}

function installSdkPackages(javaHome) {
  const sdkmanager = sdkmanagerBin();
  if (!sdkmanager) {
    throw new Error('sdkmanager не найден после установки cmdline-tools');
  }
  chmodSdkmanager();
  const env = {
    ...process.env,
    JAVA_HOME: javaHome,
    ANDROID_HOME: SDK_ROOT,
    ANDROID_SDK_ROOT: SDK_ROOT,
    PATH: `${join(javaHome, 'bin')}:${process.env.PATH ?? ''}`,
  };
  run(sdkmanager, [`--sdk_root=${SDK_ROOT}`, '--licenses'], {
    env,
    input: 'y\n'.repeat(80),
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  run(sdkmanager, [`--sdk_root=${SDK_ROOT}`, '--install', ...SDK_PACKAGES], { env });
}

async function main() {
  if (process.platform === 'win32') {
    console.error('Этот скрипт для Linux. На Windows — Android Studio SDK Manager, см. docs/mobile.md');
    process.exit(1);
  }

  let javaHome = ensureJdk(process.env.JAVA_HOME);
  if (!javaHome) {
    javaHome = await installJdk();
  }
  if (!existsSync(javaBin(javaHome))) {
    throw new Error(`java нет в ${javaHome}`);
  }

  await installCmdlineTools();
  installSdkPackages(javaHome);

  const ndk = join(SDK_ROOT, 'ndk', '27.1.12297006', 'source.properties');
  if (!existsSync(ndk)) {
    throw new Error(`NDK 27.1.12297006 не установился (${ndk})`);
  }

  console.log('\nГотово. Для текущей сессии:');
  console.log(`export JAVA_HOME="${javaHome}"`);
  console.log(`export ANDROID_HOME="${SDK_ROOT}"`);
  console.log('export ANDROID_SDK_ROOT="$ANDROID_HOME"');
  console.log('export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
