const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

/**
 * Expo config plugin to patch @nozbe/watermelondb for React Native 0.74+ compatibility.
 * Fixes:
 *   - Database.kt: SQLiteCursor editTable null safety (String? -> String)
 */
const withWatermelonDBPatch = (config) => {
    return withDangerousMod(config, [
        'android',
        async (config) => {
            const databaseKtPath = path.join(
                config.modRequest.projectRoot,
                'node_modules',
                '@nozbe',
                'watermelondb',
                'native',
                'android',
                'src',
                'main',
                'java',
                'com',
                'nozbe',
                'watermelondb',
                'Database.kt'
            );

            if (fs.existsSync(databaseKtPath)) {
                let contents = fs.readFileSync(databaseKtPath, 'utf-8');

                // Fix: editTable is String? but SQLiteCursor requires non-null String
                if (contents.includes('SQLiteCursor(driver, editTable, query)')) {
                    contents = contents.replace(
                        'SQLiteCursor(driver, editTable, query)',
                        'SQLiteCursor(driver, editTable ?: "", query)'
                    );
                    fs.writeFileSync(databaseKtPath, contents, 'utf-8');
                    console.log('[withWatermelonDBPatch] ✅ Patched Database.kt successfully');
                } else if (contents.includes('SQLiteCursor(driver, editTable ?: "", query)')) {
                    console.log('[withWatermelonDBPatch] ℹ️ Database.kt already patched, skipping');
                } else {
                    console.warn('[withWatermelonDBPatch] ⚠️ Could not find SQLiteCursor pattern in Database.kt');
                }
            } else {
                console.warn('[withWatermelonDBPatch] ⚠️ Database.kt not found at expected path');
            }

            return config;
        },
    ]);
};

module.exports = withWatermelonDBPatch;
