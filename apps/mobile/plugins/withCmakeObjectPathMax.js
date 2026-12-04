const { withAppBuildGradle } = require('expo/config-plugins');

/**
 * Плагин для локальной сборки apk из Windows.
 * Windows NDK/CMake: длинные пути к .o (New Arch + gesture-handler) ломают ninja (лимит ~260).
 * CMAKE_OBJECT_PATH_MAX заставляет CMake использовать короткие имена объектников.
 * @see docs/mobile.md
 */
function withCmakeObjectPathMax(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') {
      return cfg;
    }

    let contents = cfg.modResults.contents;
    if (contents.includes('CMAKE_OBJECT_PATH_MAX')) {
      return cfg;
    }

    if (!contents.includes('REACT_NATIVE_RELEASE_LEVEL')) {
      throw new Error('withCmakeObjectPathMax: не найден REACT_NATIVE_RELEASE_LEVEL в android/app/build.gradle — обновите плагин под шаблон Expo');
    }

    contents = contents.replace(
      /^([ \t]*buildConfigField "String", "REACT_NATIVE_RELEASE_LEVEL", .+)$/m,
      (line) =>
        `${line}

        // Windows: короткие пути CMake object files (ninja MAX_PATH ~260)
        externalNativeBuild {
            cmake {
                cppFlags "-DCMAKE_OBJECT_PATH_MAX=260"
                arguments "-DCMAKE_OBJECT_PATH_MAX=260"
            }
        }`,
    );

    if (!contents.includes('CMAKE_OBJECT_PATH_MAX')) {
      throw new Error('withCmakeObjectPathMax: не удалось вставить externalNativeBuild в defaultConfig');
    }

    cfg.modResults.contents = contents;
    return cfg;
  });
}

module.exports = withCmakeObjectPathMax;
