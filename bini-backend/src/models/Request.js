const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },

    description: { type: String, required: true },

    section: {
      type: String,
      enum: ['BINI', 'W2F', 'General'],
      required: true
    },

    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'low'
    },

    // 🔥 NEW FIELD
    bugType: {
      type: String,
      enum: [
        'UI Bug',
        'Functional Bug',
        'Performance Issue',
        'Security Issue',
        'Crash'
      ],
      required: true
    },

    // 🔥 NEW FIELD
    screenshot: {
      type: String
    },

    status: {
      type: String,
      enum: ['open', 'assigned', 'in_progress', 'resolved', 'closed'],
      default: 'open'
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },

    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    timeline: [
      {
        action: String,
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        date: { type: Date, default: Date.now }
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model('Request', requestSchema);