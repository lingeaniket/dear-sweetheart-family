import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const MONGODB_URI = "mongodb://lingeaniket10_db_user:laWQEgLcFadJkQLe@ac-zrg046h-shard-00-00.nenoktu.mongodb.net:27017,ac-zrg046h-shard-00-01.nenoktu.mongodb.net:27017,ac-zrg046h-shard-00-02.nenoktu.mongodb.net:27017/dear-sweetheart-family?ssl=true&replicaSet=atlas-mabf6y-shard-0&authSource=admin";

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB Atlas');

  const db = mongoose.connection.db;

  // 1. Delete all demo or other users, keep ONLY aniket.linge
  const deleteResult = await db.collection('users').deleteMany({ username: { $ne: 'aniket.linge' } });
  console.log(`Removed ${deleteResult.deletedCount} non-main users from MongoDB.`);

  // 2. Check aniket.linge exists
  const user = await db.collection('users').findOne({ username: 'aniket.linge' });
  if (user) {
    console.log('Main admin user in MongoDB:', {
      id: user._id,
      username: user.username,
      name: user.name,
      role: user.role,
      hasBcryptHash: Boolean(user.password && user.password.startsWith('$2')),
    });
  } else {
    console.log('Warning: aniket.linge not found!');
  }

  await mongoose.disconnect();
}

main().catch(console.error);
