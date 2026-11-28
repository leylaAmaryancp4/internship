const multer = require("multer");

const storage = multer.memoryStorage();

const upload = multer({
  storage,
});

module.exports = upload;

//This temporarily keeps the uploaded image in memory instead of saving it to your computer.