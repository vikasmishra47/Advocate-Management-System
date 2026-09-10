const mongoose = require('mongoose');
const { STATES, REGISTRY_STAGES, DEED_TYPES, defaultChecklist } = require('../utils/constants');

const checklistItemSchema = new mongoose.Schema(
  {
    item: { type: String, required: true },
    checked: { type: Boolean, default: false },
  },
  { _id: false }
);

const registryItemSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
    propertyDescription: { type: String, required: [true, 'Property description is required'], trim: true },
    state: { type: String, enum: STATES, required: true },
    stage: { type: String, enum: REGISTRY_STAGES, default: 'Docs prepared' },
    deedType: { type: String, enum: DEED_TYPES, default: 'Sale' },
    checklist: { type: [checklistItemSchema], default: defaultChecklist },
  },
  { timestamps: true }
);

registryItemSchema.index({ client: 1, stage: 1 });

module.exports = mongoose.model('RegistryItem', registryItemSchema);
