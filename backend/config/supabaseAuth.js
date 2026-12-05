const { createClient } = require("@supabase/supabase-js");

function createAuthenticatedClient(accessToken) {
  if (!accessToken) {
    throw new Error("Missing authentication token");
  }

  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    }
  );
}

module.exports = createAuthenticatedClient;