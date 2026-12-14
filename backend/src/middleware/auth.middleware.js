const jwt = require("jsonwebtoken");
const prisma = require("../config/db");

const protect = async (req, res, next) => {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith("Bearer "))
    return res.status(401).json({ message: "Not authorized" });
  try {
    const decoded = jwt.verify(auth.split(" ")[1], process.env.JWT_SECRET);

    const dbUser = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        role: true,
        churchId: true,
        isActive: true,
        enabledServices: true,
        churches: { select: { isActive: true } },
      },
    });

    if (!dbUser) {
      return res.status(401).json({ message: "Not authorized" });
    }

    if (dbUser.churches && dbUser.churches.isActive === false) {
      return res.status(403).json({ message: "Church is disabled" });
    }

    req.user = {
      id: dbUser.id,
      role: dbUser.role,
      churchId: dbUser.churchId,
      enabledServices: dbUser.enabledServices || [],
    };
    next();
  } catch {
    res.status(401).json({ message: "Token invalid" });
  }
};

const adminOnly = (req, res, next) => {
  if (!["SUPER_ADMIN", "ADMIN"].includes(req.user?.role))
    return res.status(403).json({ message: "Admin only" });
  next();
};

const superAdminOnly = (req, res, next) => {
  if (req.user?.role !== "SUPER_ADMIN")
    return res.status(403).json({ message: "Super Admin only" });
  next();
};

const systemAdminOnly = (req, res, next) => {
  if (req.user?.role !== "SYSTEM_ADMIN")
    return res.status(403).json({ message: "System Admin only" });
  next();
};

// Multi-tenant middleware to ensure user can only access their church data
const churchAccess = (req, res, next) => {
  // Super admins can access any church if specified in query params
  // Regular users can only access their own church
  if (req.user?.role === "SYSTEM_ADMIN") {
    // If churchId is provided in query params, use it
    // Otherwise, use the user's churchId
    const raw = req.query.churchId;
    const q = raw === undefined || raw === null ? "" : String(raw).trim();
    const validQueryChurchId = q && q !== "null" && q !== "undefined" ? q : "";
    req.churchId = validQueryChurchId || req.user?.churchId;
  } else {
    // Regular users can only access their own church
    req.churchId = req.user?.churchId;
  }

  if (!req.churchId) {
    return res.status(400).json({ message: "Church context required" });
  }

  next();
};

// Middleware to check if user has access to specific church
const churchMemberOnly = (req, res, next) => {
  if (req.user?.role === "SUPER_ADMIN") {
    return next(); // Super admins can access any church
  }

  // Check if the requested church matches user's church
  if (
    req.user?.churchId !== req.params.churchId &&
    req.user?.churchId !== req.query.churchId
  ) {
    return res.status(403).json({ message: "Access denied to this church" });
  }

  next();
};

// Middleware to add church filtering to Prisma queries
const withChurchFilter = (req, res, next) => {
  if (!req.churchId) {
    return res.status(400).json({ message: "Church context required" });
  }

  // Add church filter to query parameters
  req.churchFilter = { churchId: req.churchId };
  next();
};

module.exports = {
  protect,
  adminOnly,
  superAdminOnly,
  systemAdminOnly,
  churchAccess,
  churchMemberOnly,
  withChurchFilter,
};
