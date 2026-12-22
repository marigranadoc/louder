export async function demoFile(id, file) {
  const db = await new Promise((resolve, reject) => {
    const r = indexedDB.open("louder-demo-files", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("media");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("media", "readwrite"),
        store = tx.objectStore("media");
      const r =
        file === null
          ? store.delete(id)
          : file
            ? store.put({ file, at: Date.now() }, id)
            : store.get(id);
      tx.oncomplete = () => resolve(r.result?.file);
      tx.onabort = () => reject(tx.error);
      if (file) {
        const cursor = store.openCursor();
        cursor.onsuccess = () => {
          const row = cursor.result;
          if (!row) return;
          if (Date.now() - row.value.at > 86400000) row.delete();
          row.continue();
        };
      }
    });
  } finally {
    db.close();
  }
}
