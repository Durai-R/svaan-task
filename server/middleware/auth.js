const jwt = require("jsonwebtoken");

const auth = (req, res, next) => {
  try {
    const header = req.headers.authorization;
    console.log(req.headers.authorization)
    if (!header || !header.startsWith("Baerer ")) {
      return res.status(401).json({ message: "Token required" });
    }
    const token = header.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    console.log(error)
    return res.status(401).json({
      message: "Inavlid or expired token"
    });
  }
};

module.exports = auth;
