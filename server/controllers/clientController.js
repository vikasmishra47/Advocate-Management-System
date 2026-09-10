const User = require('../models/User');
const Client = require('../models/Client');
const Case = require('../models/Case');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { logFromRequest } = require('../services/activityLogService');

async function withCaseCount(clients) {
  const ids = clients.map((c) => c._id);
  const counts = await Case.aggregate([
    { $match: { client: { $in: ids } } },
    { $group: { _id: '$client', count: { $sum: 1 } } },
  ]);
  const map = new Map(counts.map((row) => [String(row._id), row.count]));
  return clients.map((c) => {
    const obj = c.toObject();
    obj.caseCount = map.get(String(c._id)) || (c.linkedCases || []).length;
    return obj;
  });
}

const getAll = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  const filter = {};
  if (q) {
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
      { phone: { $regex: q, $options: 'i' } },
    ];
  }

  const clients = await Client.find(filter).sort({ name: 1 });
  res.json({ success: true, data: await withCaseCount(clients) });
});

const getById = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id);
  if (!client) throw new ApiError(404, 'Client not found');
  const cases = await Case.find({ client: client._id }).sort({ updatedAt: -1 });
  const [withCount] = await withCaseCount([client]);
  res.json({ success: true, data: { ...withCount, cases } });
});

function clientFields(body) {
  return {
    name: body.name,
    phone: body.phone,
    email: body.email,
    address: body.address || '',
    gstin: body.gstin || '',
    cin: body.cin || '',
    udyamNumber: body.udyamNumber || '',
    ifsc: body.ifsc || '',
    bankName: body.bankName || '',
    bankBranch: body.bankBranch || '',
    bankAddress: body.bankAddress || '',
    bankCity: body.bankCity || '',
    bankState: body.bankState || '',
  };
}

const create = asyncHandler(async (req, res) => {
  const client = await Client.create({
    ...clientFields(req.body),
    createdBy: req.user._id,
  });
  await logFromRequest(req, {
    action: `added client '${client.name}'`,
    targetType: 'client',
    targetLabel: client.name,
  });
  res.status(201).json({ success: true, data: client });
});

const update = asyncHandler(async (req, res) => {
  const client = await Client.findByIdAndUpdate(req.params.id, clientFields(req.body), {
    new: true,
    runValidators: true,
  });
  if (!client) throw new ApiError(404, 'Client not found');
  res.json({ success: true, data: client });
});

const remove = asyncHandler(async (req, res) => {
  const client = await Client.findByIdAndDelete(req.params.id);
  if (!client) throw new ApiError(404, 'Client not found');
  res.json({ success: true, data: { id: client._id } });
});

const createPortalUser = asyncHandler(async (req, res) => {
  const client = await Client.findById(req.params.id);
  if (!client) throw new ApiError(404, 'Client not found');

  const email = req.body.email;
  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(409, 'An account with this email already exists');

  const user = new User({
    name: req.body.name || client.name,
    email,
    role: 'client',
    firmName: req.user.firmName,
    linkedClient: client._id,
  });
  user.password = req.body.password;
  await user.save();

  await logFromRequest(req, {
    action: `invited '${client.name}' to the client portal`,
    targetType: 'client',
    targetLabel: client.name,
  });
  res.status(201).json({ success: true, data: user.toSafeJSON() });
});

module.exports = { getAll, getById, create, update, remove, createPortalUser };
