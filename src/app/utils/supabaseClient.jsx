import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// In-tab mutex prevents Chrome's cross-tab navigator.locks from deadlocking
// getSession() / auth queries when multiple site tabs are open simultaneously.
const inMemoryLocks = new Map();

async function safeAuthLock(name, _acquireTimeout, fn) {
  const prev = inMemoryLocks.get(name) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  inMemoryLocks.set(name, current);

  try {
    await prev;
    return await fn();
  } finally {
    release();
    if (inMemoryLocks.get(name) === current) {
      inMemoryLocks.delete(name);
    }
  }
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    lock: safeAuthLock,
  },
});
