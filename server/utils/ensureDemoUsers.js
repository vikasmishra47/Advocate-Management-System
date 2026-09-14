const User = require('../models/User');

const DEMO_USERS = [
  {
    name: 'Vikas Mishra',
    email: 'advocate@sharma.law',
    role: 'admin',
    firmName: 'Sharma and Associates',
    password: 'Password123',
  },
  {
    name: 'Rahul Mehra',
    email: 'rahul@sharma.law',
    role: 'advocate',
    firmName: 'Sharma and Associates',
    password: 'Password123',
  },
  {
    name: 'Adv. Rohan Sen',
    email: 'rohan@sharma.law',
    role: 'advocate',
    firmName: 'Sharma and Associates',
    password: 'Password123',
  },
  {
    name: 'Ravi Kumar',
    email: 'ravi.portal@email.com',
    role: 'client',
    firmName: 'Sharma and Associates',
    password: 'Password123',
  },
];

async function ensureDemoUsers() {
  for (const spec of DEMO_USERS) {
    const existing = await User.findOne({ email: spec.email });
    if (existing) continue;
    const user = new User({
      name: spec.name,
      email: spec.email,
      role: spec.role,
      firmName: spec.firmName,
    });
    user.password = spec.password;
    await user.save();
  }
}

module.exports = { ensureDemoUsers };
