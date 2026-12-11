export const authenticate = (req, res, next) => {
  next();
};

export const authenticateToken = authenticate;

export default authenticate;
