// const mongoose = require("mongoose");
// exports.connect = async () => {
//   try {
//     await mongoose.connect("mongodb://127.0.0.1:27017/sri-eshwar-final-project");
//     console.log("Connection is successful");
//   } catch (e) {
//     console.log("Not able to connect");
//   }
// };
const mongoose = require("mongoose");
exports.connect = async () => {
  try {
    // console.log("Dot env:", process.env.Link);
    // console.log("Dot env:", process.env.Link);
    await mongoose.connect(process.env.dbname);
    console.log("Connection is successful");
  } catch (e) {
    console.log("Not able to connect");
  }
};
