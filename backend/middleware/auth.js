
const createAuthenticatedClient = require("../config/supabaseAuth");

async function requireAuth(req, res, next) {
  try {
    const authorization = req.headers.authorization || "";

    const match = authorization.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
      return res.status(401).json({
        error: "Missing or invalid authorization header",
      });
    }

    const accessToken = match[1];

    const supabase = createAuthenticatedClient(accessToken);

    const { data, error } = await supabase.auth.getUser(accessToken);

    if (error || !data?.user) {
      return res.status(401).json({
        error: "Invalid or expired access token",
      });
    }

    req.user = data.user;
    req.supabase = supabase;

    next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(500).json({
      error: "Authentication failed",
    });
  }
}

module.exports = requireAuth;
