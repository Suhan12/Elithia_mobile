/**
 * Patches @nozbe/watermelondb for React Native 0.74+ compatibility.
 * Handles ALL three fixes that are needed:
 *
 *  1. Database.kt:71       - SQLiteCursor editTable null safety (String? -> String)
 *  2. DatabaseBridge.kt:183 - promise.reject functionName null safety (String? -> String)
 *  3. DatabaseBridge.kt:225 - jsQueueThread removed in RN 0.74 (use Handler instead)
 *
 * Run via "postinstall" in package.json so it executes after every npm install / npm ci.
 */

const fs = require('fs');
const path = require('path');

// Always resolve relative to the project root regardless of CWD
const projectRoot = path.resolve(__dirname, '..');

const filesToPatch = [
    {
        rel: 'node_modules/@nozbe/watermelondb/native/android/src/main/java/com/nozbe/watermelondb/Database.kt',
        patches: [
            {
                find: 'SQLiteCursor(driver, editTable, query)',
                replace: 'SQLiteCursor(driver, editTable ?: "", query)',
                description: 'Database.kt: editTable String? null safety fix',
            },
        ],
    },
    {
        rel: 'node_modules/@nozbe/watermelondb/native/android/src/main/java/com/nozbe/watermelondb/DatabaseBridge.kt',
        patches: [
            {
                find: 'promise.reject(functionName, e)',
                replace: 'promise.reject(functionName ?: "unknown", e)',
                description: 'DatabaseBridge.kt: functionName String? null safety fix',
            },
            {
                find: 'reactContext.catalystInstance.reactQueueConfiguration.jsQueueThread.runOnQueue {',
                replace: 'android.os.Handler(android.os.Looper.getMainLooper()).post {',
                description: 'DatabaseBridge.kt: jsQueueThread replaced (removed in RN 0.74+)',
            },
        ],
    },
];

let anyError = false;

for (const { rel, patches } of filesToPatch) {
    const filePath = path.join(projectRoot, rel);

    if (!fs.existsSync(filePath)) {
        console.warn(`[patchWatermelonDB] ⚠️  File not found: ${rel}`);
        anyError = true;
        continue;
    }

    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;

    for (const { find, replace, description } of patches) {
        if (content.includes(find)) {
            content = content.split(find).join(replace);
            modified = true;
            console.log(`[patchWatermelonDB] ✅ ${description}`);
        } else if (content.includes(replace)) {
            console.log(`[patchWatermelonDB] ℹ️  Already patched: ${description}`);
        } else {
            console.warn(`[patchWatermelonDB] ⚠️  Pattern not found for: ${description}`);
        }
    }

    if (modified) {
        fs.writeFileSync(filePath, content, 'utf8');
    }
}

if (!anyError) {
    console.log('[patchWatermelonDB] ✅ WatermelonDB patch complete');
} else {
    // Don't fail the build — just warn. Gradle will catch real errors.
    console.warn('[patchWatermelonDB] ⚠️  Some files were not found. Check paths.');
}
