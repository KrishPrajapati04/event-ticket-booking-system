export const authorize = (...roles) => (req, res, next) => {
  next();
};

export const requireRole = authorize;

export default authorize;
