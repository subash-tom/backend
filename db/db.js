const { getClient } = require("./supabase");

exports.connect = async () => {
  const { error } = await getClient().from("users").select("id").limit(1);

  if (error) {
    throw new Error(`Supabase connection failed: ${error.message}`);
  }

  console.log("Supabase connection is successful");
};
