#!/bin/bash
# EAS Build post-install hook
# Patches @nozbe/watermelondb for React Native 0.74+ compatibility
# 
# Fixes: Database.kt:71 - SQLiteCursor editTable is String? but requires non-null String

set -e

DB_KT_PATH="node_modules/@nozbe/watermelondb/native/android/src/main/java/com/nozbe/watermelondb/Database.kt"

if [ -f "$DB_KT_PATH" ]; then
  if grep -q "SQLiteCursor(driver, editTable, query)" "$DB_KT_PATH"; then
    sed -i 's/SQLiteCursor(driver, editTable, query)/SQLiteCursor(driver, editTable ?: "", query)/g' "$DB_KT_PATH"
    echo "✅ [WatermelonDB patch] Database.kt patched successfully"
  else
    echo "ℹ️  [WatermelonDB patch] Database.kt already patched or pattern not found"
  fi
else
  echo "⚠️  [WatermelonDB patch] Database.kt not found at: $DB_KT_PATH"
fi
